"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowUpRight, Menu, Moon, Sun, X } from "lucide-react";
import { BrandMark } from "@/components/ui/primitives";
import { useTheme } from "@/components/theme";
import { cn } from "@/lib/utils";

export const NAV_LINKS = [
  { id: "top", label: "Home" },
  { id: "how", label: "How it works" },
  { id: "proof", label: "Evidence" },
  { id: "workspace", label: "Workspace" },
  { id: "trust", label: "Security" },
];

export function ThemeToggle({ className }: { className?: string }) {
  const { resolved, setPreference } = useTheme();
  const dark = resolved === "dark";
  return (
    <button
      type="button"
      onClick={() => setPreference(dark ? "light" : "dark")}
      aria-label={dark ? "Switch to light theme" : "Switch to dark theme"}
      className={cn(
        "inline-flex h-9 w-9 items-center justify-center rounded-full text-fg-secondary transition-colors hover:bg-fg-primary/5 hover:text-fg-primary",
        className
      )}
    >
      {dark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
    </button>
  );
}

export function PublicNavbar() {
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState("top");
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    const sections = NAV_LINKS.map((l) => document.getElementById(l.id)).filter(Boolean) as HTMLElement[];
    const io =
      typeof IntersectionObserver !== "undefined"
        ? new IntersectionObserver(
            (entries) => entries.forEach((e) => e.isIntersecting && setActive(e.target.id)),
            { rootMargin: "-45% 0px -50% 0px" }
          )
        : null;
    sections.forEach((s) => io?.observe(s));
    return () => {
      window.removeEventListener("scroll", onScroll);
      io?.disconnect();
    };
  }, []);

  return (
    <header
      className={cn(
        "fixed inset-x-0 top-0 z-50 transition-[background-color,border-color] duration-300",
        scrolled ? "border-b border-border-hairline bg-mist-2/95" : "border-b border-transparent"
      )}
    >
      <div className="mx-auto flex h-[72px] max-w-[1360px] items-center justify-between px-5 md:px-10">
        <Link href="/" aria-label="LawLoop home" className="shrink-0">
          <BrandMark />
        </Link>

        <nav aria-label="Primary" className="hidden items-center gap-1 rounded-full p-1 lg:flex">
          {NAV_LINKS.map((link) => (
            <a
              key={link.id}
              href={`#${link.id}`}
              aria-current={active === link.id ? "true" : undefined}
              className={cn(
                "relative rounded-full px-4 py-1.5 text-[13px] font-medium transition-colors",
                active === link.id ? "text-fg-primary" : "text-fg-secondary hover:text-fg-primary"
              )}
            >
              {active === link.id && (
                <motion.span
                  layoutId="nav-pill"
                  className="absolute inset-0 rounded-full bg-fg-primary/[0.07]"
                  transition={{ type: "spring", stiffness: 420, damping: 36 }}
                />
              )}
              <span className="relative">{link.label}</span>
            </a>
          ))}
        </nav>

        <div className="hidden items-center gap-2 lg:flex">
          <ThemeToggle />
          <Link
            href="/login"
            className="inline-flex h-10 items-center gap-1.5 rounded-lg bg-ink px-5 text-[13px] font-medium text-fg-on-ink transition-transform hover:-translate-y-px"
          >
            Sign in / Register
          </Link>
        </div>

        <div className="flex items-center gap-1 lg:hidden">
          <ThemeToggle />
          <button
            type="button"
            onClick={() => setOpen((v) => !v)}
            className="inline-flex h-10 w-10 items-center justify-center rounded-full text-fg-primary"
            aria-label="Toggle navigation menu"
            aria-expanded={open}
          >
            {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.22 }}
            className="border-t border-border-hairline bg-mist-2 px-5 pb-8 pt-4 lg:hidden"
          >
            <nav aria-label="Mobile" className="flex flex-col">
              {NAV_LINKS.map((link) => (
                <a
                  key={link.id}
                  href={`#${link.id}`}
                  onClick={() => setOpen(false)}
                  className="mk-display border-b border-border-hairline py-4 text-3xl text-fg-primary"
                >
                  {link.label}
                </a>
              ))}
            </nav>
            <Link
              href="/login"
              onClick={() => setOpen(false)}
              className="mt-6 flex h-12 items-center justify-center gap-2 rounded-lg bg-ink text-sm font-medium text-fg-on-ink"
            >
              Sign in / Register <ArrowUpRight className="h-4 w-4" />
            </Link>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  );
}
