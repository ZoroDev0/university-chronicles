"use client";

import Link from "next/link";
import { useEffect, useRef } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { animate, stagger } from "animejs";
import Lenis from "lenis";
import "lenis/dist/lenis.css";
import {
  ArrowDown,
  ArrowRight,
  ArrowUpRight,
  BadgeCheck,
  FileSearch,
  FileUp,
  FlaskConical,
  Gavel,
  Hash,
  KeyRound,
  Library,
  ListTree,
  MessageSquareText,
  MessagesSquare,
  Quote,
  ScanSearch,
  ScrollText,
  ShieldCheck,
  ShieldHalf,
  Sigma,
  UserCheck,
  Waypoints,
} from "lucide-react";
import { PublicNavbar, ThemeToggle } from "@/components/marketing/Navbar";
import { HeroContractLens } from "@/components/marketing/HeroContractLens";
import { JusticeScales } from "@/components/marketing/JusticeScales";
import { PRELOAD_DONE_EVENT, PRELOAD_SKIP_SCRIPT, Preloader, preloadSkipped } from "@/components/marketing/Preloader";
import { BrandMark } from "@/components/ui/primitives";
import { cn } from "@/lib/utils";

/* ------------------------------------------------------------------ content */

const CHECKS = [
  { short: "Quote", title: "Quote matches the page", body: "Every quoted sentence must appear word-for-word on the page it cites.", icon: Quote },
  { short: "Clause", title: "Clause exists", body: "Cited clause numbers are checked against the document's own index.", icon: ListTree },
  { short: "Page", title: "Page is right", body: "The page number must be where that text actually lives.", icon: FileSearch },
  { short: "Figures", title: "Figures are grounded", body: "Amounts, dates, durations and percentages must appear in the evidence.", icon: Sigma },
  { short: "Claims", title: "No overclaiming", body: "Words like always or never are flagged when the source is narrower.", icon: ScanSearch },
  { short: "Abstain", title: "Honest abstention", body: "When the document is silent, the answer says so instead of guessing.", icon: ShieldHalf },
];

const STEPS = [
  { n: "01", title: "Upload", body: "Drop in PDF, Word, text, Markdown or CSV. LawLoop reads the text, finds clause boundaries and indexes every page.", icon: FileUp },
  { n: "02", title: "Attach & ask", body: "Start a conversation and attach the documents it may use. Nothing else in your library is searched unless you allow it.", icon: MessageSquareText },
  { n: "03", title: "Verify", body: "Quotes, clause numbers, pages and figures are checked against the source before the answer reaches you.", icon: ShieldCheck },
  { n: "04", title: "Review", body: "Answers that fail a check, or touch risky ground, go to a human reviewer instead of being presented as fact.", icon: UserCheck },
];

const AREAS = [
  { title: "Conversations", body: "Separate threads, each with its own documents. Pin, archive, search.", icon: MessagesSquare },
  { title: "Library", body: "Upload once, attach anywhere. Search by name or by what is inside.", icon: Library },
  { title: "Clause explorer", body: "Ten clause categories, each linked to the page it came from.", icon: ListTree },
  { title: "Review centre", body: "Approve, correct or escalate flagged answers. Originals are never overwritten.", icon: Gavel },
  { title: "Evaluation lab", body: "A 50-page benchmark agreement and 30 test cases to measure reliability.", icon: FlaskConical },
  { title: "Audit log", body: "Every upload, answer, check and decision, recorded with who and when.", icon: ScrollText },
];

const TRUST = [
  { title: "HTTP-only sessions", body: "Session tokens never touch page scripts. Passwords are hashed and policy-checked on the server.", icon: KeyRound },
  { title: "Scoped by default", body: "A conversation searches only the documents attached to it. Library search is an explicit switch.", icon: Waypoints },
  { title: "Untrusted text stays untrusted", body: "Instructions hidden inside a document are treated as data and routed to review.", icon: ShieldHalf },
  { title: "No invented answers", body: "If the AI service is unavailable you get an honest error, never a made-up reply.", icon: BadgeCheck },
];

/** Real product facts, not vanity metrics. */
const FACTS = [
  { value: 6, label: "independent checks on every answer" },
  { value: 10, label: "clause categories indexed per document" },
  { value: 5, label: "document formats, read without OCR guesswork" },
  { value: 30, label: "benchmark cases in the evaluation lab" },
];

