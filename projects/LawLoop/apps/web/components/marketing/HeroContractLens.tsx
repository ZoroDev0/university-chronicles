"use client";

import { useState, useEffect, useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";
import gsap from "gsap";
import { CheckCircle2, AlertTriangle, FileText, ShieldCheck, ArrowUpRight } from "lucide-react";
import { ValidationStatusBadge } from "@/components/ui/badge";

interface Specimen {
  id: string;
  clauseId: string;
  page: number;
  category: string;
  heading: string;
  question: string;
  excerptBefore: string;
  highlightedQuote: string;
  excerptAfter: string;
  answer: string;
  status: "verified" | "human_review_required" | "not_found";
  checks: { label: string; pass: boolean }[];
}

const SPECIMENS: Specimen[] = [
  {
    id: "payment",
    clauseId: "4.2",
    page: 12,
    category: "Payment & Invoicing",
    heading: "Section 4.2 — Remittance Window & Late Interest",
    question: "What is the payment deadline for undisputed invoices?",
    excerptBefore:
      "Invoices shall be issued electronically on the first business day of each calendar quarter. ",
    highlightedQuote:
      "Client shall remit payment for all undisputed fees within thirty (30) calendar days of the invoice receipt date.",
    excerptAfter:
      " Undisputed amounts remaining unpaid past due shall accrue interest at 1.0% per month.",
    answer:
      "Undisputed fees must be paid within 30 calendar days from the invoice receipt date.",
    status: "verified",
    checks: [
      { label: "Exact substring match on page 12", pass: true },
      { label: "Clause ID 4.2 exists in index", pass: true },
      { label: "Numeric token '30' grounded in quote", pass: true },
    ],
  },
  {
    id: "liability",
    clauseId: "9.2",
    page: 27,
    category: "Limitation of Liability",
    heading: "Section 9.2 — Aggregate Liability Cap & Carve-Outs",
    question: "Does the general 12-month fee cap apply to data breach claims?",
    excerptBefore:
      "Subject to Section 9.3, aggregate liability shall not exceed fees paid in the preceding twelve (12) months. ",
    highlightedQuote:
      "Data Protection breaches under Schedule C are subject to a separate Super-Cap equal to two times (2x) the annual fees, except where caused by wilful misconduct.",
    excerptAfter:
      " Neither party excludes liability where prohibited by applicable statute.",
    answer:
      "No. Data protection breaches under Schedule C carry a separate 2x annual fees super-cap, with an exception for wilful misconduct. Ambiguity around sub-processor fault routes to human review.",
    status: "human_review_required",
    checks: [
      { label: "Exact quote match on page 27", pass: true },
      { label: "Cross-reference Schedule C detected", pass: true },
      { label: "Exception scope requires legal reviewer", pass: false },
    ],
  },
  {
    id: "abstention",
    clauseId: "—",
    page: 0,
    category: "Abstention Protocol",
    heading: "No Supporting Clause in Uploaded Agreement",
    question: "What fee applies if Client hires Provider's engineers directly?",
    excerptBefore:
      "Top retrieved sections (Section 14.1 Independent Contractors; Section 11.4 Confidentiality) ",
    highlightedQuote:
      "contain no non-solicitation covenant or employee buyout fee schedule anywhere in the 50-page agreement.",
    excerptAfter:
      " Retrieval similarity fell below grounding threshold; general legal assumptions blocked.",
    answer:
      "Not found in the supplied document. The uploaded agreement does not specify any non-solicitation restriction or buyout fee for hiring personnel.",
    status: "not_found",
    checks: [
      { label: "Zero invented clauses or fees", pass: true },
      { label: "Explicit abstention returned", pass: true },
      { label: "Logged to Audit Trail & Review Queue", pass: true },
    ],
  },
];

export function HeroContractLens() {
  const [activeIndex, setActiveIndex] = useState(0);
  const lensRef = useRef<HTMLDivElement>(null);
  const specimen = SPECIMENS[activeIndex];

  useEffect(() => {
    const ctx = gsap.context(() => {
      gsap.fromTo(
        ".lens-scanline",
        { scaleX: 0, transformOrigin: "left center" },
        { scaleX: 1, duration: 0.75, ease: "power3.out" }
      );
    }, lensRef);
    return () => ctx.revert();
  }, [activeIndex]);

  return (
    <div
      ref={lensRef}
      className="relative border border-border-hairline bg-surface rounded-lg shadow-[0_24px_64px_-32px_rgba(17,19,24,0.18)] overflow-hidden"
    >
      {/* Top Specimen Telemetry Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border-hairline bg-recessed/70 px-4 py-2.5">
        <div className="flex items-center gap-2 font-mono text-[11px] uppercase tracking-[0.12em] text-fg-secondary">
          <FileText className="h-3.5 w-3.5 text-cobalt" />
          <span>Interactive Pipeline Specimen</span>
          <span className="text-border-hairline">|</span>
          <span className="text-fg-muted">Illustrative Walkthrough</span>
        </div>
        <div className="flex items-center gap-1">
          {SPECIMENS.map((item, idx) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setActiveIndex(idx)}
              className={`px-2.5 py-1 font-mono text-[11px] uppercase tracking-[0.06em] rounded-sm transition-colors cursor-pointer ${
                idx === activeIndex
                  ? "bg-ink text-fg-on-ink"
                  : "text-fg-secondary hover:bg-surface hover:text-fg-primary"
              }`}
            >
              {idx === 0 ? "01 Verified" : idx === 1 ? "02 Escalated" : "03 Abstained"}
            </button>
          ))}
        </div>
      </div>

      {/* Main Split: Left Archival Contract Folio / Right Independent Verification Output */}
      <div className="grid grid-cols-1 lg:grid-cols-12 divide-y lg:divide-y-0 lg:divide-x divide-border-hairline">
        {/* Left: Contract Folio */}
        <div className="lg:col-span-6 p-5 md:p-6 bg-canvas/55 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between font-mono text-[11px] text-fg-muted">
              <span>SYNTHETIC MSA · 50 PAGES</span>
              <span>
                {specimen.page > 0
                  ? `CLAUSE ${specimen.clauseId} · PAGE ${specimen.page}`
                  : "NO MATCHING CLAUSE"}
              </span>
            </div>

            <div className="lens-scanline mt-3 h-[1px] w-full bg-ink/15" />

            <AnimatePresence mode="wait">
              <motion.div
                key={specimen.id}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
                transition={{ duration: 0.28 }}
                className="mt-4"
              >
                <div className="font-mono text-[10px] uppercase tracking-[0.14em] text-cobalt">
                  {specimen.category}
                </div>
                <h3 className="mt-1 font-serif text-xl text-fg-primary">
                  {specimen.heading}
                </h3>

                <div className="mt-4 rounded-md border border-border-hairline bg-surface p-4 text-[13.5px] leading-relaxed text-fg-secondary">
                  <span>{specimen.excerptBefore}</span>
                  <mark
                    className={`rounded-sm px-1 py-0.5 font-medium text-fg-primary ${
                      specimen.status === "verified"
                        ? "bg-cobalt-soft ring-1 ring-cobalt/25"
                        : specimen.status === "human_review_required"
                        ? "bg-warning-soft ring-1 ring-warning/30"
                        : "bg-recessed ring-1 border-border-hairline"
                    }`}
                  >
                    {specimen.highlightedQuote}
                  </mark>
                  <span>{specimen.excerptAfter}</span>
                </div>
              </motion.div>
            </AnimatePresence>
          </div>

          <div className="mt-5 pt-3 border-t border-border-hairline flex items-center justify-between font-mono text-[11px] text-fg-muted">
            <span>SOURCE: PYMUPDF TEXT + BBOX</span>
            <span className="inline-flex items-center gap-1 text-fg-secondary">
              PROMPT P03-v1.0 <ArrowUpRight className="h-3 w-3" />
            </span>
          </div>
        </div>

        {/* Right: Structured Grounded Answer & Independent Validator */}
        <div className="lg:col-span-6 p-5 md:p-6 bg-ink text-fg-on-ink flex flex-col justify-between">
          <AnimatePresence mode="wait">
            <motion.div
              key={specimen.id}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.28 }}
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="font-mono text-[10px] uppercase tracking-[0.16em] text-fg-on-ink/50">
                  Query &amp; Validation Output
                </span>
                <ValidationStatusBadge status={specimen.status} />
              </div>

              <div className="mt-3 rounded-md border border-border-ink bg-ink-elevated px-3.5 py-2.5">
                <div className="font-mono text-[10px] uppercase tracking-[0.12em] text-fg-on-ink/45">
                  User Question
                </div>
                <p className="mt-1 text-sm text-fg-on-ink font-medium">
                  {specimen.question}
                </p>
              </div>

              <div className="mt-4">
                <div className="font-mono text-[10px] uppercase tracking-[0.12em] text-fg-on-ink/45">
                  Grounded Answer
                </div>
                <p className="mt-1.5 text-sm leading-relaxed text-fg-on-ink/90">
                  {specimen.answer}
                </p>
              </div>

              <div className="mt-4 space-y-2 border-t border-border-ink pt-4">
                <div className="flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-[0.14em] text-fg-on-ink/55">
                  <ShieldCheck className="h-3.5 w-3.5 text-blue-400" />
                  Independent Backend Verification
                </div>
                {specimen.checks.map((check) => (
                  <div
                    key={check.label}
                    className="flex items-center justify-between text-xs text-fg-on-ink/80"
                  >
                    <span className="flex items-center gap-2">
                      {check.pass ? (
                        <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400 shrink-0" />
                      ) : (
                        <AlertTriangle className="h-3.5 w-3.5 text-amber-400 shrink-0" />
                      )}
                      {check.label}
                    </span>
                    <span className="font-mono text-[10px] uppercase text-fg-on-ink/45">
                      {check.pass ? "PASS" : "ROUTE HITL"}
                    </span>
                  </div>
                ))}
              </div>
            </motion.div>
          </AnimatePresence>

          <div className="mt-5 pt-3 border-t border-border-ink flex items-center justify-between font-mono text-[10px] uppercase tracking-[0.12em] text-fg-on-ink/45">
            <span>No Unverified Claims</span>
            <span>Audit Hash Logged</span>
          </div>
        </div>
      </div>
    </div>
  );
}
