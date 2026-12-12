"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import { useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { FileText, Search, Upload } from "lucide-react";
import { apiRequest } from "@/lib/api-client";
import type { DocumentSummary } from "@/types/api";
import { EmptyState, PageHeader, Skeleton } from "@/components/ui/primitives";
import { cn } from "@/lib/utils";
import { relativeTime } from "@/lib/conversations";

const PdfCover = dynamic(() => import("@/components/documents/PdfCover"), { ssr: false });

const COVER_W = 196;

/** Reading shelf: every document you can open, shown by its real first page. Management lives in the Library. */
export default function DocumentsPage() {
  const [q, setQ] = useState("");
  const { data: docs = [], isLoading } = useQuery<DocumentSummary[]>({
    queryKey: ["documents", "shelf"],
    queryFn: () => apiRequest<DocumentSummary[]>("/api/documents"),
  });

  const shown = useMemo(() => {
    const needle = q.trim().toLowerCase();
    return docs
      .filter((d) => d.status === "processed" || d.mime_type === "application/pdf")
      .filter((d) => !needle || d.title.toLowerCase().includes(needle) || d.filename.toLowerCase().includes(needle));
  }, [docs, q]);

  return (
    <div>
      <PageHeader
        title="Documents"
        description="Open any agreement in the reader to see its original pages, search it, and jump to the passages answers cite."
        actions={
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-fg-muted" />
            <label htmlFor="doc-filter" className="sr-only">Filter documents</label>
            <input
              id="doc-filter"
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Filter by title"
              className="h-10 w-full rounded-lg border border-border-hairline bg-surface pl-9 pr-3 text-sm text-fg-primary placeholder:text-fg-muted hover:border-border-strong focus:border-fg-secondary focus:outline-none sm:w-64"
            />
          </div>
        }
      />

      {isLoading ? (
        <div className="grid grid-cols-2 gap-x-6 gap-y-10 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
          {Array.from({ length: 5 }, (_, i) => (
            <div key={i}>
              <Skeleton className="aspect-[1/1.294] w-full" />
              <Skeleton className="mt-3 h-3 w-3/4" />
            </div>
          ))}
        </div>
      ) : docs.length === 0 ? (
        <EmptyState
          icon={FileText}
          title="No documents yet"
          description="Upload an agreement in the Library, then read it here page by page."
          action={
            <Link href="/app/library" className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-ink px-4 text-sm font-medium text-fg-on-ink">
              <Upload className="h-4 w-4" /> Upload in Library
            </Link>
          }
        />
      ) : shown.length === 0 ? (
        <p className="border-y border-border-hairline py-10 text-center text-sm text-fg-muted">No documents match “{q}”.</p>
      ) : (
        <ul className="grid grid-cols-2 gap-x-6 gap-y-10 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
          {shown.map((d) => {
            const isPdf = d.mime_type === "application/pdf" || d.filename.toLowerCase().endsWith(".pdf");
            return (
              <li key={d.id}>
                <Link href={`/app/documents/${d.id}`} className="group block focus-visible:outline-none">
                  <div
                    className={cn(
                      "relative aspect-[1/1.294] w-full overflow-hidden bg-white ring-1 ring-border-hairline transition-[box-shadow,transform] duration-200",
                      "shadow-[0_1px_2px_rgb(0_0_0/0.06)] group-hover:-translate-y-0.5 group-hover:shadow-[0_10px_28px_rgb(0_0_0/0.12)] group-focus-visible:ring-2 group-focus-visible:ring-fg-primary"
                    )}
                  >
                    {isPdf ? (
                      <div className="absolute inset-0 [&_canvas]:!h-auto [&_canvas]:!w-full">
                        <PdfCover documentId={d.id} width={COVER_W} />
                      </div>
                    ) : (
                      <div className="flex h-full flex-col justify-between p-4">
                        <span className="font-mono text-[10px] uppercase tracking-wider text-neutral-400">{d.filename.split(".").pop()}</span>
                        <span className="line-clamp-4 text-[13px] font-medium leading-snug text-neutral-700">{d.title}</span>
                      </div>
                    )}
                  </div>
                  <p className="mt-3 truncate text-[13.5px] font-medium text-fg-primary">{d.title}</p>
                  <p className="mt-0.5 text-[12px] text-fg-muted">
                    {d.page_count} page{d.page_count === 1 ? "" : "s"} · {relativeTime(d.created_at)}
                    {d.is_synthetic ? " · benchmark" : ""}
                  </p>
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
