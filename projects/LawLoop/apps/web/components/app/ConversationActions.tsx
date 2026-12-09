"use client";

import { useState, type ReactNode } from "react";
import { usePathname, useRouter } from "next/navigation";
import { Archive, ArchiveRestore, MoreHorizontal, Pencil, Pin, PinOff, Trash2 } from "lucide-react";
import { useConversationActions } from "@/lib/conversations";
import { errorMessage } from "@/lib/api-client";
import type { Conversation } from "@/types/api";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
  InlineAlert,
  Input,
} from "@/components/ui/primitives";
import { cn } from "@/lib/utils";

export function ConversationActions({
  conversation,
  trigger,
  align = "end",
}: {
  conversation: Conversation;
  trigger?: ReactNode;
  align?: "start" | "end";
}) {
  const router = useRouter();
  const pathname = usePathname();
  const { update, remove } = useConversationActions();
  const [renameOpen, setRenameOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [title, setTitle] = useState(conversation.title);
  const [error, setError] = useState<string | null>(null);
  const archived = conversation.status === "archived";

  const submitRename = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    try {
      await update.mutateAsync({ id: conversation.id, title: title.trim() });
      setRenameOpen(false);
    } catch (err) {
      setError(errorMessage(err));
    }
  };

  const confirmDelete = async () => {
    try {
      await remove.mutateAsync(conversation.id);
      setDeleteOpen(false);
      if (pathname === `/app/chat/${conversation.id}`) router.replace("/app/chat");
    } catch (err) {
      setError(errorMessage(err));
    }
  };

  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          {trigger ?? (
            <button
              type="button"
              aria-label={`Actions for ${conversation.title}`}
              className="inline-flex h-7 w-7 items-center justify-center rounded-md text-fg-muted hover:bg-sunken hover:text-fg-primary data-[state=open]:bg-sunken data-[state=open]:text-fg-primary"
              onClick={(e) => e.stopPropagation()}
            >
              <MoreHorizontal className="h-4 w-4" />
            </button>
          )}
        </DropdownMenuTrigger>
        <DropdownMenuContent align={align}>
          <DropdownMenuItem
            icon={Pencil}
            onSelect={() => {
              setTitle(conversation.title);
              setError(null);
              setRenameOpen(true);
            }}
          >
            Rename
          </DropdownMenuItem>
          <DropdownMenuItem icon={conversation.pinned ? PinOff : Pin} onSelect={() => update.mutate({ id: conversation.id, pinned: !conversation.pinned })}>
            {conversation.pinned ? "Unpin" : "Pin"}
          </DropdownMenuItem>
          <DropdownMenuItem
            icon={archived ? ArchiveRestore : Archive}
            onSelect={() => {
              update.mutate({ id: conversation.id, archived: !archived });
              if (!archived && pathname === `/app/chat/${conversation.id}`) router.replace("/app/chat");
            }}
          >
            {archived ? "Restore from archive" : "Archive"}
          </DropdownMenuItem>
          <DropdownMenuSeparator />
          <DropdownMenuItem
            icon={Trash2}
            destructive
            onSelect={() => {
              setError(null);
              setDeleteOpen(true);
            }}
          >
            Delete
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>

      <Dialog open={renameOpen} onOpenChange={setRenameOpen}>
        <DialogContent title="Rename conversation">
          <form onSubmit={submitRename} className="space-y-4 p-5">
            <Input autoFocus value={title} maxLength={255} onChange={(e) => setTitle(e.target.value)} aria-label="Conversation title" />
            {error && <InlineAlert>{error}</InlineAlert>}
            <div className="flex justify-end gap-2">
              <Button variant="ghost" size="sm" onClick={() => setRenameOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" size="sm" disabled={!title.trim() || update.isPending}>
                Save
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      <Dialog open={deleteOpen} onOpenChange={setDeleteOpen}>
        <DialogContent
          title="Delete this conversation?"
          description={
            <>
              <span className="font-medium text-fg-primary">{conversation.title}</span> and all of its messages will be
              permanently deleted. Documents stay in your Library.
            </>
          }
        >
          <div className="space-y-4 p-5">
            {error && <InlineAlert>{error}</InlineAlert>}
            <div className="flex justify-end gap-2">
              <Button variant="ghost" size="sm" onClick={() => setDeleteOpen(false)}>
                Cancel
              </Button>
              <Button variant="danger" size="sm" onClick={confirmDelete} disabled={remove.isPending}>
                Delete conversation
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}

export function ConversationRowLink({
  conversation,
  active,
  onNavigate,
  compact,
}: {
  conversation: Conversation;
  active: boolean;
  onNavigate?: () => void;
  compact?: boolean;
}) {
  const router = useRouter();
  return (
    <div
      className={cn(
        "group relative flex items-center rounded-md transition-colors",
        active ? "bg-sunken text-fg-primary" : "text-fg-secondary hover:bg-recessed hover:text-fg-primary"
      )}
    >
      <button
        type="button"
        onClick={() => {
          onNavigate?.();
          router.push(`/app/chat/${conversation.id}`);
        }}
        className={cn("min-w-0 flex-1 truncate text-left text-[13px]", compact ? "px-2.5 py-1.5" : "px-2.5 py-2")}
        title={conversation.title}
        aria-current={active ? "page" : undefined}
      >
        {conversation.title}
      </button>
      <div className={cn("pr-1", active ? "opacity-100" : "opacity-0 group-hover:opacity-100 focus-within:opacity-100 [@media(hover:none)]:opacity-100")}>
        <ConversationActions conversation={conversation} />
      </div>
    </div>
  );
}
