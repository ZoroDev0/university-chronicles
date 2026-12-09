"use client";

import Link from "next/link";
import { useState } from "react";
import { AlertTriangle, ArrowUpRight, CheckCircle2, ChevronDown, CircleHelp, ShieldAlert, UserCheck } from "lucide-react";
import type { EvidenceCitation, QAResponse } from "@/types/api";
import { cn, formatMs } from "@/lib/utils";

export function citationVerified(c: EvidenceCitation): boolean {
  return c.matched_in_source && (c.page_number == null || c.actual_page_found == null || c.page_number === c.actual_page_found);
}

function viewerHref(c: EvidenceCitation, fallbackDocId: string): string {
  const page = c.actual_page_found ?? c.page_number ?? 1;
  const params = new URLSearchParams({ page: String(page), quote: c.quote.slice(0, 140) });
  return `/app/documents/${c.document_id || fallbackDocId}?${params.toString()}`;
}

export function EvidenceCard({
  citation,
  index,
  documentTitle,
  fallbackDocId,
}: {
  citation: EvidenceCitation;
  index: number;
  documentTitle?: string;
  fallbackDocId: string;
}) {
  const verified = citationVerified(citation);
  const page = citation.actual_page_found ?? citation.page_number;
  return (
    <Link
      href={viewerHref(citation, fallbackDocId)}
      className="group block rounded-md px-1 py-2.5 transition-colors hover:bg-recessed/60"
    >
      <div className="mb-2 flex flex-wrap items-center gap-x-2 gap-y-1 font-mono text-[11px] text-fg-muted">
        <span className="text-fg-secondary">[{index + 1}]</span>
        {documentTitle && <span className="max-w-[220px] truncate text-fg-secondary">{documentTitle}</span>}
        {citation.clause_id && citation.clause_id.toUpperCase() !== "UNNUMBERED" && <span>Clause {citation.clause_id}</span>}
        {page != null && <span>Page {page}</span>}
        <span
          className={cn(
            "ml-auto inline-flex items-center gap-1 font-sans text-[11px] font-medium",
            verified ? "text-verified" : "text-warning"
          )}
        >
          {verified ? <CheckCircle2 className="h-3.5 w-3.5" /> : <AlertTriangle className="h-3.5 w-3.5" />}
          {verified ? "Verified in source" : citation.matched_in_source ? `Found on page ${citation.actual_page_found}` : "Could not verify"}
        </span>
      </div>
      <blockquote className="border-l-2 border-border-strong pl-3 text-[14.5px] italic leading-relaxed text-fg-primary">
        “{citation.quote}”
      </blockquote>
      <span className="mt-2 inline-flex items-center gap-1 text-[11.5px] text-fg-muted group-hover:text-cobalt">
        Open in document <ArrowUpRight className="h-3 w-3" />
      </span>
    </Link>
  );
}

const STATUS_COPY: Record<string, { label: string; tone: "ok" | "warn" | "bad" | "neutral"; help: string }> = {
  verified: { label: "Verified", tone: "ok", help: "Every quote was found verbatim on the cited page and the answer is supported by them." },
  partially_verified: { label: "Partially verified", tone: "warn", help: "Quotes exist, but parts of the answer are not fully supported by them." },
  citation_mismatch: { label: "Citation mismatch", tone: "warn", help: "A quote exists in the document but not where it was cited." },
  unsupported: { label: "Unsupported", tone: "bad", help: "No cited quote could be found in the document. Treat this answer with caution." },
  not_found: { label: "Not in your documents", tone: "neutral", help: "The documents in scope don’t contain this information." },
  human_review_required: { label: "Needs human review", tone: "warn", help: "The answer is ambiguous, contradictory or low-confidence." },
};

