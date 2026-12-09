"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  Download,
  ExternalLink,
  FileUp,
  History,
  Library as LibraryIcon,
  MessageSquarePlus,
  MoreHorizontal,
  Pencil,
  RefreshCw,
  Search,
  Trash2,
  Upload,
} from "lucide-react";
import { apiRequest, errorMessage } from "@/lib/api-client";
import { ACCEPT_ATTR, fileKind, useUploads } from "@/lib/uploads";
import { useAuth } from "@/hooks/use-auth";
import type { DocumentDetail, DocumentSummary } from "@/types/api";
import { FileGlyph, UploadChip } from "@/components/chat/Attachments";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
  EmptyState,
  InlineAlert,
  Input,
  PageHeader,
  Select,
  Skeleton,
} from "@/components/ui/primitives";
import { cn, formatBytes, formatDateTime } from "@/lib/utils";

const STATUS_STYLE: Record<string, string> = {
  processed: "text-verified",
  failed: "text-danger",
  unsupported_scanned: "text-warning",
};

function statusLabel(s: string) {
  if (s === "processed") return "Ready";
  if (s === "unsupported_scanned") return "Scanned (no text layer)";
  return s.replace(/_/g, " ").replace(/^\w/, (c) => c.toUpperCase());
}

export default function LibraryPage() {
  const qc = useQueryClient();
  const { user } = useAuth();
  const uploads = useUploads();
  const fileRef = useRef<HTMLInputElement>(null);

  // "Upload document" quick action: /app/library?upload=1 opens the file picker once.
  useEffect(() => {
    const url = new URL(window.location.href);
    if (url.searchParams.get("upload") !== "1") return;
    url.searchParams.delete("upload");
    window.history.replaceState(null, "", url.pathname + url.search);
    fileRef.current?.click();
  }, []);
  const [q, setQ] = useState("");
  const [searchContent, setSearchContent] = useState(true);
  const [type, setType] = useState("");
  const [status, setStatus] = useState("");
  const [dateFrom, setDateFrom] = useState("");
  const [sort, setSort] = useState("recent");
  const [dragging, setDragging] = useState(false);
  const [detailId, setDetailId] = useState<string | null>(null);
  const [renameDoc, setRenameDoc] = useState<DocumentSummary | null>(null);
  const [deleteDoc, setDeleteDoc] = useState<DocumentSummary | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  const params = useMemo(() => {
    const p = new URLSearchParams({ sort });
    if (q.trim()) {
      p.set("q", q.trim());
      if (searchContent) p.set("content", "true");
    }
    if (type) p.set("type", type);
    if (status) p.set("status", status);
    if (dateFrom) p.set("date_from", new Date(dateFrom).toISOString());
    return p.toString();
  }, [q, searchContent, type, status, dateFrom, sort]);

  const { data: docs = [], isLoading, error } = useQuery<DocumentSummary[]>({
    queryKey: ["documents", "library", params],
    queryFn: () => apiRequest<DocumentSummary[]>(`/api/documents?${params}`),
    placeholderData: (prev) => prev,
  });

  const invalidate = () => qc.invalidateQueries({ queryKey: ["documents"] });

  const reprocess = useMutation({
    mutationFn: (id: string) => apiRequest<DocumentDetail>(`/api/documents/${id}/reprocess`, { method: "POST" }),
    onSuccess: invalidate,
    onError: (e) => setActionError(errorMessage(e)),
  });

  const filtersActive = Boolean(q || type || status || dateFrom);

  return (
    <div
      onDragOver={(e) => {
        if (e.dataTransfer.types.includes("Files")) {
          e.preventDefault();
          setDragging(true);
        }
      }}
      onDragLeave={(e) => {
        if (e.currentTarget === e.target) setDragging(false);
      }}
      onDrop={(e) => {
        e.preventDefault();
        setDragging(false);
        if (e.dataTransfer.files?.length) uploads.add(e.dataTransfer.files);
      }}
    >
      <PageHeader
        eyebrow="Personal workspace"
        title="Library"
        description="Every document you upload lives here. Nothing in your Library is searched by a conversation until you attach it (or turn on Library search for that conversation)."
        actions={
          <>
            <input
              ref={fileRef}
              type="file"
              multiple
              accept={ACCEPT_ATTR}
              className="hidden"
              onChange={(e) => {
                if (e.target.files?.length) uploads.add(e.target.files);
                e.target.value = "";
              }}
            />
            <Button onClick={() => fileRef.current?.click()}>
              <Upload className="h-4 w-4" /> Upload documents
            </Button>
          </>
        }
      />

      {/* Drop zone + active uploads */}
      <div
        className={cn(
          "mb-6 rounded-xl border border-dashed px-5 py-5 transition-colors",
          dragging ? "border-cobalt bg-cobalt-soft" : "border-border-strong bg-surface/40"
        )}
      >
        <div className="flex flex-col items-start gap-3 sm:flex-row sm:items-center">
          <FileUp className="h-5 w-5 text-fg-muted" />
          <p className="flex-1 text-sm text-fg-secondary">
            Drag files here, or{" "}
            <button type="button" onClick={() => fileRef.current?.click()} className="font-medium text-fg-primary underline underline-offset-2">
              browse
            </button>
            . PDF, DOCX, TXT, Markdown and CSV up to 25 MB. Scanned PDFs without a text layer are not supported (no OCR).
          </p>
        </div>
        {uploads.uploads.length > 0 && (
          <div className="mt-4 flex flex-wrap gap-2">
            {uploads.uploads.map((u) => (
              <UploadChip key={u.localId} upload={u} onRemove={() => uploads.remove(u.localId)} />
            ))}
          </div>
        )}
      </div>

      {/* Filters */}
      <div className="mb-4 flex flex-col gap-2 lg:flex-row lg:items-center">
        <label className="relative flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-fg-muted" />
          <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search by name or content…" className="pl-9" aria-label="Search documents" />
        </label>
        <div className="flex flex-wrap gap-2">
          <label className="inline-flex h-10 items-center gap-2 rounded-lg border border-border-hairline bg-surface px-3 text-xs text-fg-secondary">
            <input type="checkbox" checked={searchContent} onChange={(e) => setSearchContent(e.target.checked)} className="accent-[var(--cobalt)]" />
            Search inside documents
          </label>
          <Select value={type} onChange={(e) => setType(e.target.value)} aria-label="File type">
            <option value="">All types</option>
            <option value="pdf">PDF</option>
            <option value="docx">Word</option>
            <option value="txt">Text</option>
            <option value="md">Markdown</option>
            <option value="csv">CSV</option>
          </Select>
          <Select value={status} onChange={(e) => setStatus(e.target.value)} aria-label="Processing status">
            <option value="">Any status</option>
            <option value="processed">Ready</option>
            <option value="failed,unsupported_scanned">Failed</option>
            <option value="uploaded,extracting,chunking,classifying,embedding">Processing</option>
          </Select>
          <Input type="date" value={dateFrom} onChange={(e) => setDateFrom(e.target.value)} className="w-auto" aria-label="Uploaded since" />
          <Select value={sort} onChange={(e) => setSort(e.target.value)} aria-label="Sort">
            <option value="recent">Newest first</option>
            <option value="oldest">Oldest first</option>
            <option value="title">Title A–Z</option>
            <option value="size">Largest first</option>
          </Select>
        </div>
      </div>

      {actionError && (
        <InlineAlert className="mb-4">
          {actionError}{" "}
          <button className="underline" onClick={() => setActionError(null)}>
            Dismiss
          </button>
        </InlineAlert>
      )}
      {error && <InlineAlert className="mb-4">{errorMessage(error)}</InlineAlert>}

      {/* List */}
      <div className="overflow-hidden border-y border-border-strong">
        <div className="hidden grid-cols-[minmax(0,1fr)_120px_110px_150px_44px] gap-4 border-b border-border-hairline px-5 py-2.5 text-[11px] font-medium uppercase tracking-[0.06em] text-fg-muted md:grid">
          <span>Document</span>
          <span>Status</span>
          <span>Size</span>
          <span>Uploaded</span>
          <span />
        </div>
        {isLoading && (
          <div className="space-y-3 p-5">
            <Skeleton className="h-10" />
            <Skeleton className="h-10" />
            <Skeleton className="h-10" />
          </div>
        )}
        {!isLoading && docs.length === 0 && (
          <EmptyState
            icon={LibraryIcon}
            title={filtersActive ? "No documents match these filters" : "Your Library is empty"}
            description={filtersActive ? "Clear a filter or try a different search." : "Upload an agreement to start asking evidence-backed questions about it."}
            action={
              !filtersActive && (
                <Button onClick={() => fileRef.current?.click()}>
                  <Upload className="h-4 w-4" /> Upload your first document
                </Button>
              )
            }
          />
        )}
        <ul className="divide-y divide-border-hairline">
          {docs.map((d) => {
            const mine = d.is_synthetic ? user?.role === "admin" : true;
            return (
              <li key={d.id} className="grid grid-cols-[minmax(0,1fr)_44px] items-center gap-4 px-5 py-3 md:grid-cols-[minmax(0,1fr)_120px_110px_150px_44px]">
                <button type="button" onClick={() => setDetailId(d.id)} className="flex min-w-0 items-center gap-3 text-left">
                  <FileGlyph name={d.filename} />
                  <span className="min-w-0">
                    <span className="block truncate text-sm font-medium text-fg-primary">{d.title}</span>
                    <span className="block truncate text-xs text-fg-muted">
                      {d.filename} · {d.page_count} page{d.page_count === 1 ? "" : "s"}{d.is_synthetic ? " · shared benchmark" : ""}
                      <span className={cn("md:hidden", STATUS_STYLE[d.status] ?? "text-fg-muted")}> · {statusLabel(d.status)}</span>
                    </span>
                  </span>
                </button>
                <span className={cn("hidden text-xs font-medium md:block", STATUS_STYLE[d.status] ?? "text-fg-secondary")}>{statusLabel(d.status)}</span>
                <span className="hidden font-mono text-xs text-fg-secondary md:block">{formatBytes(d.file_size_bytes)}</span>
                <span className="hidden text-xs text-fg-secondary md:block">{formatDateTime(d.created_at)}</span>
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <button
                      type="button"
                      className="inline-flex h-8 w-8 items-center justify-center rounded-md text-fg-muted hover:bg-recessed hover:text-fg-primary"
                      aria-label={`Actions for ${d.title}`}
                    >
                      <MoreHorizontal className="h-4 w-4" />
                    </button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent>
                    <Link href={`/app/documents/${d.id}`}>
                      <DropdownMenuItem icon={ExternalLink}>Open viewer</DropdownMenuItem>
                    </Link>
                    {d.status === "processed" && (
                      <Link href={`/app/chat?attach=${d.id}`}>
                        <DropdownMenuItem icon={MessageSquarePlus}>Ask in a new conversation</DropdownMenuItem>
                      </Link>
                    )}
                    <a href={`/api/documents/${d.id}/file?download=1`} download={d.filename}>
                      <DropdownMenuItem icon={Download}>Download original</DropdownMenuItem>
                    </a>
                    <DropdownMenuItem icon={History} onSelect={() => setDetailId(d.id)}>
                      Details & history
                    </DropdownMenuItem>
                    {mine && (
                      <>
                        <DropdownMenuSeparator />
                        <DropdownMenuItem icon={Pencil} onSelect={() => setRenameDoc(d)}>
                          Rename
                        </DropdownMenuItem>
                        <DropdownMenuItem icon={RefreshCw} onSelect={() => reprocess.mutate(d.id)}>
                          Reprocess
                        </DropdownMenuItem>
                        <DropdownMenuItem icon={Trash2} destructive onSelect={() => setDeleteDoc(d)}>
                          Delete
                        </DropdownMenuItem>
                      </>
                    )}
                  </DropdownMenuContent>
                </DropdownMenu>
              </li>
            );
          })}
        </ul>
      </div>

      <DocumentDetailDialog id={detailId} onClose={() => setDetailId(null)} />
      <RenameDialog doc={renameDoc} onClose={() => setRenameDoc(null)} onDone={invalidate} />
      <DeleteDialog doc={deleteDoc} onClose={() => setDeleteDoc(null)} onDone={invalidate} />
    </div>
  );
}

