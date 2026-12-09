"use client";

import { useEffect, useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { ChevronRight, ScrollText, Search } from "lucide-react";
import { apiRequest, errorMessage } from "@/lib/api-client";
import { useAuth } from "@/hooks/use-auth";
import type { AuditLogResponse } from "@/types/api";
import { EmptyState, InlineAlert, Input, PageHeader, Select, Skeleton } from "@/components/ui/primitives";
import { cn, formatDateTime } from "@/lib/utils";

const ENTITY_TYPES = ["document", "question", "conversation", "message", "review", "prompt", "experiment", "user"];

function statusTone(s: string) {
  if (["verified", "success", "processed", "complete"].includes(s)) return "text-verified";
  if (["failed", "unsupported", "error"].includes(s)) return "text-danger";
  if (["requires_review", "warning", "pending"].includes(s)) return "text-warning";
  return "text-fg-secondary";
}

export default function AuditLogsPage() {
  const { user } = useAuth();
  const [input, setInput] = useState("");
  const [q, setQ] = useState("");
  const [action, setAction] = useState("");
  const [entity, setEntity] = useState("");
  const [status, setStatus] = useState("");
  const [dateFrom, setDateFrom] = useState("");
  const [open, setOpen] = useState<string | null>(null);

  useEffect(() => {
    const t = setTimeout(() => setQ(input), 250);
    return () => clearTimeout(t);
  }, [input]);

  const params = useMemo(() => {
    const p = new URLSearchParams({ limit: "200" });
    if (q.trim()) p.set("q", q.trim());
    if (action) p.set("action", action);
    if (entity) p.set("entity_type", entity);
    if (status) p.set("status", status);
    if (dateFrom) p.set("date_from", new Date(dateFrom).toISOString());
    return p.toString();
  }, [q, action, entity, status, dateFrom]);

  const { data, isLoading, error } = useQuery<AuditLogResponse>({
    queryKey: ["audit-logs", params],
    queryFn: () => apiRequest<AuditLogResponse>(`/api/audit-logs?${params}`),
    placeholderData: (prev) => prev,
  });
  const items = data?.items ?? [];
  const isAdmin = user?.role === "admin";

  return (
    <div className="mx-auto max-w-5xl">
      <PageHeader
        eyebrow="Quality & governance"
        title="Audit log"
        description={
          isAdmin
            ? "Every upload, answer, validation result, review decision and configuration change across the workspace."
            : "A record of your own uploads, questions, answers and settings changes."
        }
      />

      <div className="mb-4 flex flex-col gap-2 lg:flex-row">
        <label className="relative flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-fg-muted" />
          <Input value={input} onChange={(e) => setInput(e.target.value)} placeholder="Search actions, entities and details…" className="pl-9" aria-label="Search audit log" />
        </label>
        <div className="flex flex-wrap gap-2">
          <Select value={action} onChange={(e) => setAction(e.target.value)} aria-label="Action">
            <option value="">All actions</option>
            {(data?.actions ?? []).map((a) => (
              <option key={a} value={a}>
                {a}
              </option>
            ))}
          </Select>
          <Select value={entity} onChange={(e) => setEntity(e.target.value)} aria-label="Entity type">
            <option value="">All entities</option>
            {ENTITY_TYPES.map((t) => (
              <option key={t} value={t}>
                {t}
              </option>
            ))}
          </Select>
          <Select value={status} onChange={(e) => setStatus(e.target.value)} aria-label="Status">
            <option value="">Any status</option>
            <option value="success">success</option>
            <option value="verified">verified</option>
            <option value="requires_review">requires review</option>
            <option value="failed">failed</option>
          </Select>
          <Input type="date" value={dateFrom} onChange={(e) => setDateFrom(e.target.value)} className="w-auto" aria-label="Since" />
        </div>
      </div>

      {error && <InlineAlert className="mb-4">{errorMessage(error)}</InlineAlert>}

      <div className="overflow-hidden border-y border-border-strong">
        {isLoading ? (
          <div className="space-y-2 p-5">
            <Skeleton className="h-8" />
            <Skeleton className="h-8" />
            <Skeleton className="h-8" />
          </div>
        ) : items.length === 0 ? (
          <EmptyState icon={ScrollText} title="No events match" description="Events appear as you upload documents and ask questions." />
        ) : (
          <ul className="divide-y divide-border-hairline">
            {items.map((log) => {
              const expanded = open === log.id;
              return (
                <li key={log.id}>
                  <button
                    type="button"
                    onClick={() => setOpen(expanded ? null : log.id)}
                    aria-expanded={expanded}
                    className="grid w-full grid-cols-[16px_minmax(0,1fr)_auto] items-center gap-3 px-4 py-3 text-left hover:bg-recessed/50"
                  >
                    <ChevronRight className={cn("h-3.5 w-3.5 text-fg-muted transition-transform", expanded && "rotate-90")} />
                    <span className="min-w-0">
                      <span className="flex flex-wrap items-baseline gap-x-2">
                        <span className="font-mono text-xs font-medium text-fg-primary">{log.action}</span>
                        <span className={cn("text-xs", statusTone(log.status))}>{log.status.replace(/_/g, " ")}</span>
                      </span>
                      <span className="block truncate text-xs text-fg-muted">
                        {log.entity_type}
                        {log.entity_id ? ` · ${log.entity_id.slice(0, 8)}` : ""}
                        {isAdmin && (log.user_name || log.user_email) ? ` · ${log.user_name ?? log.user_email}` : ""}
                      </span>
                    </span>
                    <span className="shrink-0 font-mono text-[11px] text-fg-muted">{formatDateTime(log.created_at)}</span>
                  </button>
                  {expanded && (
                    <pre className="mx-4 mb-3 overflow-x-auto rounded-md border border-border-hairline bg-recessed p-3 font-mono text-[11px] leading-relaxed text-fg-secondary">
                      {JSON.stringify(log.details, null, 2)}
                    </pre>
                  )}
                </li>
              );
            })}
          </ul>
        )}
      </div>
      {items.length >= 200 && <p className="mt-2 text-xs text-fg-muted">Showing the 200 most recent matching events. Narrow the filters to see older ones.</p>}
    </div>
  );
}
