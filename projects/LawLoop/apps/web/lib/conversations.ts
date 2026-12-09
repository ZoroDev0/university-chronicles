"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { apiRequest } from "@/lib/api-client";
import type { Conversation } from "@/types/api";

export const conversationKeys = {
  all: ["conversations"] as const,
  list: (status: string, q: string) => ["conversations", "list", status, q] as const,
  detail: (id: string) => ["conversations", "detail", id] as const,
  messages: (id: string) => ["conversations", "messages", id] as const,
};

export function useConversationList(status: "active" | "archived" | "all" = "active", q = "") {
  return useQuery<Conversation[]>({
    queryKey: conversationKeys.list(status, q),
    queryFn: () => {
      const params = new URLSearchParams({ status });
      if (q.trim()) params.set("q", q.trim());
      return apiRequest<Conversation[]>(`/api/conversations?${params.toString()}`);
    },
    staleTime: 10_000,
  });
}

export function useConversationActions() {
  const qc = useQueryClient();
  const refresh = () => qc.invalidateQueries({ queryKey: conversationKeys.all });

  const update = useMutation({
    mutationFn: ({ id, ...body }: { id: string; title?: string; pinned?: boolean; archived?: boolean; retrieval_scope?: "attached" | "library"; selected_model?: string | null }) =>
      apiRequest<Conversation>(`/api/conversations/${id}`, { method: "PATCH", body: JSON.stringify(body) }),
    onSuccess: (conv) => {
      qc.setQueryData(conversationKeys.detail(conv.id), conv);
      refresh();
    },
  });

  const remove = useMutation({
    mutationFn: (id: string) => apiRequest<void>(`/api/conversations/${id}`, { method: "DELETE" }),
    onSuccess: (_d, id) => {
      qc.removeQueries({ queryKey: conversationKeys.detail(id) });
      qc.removeQueries({ queryKey: conversationKeys.messages(id) });
      refresh();
    },
  });

  return { update, remove, refresh };
}

export type DateGroup = "Pinned" | "Today" | "Yesterday" | "Previous 7 days" | "Previous 30 days" | "Older";

/** Group by the conversation's real last-activity timestamp, in the user's local calendar. */
export function groupConversations(items: Conversation[], now: Date = new Date()): { label: DateGroup; items: Conversation[] }[] {
  const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
  const day = 86_400_000;
  const buckets: Record<DateGroup, Conversation[]> = {
    Pinned: [],
    Today: [],
    Yesterday: [],
    "Previous 7 days": [],
    "Previous 30 days": [],
    Older: [],
  };
  for (const c of items) {
    if (c.pinned) {
      buckets.Pinned.push(c);
      continue;
    }
    const t = new Date(c.updated_at).getTime();
    if (t >= startOfToday) buckets.Today.push(c);
    else if (t >= startOfToday - day) buckets.Yesterday.push(c);
    else if (t >= startOfToday - 7 * day) buckets["Previous 7 days"].push(c);
    else if (t >= startOfToday - 30 * day) buckets["Previous 30 days"].push(c);
    else buckets.Older.push(c);
  }
  return (Object.keys(buckets) as DateGroup[]).filter((k) => buckets[k].length).map((label) => ({ label, items: buckets[label] }));
}

export function relativeTime(iso: string, now: Date = new Date()): string {
  const diff = (now.getTime() - new Date(iso).getTime()) / 1000;
  if (diff < 60) return "just now";
  if (diff < 3600) return `${Math.floor(diff / 60)}m ago`;
  if (diff < 86_400) return `${Math.floor(diff / 3600)}h ago`;
  if (diff < 7 * 86_400) return `${Math.floor(diff / 86_400)}d ago`;
  return new Date(iso).toLocaleDateString(undefined, { month: "short", day: "numeric" });
}
