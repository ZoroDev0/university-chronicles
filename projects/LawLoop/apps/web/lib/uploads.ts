"use client";

import { useCallback, useRef, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { errorMessage, uploadWithProgress } from "@/lib/api-client";
import type { DocumentDetail } from "@/types/api";

/** Mirrors the backend allow-list. The server re-validates every file by its bytes. */
export const SUPPORTED_EXTENSIONS = [".pdf", ".docx", ".txt", ".md", ".markdown", ".csv"];
export const ACCEPT_ATTR = SUPPORTED_EXTENSIONS.join(",");
export const MAX_UPLOAD_BYTES = 25 * 1024 * 1024;

export type UploadPhase = "uploading" | "processing" | "ready" | "error";

export interface PendingUpload {
  localId: string;
  name: string;
  size: number;
  progress: number;
  phase: UploadPhase;
  doc?: DocumentDetail;
  error?: string;
  duplicate?: boolean;
}

export function extensionOf(name: string): string {
  const i = name.lastIndexOf(".");
  return i >= 0 ? name.slice(i).toLowerCase() : "";
}

export function fileKind(nameOrMime: string): "pdf" | "docx" | "txt" | "md" | "csv" | "file" {
  const v = nameOrMime.toLowerCase();
  if (v.endsWith(".pdf") || v.includes("pdf")) return "pdf";
  if (v.endsWith(".docx") || v.includes("wordprocessingml")) return "docx";
  if (v.endsWith(".csv") || v.includes("text/csv")) return "csv";
  if (v.endsWith(".md") || v.endsWith(".markdown") || v.includes("markdown")) return "md";
  if (v.endsWith(".txt") || v.includes("text/plain")) return "txt";
  return "file";
}

export function precheck(file: File): string | null {
  if (!SUPPORTED_EXTENSIONS.includes(extensionOf(file.name))) {
    return `${extensionOf(file.name) || "This file type"} isn't supported. Use PDF, DOCX, TXT, Markdown or CSV.`;
  }
  if (file.size === 0) return "This file is empty.";
  if (file.size > MAX_UPLOAD_BYTES) return "This file is larger than the 25 MB limit.";
  return null;
}

export function useUploads() {
  const qc = useQueryClient();
  const [uploads, setUploads] = useState<PendingUpload[]>([]);
  const aborts = useRef(new Map<string, () => void>());

  const patch = (id: string, p: Partial<PendingUpload>) =>
    setUploads((list) => list.map((u) => (u.localId === id ? { ...u, ...p } : u)));

  const add = useCallback(
    (files: FileList | File[]) => {
      Array.from(files).forEach((file) => {
        const localId = `${Date.now()}-${Math.random().toString(36).slice(2)}`;
        const problem = precheck(file);
        const entry: PendingUpload = { localId, name: file.name, size: file.size, progress: 0, phase: problem ? "error" : "uploading", error: problem ?? undefined };
        setUploads((list) => [...list, entry]);
        if (problem) return;

        const form = new FormData();
        form.append("file", file);
        const handle = uploadWithProgress<DocumentDetail>("/api/documents/upload", form, (f) => {
          patch(localId, { progress: f, phase: f >= 1 ? "processing" : "uploading" });
        });
        aborts.current.set(localId, handle.abort);
        handle.promise
          .then((doc) => {
            const ok = doc.status === "processed";
            patch(localId, {
              doc,
              progress: 1,
              duplicate: Boolean(doc.is_duplicate),
              phase: ok ? "ready" : "error",
              error: ok ? undefined : doc.processing_error || `Processing ${doc.status.replace(/_/g, " ")}.`,
            });
            qc.invalidateQueries({ queryKey: ["documents"] });
          })
          .catch((err) => patch(localId, { phase: "error", error: errorMessage(err, "Upload failed.") }))
          .finally(() => aborts.current.delete(localId));
      });
    },
    [qc]
  );

  const remove = useCallback((localId: string) => {
    aborts.current.get(localId)?.();
    aborts.current.delete(localId);
    setUploads((list) => list.filter((u) => u.localId !== localId));
  }, []);

  const clear = useCallback(() => setUploads([]), []);

  return {
    uploads,
    add,
    remove,
    clear,
    readyDocIds: uploads.filter((u) => u.phase === "ready" && u.doc).map((u) => u.doc!.id),
    busy: uploads.some((u) => u.phase === "uploading" || u.phase === "processing"),
  };
}
