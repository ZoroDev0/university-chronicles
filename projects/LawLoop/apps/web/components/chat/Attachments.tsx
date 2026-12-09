"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { AlertCircle, Check, FileSpreadsheet, FileText, FileType, Library, Loader2, Search, X } from "lucide-react";
import { apiRequest } from "@/lib/api-client";
import { fileKind, type PendingUpload } from "@/lib/uploads";
import { formatBytes, cn } from "@/lib/utils";
import type { Attachment, DocumentSummary } from "@/types/api";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, EmptyState, Skeleton } from "@/components/ui/primitives";

const KIND_LABEL = { pdf: "PDF", docx: "DOCX", txt: "TXT", md: "MD", csv: "CSV", file: "FILE" } as const;

export function FileGlyph({ name, className }: { name: string; className?: string }) {
  const kind = fileKind(name);
  const Icon = kind === "csv" ? FileSpreadsheet : kind === "md" || kind === "txt" ? FileType : FileText;
  return (
    <span
      className={cn(
        "flex h-8 w-8 shrink-0 items-center justify-center rounded-md border border-border-hairline bg-recessed text-fg-secondary",
        className
      )}
    >
      <Icon className="h-4 w-4" />
    </span>
  );
}

/** Pre-send attachment strip entry with upload/processing state. */
export function UploadChip({ upload, onRemove }: { upload: PendingUpload; onRemove: () => void }) {
  const kind = KIND_LABEL[fileKind(upload.name)];
  const status =
    upload.phase === "uploading"
      ? `Uploading ${Math.round(upload.progress * 100)}%`
      : upload.phase === "processing"
        ? "Processing…"
        : upload.phase === "ready"
          ? upload.duplicate
            ? "Already in Library"
            : `${upload.doc?.page_count ?? 0} page${upload.doc?.page_count === 1 ? "" : "s"} · ready`
          : upload.error ?? "Failed";
  return (
    <div
      className={cn(
        "relative flex w-[230px] shrink-0 items-center gap-2.5 overflow-hidden rounded-lg border bg-surface py-2 pl-2 pr-8",
        upload.phase === "error" ? "border-danger/40" : "border-border-hairline"
      )}
      title={upload.error ?? upload.name}
    >
      <FileGlyph name={upload.name} />
      <div className="min-w-0 flex-1">
        <p className="truncate text-[12.5px] font-medium text-fg-primary">{upload.name}</p>
        <p className={cn("flex items-center gap-1 truncate text-[11px]", upload.phase === "error" ? "text-danger" : "text-fg-muted")}>
          {upload.phase === "error" && <AlertCircle className="h-3 w-3 shrink-0" />}
          {(upload.phase === "uploading" || upload.phase === "processing") && <Loader2 className="h-3 w-3 shrink-0 animate-spin" />}
          {upload.phase === "ready" && <Check className="h-3 w-3 shrink-0 text-verified" />}
          <span className="truncate">
            {kind} · {formatBytes(upload.size)} · {status}
          </span>
        </p>
      </div>
      <button
        type="button"
        onClick={onRemove}
        className="absolute right-1.5 top-1.5 inline-flex h-6 w-6 items-center justify-center rounded-md text-fg-muted hover:bg-recessed hover:text-fg-primary"
        aria-label={`Remove ${upload.name}`}
        title="Remove from this message (stays in your Library if already uploaded)"
      >
        <X className="h-3.5 w-3.5" />
      </button>
      {upload.phase === "uploading" && (
        <span className="absolute bottom-0 left-0 h-0.5 bg-cobalt transition-[width] duration-200" style={{ width: `${upload.progress * 100}%` }} />
      )}
      {upload.phase === "processing" && <span className="absolute bottom-0 left-0 h-0.5 w-full animate-pulse bg-cobalt/60" />}
    </div>
  );
}

/** Library document selected (but not yet attached) for a new conversation. */
export function SelectedDocChip({ doc, onRemove }: { doc: Pick<DocumentSummary, "id" | "title" | "filename" | "page_count">; onRemove: () => void }) {
  return (
    <div className="relative flex w-[230px] shrink-0 items-center gap-2.5 rounded-lg border border-border-hairline bg-surface py-2 pl-2 pr-8">
      <FileGlyph name={doc.filename} />
      <div className="min-w-0 flex-1">
        <p className="truncate text-[12.5px] font-medium text-fg-primary">{doc.title}</p>
        <p className="flex items-center gap-1 truncate text-[11px] text-fg-muted">
          <Library className="h-3 w-3" /> From Library · {doc.page_count} page{doc.page_count === 1 ? "" : "s"}
        </p>
      </div>
      <button
        type="button"
        onClick={onRemove}
        className="absolute right-1.5 top-1.5 inline-flex h-6 w-6 items-center justify-center rounded-md text-fg-muted hover:bg-recessed hover:text-fg-primary"
        aria-label={`Remove ${doc.title}`}
      >
        <X className="h-3.5 w-3.5" />
      </button>
    </div>
  );
}

