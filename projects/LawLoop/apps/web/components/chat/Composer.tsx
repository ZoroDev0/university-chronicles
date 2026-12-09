"use client";

import { forwardRef, useEffect, useImperativeHandle, useRef, type ReactNode } from "react";
import { ArrowUp, Library, Paperclip, Square } from "lucide-react";
import { ACCEPT_ATTR } from "@/lib/uploads";
import { cn } from "@/lib/utils";

export interface ComposerHandle {
  focus: () => void;
  openFilePicker: () => void;
}

interface ComposerProps {
  value: string;
  onChange: (v: string) => void;
  onSubmit: () => void;
  onFiles: (files: FileList) => void;
  onOpenLibrary: () => void;
  attachmentsSlot?: ReactNode;
  disabled?: boolean;
  busy?: boolean;
  sendBlockedReason?: string | null;
  placeholder?: string;
  footer?: ReactNode;
}

export const Composer = forwardRef<ComposerHandle, ComposerProps>(function Composer(
  { value, onChange, onSubmit, onFiles, onOpenLibrary, attachmentsSlot, disabled, busy, sendBlockedReason, placeholder, footer },
  ref
) {
  const textRef = useRef<HTMLTextAreaElement>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  useImperativeHandle(ref, () => ({
    focus: () => textRef.current?.focus(),
    openFilePicker: () => fileRef.current?.click(),
  }));

  // Auto-grow up to ~10 lines
  useEffect(() => {
    const el = textRef.current;
    if (!el) return;
    el.style.height = "0px";
    el.style.height = `${Math.min(el.scrollHeight, 240)}px`;
  }, [value]);

  const canSend = !disabled && !busy && value.trim().length > 0 && !sendBlockedReason;

  return (
    <div className="w-full">
      <div
        className={cn(
          "focus-frame rounded-2xl border bg-surface shadow-[var(--shadow-soft)] transition-[border-color,box-shadow]",
          "border-border-hairline focus-within:border-border-strong focus-within:shadow-[0_0_0_3px_color-mix(in_srgb,var(--fg-primary)_7%,transparent)]"
        )}
      >
        {attachmentsSlot}
        <label htmlFor="composer-input" className="sr-only">
          Message LawLoop
        </label>
        <textarea
          id="composer-input"
          ref={textRef}
          rows={1}
          value={value}
          disabled={disabled}
          onChange={(e) => onChange(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
              e.preventDefault();
              if (canSend) onSubmit();
            }
          }}
          placeholder={placeholder ?? "Ask about your documents…"}
          className="block max-h-60 w-full resize-none bg-transparent px-4 pt-3.5 pb-2 text-base leading-relaxed md:text-[15px] text-fg-primary placeholder:text-fg-muted focus:outline-none disabled:opacity-60"
        />
        <div className="flex items-center gap-1 px-2 pb-2">
          <input
            ref={fileRef}
            type="file"
            multiple
            accept={ACCEPT_ATTR}
            className="hidden"
            onChange={(e) => {
              if (e.target.files?.length) onFiles(e.target.files);
              e.target.value = "";
            }}
          />
          <button
            type="button"
            onClick={() => fileRef.current?.click()}
            disabled={disabled}
            className="inline-flex h-9 w-9 items-center justify-center rounded-lg text-fg-secondary transition-colors hover:bg-recessed hover:text-fg-primary disabled:opacity-40"
            aria-label="Upload files (PDF, DOCX, TXT, Markdown, CSV)"
            title="Upload files"
          >
            <Paperclip className="h-[18px] w-[18px]" />
          </button>
          <button
            type="button"
            onClick={onOpenLibrary}
            disabled={disabled}
            className="inline-flex h-9 items-center gap-1.5 rounded-lg px-2.5 text-[13px] text-fg-secondary transition-colors hover:bg-recessed hover:text-fg-primary disabled:opacity-40"
            aria-label="Attach documents from your Library"
          >
            <Library className="h-[17px] w-[17px]" />
            <span className="hidden sm:inline">Library</span>
          </button>
          <div className="ml-auto flex items-center gap-2">
            {sendBlockedReason && <span className="hidden text-[11px] text-fg-muted sm:inline">{sendBlockedReason}</span>}
            <button
              type="button"
              onClick={onSubmit}
              disabled={!canSend}
              className={cn(
                "inline-flex h-9 w-9 items-center justify-center rounded-lg transition-all",
                canSend ? "bg-ink text-fg-on-ink hover:bg-ink-elevated" : "bg-recessed text-fg-muted"
              )}
              aria-label={busy ? "Waiting for the answer" : "Send message"}
            >
              {busy ? <Square className="h-3.5 w-3.5 fill-current" /> : <ArrowUp className="h-[18px] w-[18px]" />}
            </button>
          </div>
        </div>
      </div>
      {footer}
    </div>
  );
});
