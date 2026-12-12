"use client";

import * as React from "react";
import * as DialogPrimitive from "@radix-ui/react-dialog";
import * as Menu from "@radix-ui/react-dropdown-menu";
import { Loader2, X } from "lucide-react";
import { cn } from "@/lib/utils";

/* ------------------------------------------------------------------ Surfaces */
export function Card({ className, ...props }: React.HTMLAttributes<HTMLDivElement>) {
  // Flat section, not a boxed card: content sits on the page, separated by a top rule.
  return <section className={cn("border-t border-border-strong", className)} {...(props as React.HTMLAttributes<HTMLElement>)} />;
}

export function CardHeader({ className, ...props }: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={cn("py-4 flex items-start justify-between gap-4", className)}
      {...props}
    />
  );
}

export function CardTitle({ className, ...props }: React.HTMLAttributes<HTMLHeadingElement>) {
  return <h3 className={cn("text-sm font-semibold tracking-tight text-fg-primary", className)} {...props} />;
}

export function CardDescription({ className, ...props }: React.HTMLAttributes<HTMLParagraphElement>) {
  return <p className={cn("text-xs text-fg-secondary mt-0.5 leading-relaxed", className)} {...props} />;
}

export function CardContent({ className, ...props }: React.HTMLAttributes<HTMLDivElement>) {
  return <div className={cn("pb-6", className)} {...props} />;
}

/* -------------------------------------------------------------------- Inputs */
export const Input = React.forwardRef<HTMLInputElement, React.InputHTMLAttributes<HTMLInputElement>>(
  ({ className, ...props }, ref) => (
    <input
      ref={ref}
      className={cn(
        "flex h-10 w-full rounded-lg border border-border-hairline bg-surface px-3 py-2 text-sm text-fg-primary placeholder:text-fg-muted transition-colors hover:border-border-strong focus:border-fg-secondary focus:outline-none focus-visible:outline-none focus:ring-2 focus:ring-fg-primary/10 disabled:cursor-not-allowed disabled:opacity-50",
        className
      )}
      {...props}
    />
  )
);
Input.displayName = "Input";

export const Textarea = React.forwardRef<HTMLTextAreaElement, React.TextareaHTMLAttributes<HTMLTextAreaElement>>(
  ({ className, ...props }, ref) => (
    <textarea
      ref={ref}
      className={cn(
        "flex min-h-[96px] w-full rounded-lg border border-border-hairline bg-surface px-3 py-2.5 text-sm text-fg-primary placeholder:text-fg-muted transition-colors hover:border-border-strong focus:border-fg-secondary focus:outline-none focus-visible:outline-none focus:ring-2 focus:ring-fg-primary/10 disabled:cursor-not-allowed disabled:opacity-50",
        className
      )}
      {...props}
    />
  )
);
Textarea.displayName = "Textarea";

export const Select = React.forwardRef<HTMLSelectElement, React.SelectHTMLAttributes<HTMLSelectElement>>(
  ({ className, ...props }, ref) => (
    <select
      ref={ref}
      className={cn(
        "h-10 min-w-0 max-w-full rounded-lg border border-border-hairline bg-surface px-3 text-sm text-fg-primary hover:border-border-strong focus:border-fg-secondary focus:outline-none",
        className
      )}
      {...props}
    />
  )
);
Select.displayName = "Select";

export function Label({ className, ...props }: React.LabelHTMLAttributes<HTMLLabelElement>) {
  return <label className={cn("block text-xs font-medium text-fg-secondary mb-1.5", className)} {...props} />;
}

/* ----------------------------------------------------------------- Feedback */
export function Spinner({ className }: { className?: string }) {
  return <Loader2 className={cn("h-4 w-4 animate-spin text-fg-muted", className)} aria-hidden="true" />;
}

export function Skeleton({ className }: { className?: string }) {
  return <div className={cn("skeleton h-4", className)} aria-hidden="true" />;
}

