"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import { useParams, useSearchParams } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { ArrowLeft, Download, Loader2, MessageSquareQuote, PanelRight, X } from "lucide-react";
import { apiRequest } from "@/lib/api-client";
import type { ClauseItem, DocumentDetail, DocumentPage, QAResponse } from "@/types/api";
import { ValidationStatusBadge } from "@/components/ui/badge";
import { cn, formatBytes, formatDateTime } from "@/lib/utils";

// PDF.js touches browser-only APIs (canvas, workers): load the viewer on the client only.
const PdfViewer = dynamic(() => import("@/components/documents/PdfViewer"), {
  ssr: false,
  loading: () => (
    <div className="flex flex-1 items-center justify-center gap-2 text-[13px] text-fg-muted">
      <Loader2 className="h-4 w-4 animate-spin" /> Loading viewer…
    </div>
  ),
});

type Tab = "clauses" | "evidence" | "text" | "processing";

export default function DocumentViewerPage() {
  const params = useParams<{ id: string }>();
  const searchParams = useSearchParams();
  const docId = params.id;
  const initialPage = Math.max(1, Number(searchParams.get("page") || "1") || 1);
  const initialQuote = searchParams.get("quote") || "";

  const [goTo, setGoTo] = useState<{ page: number; nonce: number } | null>({ page: initialPage, nonce: 0 });
  const [quote, setQuote] = useState(initialQuote);
  const [page, setPage] = useState(initialPage);
  const [asideOpen, setAsideOpen] = useState(false);
  const [tab, setTab] = useState<Tab>("clauses");

  const jump = useCallback((p: number, q?: string) => {
    setGoTo((g) => ({ page: p, nonce: (g?.nonce ?? 0) + 1 }));
    if (q !== undefined) setQuote(q);
  }, []);

  const { data: doc, error: docError, isLoading } = useQuery<DocumentDetail>({
    queryKey: ["document", docId],
    queryFn: () => apiRequest<DocumentDetail>(`/api/documents/${docId}`),
    retry: false,
  });
  const isPdf = Boolean(doc && (doc.mime_type === "application/pdf" || doc.filename.toLowerCase().endsWith(".pdf")));

  const { data: pages = [] } = useQuery<DocumentPage[]>({
    queryKey: ["document-pages", docId],
    queryFn: () => apiRequest<DocumentPage[]>(`/api/documents/${docId}/pages`),
    enabled: Boolean(doc),
  });
  const { data: clauses = [] } = useQuery<ClauseItem[]>({
    queryKey: ["clauses", docId],
    queryFn: () => apiRequest<ClauseItem[]>(`/api/clauses?document_id=${docId}`),
    enabled: Boolean(doc),
  });
  const { data: qaHistory = [] } = useQuery<QAResponse[]>({
    queryKey: ["assistant-history", docId],
    queryFn: () => apiRequest<QAResponse[]>(`/api/assistant/history?document_id=${docId}&limit=20`),
    enabled: Boolean(doc),
  });

  if (isLoading) {
    return (
      <div className="flex flex-1 items-center justify-center gap-2 text-[13px] text-fg-muted">
        <Loader2 className="h-4 w-4 animate-spin" /> Loading document…
      </div>
    );
  }
  if (docError || !doc) {
    return (
      <div className="flex flex-1 items-center justify-center p-6">
        <div className="max-w-sm text-center">
          <h2 className="font-display text-2xl font-medium tracking-[-0.03em] text-fg-primary">Document not found</h2>
          <p className="mt-2 text-sm text-fg-secondary">It may have been deleted, or it belongs to another account.</p>
          <Link href="/app/library" className="mt-5 inline-flex h-9 items-center rounded-lg bg-ink px-4 text-sm font-medium text-fg-on-ink">
            Back to Library
          </Link>
        </div>
      </div>
    );
  }

  const aside = (
    <DetailsPanel
      open={asideOpen}
      onClose={() => setAsideOpen(false)}
      tab={tab}
      onTab={setTab}
      page={page}
      doc={doc}
      pages={pages}
      clauses={clauses}
      qaHistory={qaHistory}
      onJump={(p, q) => {
        jump(p, q);
        if (window.matchMedia("(max-width: 1279px)").matches) setAsideOpen(false);
      }}
    />
  );

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      {/* Document header */}
      <div className="flex shrink-0 flex-wrap items-center gap-x-4 gap-y-2 border-b border-border-hairline px-3 py-2.5 md:px-5">
        <Link href="/app/library" className="inline-flex h-9 w-9 items-center justify-center rounded-lg text-fg-secondary hover:bg-recessed hover:text-fg-primary" aria-label="Back to Library">
          <ArrowLeft className="h-[18px] w-[18px]" />
        </Link>
        <div className="min-w-0 flex-1">
          <h1 className="truncate text-[15px] font-medium tracking-[-0.01em] text-fg-primary">{doc.title}</h1>
          <p className="truncate text-[12px] text-fg-muted">
            {doc.filename} · {doc.page_count} page{doc.page_count === 1 ? "" : "s"} · {formatBytes(doc.file_size_bytes)} · {doc.clause_count} clause
            {doc.clause_count === 1 ? "" : "s"}
            {doc.status !== "processed" && <span className="text-danger"> · {doc.status.replace(/_/g, " ")}</span>}
          </p>
        </div>
        <div className="flex items-center gap-1.5">
          {(
            <a href={`/api/documents/${doc.id}/file?download=1`} aria-label="Download original" className={cn(isPdf && "sm:hidden", "inline-flex h-9 items-center gap-1.5 rounded-lg border border-border-hairline px-3 text-[13px] text-fg-secondary hover:border-border-strong hover:text-fg-primary")}>
              <Download className="h-3.5 w-3.5" /> <span className="hidden sm:inline">Original</span>
            </a>
          )}
          <button
            type="button"
            onClick={() => setAsideOpen((o) => !o)}
            className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-border-hairline px-3 text-[13px] text-fg-secondary hover:border-border-strong hover:text-fg-primary xl:hidden"
            aria-expanded={asideOpen}
            aria-label="Document details"
          >
            <PanelRight className="h-3.5 w-3.5" /> <span className="hidden sm:inline">Details</span>
          </button>
          <Link href={`/app/chat?attach=${doc.id}`} className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-ink px-3 text-[13px] font-medium text-fg-on-ink hover:bg-ink-elevated">
            <MessageSquareQuote className="h-3.5 w-3.5" /> <span className="hidden sm:inline">Ask about this document</span>
            <span className="sm:hidden">Ask</span>
          </Link>
        </div>
      </div>

      {isPdf ? (
        <PdfViewer documentId={doc.id} title={doc.title} isScanned={doc.is_scanned} goToRequest={goTo} highlightQuote={quote} onPageChange={setPage} aside={aside} />
      ) : (
        <div className="relative flex min-h-0 flex-1">
          <ExtractedReader doc={doc} pages={pages} goTo={goTo} onPage={setPage} />
          {aside}
        </div>
      )}
    </div>
  );
}

