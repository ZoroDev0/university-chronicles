import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const badgeVariants = cva(
  "inline-flex items-center gap-1.5 font-mono text-[11px] font-medium uppercase tracking-[0.06em] px-2 py-0.5 rounded-sm border",
  {
    variants: {
      variant: {
        neutral: "bg-recessed text-fg-secondary border-border-hairline",
        cobalt: "bg-cobalt-soft text-cobalt border-cobalt/20",
        verified: "bg-verified-soft text-verified border-verified/25",
        warning: "bg-warning-soft text-warning border-warning/25",
        danger: "bg-danger-soft text-danger border-danger/25",
        ink: "bg-ink text-fg-on-ink border-ink",
        dark: "bg-ink-elevated text-fg-on-ink/85 border-border-ink",
      },
    },
    defaultVariants: {
      variant: "neutral",
    },
  }
);

export interface BadgeProps
  extends React.HTMLAttributes<HTMLSpanElement>,
    VariantProps<typeof badgeVariants> {}

export function Badge({ className, variant, ...props }: BadgeProps) {
  return <span className={cn(badgeVariants({ variant }), className)} {...props} />;
}

export function ValidationStatusBadge({ status }: { status?: string | null }) {
  const normalized = (status || "unknown").toLowerCase();
  const config: Record<
    string,
    { label: string; variant: NonNullable<BadgeProps["variant"]> }
  > = {
    verified: { label: "Verified", variant: "verified" },
    partially_verified: { label: "Partially Verified", variant: "warning" },
    unsupported: { label: "Unsupported", variant: "danger" },
    citation_mismatch: { label: "Citation Mismatch", variant: "danger" },
    not_found: { label: "Not Found (Abstained)", variant: "neutral" },
    human_review_required: { label: "Human Review Required", variant: "warning" },
  };
  const item = config[normalized] ?? { label: normalized.replace(/_/g, " "), variant: "neutral" as const };
  return (
    <Badge variant={item.variant}>
      <span
        className={cn(
          "h-1.5 w-1.5 rounded-full",
          item.variant === "verified" && "bg-verified",
          item.variant === "warning" && "bg-warning",
          item.variant === "danger" && "bg-danger",
          item.variant === "neutral" && "bg-fg-muted",
          item.variant === "cobalt" && "bg-cobalt"
        )}
      />
      {item.label}
    </Badge>
  );
}