export function GroundingSummary({ qa, titleFor }: { qa: QAResponse; titleFor: (docId?: string | null) => string | undefined }) {
  const [showSources, setShowSources] = useState(false);
  const status = qa.validation?.validation_status ?? "unsupported";
  const meta = STATUS_COPY[status] ?? { label: status.replace(/_/g, " "), tone: "neutral" as const, help: "" };
  const toneClass = {
    ok: "text-verified bg-verified-soft border-verified/20",
    warn: "text-warning bg-warning-soft border-warning/25",
    bad: "text-danger bg-danger-soft border-danger/25",
    neutral: "text-fg-secondary bg-recessed border-border-hairline",
  }[meta.tone];
  const uncertain = qa.status === "ambiguous" || qa.status === "contradictory";

  return (
    <div className="mt-4 space-y-3">
      <div className="flex flex-wrap items-center gap-2">
        <span className={cn("inline-flex items-center gap-1.5 rounded-md border px-2 py-1 text-[12px] font-medium", toneClass)} title={meta.help}>
          {meta.tone === "ok" ? <CheckCircle2 className="h-3.5 w-3.5" /> : meta.tone === "neutral" ? <CircleHelp className="h-3.5 w-3.5" /> : <AlertTriangle className="h-3.5 w-3.5" />}
          {meta.label}
        </span>
        {qa.requires_human_review && (
          <Link
            href="/app/review"
            className="inline-flex items-center gap-1.5 rounded-md border border-border-hairline px-2 py-1 text-[12px] text-fg-secondary hover:text-fg-primary"
          >
            <UserCheck className="h-3.5 w-3.5" />
            {qa.review_id ? "Queued for human review" : "Human review recommended"}
          </Link>
        )}
        {qa.injection_detected && (
          <span className="inline-flex items-center gap-1.5 rounded-md border border-danger/25 bg-danger-soft px-2 py-1 text-[12px] text-danger">
            <ShieldAlert className="h-3.5 w-3.5" /> Instructions found in document were ignored
          </span>
        )}
      </div>

      {uncertain && (
        <p className="rounded-lg border border-warning/25 bg-warning-soft px-3 py-2 text-[13px] leading-relaxed text-warning">
          {qa.status === "contradictory"
            ? "The documents appear to contradict each other on this point. Compare the evidence below before relying on it."
            : "The documents are ambiguous on this point. The evidence below shows what is and isn’t stated."}
        </p>
      )}

      {qa.citations.length > 0 && (
        <div className="space-y-2">
          <p className="text-[11px] font-medium uppercase tracking-[0.08em] text-fg-muted">Evidence</p>
          {qa.citations.map((c, i) => (
            <EvidenceCard key={c.id} citation={c} index={i} documentTitle={titleFor(c.document_id)} fallbackDocId={qa.document_id} />
          ))}
        </div>
      )}

      {qa.validation && qa.validation.issues.length > 0 && status !== "verified" && (
        <ul className="space-y-1 text-[12.5px] leading-relaxed text-fg-secondary">
          {qa.validation.issues.slice(0, 4).map((issue) => (
            <li key={issue} className="flex gap-2">
              <span className="mt-[7px] h-1 w-1 shrink-0 rounded-full bg-fg-muted" />
              {issue}
            </li>
          ))}
        </ul>
      )}

      {qa.retrieved_chunks.length > 0 && (
        <div>
          <button
            type="button"
            onClick={() => setShowSources((s) => !s)}
            className="inline-flex items-center gap-1 text-[12px] text-fg-muted hover:text-fg-primary"
            aria-expanded={showSources}
          >
            <ChevronDown className={cn("h-3.5 w-3.5 transition-transform", showSources && "rotate-180")} />
            {qa.retrieved_chunks.length} passage{qa.retrieved_chunks.length === 1 ? "" : "s"} consulted · {qa.model_name} · {formatMs(qa.latency_ms)}
          </button>
          {showSources && (
            <ul className="mt-2 space-y-1.5">
              {qa.retrieved_chunks.map((ch) => (
                <li key={ch.chunk_id} className="rounded-md bg-recessed px-3 py-2 text-[12px] leading-relaxed text-fg-secondary">
                  <span className="mb-0.5 block font-mono text-[10.5px] text-fg-muted">
                    {titleFor((ch as { document_id?: string }).document_id) ? `${titleFor((ch as { document_id?: string }).document_id)} · ` : ""}
                    {ch.clause_id && ch.clause_id.toUpperCase() !== "UNNUMBERED" ? `Clause ${ch.clause_id} · ` : ""}Page {ch.page_number} · relevance {ch.combined_score.toFixed(2)}
                  </span>
                  <span className="line-clamp-2">{ch.excerpt}</span>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </div>
  );
}