const MARQUEE = ["PDF", "DOCX", "TXT", "Markdown", "CSV", "Page citations", "Evidence cards", "Human review"];

/* --------------------------------------------------------------- primitives */

function Display({ lines, className, as: Tag = "h2", id }: { lines: string[]; className?: string; as?: "h1" | "h2"; id?: string }) {
  return (
    <Tag id={id} className={cn("mk-display", className)} data-reveal-lines>
      {lines.map((line, i) => (
        <span key={i} className="mk-line-mask">
          <span className={i === lines.length - 1 ? "" : "mk-fade"}>{line}</span>
        </span>
      ))}
    </Tag>
  );
}

function PrimaryCta({ href, children }: { href: string; children: React.ReactNode }) {
  return (
    <Link
      href={href}
      className="group inline-flex h-12 items-center gap-2 rounded-lg bg-ember px-6 text-[14px] font-medium text-on-ember transition-colors hover:bg-ember-hover"
    >
      {children}
      <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
    </Link>
  );
}

function SecondaryCta({ href, children }: { href: string; children: React.ReactNode }) {
  return (
    <a
      href={href}
      className="inline-flex h-12 items-center rounded-lg bg-surface/80 px-6 text-[14px] font-medium text-fg-primary ring-1 ring-border-hairline transition-colors hover:bg-surface"
    >
      {children}
    </a>
  );
}

function DocThumb() {
  return (
    <svg viewBox="0 0 120 100" className="h-full w-full" aria-hidden="true">
      <rect width="120" height="100" fill="var(--surface)" />
      <rect x="16" y="14" width="88" height="86" rx="3" fill="var(--mist-3)" stroke="var(--hairline)" />
      <rect x="26" y="24" width="40" height="5" rx="1.5" fill="var(--fg-primary)" opacity="0.75" />
      {[36, 44, 52, 68, 76, 84].map((y, i) => (
        <rect key={y} x="26" y={y} width={i % 3 === 2 ? 44 : 68} height="3" rx="1.5" fill="var(--fg-muted)" opacity="0.35" />
      ))}
      <rect x="24" y="58.5" width="72" height="6" rx="1.5" fill="var(--ember)" opacity="0.22" />
      <rect x="26" y="60" width="62" height="3" rx="1.5" fill="var(--ember)" />
    </svg>
  );
}

/* ---------------------------------------------------------------- sections */

