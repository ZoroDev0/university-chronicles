"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { MessageSquarePlus, MessagesSquare, Paperclip, Pin, Search } from "lucide-react";
import { groupConversations, relativeTime, useConversationList } from "@/lib/conversations";
import { errorMessage } from "@/lib/api-client";
import { ConversationActions } from "@/components/app/ConversationActions";
import { Button } from "@/components/ui/button";
import { EmptyState, InlineAlert, Input, PageHeader, Skeleton } from "@/components/ui/primitives";
import { cn } from "@/lib/utils";

export default function ConversationsPage() {
  const [tab, setTab] = useState<"active" | "archived">("active");
  const [input, setInput] = useState("");
  const [q, setQ] = useState("");
  useEffect(() => {
    const t = setTimeout(() => setQ(input), 250);
    return () => clearTimeout(t);
  }, [input]);

  const { data = [], isLoading, error } = useConversationList(tab, q);
  const groups = tab === "active" && !q ? groupConversations(data) : [{ label: q ? "Results" : "Archived", items: data }];

  return (
    <div className="mx-auto max-w-4xl">
      <PageHeader
        eyebrow="Personal workspace"
        title="Conversations"
        description="Each conversation keeps its own messages, attachments and evidence. Search covers titles and message content."
        actions={
          <Button asChild>
            <Link href="/app/chat">
              <MessageSquarePlus className="h-4 w-4" /> New conversation
            </Link>
          </Button>
        }
      />

      <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-center">
        <div role="tablist" aria-label="Conversation status" className="inline-flex rounded-lg border border-border-hairline bg-surface p-0.5">
          {(["active", "archived"] as const).map((t) => (
            <button
              key={t}
              role="tab"
              aria-selected={tab === t}
              onClick={() => setTab(t)}
              className={cn(
                "rounded-md px-3 py-1.5 text-sm capitalize transition-colors",
                tab === t ? "bg-recessed font-medium text-fg-primary" : "text-fg-secondary hover:text-fg-primary"
              )}
            >
              {t}
            </button>
          ))}
        </div>
        <label className="relative flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-fg-muted" />
          <Input value={input} onChange={(e) => setInput(e.target.value)} placeholder="Search conversations…" className="pl-9" aria-label="Search conversations" />
        </label>
      </div>

      {error && <InlineAlert className="mb-4">{errorMessage(error)}</InlineAlert>}
      {isLoading && (
        <div className="space-y-2">
          <Skeleton className="h-14" />
          <Skeleton className="h-14" />
          <Skeleton className="h-14" />
        </div>
      )}
      {!isLoading && data.length === 0 && (
        <EmptyState
          icon={MessagesSquare}
          title={q ? "No conversations match" : tab === "archived" ? "No archived conversations" : "No conversations yet"}
          description={q ? "Try different words." : tab === "archived" ? "Archived conversations appear here and can be restored at any time." : "Start a conversation to ask about your documents."}
          action={
            !q &&
            tab === "active" && (
              <Button asChild>
                <Link href="/app/chat">Start a conversation</Link>
              </Button>
            )
          }
        />
      )}

      <div className="space-y-8">
        {groups
          .filter((g) => g.items.length)
          .map((g) => (
            <section key={g.label}>
              <h2 className="mb-2 text-[11px] font-medium uppercase tracking-[0.08em] text-fg-muted">{g.label}</h2>
              <ul className="divide-y divide-border-hairline border-y border-border-strong">
                {g.items.map((c) => (
                  <li key={c.id} className="group flex items-center gap-3 px-4 py-3 hover:bg-recessed/50">
                    <Link href={`/app/chat/${c.id}`} className="min-w-0 flex-1">
                      <span className="flex items-center gap-2">
                        {c.pinned && <Pin className="h-3 w-3 shrink-0 text-fg-muted" aria-label="Pinned" />}
                        <span className="truncate text-sm font-medium text-fg-primary">{c.title}</span>
                      </span>
                      <span className="mt-0.5 flex items-center gap-2 text-xs text-fg-muted">
                        <span>{relativeTime(c.updated_at)}</span>
                        <span>· {c.message_count} messages</span>
                        {c.attachments.length > 0 && (
                          <span className="inline-flex items-center gap-1">
                            · <Paperclip className="h-3 w-3" /> {c.attachments.length}
                          </span>
                        )}
                        {c.retrieval_scope === "library" && <span>· Library search on</span>}
                      </span>
                      {c.snippet && <span className="mt-1 line-clamp-1 block text-xs text-fg-secondary">{c.snippet}</span>}
                    </Link>
                    <ConversationActions conversation={c} />
                  </li>
                ))}
              </ul>
            </section>
          ))}
      </div>
    </div>
  );
}