/* ---------------------------------------------------------------- details */

function DetailsPanel({
  open,
  onClose,
  tab,
  onTab,
  page,
  doc,
  pages,
  clauses,
  qaHistory,
  onJump,
}: {
  open: boolean;
  onClose: () => void;
  tab: Tab;
  onTab: (t: Tab) => void;
  page: number;
  doc: DocumentDetail;
  pages: DocumentPage[];
  clauses: ClauseItem[];
  qaHistory: QAResponse[];
  onJump: (page: number, quote?: string) => void;
}) {
  const pageClauses = useMemo(() => clauses.filter((c) => c.page_number === page), [clauses, page]);
  const pageText = pages.find((p) => p.page_number === page);
  const tabs: { key: Tab; label: string }[] = [
    { key: "clauses", label: "Clauses" },
    { key: "evidence", label: "Evidence" },
    { key: "text", label: "Text" },
    { key: "processing", label: "Processing" },
  ];

  return (
    <aside
      className={cn(
        "absolute inset-y-0 right-0 z-20 w-[min(360px,92vw)] flex-col border-l border-border-hairline bg-canvas shadow-[var(--shadow-float)]",
        "xl:static xl:flex xl:w-[340px] xl:shadow-none",
        open ? "flex" : "hidden"
      )}
      aria-label="Document details"
    >
      <div className="flex h-12 shrink-0 items-center gap-0.5 border-b border-border-hairline px-2" role="tablist">
        {tabs.map((t) => (
          <button
            key={t.key}
            type="button"
            role="tab"
            aria-selected={tab === t.key}
            onClick={() => onTab(t.key)}
            className={cn("h-8 rounded-md px-2.5 text-[12.5px] transition-colors", tab === t.key ? "bg-recessed text-fg-primary" : "text-fg-muted hover:text-fg-primary")}
          >
            {t.label}
          </button>
        ))}
        <button type="button" onClick={onClose} className="ml-auto inline-flex h-8 w-8 items-center justify-center rounded-md text-fg-muted hover:bg-recessed xl:hidden" aria-label="Close details">
          <X className="h-4 w-4" />
        </button>
      </div>

      <div className="min-h-0 flex-1 overflow-y-auto px-4 py-4">
        {tab === "clauses" && (
          <>
            <SectionLabel>On page {page}</SectionLabel>
            {pageClauses.length === 0 ? (
              <p className="mb-6 text-[12.5px] text-fg-muted">No classified clauses start on this page.</p>
            ) : (
              <ClauseList items={pageClauses} onJump={onJump} />
            )}
            <SectionLabel>All clauses · {clauses.length}</SectionLabel>
            {clauses.length === 0 ? (
              <p className="text-[12.5px] text-fg-muted">No clauses were classified in this document.</p>
            ) : (
              <ClauseList items={clauses} onJump={onJump} compact />
            )}
          </>
        )}

        {tab === "evidence" &&
          (qaHistory.length === 0 ? (
            <p className="text-[12.5px] leading-relaxed text-fg-muted">
              No answers cite this document yet.{" "}
              <Link href={`/app/chat?attach=${doc.id}`} className="text-fg-primary underline underline-offset-2">
                Ask a question
              </Link>
              .
            </p>
          ) : (
            <ul className="divide-y divide-border-hairline">
              {qaHistory.map((qa) => (
                <li key={qa.ai_response_id} className="py-3 first:pt-0">
                  <div className="flex items-start justify-between gap-2">
                    <p className="text-[13px] font-medium leading-snug text-fg-primary">{qa.question_text}</p>
                    <ValidationStatusBadge status={qa.validation?.validation_status} />
                  </div>
                  <div className="mt-2 space-y-1">
                    {qa.citations.map((c) => {
                      const p = c.actual_page_found || c.page_number;
                      return (
                        <button
                          key={c.id}
                          type="button"
                          disabled={!p}
                          onClick={() => p && onJump(p, c.quote)}
                          className="block w-full rounded-md px-2 py-1.5 text-left transition-colors hover:bg-recessed disabled:opacity-60"
                        >
                          <span className="font-mono text-[10.5px] text-fg-muted">Page {p ?? "?"}</span>
                          <span className="mt-0.5 line-clamp-2 block text-[12px] italic leading-snug text-fg-secondary">“{c.quote}”</span>
                        </button>
                      );
                    })}
                  </div>
                </li>
              ))}
            </ul>
          ))}

        {tab === "text" && (
          <>
            <p className="mb-3 text-[11.5px] leading-relaxed text-fg-muted">
              Text extracted from page {page} by PyMuPDF. This is what search and the assistant read; the viewer shows the original page.
            </p>
            {pageText?.extracted_text ? (
              <p className="whitespace-pre-wrap text-[12.5px] leading-relaxed text-fg-secondary">{pageText.extracted_text}</p>
            ) : (
              <p className="text-[12.5px] text-fg-muted">No text was extracted from this page.</p>
            )}
          </>
        )}

        {tab === "processing" && (
          <ol className="space-y-4">
            {doc.processing_history.map((ev, i) => (
              <li key={`${ev.stage}-${i}`} className="border-l-2 border-border-hairline pl-3">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[12.5px] font-medium text-fg-primary">{ev.stage.replace(/_/g, " ")}</span>
                  <span className={cn("text-[11px]", ev.status === "failed" ? "text-danger" : ev.status === "completed" ? "text-verified" : "text-fg-muted")}>
                    {ev.status}
                  </span>
                </div>
                <p className="mt-0.5 text-[12px] leading-snug text-fg-secondary">{ev.detail}</p>
                <p className="mt-0.5 font-mono text-[10.5px] text-fg-muted">{formatDateTime(ev.timestamp)}</p>
              </li>
            ))}
          </ol>
        )}
      </div>
    </aside>
  );
}