function DocumentDetailDialog({ id, onClose }: { id: string | null; onClose: () => void }) {
  const { data: doc, isLoading } = useQuery<DocumentDetail>({
    queryKey: ["document", id],
    queryFn: () => apiRequest<DocumentDetail>(`/api/documents/${id}`),
    enabled: Boolean(id),
  });
  const meta = (doc?.doc_metadata ?? {}) as Record<string, unknown>;
  return (
    <Dialog open={Boolean(id)} onOpenChange={(o) => !o && onClose()}>
      <DialogContent wide title={doc?.title ?? "Document details"} description={doc?.filename}>
        {isLoading || !doc ? (
          <div className="space-y-3 p-5">
            <Skeleton className="h-6" />
            <Skeleton className="h-24" />
          </div>
        ) : (
          <div className="space-y-6 p-5">
            <dl className="grid grid-cols-2 gap-x-6 gap-y-3 text-sm sm:grid-cols-3">
              {[
                ["Status", statusLabel(doc.status)],
                ["Type", fileKind(doc.filename).toUpperCase()],
                ["Size", formatBytes(doc.file_size_bytes)],
                [String(meta.page_model ?? "") === "virtual" ? "Sections" : "Pages", String(doc.page_count)],
                ["Indexed clauses", String(doc.clause_count)],
                ["Chunks", String(doc.chunk_count)],
                ["Embeddings", doc.embedding_count ? String(doc.embedding_count) : "None (lexical search)"],
                ["Uploaded", formatDateTime(doc.created_at)],
                ["Author", String(meta.author || "—")],
              ].map(([k, v]) => (
                <div key={k}>
                  <dt className="text-[11px] uppercase tracking-[0.06em] text-fg-muted">{k}</dt>
                  <dd className="mt-0.5 text-fg-primary">{v}</dd>
                </div>
              ))}
            </dl>
            {doc.processing_error && <InlineAlert tone="warning">{doc.processing_error}</InlineAlert>}
            <div>
              <h4 className="mb-3 text-[11px] font-medium uppercase tracking-[0.06em] text-fg-muted">Processing history</h4>
              <ol className="relative space-y-3 border-l border-border-hairline pl-5">
                {doc.processing_history.map((h, i) => (
                  <li key={i} className="relative">
                    <span
                      className={cn(
                        "absolute -left-[25px] top-1.5 h-2 w-2 rounded-full",
                        h.status.startsWith("fail") ? "bg-danger" : h.status === "warning" || h.status === "skipped" ? "bg-warning" : "bg-verified"
                      )}
                    />
                    <p className="text-sm text-fg-primary">
                      {h.stage.replace(/_/g, " ")} <span className="text-fg-muted">· {h.status.replace(/_/g, " ")}</span>
                    </p>
                    {h.detail && <p className="text-xs leading-relaxed text-fg-secondary">{h.detail}</p>}
                    <p className="font-mono text-[10.5px] text-fg-muted">{formatDateTime(h.timestamp)}</p>
                  </li>
                ))}
              </ol>
            </div>
            <div className="flex flex-wrap gap-2">
              <Button asChild size="sm">
                <Link href={`/app/documents/${doc.id}`}>
                  <ExternalLink className="h-3.5 w-3.5" /> Open viewer
                </Link>
              </Button>
              <Button asChild size="sm" variant="outline">
                <a href={`/api/documents/${doc.id}/file`} download={doc.filename}>
                  <Download className="h-3.5 w-3.5" /> Download
                </a>
              </Button>
            </div>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}

function RenameDialog({ doc, onClose, onDone }: { doc: DocumentSummary | null; onClose: () => void; onDone: () => void }) {
  const [title, setTitle] = useState("");
  const [err, setErr] = useState<string | null>(null);
  const m = useMutation({
    mutationFn: () => apiRequest(`/api/documents/${doc!.id}`, { method: "PATCH", body: JSON.stringify({ title: title.trim() }) }),
    onSuccess: () => {
      onDone();
      onClose();
    },
    onError: (e) => setErr(errorMessage(e)),
  });
  return (
    <Dialog
      open={Boolean(doc)}
      onOpenChange={(o) => {
        if (o && doc) setTitle(doc.title);
        if (!o) onClose();
      }}
    >
      <DialogContent title="Rename document">
        <form
          className="space-y-4 p-5"
          onSubmit={(e) => {
            e.preventDefault();
            setErr(null);
            if (title.trim()) m.mutate();
          }}
        >
          <Input autoFocus defaultValue={doc?.title} onChange={(e) => setTitle(e.target.value)} maxLength={255} aria-label="Document title" />
          {err && <InlineAlert>{err}</InlineAlert>}
          <div className="flex justify-end gap-2">
            <Button variant="ghost" size="sm" onClick={onClose}>
              Cancel
            </Button>
            <Button type="submit" size="sm" disabled={m.isPending}>
              Save
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}

function DeleteDialog({ doc, onClose, onDone }: { doc: DocumentSummary | null; onClose: () => void; onDone: () => void }) {
  const [err, setErr] = useState<string | null>(null);
  const m = useMutation({
    mutationFn: () => apiRequest(`/api/documents/${doc!.id}`, { method: "DELETE" }),
    onSuccess: () => {
      onDone();
      onClose();
    },
    onError: (e) => setErr(errorMessage(e)),
  });
  return (
    <Dialog open={Boolean(doc)} onOpenChange={(o) => !o && onClose()}>
      <DialogContent
        title="Delete this document?"
        description={
          <>
            <span className="font-medium text-fg-primary">{doc?.title}</span> will be removed from your Library and from every conversation it is
            attached to. Past answers keep their audit record.
          </>
        }
      >
        <div className="space-y-4 p-5">
          {err && <InlineAlert>{err}</InlineAlert>}
          <div className="flex justify-end gap-2">
            <Button variant="ghost" size="sm" onClick={onClose}>
              Cancel
            </Button>
            <Button variant="danger" size="sm" disabled={m.isPending} onClick={() => m.mutate()}>
              Delete document
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