function Hero() {
  return (
    <section id="top" aria-labelledby="hero-title" className="mk-hero-bg relative overflow-hidden pt-[72px]">
      <div className="relative mx-auto grid min-h-[calc(100svh-72px)] max-w-[1360px] grid-rows-[1fr_auto] px-5 pb-8 md:px-10">
        <div className="relative grid items-center pt-10 lg:grid-cols-12 lg:pt-4">
          <div className="relative z-10 lg:col-span-7">
            <h1 id="hero-title" className="mk-display text-[clamp(2.6rem,6.6vw,7rem)]">
              <span className="mk-line-mask" data-hero-line>
                <span className="mk-fade">Understand</span>
              </span>
              <span className="mk-line-mask" data-hero-line>
                <span className="mk-fade">every clause</span>
              </span>
              <span className="mk-line-mask" data-hero-line>
                <span>with proof.</span>
              </span>
            </h1>
            <p data-hero-fade className="mt-6 max-w-[440px] text-[15px] leading-relaxed text-fg-secondary">
              Ask questions about your agreements and get answers that cite the exact page and sentence they came from, checked before you see them.
            </p>
            <div data-hero-fade className="mt-8 flex flex-wrap gap-3">
              <PrimaryCta href="/register">Start for free</PrimaryCta>
              <SecondaryCta href="#how">See how it works</SecondaryCta>
            </div>
          </div>

          {/* Visual overlaps the end of the headline, as light falls across the type. */}
          <div
            data-hero-visual
            className="pointer-events-none relative z-20 mx-auto mt-10 w-[78%] max-w-[380px] lg:absolute lg:left-[42%] lg:top-[-3%] lg:mt-0 lg:w-[36%] lg:max-w-[520px]"
          >
            <div data-hero-scroll className="will-change-transform">
              <div data-hero-parallax className="will-change-transform">
                <JusticeScales className="h-auto w-full" />
              </div>
            </div>
          </div>

          {/* Top-right fact */}
          <div data-hero-float className="relative z-10 mt-10 lg:absolute lg:right-0 lg:top-[10%] lg:mt-0 lg:w-[220px]">
            <p className="mk-display text-[64px] leading-none">6</p>
            <div className="mt-3 flex items-center">
              <div className="flex -space-x-2">
                {[Quote, Hash, FileSearch].map((Icon, i) => (
                  <span key={i} className="flex h-9 w-9 items-center justify-center rounded-full bg-surface text-fg-primary ring-2 ring-mist-2">
                    <Icon className="h-4 w-4" />
                  </span>
                ))}
              </div>
              <a
                href="#proof"
                aria-label="See the six checks"
                className="ml-2 flex h-9 w-9 items-center justify-center rounded-full bg-surface text-fg-primary ring-1 ring-border-hairline transition-transform hover:rotate-45"
              >
                <ArrowUpRight className="h-4 w-4" />
              </a>
            </div>
            <p className="mt-3 text-xs leading-relaxed text-fg-muted">Independent checks run on every answer before it reaches you.</p>
          </div>
        </div>

        {/* Bottom row */}
        <div className="relative z-30 mt-12 grid items-end gap-6 lg:grid-cols-12">
          <div data-hero-float className="flex items-end gap-4 lg:col-span-4">
            <div className="relative h-[92px] w-[116px] shrink-0 overflow-hidden rounded-xl ring-1 ring-border-hairline">
              <DocThumb />
              <span className="absolute right-1.5 top-1.5 flex h-7 w-7 items-center justify-center rounded-full bg-surface text-fg-primary shadow-sm">
                <ArrowUpRight className="h-3.5 w-3.5" />
              </span>
            </div>
            <div>
              <p className="mk-display text-[22px] leading-[1.02] tracking-[-0.03em]">
                Evidence for
                <span className="block text-fg-muted">every answer</span>
              </p>
              <Link href="/register" className="mk-link-underline mt-3 inline-block text-[11px] font-semibold uppercase tracking-[0.08em] text-fg-primary">
                Get started
              </Link>
            </div>
          </div>

          <div data-hero-float className="flex justify-start lg:col-span-2">
            <div className="mk-glass flex items-center gap-1 rounded-xl p-1">
              <ThemeToggle className="rounded-lg" />
              <a href="#how" aria-label="Scroll to how it works" className="inline-flex h-9 w-9 items-center justify-center rounded-lg text-fg-secondary hover:text-fg-primary">
                <ArrowDown className="h-4 w-4" />
              </a>
              <a href="#trust" aria-label="Security" className="inline-flex h-9 w-9 items-center justify-center rounded-lg text-fg-secondary hover:text-fg-primary">
                <ShieldCheck className="h-4 w-4" />
              </a>
            </div>
          </div>

          <div data-hero-float className="lg:col-span-6 lg:flex lg:justify-end">
            <EvidenceWidget />
          </div>
        </div>
      </div>
    </section>
  );
}

/** Shows the six checks completing in order. Bars mean "passed", not a score. */
function EvidenceWidget() {
  return (
    <figure className="mk-glass w-full max-w-[320px] rounded-2xl p-4" aria-label="Specimen: six evidence checks passing">
      <figcaption className="flex items-center justify-between">
        <span className="text-[13px] font-medium text-fg-primary">Evidence check</span>
        <span className="rounded-md bg-surface px-2 py-0.5 text-[11px] text-fg-secondary ring-1 ring-border-hairline">Specimen</span>
      </figcaption>
      <div className="mt-4 flex h-[104px] items-end justify-between gap-2">
        {CHECKS.map((c) => (
          <div key={c.short} className="flex h-full flex-1 flex-col items-center justify-end gap-2">
            <div
              data-hero-bar
              className="w-full max-w-[22px] flex-1 origin-bottom rounded-t-[4px]"
              style={{ background: "linear-gradient(180deg, var(--fg-primary) 0%, color-mix(in oklab, var(--fg-primary) 18%, transparent) 100%)" }}
            />
            <span className="text-[10px] text-fg-muted">{c.short}</span>
          </div>
        ))}
      </div>
      <p className="mt-3 flex items-center gap-1.5 border-t border-border-hairline pt-3 text-xs text-fg-secondary">
        <BadgeCheck className="h-3.5 w-3.5 text-verified" /> 6 of 6 passed · shown as verified
      </p>
    </figure>
  );
}

