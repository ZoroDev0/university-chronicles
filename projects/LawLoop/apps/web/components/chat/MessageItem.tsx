"use client";

import { useEffect, useRef, useState } from "react";
import { motion } from "framer-motion";
import { AlertCircle, Check, Copy, Globe2, Pencil, RefreshCw, RotateCcw, ThumbsDown, ThumbsUp } from "lucide-react";
import type { ChatMessage } from "@/types/api";
import { Markdown } from "@/components/chat/Markdown";
import { GroundingSummary } from "@/components/chat/Evidence";
import { MessageAttachment } from "@/components/chat/Attachments";
import { BrandMark } from "@/components/ui/primitives";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

function timeLabel(iso: string) {
  return new Date(iso).toLocaleTimeString(undefined, { hour: "numeric", minute: "2-digit" });
}

function IconAction({
  label,
  onClick,
  active,
  disabled,
  children,
}: {
  label: string;
  onClick: () => void;
  active?: boolean;
  disabled?: boolean;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      aria-label={label}
      title={label}
      aria-pressed={active}
      className={cn(
        "inline-flex h-7 w-7 items-center justify-center rounded-md transition-colors disabled:opacity-40",
        active ? "bg-recessed text-fg-primary" : "text-fg-muted hover:bg-recessed hover:text-fg-primary"
      )}
    >
      {children}
    </button>
  );
}

function useCopy() {
  const [copied, setCopied] = useState(false);
  return {
    copied,
    copy: async (text: string) => {
      try {
        await navigator.clipboard.writeText(text);
        setCopied(true);
        setTimeout(() => setCopied(false), 1500);
      } catch {
        /* clipboard unavailable (insecure context) */
      }
    },
  };
}

/** Reveals freshly generated text progressively (word groups), instantly for reduced-motion users. */
function useProgressiveText(text: string, enabled: boolean) {
  const [shown, setShown] = useState(enabled ? "" : text);
  useEffect(() => {
    if (!enabled || window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setShown(text);
      return;
    }
    const tokens = text.split(/(\s+)/);
    const step = Math.max(1, Math.ceil(tokens.length / 60)); // ~60 frames regardless of length
    let i = 0;
    const id = window.setInterval(() => {
      i += step;
      setShown(tokens.slice(0, i).join(""));
      if (i >= tokens.length) window.clearInterval(id);
    }, 18);
    return () => window.clearInterval(id);
  }, [text, enabled]);
  return { shown, done: shown.length >= text.length };
}

export function UserMessage({
  message,
  canEdit,
  canRetry,
  busy,
  onEdit,
  onRetry,
}: {
  message: ChatMessage;
  canEdit: boolean;
  canRetry: boolean;
  busy: boolean;
  onEdit: (content: string) => void;
  onRetry: () => void;
}) {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(message.content);
  const { copied, copy } = useCopy();
  const ref = useRef<HTMLTextAreaElement>(null);
  const failed = message.status === "failed";

  useEffect(() => {
    if (editing) {
      ref.current?.focus();
      ref.current?.setSelectionRange(draft.length, draft.length);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [editing]);

  return (
    <div className="group flex flex-col items-end gap-1.5">
      {message.attachments.length > 0 && (
        <div className="flex max-w-full flex-wrap justify-end gap-2">
          {message.attachments.map((a) => (
            <MessageAttachment key={a.id} attachment={a} />
          ))}
        </div>
      )}
      {editing ? (
        <div className="w-full max-w-[85%] rounded-2xl border border-border-strong bg-surface p-3">
          <textarea
            ref={ref}
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey) {
                e.preventDefault();
                if (draft.trim()) {
                  setEditing(false);
                  onEdit(draft.trim());
                }
              }
              if (e.key === "Escape") setEditing(false);
            }}
            rows={Math.min(8, Math.max(2, draft.split("\n").length))}
            className="w-full resize-none bg-transparent text-[15px] leading-relaxed focus:outline-none"
            aria-label="Edit your question"
          />
          <div className="mt-2 flex items-center justify-between gap-2">
            <span className="text-[11px] text-fg-muted">Later messages in this conversation will be replaced.</span>
            <div className="flex gap-2">
              <Button size="xs" variant="ghost" onClick={() => setEditing(false)}>
                Cancel
              </Button>
              <Button
                size="xs"
                disabled={!draft.trim()}
                onClick={() => {
                  setEditing(false);
                  onEdit(draft.trim());
                }}
              >
                Send
              </Button>
            </div>
          </div>
        </div>
      ) : (
        <div
          className={cn(
            "max-w-[85%] whitespace-pre-wrap break-words rounded-2xl rounded-br-md px-4 py-2.5 text-[15px] leading-relaxed",
            failed ? "border border-danger/30 bg-danger-soft/60 text-fg-primary" : "bg-sunken text-fg-primary"
          )}
        >
          {message.content}
        </div>
      )}
      {failed && (
        <div className="flex max-w-[85%] items-start gap-2 text-[12.5px] text-danger" role="alert">
          <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
          <span className="leading-relaxed">{message.error_metadata?.message ?? "This question could not be answered."}</span>
          {canRetry && (
            <button
              type="button"
              disabled={busy}
              onClick={onRetry}
              className="inline-flex shrink-0 items-center gap-1 font-medium underline-offset-2 hover:underline disabled:opacity-50"
            >
              <RotateCcw className="h-3 w-3" /> Retry
            </button>
          )}
        </div>
      )}
      {!editing && (
        <div className="flex items-center gap-0.5 opacity-0 transition-opacity group-hover:opacity-100 focus-within:opacity-100 [@media(hover:none)]:opacity-100">
          <span className="mr-1 font-mono text-[10.5px] text-fg-muted">{timeLabel(message.created_at)}</span>
          <IconAction label={copied ? "Copied" : "Copy"} onClick={() => copy(message.content)}>
            {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
          </IconAction>
          {canEdit && (
            <IconAction
              label="Edit and resubmit"
              disabled={busy}
              onClick={() => {
                setDraft(message.content);
                setEditing(true);
              }}
            >
              <Pencil className="h-3.5 w-3.5" />
            </IconAction>
          )}
        </div>
      )}
    </div>
  );
}

