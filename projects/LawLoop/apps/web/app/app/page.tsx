"use client";

import Link from "next/link";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ArrowUpRight, FlaskConical, Library, MessageSquarePlus, Pin, Upload } from "lucide-react";
import { apiRequest, errorMessage } from "@/lib/api-client";
import { relativeTime } from "@/lib/conversations";
import type { DashboardOverview } from "@/types/api";
import { FileGlyph } from "@/components/chat/Attachments";
import { Greeting } from "@/components/chat/Welcome";
import { UsageChart } from "@/components/app/UsageChart";
import { useAuth } from "@/hooks/use-auth";
import { Button } from "@/components/ui/button";
import { InlineAlert, Skeleton } from "@/components/ui/primitives";
import { cn } from "@/lib/utils";

const QUICK_ACTIONS = [
  { href: "/app/chat", label: "New conversation", hint: "Ask about an agreement", icon: MessageSquarePlus },
  { href: "/app/library?upload=1", label: "Upload document", hint: "PDF, DOCX, TXT, MD, CSV", icon: Upload },
  { href: "/app/library", label: "Open Library", hint: "Manage your files", icon: Library },
  { href: "/app/evaluation", label: "Run evaluation", hint: "Test answer reliability", icon: FlaskConical },
];

function Section({ title, href, linkLabel, children }: { title: string; href?: string; linkLabel?: string; children: React.ReactNode }) {
  return (
    <section className="min-w-0">
      <div className="mb-2 flex items-baseline justify-between border-b border-border-hairline pb-2">
        <h2 className="text-[11px] font-medium uppercase tracking-[0.08em] text-fg-muted">{title}</h2>
        {href && (
          <Link href={href} className="inline-flex items-center gap-1 text-xs text-fg-secondary hover:text-fg-primary">
            {linkLabel ?? "View all"} <ArrowUpRight className="h-3 w-3" />
          </Link>
        )}
      </div>
      {children}
    </section>
  );
}

function Muted({ children }: { children: React.ReactNode }) {
  return <p className="py-3 text-[13px] leading-relaxed text-fg-muted">{children}</p>;
}

const DECISION_LABEL: Record<string, string> = { approved: "Approved", rejected: "Rejected", corrected: "Corrected", escalated: "Escalated" };