function FormatsMarquee() {
  const items = [...MARQUEE, ...MARQUEE];
  return (
    <div className="overflow-hidden border-y border-border-hairline bg-mist-2 py-6" aria-label="Supported formats and features">
      <div className="mk-marquee" data-marquee>
        {items.map((m, i) => (
          <span key={i} className="flex items-center">
            <span
              className={cn(
                "mk-display px-8 text-[clamp(2.2rem,5.5vw,4.6rem)]",
                i % 2 ? "text-transparent [-webkit-text-stroke:1px_var(--hairline-strong)]" : "text-fg-primary/85"
              )}
            >
              {m}
            </span>
            <span className="h-2.5 w-2.5 rounded-full bg-ember" aria-hidden="true" />
          </span>
        ))}
      </div>
    </div>
  );
}

function HowItWorks() {
  return (
    <section id="how" aria-labelledby="how-title" className="bg-mist-2 py-28 md:py-36">
      <div className="mx-auto max-w-[1360px] px-5 md:px-10">
        <div className="grid gap-8 lg:grid-cols-12 lg:items-end">
          <Display id="how-title" lines={["From upload", "to verified answer"]} className="text-[clamp(2.4rem,5.4vw,5.6rem)] lg:col-span-8" />
          <p data-reveal className="max-w-sm text-[15px] leading-relaxed text-fg-secondary lg:col-span-4 lg:justify-self-end">
            Four steps, each logged. The model drafts, the system checks, and a person decides whenever a check fails.
          </p>
        </div>

        <div className="relative mt-20">
          <div className="absolute inset-x-0 top-0 h-px bg-border-hairline" />
          <div data-how-line className="absolute left-0 top-0 h-px w-full origin-left bg-ember" />
          <ol className="grid sm:grid-cols-2 lg:grid-cols-4">
            {STEPS.map((s) => (
              <li key={s.n} data-reveal className="border-border-hairline pb-4 pr-8 pt-8 sm:[&:nth-child(even)]:border-l sm:[&:nth-child(even)]:pl-8 lg:border-l lg:pl-8 lg:first:border-l-0 lg:first:pl-0">
                <div className="flex items-center justify-between">
                  <span className="font-mono text-xs text-fg-muted">{s.n}</span>
                  <s.icon className="h-5 w-5 text-fg-primary" strokeWidth={1.5} />
                </div>
                <h3 className="mk-display mt-10 text-[28px] tracking-[-0.03em]">{s.title}</h3>
                <p className="mt-3 text-sm leading-relaxed text-fg-secondary">{s.body}</p>
              </li>
            ))}
          </ol>
        </div>
      </div>
    </section>
  );
}

function Proof() {
  return (
    <section id="proof" aria-labelledby="proof-title" className="mk-hero-bg py-28 md:py-36">
      <div className="mx-auto grid max-w-[1360px] gap-16 px-5 md:px-10 lg:grid-cols-12">
        <div className="lg:col-span-5">
          <Display id="proof-title" lines={["An answer is", "only as good", "as its source."]} className="text-[clamp(2.3rem,4.6vw,4.8rem)]" />
          <p data-reveal className="mt-6 max-w-md text-[15px] leading-relaxed text-fg-secondary">
            Gemini drafts. LawLoop then runs six deterministic checks of its own. Fail one and the answer is labelled and routed, never dressed up as certain.
          </p>
          <ol className="mt-12 border-t border-border-strong">
            {CHECKS.map((c, i) => (
              <li key={c.title} data-reveal className="grid grid-cols-[40px_minmax(0,1fr)] gap-4 border-b border-border-hairline py-5">
                <span className="font-mono text-xs text-fg-muted">0{i + 1}</span>
                <div>
                  <p className="flex items-center gap-2 text-[15px] font-medium text-fg-primary">
                    <c.icon className="h-4 w-4" strokeWidth={1.6} /> {c.title}
                  </p>
                  <p className="mt-1 text-sm leading-relaxed text-fg-secondary">{c.body}</p>
                </div>
              </li>
            ))}
          </ol>
        </div>
        <div className="lg:col-span-7">
          <div data-reveal className="lg:sticky lg:top-28">
            <HeroContractLens />
            <p className="mt-3 text-xs text-fg-muted">Walkthrough uses the built-in synthetic agreement. Your answers cite your documents.</p>
          </div>
        </div>
      </div>
    </section>
  );
}

