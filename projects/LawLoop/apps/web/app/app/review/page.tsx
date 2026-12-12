"use client";

import Link from "next/link";
import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  AlertTriangle,
  ArrowUpRight,
  BookOpenCheck,
  CheckCircle2,
  Edit3,
  ShieldAlert,
  XCircle,
} from "lucide-react";
import { apiRequest, errorMessage } from "@/lib/api-client";
import { useAuth } from "@/hooks/use-auth";
import type { HumanReviewItem } from "@/types/api";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  InlineAlert,
  Textarea,
} from "@/components/ui/primitives";
import { Badge, ValidationStatusBadge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { formatDateTime } from "@/lib/utils";

const DECISION_DONE: Record<string, string> = {
  approved: "Approved. The original answer is now marked as human-verified.",
  corrected: "Correction saved next to the original answer.",
  escalated: "Escalated for senior review.",
  rejected: "Rejected. The answer is recorded as not acceptable.",
};

export default function ReviewCentrePage() {
  const queryClient = useQueryClient();
  const { user } = useAuth();
  // Only reviewers and administrators may decide (enforced by the API as well).
  const canDecide = user?.role === "reviewer" || user?.role === "admin";
  const [lastDecision, setLastDecision] = useState<string | null>(null);
  const [decisionFilter, setDecisionFilter] = useState("pending");
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [approvedAnswer, setApprovedAnswer] = useState("");
  const [comments, setComments] = useState("");

  const { data: reviews = [], isLoading } = useQuery<HumanReviewItem[]>({
    queryKey: ["reviews", decisionFilter],
    queryFn: () =>
      apiRequest<HumanReviewItem[]>(
        `/api/reviews${decisionFilter ? `?decision=${decisionFilter}` : ""}`
      ),
  });

  const active = reviews.find((r) => r.id === selectedId) || reviews[0] || null;

  const decisionMutation = useMutation({
    mutationFn: (decision: "approved" | "rejected" | "corrected" | "escalated") => {
      if (!active) throw new Error("No review selected");
      return apiRequest<HumanReviewItem>(`/api/reviews/${active.id}/decision`, {
        method: "POST",
        body: JSON.stringify({
          decision,
          approved_answer: decision === "corrected" ? approvedAnswer.trim() : null,
          reviewer_comments: comments.trim() || null,
          escalation_reason: decision === "escalated" ? comments.trim() || "Escalated to senior counsel." : null,
        }),
      });
    },
    onMutate: () => setLastDecision(null),
    onSuccess: (_data, decision) => {
      setLastDecision(DECISION_DONE[decision]);
      setApprovedAnswer("");
      setComments("");
      queryClient.invalidateQueries({ queryKey: ["reviews"] });
      queryClient.invalidateQueries({ queryKey: ["analytics", "overview"] });
    },
  });

  return (
    <div className="space-y-6">
      <div>
        <h2 className="mt-1 font-display font-medium tracking-[-0.035em] text-3xl text-fg-primary">Review Centre</h2>
        <p className="mt-1 max-w-2xl text-sm leading-relaxed text-fg-secondary">
          The human-in-the-loop step. Answers land here only when the evidence check fails, confidence is low, or the model itself asks for
          review. Compare the answer with its quoted evidence and source page, then approve, correct, reject or escalate it.
        </p>
        <p className="mt-2 max-w-2xl text-xs leading-relaxed text-fg-muted">
          A correction is stored next to the original AI answer, never over it, so the audit trail shows both.
        </p>
      </div>

      {/* Filter Tabs */}
      <div className="flex flex-wrap gap-1.5">
        {[
          { id: "pending", label: "Pending Queue" },
          { id: "approved", label: "Approved" },
          { id: "corrected", label: "Corrected" },
          { id: "rejected", label: "Rejected" },
          { id: "escalated", label: "Escalated" },
          { id: "", label: "All History" },
        ].map((tab) => (
          <button
            key={tab.id || "all"}
            type="button"
            onClick={() => {
              setDecisionFilter(tab.id);
              setSelectedId(null);
            }}
            className={`px-3 py-1.5 rounded-md border font-mono text-[11px] uppercase tracking-[0.06em] transition-colors cursor-pointer ${
              decisionFilter === tab.id
                ? "border-ink bg-ink text-fg-on-ink"
                : "border-border-hairline bg-surface text-fg-secondary hover:border-ink/40"
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {isLoading ? (
        <div className="p-10 text-center text-xs text-fg-muted">Loading review queue...</div>
      ) : reviews.length === 0 ? (
        <Card className="border-dashed">
          <CardContent className="py-12 text-center">
            <BookOpenCheck className="mx-auto h-7 w-7 text-fg-muted" />
            <p className="mt-3 text-sm font-medium text-fg-primary">
              No {decisionFilter || ""} review items
            </p>
            <p className="mt-1 text-xs text-fg-secondary">
              Uncertain, partially verified, abstained, or manually escalated AI responses appear here automatically.
            </p>
          </CardContent>
        </Card>
      ) : (
        <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
          {/* Left Queue List */}
          <Card className="xl:col-span-4 h-fit">
            <CardHeader>
              <CardTitle>Queue ({reviews.length})</CardTitle>
            </CardHeader>
            <CardContent className="p-0 divide-y divide-border-hairline max-h-[680px] overflow-y-auto">
              {reviews.map((rev) => (
                <button
                  key={rev.id}
                  type="button"
                  onClick={() => {
                    setSelectedId(rev.id);
                    setApprovedAnswer(rev.approved_answer || rev.original_answer);
                    setComments(rev.reviewer_comments || "");
                  }}
                  className={`w-full text-left px-4 py-3.5 transition-colors cursor-pointer ${
                    active?.id === rev.id ? "bg-cobalt-soft/50" : "hover:bg-canvas/70"
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <Badge
                      variant={
                        rev.decision === "approved" || rev.decision === "corrected"
                          ? "verified"
                          : rev.decision === "rejected"
                          ? "danger"
                          : "warning"
                      }
                    >
                      {rev.decision}
                    </Badge>
                    <span className="font-mono text-[10px] text-fg-muted">
                      {formatDateTime(rev.created_at)}
                    </span>
                  </div>
                  <p className="mt-2 text-xs font-medium text-fg-primary line-clamp-2">
                    {rev.question_text}
                  </p>
                  <div className="mt-1 font-mono text-[10px] text-fg-muted truncate">
                    {rev.document_title}
                  </div>
                </button>
              ))}
            </CardContent>
          </Card>

          {/* Right Inspection & Decision Panel */}
          {active && (
            <Card className="xl:col-span-8">
              <CardHeader className="flex-wrap">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <ValidationStatusBadge status={active.validation_status} />
                    <Badge variant="neutral">Decision: {active.decision}</Badge>
                  </div>
                  <CardTitle className="text-base mt-2">{active.question_text}</CardTitle>
                  <CardDescription>{active.document_title}</CardDescription>
                </div>
                <Button variant="outline" size="sm" asChild>
                  <Link href={`/app/documents/${active.document_id}`}>
                    Open Source Document <ArrowUpRight className="h-3.5 w-3.5" />
                  </Link>
                </Button>
              </CardHeader>

              <CardContent className="space-y-5">
                {active.escalation_reason && (
                  <div className="flex items-start gap-2.5 rounded-md border border-warning/30 bg-warning-soft p-3 text-xs text-warning">
                    <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
                    <div>
                      <strong>Routing Reason:</strong> {active.escalation_reason}
                    </div>
                  </div>
                )}

                {/* Immutable Original AI Response */}
                <div className="rounded-md border border-border-hairline bg-canvas/70 p-4">
                  <div className="font-mono text-[10px] uppercase tracking-[0.12em] text-fg-muted">
                    Original AI-Generated Answer (Immutable Audit Record)
                  </div>
                  <p className="mt-2 text-sm leading-relaxed text-fg-primary">
                    {active.original_answer}
                  </p>
                </div>

                {active.approved_answer && active.decision === "corrected" && (
                  <div className="rounded-md border border-verified/30 bg-verified-soft/70 p-4">
                    <div className="font-mono text-[10px] uppercase tracking-[0.12em] text-verified">
                      Reviewer-Approved Correction ({active.reviewer_name || "Reviewer"} ·{" "}
                      {formatDateTime(active.reviewed_at)})
                    </div>
                    <p className="mt-2 text-sm leading-relaxed text-fg-primary">
                      {active.approved_answer}
                    </p>
                  </div>
                )}

                {/* Source Quotations */}
                <div>
                  <div className="font-mono text-[10px] uppercase tracking-[0.12em] text-fg-muted mb-2">
                    Cited Source Quotations ({active.citations.length})
                  </div>
                  {active.citations.length === 0 ? (
                    <p className="text-xs text-fg-muted">No quotes attached to this response.</p>
                  ) : (
                    <div className="space-y-2">
                      {active.citations.map((c) => (
                        <div
                          key={c.id}
                          className="rounded-md border border-border-hairline bg-surface p-3 text-xs"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-mono text-[11px] font-medium text-cobalt">
                              {c.clause_id && c.clause_id.toUpperCase() !== "UNNUMBERED" ? `Clause ${c.clause_id} · ` : ""}Page {c.actual_page_found || c.page_number || "?"}
                            </span>
                            <Link
                              href={`/app/documents/${active.document_id}?page=${c.actual_page_found || c.page_number || 1}&quote=${encodeURIComponent(c.quote.slice(0, 70))}`}
                              className="inline-flex items-center gap-1 font-mono text-[11px] text-cobalt hover:underline"
                            >
                              Inspect Page <ArrowUpRight className="h-3 w-3" />
                            </Link>
                          </div>
                          <p className="mt-1.5 text-fg-secondary italic">&ldquo;{c.quote}&rdquo;</p>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* Reviewer Decision Controls */}
                <div className="border-t border-border-hairline pt-5 space-y-4">
                  <div>
                    <label className="block text-xs font-medium text-fg-primary mb-1.5">
                      Corrected / Approved Answer (required only when clicking &ldquo;Save Correction&rdquo;)
                    </label>
                    <Textarea
                      value={approvedAnswer}
                      onChange={(e) => setApprovedAnswer(e.target.value)}
                      placeholder="Write a verified human-corrected answer without overwriting the original AI output..."
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-fg-primary mb-1.5">
                      Reviewer Comments / Escalation Notes
                    </label>
                    <Textarea
                      className="min-h-[72px]"
                      value={comments}
                      onChange={(e) => setComments(e.target.value)}
                      placeholder="Document compliance rationale, conflicting clause notes, or legal sign-off..."
                    />
                  </div>

                  {!canDecide && (
                    <InlineAlert tone="warning">
                      Only reviewers and administrators can record a decision. You are signed in as{" "}
                      <strong>{user?.role ?? "an analyst"}</strong>. An administrator can change your role with{" "}
                      <code className="font-mono text-[12px]">python -m app.cli set-role --email you@example.com --role reviewer</code>.
                    </InlineAlert>
                  )}
                  {decisionMutation.isError && (
                    <InlineAlert tone="danger">{errorMessage(decisionMutation.error, "The decision could not be saved.")}</InlineAlert>
                  )}
                  {lastDecision && !decisionMutation.isError && <InlineAlert tone="success">{lastDecision}</InlineAlert>}
                  <div className="flex flex-wrap items-center gap-2.5">
                    <Button
                      variant="primary"
                      size="sm"
                      onClick={() => decisionMutation.mutate("approved")}
                      disabled={!canDecide || decisionMutation.isPending}
                    >
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      Approve Original
                    </Button>
                    <Button
                      variant="cobalt"
                      size="sm"
                      onClick={() => decisionMutation.mutate("corrected")}
                      disabled={!canDecide || decisionMutation.isPending || !approvedAnswer.trim()}
                    >
                      <Edit3 className="h-3.5 w-3.5" />
                      Save Correction
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => decisionMutation.mutate("escalated")}
                      disabled={!canDecide || decisionMutation.isPending}
                    >
                      <ShieldAlert className="h-3.5 w-3.5 text-warning" />
                      Escalate
                    </Button>
                    <Button
                      variant="danger"
                      size="sm"
                      onClick={() => decisionMutation.mutate("rejected")}
                      disabled={!canDecide || decisionMutation.isPending}
                    >
                      <XCircle className="h-3.5 w-3.5" />
                      Reject
                    </Button>
                  </div>
                </div>
              </CardContent>
            </Card>
          )}
        </div>
      )}
    </div>
  );
}