function SectionLabel({ children }: { children: React.ReactNode }) {
  return <h3 className="mb-2 text-[11px] font-medium uppercase tracking-[0.08em] text-fg-muted">{children}</h3>;
}

function ClauseList({ items, onJump, compact }: { items: ClauseItem[]; onJump: (page: number) => void; compact?: boolean }) {
  return (
    <ul className="mb-6 space-y-px">
      {items.map((c) => (
        <li key={c.id}>
          <button type="button" onClick={() => onJump(c.page_number)} className="block w-full rounded-md px-2 py-2 text-left transition-colors hover:bg-recessed">
            <span className="flex items-baseline justify-between gap-2">
              <span className="truncate text-[12.5px] font-medium capitalize text-fg-primary">
                {c.section_heading || c.category.replace(/_/g, " ")}
              </span>
              <span className="shrink-0 font-mono text-[10.5px] text-fg-muted">p. {c.page_number}</span>
            </span>
            <span className="block text-[11px] capitalize text-fg-muted">
              {c.category.replace(/_/g, " ")}
              {c.clause_id && c.clause_id.toUpperCase() !== "UNNUMBERED" ? ` · ${c.clause_id}` : ""}
            </span>
            {!compact && <span className="mt-1 line-clamp-3 block text-[12px] leading-snug text-fg-secondary">{c.excerpt}</span>}
          </button>
        </li>
      ))}
    </ul>
  );
}