export function EmptyState({
  icon: Icon,
  title,
  description,
  action,
  className,
}: {
  icon?: React.ComponentType<{ className?: string }>;
  title: string;
  description?: React.ReactNode;
  action?: React.ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("flex flex-col items-center justify-center text-center px-6 py-14", className)}>
      {Icon && (
        <div className="mb-4 flex h-11 w-11 items-center justify-center rounded-xl border border-border-hairline bg-surface text-fg-muted">
          <Icon className="h-5 w-5" />
        </div>
      )}
      <h3 className="text-sm font-semibold text-fg-primary">{title}</h3>
      {description && <p className="mt-1.5 max-w-sm text-sm leading-relaxed text-fg-secondary">{description}</p>}
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}

export function InlineAlert({
  tone = "danger",
  children,
  className,
}: {
  tone?: "danger" | "warning" | "info" | "success";
  children: React.ReactNode;
  className?: string;
}) {
  const tones = {
    danger: "border-danger/25 bg-danger-soft text-danger",
    warning: "border-warning/25 bg-warning-soft text-warning",
    info: "border-cobalt/20 bg-cobalt-soft text-cobalt",
    success: "border-verified/25 bg-verified-soft text-verified",
  };
  return (
    <div role={tone === "danger" ? "alert" : "status"} className={cn("rounded-lg border px-3.5 py-2.5 text-sm leading-relaxed", tones[tone], className)}>
      {children}
    </div>
  );
}

export function PageHeader({
  title,
  description,
  actions,
  className,
}: {
  /** Accepted for compatibility; intentionally not rendered (no slogan labels above headings). */
  eyebrow?: string;
  title: string;
  description?: React.ReactNode;
  actions?: React.ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("mb-8 flex flex-col gap-4 md:flex-row md:items-end md:justify-between", className)}>
      <div className="min-w-0">
        <h1 className="font-display text-[1.85rem] font-medium leading-[1.05] tracking-[-0.04em] text-fg-primary md:text-[2.4rem]">{title}</h1>
        {description && <p className="mt-2 max-w-2xl text-sm leading-relaxed text-fg-secondary">{description}</p>}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </div>
  );
}

/* ------------------------------------------------------------------- Dialog */
export const Dialog = DialogPrimitive.Root;
export const DialogTrigger = DialogPrimitive.Trigger;
export const DialogClose = DialogPrimitive.Close;

export function DialogContent({
  title,
  description,
  children,
  className,
  wide = false,
}: {
  title: string;
  description?: React.ReactNode;
  children: React.ReactNode;
  className?: string;
  wide?: boolean;
}) {
  return (
    <DialogPrimitive.Portal>
      <DialogPrimitive.Overlay className="fixed inset-0 z-50 bg-black/40 backdrop-blur-[2px] data-[state=open]:animate-in" />
      <DialogPrimitive.Content
        className={cn(
          "fixed left-1/2 top-1/2 z-50 w-[calc(100vw-2rem)] -translate-x-1/2 -translate-y-1/2 rounded-xl border border-border-hairline bg-surface shadow-[var(--shadow-float)] focus:outline-none",
          wide ? "max-w-2xl" : "max-w-md",
          "max-h-[85vh] flex flex-col",
          className
        )}
      >
        <div className="flex items-start justify-between gap-4 border-b border-border-hairline px-5 py-4">
          <div className="min-w-0">
            <DialogPrimitive.Title className="text-[15px] font-semibold text-fg-primary">{title}</DialogPrimitive.Title>
            {description ? (
              <DialogPrimitive.Description className="mt-1 text-sm text-fg-secondary">{description}</DialogPrimitive.Description>
            ) : (
              <DialogPrimitive.Description className="sr-only">{title}</DialogPrimitive.Description>
            )}
          </div>
          <DialogPrimitive.Close
            className="-mr-1 inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-md text-fg-muted hover:bg-recessed hover:text-fg-primary"
            aria-label="Close"
          >
            <X className="h-4 w-4" />
          </DialogPrimitive.Close>
        </div>
        <div className="min-h-0 flex-1 overflow-y-auto">{children}</div>
      </DialogPrimitive.Content>
    </DialogPrimitive.Portal>
  );
}

