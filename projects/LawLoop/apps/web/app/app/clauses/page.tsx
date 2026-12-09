"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { ArrowUpRight, Scale, Search } from "lucide-react";
import { apiRequest } from "@/lib/api-client";
import type { ClauseItem, DocumentSummary } from "@/types/api";
import { EmptyState, Input, PageHeader, Select, Skeleton } from "@/components/ui/primitives";
import { cn, formatPercent } from "@/lib/utils";

const CATEGORIES = [
  { id: "", label: "All" },
  { id: "payment", label: "Payment" },
  { id: "termination", label: "Termination" },
  { id: "liability", label: "Liability" },
  { id: "confidentiality", label: "Confidentiality" },
  { id: "indemnification", label: "Indemnification" },
  { id: "intellectual_property", label: "Intellectual property" },
  { id: "dispute_resolution", label: "Dispute resolution" },
  { id: "governing_law", label: "Governing law" },
  { id: "renewal", label: "Renewal" },
  { id: "data_protection", label: "Data protection" },
];

const label = (id: string) => CATEGORIES.find((c) => c.id === id)?.label ?? id.replace(/_/g, " ");

export default function ClauseExplorerPage() {
  const [documentId, setDocumentId] = useState("");
  const [category, setCategory] = useState("");
  const [input, setInput] = useState("");
  const [query, setQuery] = useState("");

  useEffect(() => {
    const t = setTimeout(() => setQuery(input.trim()), 250);
    return () => clearTimeout(t);
  }, [input]);

  const { data: docs = [] } = useQuery<DocumentSummary[]>({
    queryKey: ["documents", "all"],
    queryFn: () => apiRequest<DocumentSummary[]>("/api/documents"),
  });
  const titles = useMemo(() => new Map(docs.map((d) => [d.id, d.title])), [docs]);

  const { data: clauses = [], isLoading } = useQuery<ClauseItem[]>({
    queryKey: ["clauses", documentId, category, query],
    queryFn: () => {
      const p = new URLSearchParams();
      if (documentId) p.set("document_id", documentId);
      if (category) p.set("category", category);
      if (query) p.set("q", query);
      const qs = p.toString();
      return apiRequest<ClauseItem[]>(`/api/clauses${qs ? `?${qs}` : ""}`);
    },
  });

  return (
    <div>
      <PageHeader
        title="Clause Explorer"
        description="Every clause LawLoop found in your agreements, sorted into ten categories by a rule-based classifier that reads headings and wording. Open any clause to see it on the original PDF page."
      />

      <div className="flex flex-wrap gap-1.5" role="group" aria-label="Category">
        {CATEGORIES.map((cat) => (
          <button
            key={cat.id || "all"}
            type="button"
            aria-pressed={category === cat.id}
            onClick={() => setCategory(cat.id)}
            className={cn(
              "h-8 rounded-full border px-3 text-[12.5px] transition-colors",
              category === cat.id
                ? "border-fg-primary bg-fg-primary text-canvas"
                : "border-border-hairline text-fg-secondary hover:border-border-strong hover:text-fg-primary"
            )}
          >
            {cat.label}
          </button>
        ))}
      </div>

      <div className="mt-4 grid grid-cols-1 gap-3 md:grid-cols-[minmax(0,1fr)_320px]">
        <div className="relative">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-fg-muted" />
          <label htmlFor="clause-q" className="sr-only">Search clauses</label>
          <Input id="clause-q" className="pl-9" placeholder="Search clause number, heading or wording" value={input} onChange={(e) => setInput(e.target.value)} />
        </div>
        <Select value={documentId} onChange={(e) => setDocumentId(e.target.value)} aria-label="Filter by document">
          <option value="">All documents</option>
          {docs.map((d) => (
            <option key={d.id} value={d.id}>
              {d.title}
            </option>
          ))}
        </Select>
      </div>

      <div className="mt-8">
        {isLoading ? (
          <div className="space-y-4">
            {Array.from({ length: 4 }, (_, i) => (
              <Skeleton key={i} className="h-16" />
            ))}
          </div>
        ) : clauses.length === 0 ? (
          <EmptyState
            icon={Scale}
            title={docs.length ? "No clauses match" : "No documents yet"}
            description={docs.length ? "Try another category or search term." : "Upload a contract in the Library and its clauses appear here."}
          />
        ) : (
          <>
            <p className="mb-2 text-[12px] text-fg-muted">
              {clauses.length === 300 ? "First 300 clauses" : `${clauses.length} clause${clauses.length === 1 ? "" : "s"}`}
              {category ? ` in ${label(category)}` : ""}
            </p>
            <ul className="divide-y divide-border-hairline border-y border-border-strong">
              {clauses.map((cl) => {
                const numbered = cl.clause_id && cl.clause_id.toUpperCase() !== "UNNUMBERED";
                return (
                  <li key={cl.id}>
                    <Link
                      href={`/app/documents/${cl.document_id}?page=${cl.page_number}&quote=${encodeURIComponent(cl.excerpt.slice(0, 90))}`}
                      className="group grid grid-cols-1 gap-x-6 gap-y-1.5 py-4 transition-colors hover:bg-recessed/50 md:grid-cols-[200px_minmax(0,1fr)_120px] md:px-2"
                    >
                      <div className="min-w-0">
                        <p className="text-[13px] font-medium text-fg-primary">{label(cl.category)}</p>
                        <p className="mt-0.5 truncate font-mono text-[11px] text-fg-muted">
                          {numbered ? `Clause ${cl.clause_id}` : "Unnumbered"} · p. {cl.page_number}
                        </p>
                      </div>
                      <div className="min-w-0">
                        {cl.section_heading && <p className="truncate text-[13px] font-medium text-fg-primary">{cl.section_heading}</p>}
                        <p className="mt-0.5 line-clamp-2 text-[13px] leading-relaxed text-fg-secondary">{cl.excerpt}</p>
                        <p className="mt-1 truncate text-[11.5px] text-fg-muted">{titles.get(cl.document_id) ?? "Document"}</p>
                      </div>
                      <div className="flex items-start justify-between gap-2 md:flex-col md:items-end">
                        <span className="text-[11.5px] text-fg-muted" title={`Matched signals: ${cl.matched_signals.join(", ") || "none"}`}>
                          {formatPercent(cl.confidence)} · {cl.classification_method.replace(/_/g, " ")}
                        </span>
                        <span className="inline-flex items-center gap-1 text-[12px] text-fg-secondary group-hover:text-fg-primary">
                          Open page <ArrowUpRight className="h-3 w-3" />
                        </span>
                      </div>
                    </Link>
                  </li>
                );
              })}
            </ul>
          </>
        )}
      </div>
    </div>
  );
}