/* --------------------------------------------- non-PDF (DOCX, TXT, MD, CSV) */

function ExtractedReader({
  doc,
  pages,
  goTo,
  onPage,
}: {
  doc: DocumentDetail;
  pages: DocumentPage[];
  goTo: { page: number; nonce: number } | null;
  onPage: (p: number) => void;
}) {
  const kind = doc.filename.split(".").pop()?.toUpperCase() ?? "file";
  const rootRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!goTo || !pages.length) return;
    rootRef.current?.querySelector(`[data-section="${goTo.page}"]`)?.scrollIntoView({ block: "start" });
  }, [goTo, pages.length]);
  return (
    <div ref={rootRef} className="min-w-0 flex-1 overflow-y-auto bg-recessed/40">
      <div className="mx-auto max-w-[760px] px-4 py-6 md:px-8">
        <p className="mb-6 text-[12.5px] leading-relaxed text-fg-muted">
          {kind} files have no fixed pages, so this is the extracted text, split into the sections LawLoop uses for citations. Download the
          original to see its formatting.
        </p>
        {pages.map((p) => (
          <section
            key={p.id}
            data-section={p.page_number}
            onMouseEnter={() => onPage(p.page_number)}
            className="mb-8 border-t border-border-hairline pt-4"
          >
            <h2 className="mb-2 font-mono text-[11px] text-fg-muted">Section {p.page_number}</h2>
            <p className="whitespace-pre-wrap text-[14px] leading-7 text-fg-primary">{p.extracted_text}</p>
          </section>
        ))}
      </div>
    </div>
  );
}