function Workspace() {
  return (
    <section id="workspace" aria-labelledby="workspace-title" className="bg-mist-2 py-28 md:py-36">
      <div className="mx-auto max-w-[1360px] px-5 md:px-10">
        <Display id="workspace-title" lines={["Everything", "in one quiet", "workspace."]} className="text-[clamp(2.4rem,5.4vw,5.6rem)]" />
        <ul className="mt-16 border-t border-border-strong">
          {AREAS.map((a, i) => (
            <li key={a.title} data-reveal>
              <Link href="/register" className="group grid grid-cols-[48px_minmax(0,1fr)_40px] items-center gap-4 border-b border-border-hairline py-7 md:grid-cols-[64px_minmax(0,1fr)_minmax(0,1fr)_48px] md:py-9">
                <span className="font-mono text-xs text-fg-muted">0{i + 1}</span>
                <span className="mk-display flex items-center gap-4 text-[clamp(1.6rem,3.4vw,3.2rem)] tracking-[-0.04em] transition-transform duration-500 ease-[cubic-bezier(.22,1,.36,1)] group-hover:translate-x-3">
                  <a.icon className="hidden h-7 w-7 shrink-0 text-fg-muted transition-colors group-hover:text-ember md:block" strokeWidth={1.4} />
                  {a.title}
                </span>
                <span className="col-span-3 col-start-2 text-sm leading-relaxed text-fg-secondary md:col-span-1 md:col-start-auto">{a.body}</span>
                <span className="row-start-1 col-start-3 flex h-10 w-10 items-center justify-center justify-self-end rounded-full ring-1 ring-border-strong transition-all duration-300 group-hover:bg-ember group-hover:text-on-ember group-hover:ring-ember md:col-start-4">
                  <ArrowUpRight className="h-4 w-4" />
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

function Trust() {
  return (
    <section id="trust" aria-labelledby="trust-title" className="relative overflow-hidden bg-ink py-28 text-fg-on-ink md:py-36">
      <JusticeScales animate={false} className="pointer-events-none absolute -right-24 top-1/2 hidden h-[120%] w-auto -translate-y-1/2 opacity-[0.16] lg:block" />
      <div className="relative mx-auto max-w-[1360px] px-5 md:px-10">
        <h2 id="trust-title" className="mk-display text-[clamp(2.4rem,5.4vw,5.6rem)]" data-reveal-lines>
          <span className="mk-line-mask">
            <span className="opacity-55">Your keys stay</span>
          </span>
          <span className="mk-line-mask">
            <span>on the server.</span>
          </span>
        </h2>
        <ul className="mt-20 grid gap-y-12 border-t border-fg-on-ink/15 sm:grid-cols-2 lg:grid-cols-4">
          {TRUST.map((t) => (
            <li key={t.title} data-reveal className="pt-8 sm:pr-8 lg:border-l lg:border-fg-on-ink/15 lg:pl-8 lg:first:border-l-0 lg:first:pl-0">
              <t.icon className="h-5 w-5" strokeWidth={1.5} />
              <h3 className="mt-6 text-lg font-medium tracking-[-0.01em]">{t.title}</h3>
              <p className="mt-2 text-sm leading-relaxed opacity-70">{t.body}</p>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

function Facts() {
  return (
    <section aria-label="Product facts" className="border-b border-border-hairline bg-mist-2 py-20">
      <dl className="mx-auto grid max-w-[1360px] grid-cols-2 gap-y-12 px-5 md:px-10 lg:grid-cols-4">
        {FACTS.map((f) => (
          <div key={f.label} data-reveal className="pr-6">
            <dt className="sr-only">{f.label}</dt>
            <dd>
              <span data-count={f.value} className="mk-display block text-[clamp(3.4rem,7vw,6.5rem)] tabular-nums">
                {f.value}
              </span>
              <span className="mt-2 block max-w-[220px] text-sm leading-relaxed text-fg-secondary">{f.label}</span>
            </dd>
          </div>
        ))}
      </dl>
    </section>
  );
}

function FinalCta() {
  return (
    <section aria-labelledby="cta-title" className="mk-hero-bg py-28 md:py-40">
      <div className="mx-auto grid max-w-[1360px] items-end gap-10 px-5 md:px-10 lg:grid-cols-12">
        <Display id="cta-title" lines={["Ask your", "contracts."]} className="text-[clamp(3rem,9vw,9.5rem)] lg:col-span-8" />
        <div data-reveal className="lg:col-span-4 lg:justify-self-end">
          <p className="max-w-xs text-[15px] leading-relaxed text-fg-secondary">
            Create a workspace in a minute. The first account becomes its administrator.
          </p>
          <div className="mt-6 flex flex-wrap gap-3">
            <PrimaryCta href="/register">Create your workspace</PrimaryCta>
            <SecondaryCta href="/login">Sign in</SecondaryCta>
          </div>
        </div>
      </div>
    </section>
  );
}

function Footer() {
  return (
    <footer className="bg-mist-2">
      <div className="mx-auto flex max-w-[1360px] flex-col gap-8 px-5 py-12 md:flex-row md:items-center md:justify-between md:px-10">
        <BrandMark />
        <nav aria-label="Footer" className="flex flex-wrap gap-x-6 gap-y-2 text-sm text-fg-secondary">
          <a href="#how" className="hover:text-fg-primary">How it works</a>
          <a href="#proof" className="hover:text-fg-primary">Evidence</a>
          <a href="#workspace" className="hover:text-fg-primary">Workspace</a>
          <a href="#trust" className="hover:text-fg-primary">Security</a>
          <Link href="/login" className="hover:text-fg-primary">Sign in</Link>
        </nav>
      </div>
      <div className="mx-auto max-w-[1360px] px-5 md:px-10">
        <p className="border-t border-border-hairline py-6 text-xs leading-relaxed text-fg-muted">
          LawLoop supports document analysis and compliance work. It is not a substitute for advice from a qualified lawyer.
        </p>
      </div>
    </footer>
  );
}

/* --------------------------------------------------------------------- page */

export function LandingPage() {
  const root = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = root.current;
    if (!el) return;
    gsap.registerPlugin(ScrollTrigger);
    // Mobile URL-bar show/hide resizes the viewport; recalculating then causes visible jumps.
    ScrollTrigger.config({ ignoreMobileResize: true });
    const mm = gsap.matchMedia();
    const cleanups: (() => void)[] = [];

    mm.add("(prefers-reduced-motion: no-preference)", () => {
      const q = gsap.utils.selector(el);
      const firstVisit = !preloadSkipped();

      /* Smooth, inertial scrolling driven by GSAP's ticker so ScrollTrigger stays in lockstep. */
      const lenis = new Lenis({ lerp: 0.1, smoothWheel: true, anchors: { offset: -72 }, autoRaf: false });
      lenis.on("scroll", ScrollTrigger.update);
      const raf = (time: number) => lenis.raf(time * 1000);
      gsap.ticker.add(raf);
      gsap.ticker.lagSmoothing(0);
      cleanups.push(() => {
        gsap.ticker.remove(raf);
        gsap.ticker.lagSmoothing(500, 33);
        lenis.destroy();
      });

      /* Hero intro: only after the loader on a first visit; returning visitors get the page as-is. */
      const runBars = () => {
        const a = animate(q("[data-hero-bar]"), { scaleY: [0, 1], duration: 700, ease: "outExpo", delay: stagger(140) });
        cleanups.push(() => a.pause());
      };
      if (firstVisit) {
        // Hold the bars empty inline: the CSS hidden state lifts as soon as the loader finishes.
        q("[data-hero-bar]").forEach((b) => (b.style.transform = "scaleY(0)"));
        const tl = gsap.timeline({ paused: true, defaults: { ease: "expo.out" } });
        // y is reset explicitly: GSAP would otherwise keep the CSS pre-hide offset as a pixel y.
        tl.fromTo(q("[data-hero-line] > span"), { yPercent: 105, y: 0 }, { yPercent: 0, y: 0, duration: 1.15, stagger: 0.09 })
          .fromTo(q("[data-hero-visual]"), { opacity: 0, y: 50, scale: 0.94 }, { opacity: 1, y: 0, scale: 1, duration: 1.5 }, 0.1)
          .fromTo(q("[data-hero-fade]"), { opacity: 0, y: 16 }, { opacity: 1, y: 0, duration: 0.9, stagger: 0.08 }, 0.35)
          .fromTo(q("[data-hero-float]"), { opacity: 0, y: 24 }, { opacity: 1, y: 0, duration: 1, stagger: 0.1 }, 0.55)
          .add(runBars, 0.9);
        lenis.stop(); // no scrolling under the loader (without toggling overflow, which shifts layout)
        const play = () => {
          lenis.start();
          tl.play();
        };
        window.addEventListener(PRELOAD_DONE_EVENT, play, { once: true });
        const fallback = window.setTimeout(play, 4000);
        cleanups.push(() => {
          window.removeEventListener(PRELOAD_DONE_EVENT, play);
          window.clearTimeout(fallback);
        });
      }

      /* Pointer parallax on the scales + gentle scroll drift. */
      const par = q("[data-hero-parallax]")[0];
      if (par && window.matchMedia("(pointer: fine)").matches) {
        const xTo = gsap.quickTo(par, "x", { duration: 0.9, ease: "power3" });
        const yTo = gsap.quickTo(par, "y", { duration: 0.9, ease: "power3" });
        const onMove = (e: PointerEvent) => {
          xTo((e.clientX / window.innerWidth - 0.5) * 22);
          yTo((e.clientY / window.innerHeight - 0.5) * 14);
        };
        window.addEventListener("pointermove", onMove, { passive: true });
        cleanups.push(() => window.removeEventListener("pointermove", onMove));
      }
      gsap.to(q("[data-hero-scroll]"), { yPercent: 10, ease: "none", scrollTrigger: { trigger: "#top", start: "top top", end: "bottom top", scrub: true } });

      /* Marquee: one continuous tween, paused while offscreen. */
      const track = q("[data-marquee]")[0];
      if (track) {
        const loop = gsap.to(track, { xPercent: -50, duration: 38, ease: "none", repeat: -1, force3D: true });
        ScrollTrigger.create({
          trigger: track,
          start: "top bottom",
          end: "bottom top",
          onToggle: (self) => (self.isActive ? loop.play() : loop.pause()),
        });
      }

      /* Section headings: masked line reveal. */
      q("[data-reveal-lines]").forEach((h) => {
        if (h.closest("#top")) return;
        gsap.fromTo(h.querySelectorAll(".mk-line-mask > span"), { yPercent: 105 }, {
          yPercent: 0,
          duration: 1.1,
          ease: "expo.out",
          stagger: 0.08,
          scrollTrigger: { trigger: h, start: "top 85%", once: true },
        });
      });

      /* Blocks rise in as they enter. */
      const blocks = q("[data-reveal]");
      gsap.set(blocks, { opacity: 0, y: 36 });
      ScrollTrigger.batch(blocks, {
        start: "top 88%",
        once: true,
        onEnter: (batch) => gsap.to(batch, { opacity: 1, y: 0, duration: 0.9, ease: "expo.out", stagger: 0.07 }),
      });

      /* Timeline line draws with scroll. */
      gsap.fromTo(q("[data-how-line]"), { scaleX: 0 }, { scaleX: 1, ease: "none", scrollTrigger: { trigger: "#how", start: "top 70%", end: "bottom 70%", scrub: true } });

      /* Fact counters (anime.js). */
      const counters = q("[data-count]");
      counters.forEach((c) => (c.textContent = "0"));
      ScrollTrigger.create({
        trigger: counters[0]?.closest("section") ?? el,
        start: "top 80%",
        once: true,
        onEnter: () =>
          counters.forEach((c, i) => {
            const target = Number(c.getAttribute("data-count"));
            const state = { v: 0 };
            const a = animate(state, {
              v: target,
              duration: 1400,
              delay: i * 120,
              ease: "outExpo",
              onUpdate: () => (c.textContent = String(Math.round(state.v))),
            });
            cleanups.push(() => a.pause());
          }),
      });
    });

    return () => {
      cleanups.forEach((fn) => fn());
      mm.revert();
    };
  }, []);

  return (
    <div ref={root} className="bg-mist-2 text-fg-primary">
      {/* Must run before the loader paints so returning visitors never see it. */}
      <script dangerouslySetInnerHTML={{ __html: PRELOAD_SKIP_SCRIPT }} />
      <Preloader />
      <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[60] focus:rounded-md focus:bg-surface focus:px-3 focus:py-2">
        Skip to content
      </a>
      <PublicNavbar />
      <main id="main">
        <Hero />
        <FormatsMarquee />
        <HowItWorks />
        <Proof />
        <Workspace />
        <Trust />
        <Facts />
        <FinalCta />
      </main>
      <Footer />
    </div>
  );
}
