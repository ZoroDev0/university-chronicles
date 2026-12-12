import * as React from "react";
import { Slot } from "@radix-ui/react-slot";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const buttonVariants = cva(
  "inline-flex items-center justify-center gap-2 whitespace-nowrap font-medium transition-[background-color,border-color,color,transform] duration-150 disabled:pointer-events-none disabled:opacity-45 cursor-pointer active:scale-[0.985] select-none",
  {
    variants: {
      variant: {
        primary: "bg-ink text-fg-on-ink border border-ink hover:bg-ink-elevated",
        cobalt: "bg-cobalt text-fg-on-ink border border-cobalt hover:bg-cobalt-hover hover:border-cobalt-hover",
        outline: "bg-surface text-fg-primary border border-border-hairline hover:border-border-strong hover:bg-recessed",
        ghost: "bg-transparent text-fg-secondary border border-transparent hover:text-fg-primary hover:bg-recessed",
        subtle: "bg-recessed text-fg-primary border border-transparent hover:bg-sunken",
        danger: "bg-danger text-white border border-danger hover:opacity-90",
        "danger-ghost": "bg-transparent text-danger border border-transparent hover:bg-danger-soft",
        inverted: "bg-[#f7f5f0] text-[#15161a] hover:bg-white border border-[#f7f5f0]",
        "outline-dark": "bg-transparent text-[#f7f5f0] border border-[#3a3d44] hover:border-[#f7f5f0] hover:bg-white/5",
      },
      size: {
        xs: "h-7 px-2.5 text-xs rounded-md",
        sm: "h-8 px-3 text-xs rounded-md",
        md: "h-10 px-4 text-sm rounded-lg",
        lg: "h-12 px-6 text-sm rounded-lg",
        icon: "h-9 w-9 rounded-lg",
        "icon-sm": "h-8 w-8 rounded-md",
      },
    },
    defaultVariants: { variant: "primary", size: "md" },
  }
);

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {
  asChild?: boolean;
}

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, asChild = false, type, ...props }, ref) => {
    const Comp = asChild ? Slot : "button";
    return (
      <Comp
        className={cn(buttonVariants({ variant, size, className }))}
        ref={ref}
        {...(!asChild ? { type: type ?? "button" } : {})}
        {...props}
      />
    );
  }
);
Button.displayName = "Button";

export { buttonVariants };