/* --------------------------------------------------------------------- Menu */
export const DropdownMenu = Menu.Root;
export const DropdownMenuTrigger = Menu.Trigger;

export function DropdownMenuContent({
  children,
  align = "end",
  side,
  className,
}: {
  children: React.ReactNode;
  align?: "start" | "end" | "center";
  side?: "top" | "bottom" | "left" | "right";
  className?: string;
}) {
  return (
    <Menu.Portal>
      <Menu.Content
        align={align}
        side={side}
        sideOffset={6}
        className={cn(
          "z-50 min-w-[180px] rounded-lg border border-border-hairline bg-surface p-1 shadow-[var(--shadow-float)]",
          className
        )}
      >
        {children}
      </Menu.Content>
    </Menu.Portal>
  );
}

export function DropdownMenuItem({
  children,
  onSelect,
  destructive,
  icon: Icon,
}: {
  children: React.ReactNode;
  onSelect?: (e: Event) => void;
  destructive?: boolean;
  icon?: React.ComponentType<{ className?: string }>;
}) {
  return (
    <Menu.Item
      onSelect={onSelect}
      className={cn(
        "flex cursor-pointer select-none items-center gap-2.5 rounded-md px-2.5 py-2 text-[13px] outline-none transition-colors",
        destructive ? "text-danger data-[highlighted]:bg-danger-soft" : "text-fg-primary data-[highlighted]:bg-recessed"
      )}
    >
      {Icon && <Icon className="h-4 w-4 shrink-0 opacity-75" />}
      {children}
    </Menu.Item>
  );
}

export function DropdownMenuSeparator() {
  return <Menu.Separator className="my-1 h-px bg-border-hairline" />;
}

export function DropdownMenuLabel({ children }: { children: React.ReactNode }) {
  return <Menu.Label className="px-2.5 pb-1 pt-1.5 type-eyebrow text-[10px] text-fg-muted">{children}</Menu.Label>;
}

/* -------------------------------------------------------------------- Brand */
/** The LawLoop mark: a document sheet linked with a loop. Same artwork as app/icon.svg and the favicon. */
export function LogoMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" className={className} aria-hidden="true">
      <rect width="32" height="32" rx="7.5" fill="#15161a" />
      <path
        d="M19.25 18.6V10.4L15.1 6.25H9.25A1.25 1.25 0 0 0 8 7.5v16.25a1.25 1.25 0 0 0 1.25 1.25h4.6"
        fill="none"
        stroke="#f7f5f0"
        strokeWidth="2"
        strokeLinejoin="round"
        strokeLinecap="round"
      />
      <path d="M15.1 6.25v4.15h4.15" fill="none" stroke="#f7f5f0" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" />
      <circle cx="20" cy="23.25" r="4.75" fill="none" stroke="#ff7a3d" strokeWidth="2.2" />
      <path d="M13.6 25H17.6" stroke="#15161a" strokeWidth="4.4" strokeLinecap="butt" />
      <path d="M11.5 25H17.2" stroke="#f7f5f0" strokeWidth="2" strokeLinecap="round" />
    </svg>
  );
}

export function BrandMark({ dark = false, compact = false }: { dark?: boolean; compact?: boolean }) {
  return (
    <span className="inline-flex items-center gap-2.5 select-none">
      <LogoMark className="h-7 w-7 shrink-0 rounded-[7px] ring-1 ring-border-hairline" />
      {!compact && (
        <span className={cn("text-[15px] font-semibold tracking-[-0.02em]", dark ? "text-[#f7f5f0]" : "text-fg-primary")}>
          LawLoop
        </span>
      )}
    </span>
  );
}
