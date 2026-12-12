"use client";

import Link from "next/link";
import { ShieldCheck } from "lucide-react";
import { BrandMark } from "@/components/ui/primitives";
import { JusticeScales } from "@/components/marketing/JusticeScales";
import { ThemeToggle } from "@/components/marketing/Navbar";

/** Only allow same-site relative redirects such as `/app/chat/123`. */
export function safeNext(): string {
  if (typeof window === "undefined") return "/app";
  const next = new URLSearchParams(window.location.search).get("next");
  if (next && next.startsWith("/") && !next.startsWith("//") && !next.startsWith("/\\")) return next;
  return "/app";
}

export function AuthFrame({
  headline,
  copy,
  children,
}: {
  /** Kept for call-site compatibility; not rendered. */
  eyebrow?: string;
  headline: React.ReactNode;
  copy: string;
  children: React.ReactNode;
}) {
  return (
    <div className="grid min-h-dvh grid-cols-1 bg-mist-2 text-fg-primary lg:grid-cols-12">
      <aside className="mk-hero-bg relative hidden overflow-hidden p-12 lg:col-span-6 lg:flex lg:flex-col lg:justify-between">
        <Link href="/" aria-label="LawLoop home" className="relative z-10 w-fit">
          <BrandMark />
        </Link>
        <JusticeScales className="pointer-events-none absolute -right-10 bottom-0 h-[78%] w-auto opacity-90" />
        <div className="relative z-10 max-w-[520px]">
          <h1 className="mk-display text-[clamp(2.6rem,4.4vw,4.6rem)]">{headline}</h1>
          <p className="mt-5 max-w-sm text-sm leading-relaxed text-fg-secondary">{copy}</p>
        </div>
        <div className="relative z-10 flex items-center gap-2 text-xs text-fg-muted">
          <ShieldCheck className="h-4 w-4" />
          <span>HTTP-only session cookie · AI keys stay on the server</span>
        </div>
      </aside>
      <main className="relative flex flex-col justify-center px-6 py-12 sm:px-12 md:px-20 lg:col-span-6">
        <div className="absolute right-4 top-4">
          <ThemeToggle />
        </div>
        <div className="mx-auto w-full max-w-md">
          <div className="mb-10 lg:hidden">
            <Link href="/" aria-label="LawLoop home">
              <BrandMark />
            </Link>
          </div>
          {children}
          <p className="mt-10 border-t border-border-hairline pt-5 text-[11px] leading-relaxed text-fg-muted">
            LawLoop is a document-analysis and compliance-support tool, not a substitute for qualified legal advice.
          </p>
        </div>
      </main>
    </div>
  );
}