export default function OverviewPage() {
  const qc = useQueryClient();
  const { user } = useAuth();
  const { data, isLoading, error } = useQuery<DashboardOverview>({
    queryKey: ["analytics", "overview"],
    queryFn: () => apiRequest<DashboardOverview>("/api/analytics/overview"),
  });
  const bootstrap = useMutation({
    mutationFn: () => apiRequest("/api/evaluation/bootstrap", { method: "POST" }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["analytics"] });
      qc.invalidateQueries({ queryKey: ["documents"] });
    },
  });

  const metrics = data
    ? [
        {
          label: "Documents",
          value: data.counts.total_documents,
          sub: data.counts.total_documents ? `${data.counts.processed_documents} ready to query` : "None uploaded yet",
          href: "/app/library",
        },
        { label: "Conversations", value: data.counts.total_conversations, sub: "Yours", href: "/app/conversations" },
        {
          label: "Verified answers",
          value: data.counts.verified_answers,
          sub: data.counts.total_questions ? `of ${data.counts.total_questions} question${data.counts.total_questions === 1 ? "" : "s"}` : "No questions yet",
          href: "/app/analytics",
        },
        {
          label: "Pending reviews",
          value: data.counts.answers_requiring_review,
          sub: data.counts.answers_requiring_review ? "Need a human decision" : "Nothing waiting",
          href: "/app/review",
        },
      ]
    : [];

  return (
    <div className="mx-auto max-w-[1080px]">
      <Greeting user={user ?? null} />

      {/* Quick actions */}
      <nav aria-label="Quick actions" className="mt-8 grid grid-cols-2 border-y border-border-hairline md:grid-cols-4">
        {QUICK_ACTIONS.map((a, i) => (
          <Link
            key={a.href}
            href={a.href}
            className={cn(
              "group flex items-center gap-3 py-4 pr-3 transition-colors",
              i % 2 === 1 && "border-l border-border-hairline pl-4 md:pl-5",
              i >= 2 && "border-t border-border-hairline md:border-t-0",
              i === 2 && "md:border-l md:pl-5",
              i === 3 && "md:pl-5"
            )}
          >
            <a.icon className="h-[18px] w-[18px] shrink-0 text-fg-muted transition-colors group-hover:text-ember" />
            <span className="min-w-0">
              <span className="block truncate text-[13.5px] font-medium text-fg-primary">{a.label}</span>
              <span className="block truncate text-[11.5px] text-fg-muted">{a.hint}</span>
            </span>
          </Link>
        ))}
      </nav>

      {error && <InlineAlert className="mt-8">Could not load your overview: {errorMessage(error)}</InlineAlert>}

      {isLoading && (
        <div className="mt-10 grid grid-cols-2 gap-6 md:grid-cols-4">
          {Array.from({ length: 4 }, (_, i) => (
            <Skeleton key={i} className="h-20" />
          ))}
        </div>
      )}

      {data && (
        <>
          {/* Four primary metrics, each a live database count */}
          <dl className="mt-10 grid grid-cols-2 gap-y-8 md:grid-cols-4">
            {metrics.map((m, i) => (
              <Link
                key={m.label}
                href={m.href}
                className={cn("group block pr-4", i % 2 === 1 && "border-l border-border-hairline pl-5", i >= 1 && "md:border-l md:border-border-hairline md:pl-5")}
              >
                <dt className="flex items-center justify-between text-[12px] text-fg-muted">
                  {m.label}
                  <ArrowUpRight className="h-3 w-3 opacity-0 transition-opacity group-hover:opacity-100" />
                </dt>
                <dd className="mt-1 font-display text-[2.4rem] font-medium leading-none tracking-[-0.045em] text-fg-primary tabular-nums">{m.value}</dd>
                <dd className="mt-1.5 text-[12px] text-fg-muted">{m.sub}</dd>
              </Link>
            ))}
          </dl>
          <p className="mt-4 text-[11.5px] text-fg-muted">
            {data.scope === "workspace" ? "Documents, answers and reviews are workspace-wide (administrator view)." : "Counts cover your own activity."}
          </p>

          {!data.ai_usage.gemini_configured && (
            <InlineAlert tone="warning" className="mt-8">
              Live AI calls are off on the server: either <code className="font-mono">GEMINI_API_KEY</code> is empty or{" "}
              <code className="font-mono">AI_CALLS_ENABLED=false</code>. Uploads, the PDF reader, clause index and search still work; questions return a
              clear “not configured” message.
            </InlineAlert>
          )}

          <div className="mt-14">
            <UsageChart />
          </div>

          <div className="mt-14 grid gap-x-12 gap-y-10 md:grid-cols-2">
            <Section title="Recent conversations" href="/app/conversations">
              {data.recent_conversations.length === 0 ? (
                <Muted>No conversations yet. Start one to ask about an agreement.</Muted>
              ) : (
                <ul>
                  {data.recent_conversations.slice(0, 5).map((c) => (
                    <li key={c.id}>
                      <Link href={`/app/chat/${c.id}`} className="-mx-2 flex items-center gap-3 rounded-md px-2 py-2 hover:bg-recessed">
                        {c.pinned && <Pin className="h-3 w-3 shrink-0 text-fg-muted" />}
                        <span className="min-w-0 flex-1 truncate text-[13.5px] text-fg-primary">{c.title}</span>
                        <span className="shrink-0 text-xs text-fg-muted">{relativeTime(c.updated_at)}</span>
                      </Link>
                    </li>
                  ))}
                </ul>
              )}
            </Section>

            <Section title="Recently uploaded" href="/app/documents" linkLabel="Documents">
              {data.recent_documents.length === 0 ? (
                <div className="py-3">
                  <p className="text-[13px] text-fg-muted">Your Library is empty.</p>
                  <Button variant="subtle" size="sm" className="mt-3" onClick={() => bootstrap.mutate()} disabled={bootstrap.isPending}>
                    <FlaskConical className="h-3.5 w-3.5" />
                    {bootstrap.isPending ? "Generating…" : "Add the 50-page sample agreement"}
                  </Button>
                  <p className="mt-2 text-[11.5px] text-fg-muted">Generated locally. Embedding it uses a few Gemini requests if AI calls are on.</p>
                  {bootstrap.error && <p className="mt-2 text-xs text-danger">{errorMessage(bootstrap.error)}</p>}
                </div>
              ) : (
                <ul>
                  {data.recent_documents.slice(0, 5).map((d) => (
                    <li key={d.id}>
                      <Link href={`/app/documents/${d.id}`} className="-mx-2 flex items-center gap-3 rounded-md px-2 py-1.5 hover:bg-recessed">
                        <FileGlyph name={d.filename} />
                        <span className="min-w-0 flex-1">
                          <span className="block truncate text-[13.5px] text-fg-primary">{d.title}</span>
                          <span className="block text-xs text-fg-muted">
                            {d.page_count} page{d.page_count === 1 ? "" : "s"} · {relativeTime(d.created_at)}
                          </span>
                        </span>
                        <span
                          className={cn(
                            "shrink-0 text-xs",
                            d.status === "processed" ? "text-verified" : d.status === "failed" || d.status === "unsupported_scanned" ? "text-danger" : "text-warning"
                          )}
                        >
                          {d.status === "processed" ? "Ready" : d.status.replace(/_/g, " ")}
                        </span>
                      </Link>
                    </li>
                  ))}
                </ul>
              )}
            </Section>

            <Section title="Reviews" href="/app/review" linkLabel="Review Centre">
              {data.pending_reviews.length === 0 && (data.recent_reviews ?? []).length === 0 ? (
                <Muted>No answers have needed a human review.</Muted>
              ) : (
                <ul>
                  {data.pending_reviews.slice(0, 3).map((r) => (
                    <li key={r.id}>
                      <Link href="/app/review" className="-mx-2 flex items-center gap-3 rounded-md px-2 py-2 hover:bg-recessed">
                        <span className="min-w-0 flex-1 truncate text-[13.5px] text-fg-primary">{r.question_text}</span>
                        <span className="shrink-0 text-xs text-warning">Pending</span>
                      </Link>
                    </li>
                  ))}
                  {(data.recent_reviews ?? []).slice(0, 3).map((r) => (
                    <li key={r.id} className="flex items-center gap-3 py-2">
                      <span className="min-w-0 flex-1 truncate text-[13.5px] text-fg-secondary">{r.question_text}</span>
                      <span className="shrink-0 text-xs text-fg-muted">
                        {DECISION_LABEL[r.decision] ?? r.decision}
                        {r.reviewed_at ? ` · ${relativeTime(r.reviewed_at)}` : ""}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </Section>

            <Section title="Processing failures" href="/app/library" linkLabel="Library">
              {(data.processing_failures ?? []).length === 0 ? (
                <Muted>Every uploaded document processed successfully.</Muted>
              ) : (
                <ul>
                  {(data.processing_failures ?? []).map((f) => (
                    <li key={f.id}>
                      <Link href={`/app/documents/${f.id}`} className="-mx-2 block rounded-md px-2 py-2 hover:bg-recessed">
                        <span className="flex items-center justify-between gap-3">
                          <span className="truncate text-[13.5px] text-fg-primary">{f.title}</span>
                          <span className="shrink-0 text-xs text-danger">{f.status === "unsupported_scanned" ? "Scanned (no OCR)" : "Failed"}</span>
                        </span>
                        {f.error && <span className="line-clamp-1 text-xs text-fg-muted">{f.error}</span>}
                      </Link>
                    </li>
                  ))}
                </ul>
              )}
            </Section>
          </div>
        </>
      )}
    </div>
  );
}