export function AssistantMessage({
  message,
  isLast,
  reveal,
  busy,
  titleFor,
  onRegenerate,
  onFeedback,
}: {
  message: ChatMessage;
  isLast: boolean;
  reveal: boolean;
  busy: boolean;
  titleFor: (docId?: string | null) => string | undefined;
  onRegenerate: () => void;
  onFeedback: (v: "up" | "down" | null) => void;
}) {
  const { copied, copy } = useCopy();
  const { shown, done } = useProgressiveText(message.content, reveal);
  const general = message.answer_mode === "general";

  return (
    <motion.div
      initial={reveal ? { opacity: 0, y: 6 } : false}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}
      className="group flex gap-3.5"
    >
      <div className="mt-0.5 hidden sm:block">
        <BrandMark compact />
      </div>
      <div className="min-w-0 flex-1">
        <div className="mb-1.5 flex flex-wrap items-center gap-2">
          <span className="text-[13px] font-semibold text-fg-primary">LawLoop</span>
          {general && (
            <span
              className="inline-flex items-center gap-1 rounded-md border border-border-hairline px-1.5 py-0.5 text-[11px] text-fg-secondary"
              title="No document was in scope, so this answer comes from general knowledge and has no citations."
            >
              <Globe2 className="h-3 w-3" /> General knowledge · not from your documents
            </span>
          )}
        </div>
        <Markdown>{shown}</Markdown>
        {done && message.qa && <GroundingSummary qa={message.qa} titleFor={titleFor} />}
        {done && (
          <div className="mt-2 flex items-center gap-0.5 opacity-100 sm:opacity-0 sm:transition-opacity sm:group-hover:opacity-100 sm:focus-within:opacity-100">
            <IconAction label={copied ? "Copied" : "Copy answer"} onClick={() => copy(message.content)}>
              {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
            </IconAction>
            <IconAction label="Helpful" active={message.feedback === "up"} onClick={() => onFeedback(message.feedback === "up" ? null : "up")}>
              <ThumbsUp className="h-3.5 w-3.5" />
            </IconAction>
            <IconAction label="Not helpful" active={message.feedback === "down"} onClick={() => onFeedback(message.feedback === "down" ? null : "down")}>
              <ThumbsDown className="h-3.5 w-3.5" />
            </IconAction>
            {isLast && (
              <IconAction label="Regenerate answer" disabled={busy} onClick={onRegenerate}>
                <RefreshCw className="h-3.5 w-3.5" />
              </IconAction>
            )}
            <span className="ml-1.5 font-mono text-[10.5px] text-fg-muted">{timeLabel(message.created_at)}</span>
          </div>
        )}
      </div>
    </motion.div>
  );
}

const STAGES_GROUNDED = ["Reading your question", "Searching the documents in scope", "Drafting an answer", "Verifying every citation against the source"];
const STAGES_GENERAL = ["Thinking", "Drafting an answer"];

export function ThinkingMessage({ grounded }: { grounded: boolean }) {
  const stages = grounded ? STAGES_GROUNDED : STAGES_GENERAL;
  const [i, setI] = useState(0);
  useEffect(() => {
    const id = window.setInterval(() => setI((x) => Math.min(x + 1, stages.length - 1)), 1700);
    return () => window.clearInterval(id);
  }, [stages.length]);
  return (
    <div className="flex gap-3.5" role="status" aria-live="polite">
      <div className="mt-0.5 hidden sm:block">
        <BrandMark compact />
      </div>
      <div>
        <span className="text-[13px] font-semibold text-fg-primary">LawLoop</span>
        <div className="mt-2 flex items-center gap-2.5 text-[13.5px] text-fg-secondary">
          <span className="flex gap-1" aria-hidden="true">
            {[0, 1, 2].map((d) => (
              <span key={d} className="thinking-dot h-1.5 w-1.5 rounded-full bg-fg-muted" style={{ animationDelay: `${d * 0.15}s` }} />
            ))}
          </span>
          <motion.span key={i} initial={{ opacity: 0, y: 3 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.2 }}>
            {stages[i]}…
          </motion.span>
        </div>
      </div>
    </div>
  );
}