/** Attachment shown inside a sent message; opens the document viewer. */
export function MessageAttachment({ attachment }: { attachment: Attachment }) {
  return (
    <Link
      href={`/app/documents/${attachment.document_id}`}
      className="flex max-w-[260px] items-center gap-2.5 rounded-lg border border-border-hairline bg-surface py-1.5 pl-1.5 pr-3 transition-colors hover:border-border-strong"
    >
      <FileGlyph name={attachment.filename} className="h-7 w-7" />
      <span className="min-w-0">
        <span className="block truncate text-[12px] font-medium text-fg-primary">{attachment.title}</span>
        <span className="block truncate text-[10.5px] text-fg-muted">
          {KIND_LABEL[fileKind(attachment.filename)]} · {formatBytes(attachment.file_size_bytes)}
        </span>
      </span>
    </Link>
  );
}

export function LibraryPicker({
  open,
  onOpenChange,
  excludeIds,
  onConfirm,
  confirmLabel = "Attach",
}: {
  open: boolean;
  onOpenChange: (o: boolean) => void;
  excludeIds: string[];
  onConfirm: (docs: DocumentSummary[]) => void | Promise<void>;
  confirmLabel?: string;
}) {
  const [q, setQ] = useState("");
  const [selected, setSelected] = useState<Record<string, DocumentSummary>>({});
  const { data: docs = [], isLoading } = useQuery<DocumentSummary[]>({
    queryKey: ["documents", "picker"],
    queryFn: () => apiRequest<DocumentSummary[]>("/api/documents?sort=recent"),
    enabled: open,
  });

  const visible = useMemo(() => {
    const needle = q.trim().toLowerCase();
    return docs.filter((d) => !excludeIds.includes(d.id) && (!needle || d.title.toLowerCase().includes(needle) || d.filename.toLowerCase().includes(needle)));
  }, [docs, q, excludeIds]);

  const count = Object.keys(selected).length;
  const close = (o: boolean) => {
    if (!o) {
      setSelected({});
      setQ("");
    }
    onOpenChange(o);
  };

  return (
    <Dialog open={open} onOpenChange={close}>
      <DialogContent
        wide
        title="Attach from your Library"
        description="Only documents you attach are searched in this conversation."
      >
        <div className="border-b border-border-hairline px-4 py-3">
          <label className="flex items-center gap-2.5 rounded-lg border border-border-hairline bg-canvas px-3">
            <Search className="h-4 w-4 text-fg-muted" />
            <input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Filter by title or file name"
              className="h-9 flex-1 bg-transparent text-sm focus:outline-none"
              aria-label="Filter documents"
            />
          </label>
        </div>
        <div className="max-h-[50vh] overflow-y-auto p-2">
          {isLoading && (
            <div className="space-y-3 p-3">
              <Skeleton className="h-9" />
              <Skeleton className="h-9" />
            </div>
          )}
          {!isLoading && visible.length === 0 && (
            <EmptyState
              icon={Library}
              title={docs.length ? "No matching documents" : "Your Library is empty"}
              description={docs.length ? "Try another search." : "Upload a document with the paperclip, or from the Library page."}
            />
          )}
          {visible.map((d) => {
            const usable = d.status === "processed";
            const checked = Boolean(selected[d.id]);
            return (
              <button
                key={d.id}
                type="button"
                disabled={!usable}
                onClick={() =>
                  setSelected((s) => {
                    const next = { ...s };
                    if (next[d.id]) delete next[d.id];
                    else next[d.id] = d;
                    return next;
                  })
                }
                className={cn(
                  "flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-left transition-colors",
                  usable ? "hover:bg-recessed" : "cursor-not-allowed opacity-55",
                  checked && "bg-cobalt-soft"
                )}
                aria-pressed={checked}
              >
                <span
                  className={cn(
                    "flex h-4 w-4 shrink-0 items-center justify-center rounded border",
                    checked ? "border-cobalt bg-cobalt text-fg-on-ink" : "border-border-strong"
                  )}
                >
                  {checked && <Check className="h-3 w-3" />}
                </span>
                <FileGlyph name={d.filename} />
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm font-medium text-fg-primary">{d.title}</span>
                  <span className="block truncate text-xs text-fg-muted">
                    {d.filename} · {d.page_count} page{d.page_count === 1 ? "" : "s"}{usable ? "" : ` · ${d.status.replace(/_/g, " ")}`}
                  </span>
                </span>
              </button>
            );
          })}
        </div>
        <div className="flex items-center justify-between gap-3 border-t border-border-hairline px-4 py-3">
          <span className="text-xs text-fg-muted">{count ? `${count} selected` : "Select one or more documents"}</span>
          <div className="flex gap-2">
            <Button variant="ghost" size="sm" onClick={() => close(false)}>
              Cancel
            </Button>
            <Button
              size="sm"
              disabled={!count}
              onClick={async () => {
                await onConfirm(Object.values(selected));
                close(false);
              }}
            >
              {confirmLabel}
              {count ? ` ${count}` : ""}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
