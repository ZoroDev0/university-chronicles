"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { MessageSquare, Search } from "lucide-react";
import { useConversationList, relativeTime } from "@/lib/conversations";
import { Dialog, DialogContent, Spinner } from "@/components/ui/primitives";

/** Searches the user's conversations by title AND message content (server-side). */
export function SearchDialog({ open, onOpenChange }: { open: boolean; onOpenChange: (o: boolean) => void }) {
  const router = useRouter();
  const [input, setInput] = useState("");
  const [q, setQ] = useState("");

  useEffect(() => {
    const t = setTimeout(() => setQ(input), 220);
    return () => clearTimeout(t);
  }, [input]);

  useEffect(() => {
    if (!open) {
      setInput("");
      setQ("");
    }
  }, [open]);

  const { data = [], isFetching } = useConversationList("all", q);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent title="Search conversations" wide>
        <div className="border-b border-border-hairline px-4 py-3">
          <label className="flex items-center gap-2.5">
            <Search className="h-4 w-4 text-fg-muted" />
            <input
              autoFocus
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Search titles and messages…"
              className="h-8 flex-1 bg-transparent text-sm text-fg-primary placeholder:text-fg-muted focus:outline-none"
              aria-label="Search conversations"
            />
            {isFetching && <Spinner />}
          </label>
        </div>
        <ul className="max-h-[55vh] overflow-y-auto p-2" role="listbox" aria-label="Results">
          {data.length === 0 && !isFetching && (
            <li className="px-3 py-10 text-center text-sm text-fg-secondary">
              {q ? `No conversations match “${q}”.` : "You have no conversations yet."}
            </li>
          )}
          {data.map((c) => (
            <li key={c.id}>
              <button
                type="button"
                onClick={() => {
                  onOpenChange(false);
                  router.push(`/app/chat/${c.id}`);
                }}
                className="flex w-full items-start gap-3 rounded-lg px-3 py-2.5 text-left hover:bg-recessed focus:bg-recessed focus:outline-none"
              >
                <MessageSquare className="mt-0.5 h-4 w-4 shrink-0 text-fg-muted" />
                <span className="min-w-0 flex-1">
                  <span className="flex items-center gap-2">
                    <span className="truncate text-sm font-medium text-fg-primary">{c.title}</span>
                    {c.status === "archived" && <span className="type-eyebrow text-[9px] text-fg-muted">Archived</span>}
                  </span>
                  {c.snippet && <span className="mt-0.5 block truncate text-xs text-fg-secondary">{c.snippet}</span>}
                </span>
                <span className="shrink-0 font-mono text-[10px] text-fg-muted">{relativeTime(c.updated_at)}</span>
              </button>
            </li>
          ))}
        </ul>
      </DialogContent>
    </Dialog>
  );
}
