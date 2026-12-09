"use client";

import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { FileSearch, GitCompareArrows, MessageCircleQuestion, ReceiptText, ShieldAlert, Timer } from "lucide-react";
import type { User } from "@/types/api";
import { firstName } from "@/hooks/use-auth";
import { cn } from "@/lib/utils";

export type SuggestionKey = "analyse" | "payment" | "termination" | "liability" | "compare" | "ask";

type Suggestion = {
  key: SuggestionKey;
  label: string;
  /** Label used once a document is attached, phrased about "this" agreement. */
  docLabel?: string;
  icon: React.ComponentType<{ className?: string }>;
  prompt: string;
  needs: "upload" | "library" | "library-multi" | "any";
  /** Which state the chip is offered in. */
  when: "always" | "no-docs" | "docs" | "multi";
};

export const SUGGESTIONS: Suggestion[] = [
  {
    key: "analyse",
    label: "Analyse a contract",
    docLabel: "Summarise this agreement",
    icon: FileSearch,
    prompt: "Give me a structured overview of this contract: the parties, term, payment obligations, termination rights, liability limits, and anything unusual I should look at closely.",
    needs: "upload",
    when: "always",
  },
  {
    key: "payment",
    label: "Find a payment clause",
    docLabel: "Payment terms",
    icon: ReceiptText,
    prompt: "What are the payment terms? Include deadlines, amounts, invoicing requirements and any late-payment consequences.",
    needs: "library",
    when: "always",
  },
  {
    key: "termination",
    label: "Review termination conditions",
    docLabel: "Termination rights",
    icon: Timer,
    prompt: "Under what conditions can each party terminate this agreement? Include notice periods, cure periods and what happens after termination.",
    needs: "library",
    when: "always",
  },
  {
    key: "liability",
    label: "Liability and indemnity",
    icon: ShieldAlert,
    prompt: "What are the limitation of liability and indemnification terms? Include any caps, exclusions and carve-outs.",
    needs: "library",
    when: "docs",
  },
  {
    key: "compare",
    label: "Compare two documents",
    docLabel: "Compare these documents",
    icon: GitCompareArrows,
    prompt: "Compare these documents. Where do their payment, liability and termination terms differ?",
    needs: "library-multi",
    when: "multi",
  },
  {
    key: "ask",
    label: "Ask about an agreement",
    icon: MessageCircleQuestion,
    prompt: "",
    needs: "any",
    when: "no-docs",
  },
];

function offered(s: Suggestion, sourceCount: number): boolean {
  switch (s.when) {
    case "always":
      return true;
    case "no-docs":
      return sourceCount === 0;
    case "docs":
      return sourceCount > 0;
    case "multi":
      return sourceCount === 0 || sourceCount > 1;
  }
}

export function greetingFor(user: User | null): string | null {
  const pref = user?.preferences?.greeting ?? "time_of_day";
  if (pref === "off") return null;
  const name = firstName(user);
  if (pref === "simple") return name ? `Hello, ${name}.` : "Hello.";
  let hour = new Date().getHours();
  const tz = user?.preferences?.timezone;
  if (tz) {
    try {
      hour = Number(new Intl.DateTimeFormat("en-GB", { hour: "numeric", hourCycle: "h23", timeZone: tz }).format(new Date()));
    } catch {
      /* invalid zone: fall back to the browser clock */
    }
  }
  const part = hour < 5 ? "Good evening" : hour < 12 ? "Good morning" : hour < 18 ? "Good afternoon" : "Good evening";
  return name ? `${part}, ${name}.` : `${part}.`;
}

export function Welcome({ user }: { user: User | null; onSuggestion?: (key: SuggestionKey) => void }) {
  // Computed after mount so the greeting reflects the visitor's clock, not the server's.
  const [greeting, setGreeting] = useState<string | null | undefined>(undefined);
  useEffect(() => setGreeting(greetingFor(user)), [user]);

  return (
    <div className="mx-auto w-full max-w-[720px]">
      <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}>
        <p className="type-greeting min-h-[1.1em] text-fg-primary">{greeting ?? " "}</p>
        <h2 className="mt-2 text-[1.35rem] font-normal leading-snug tracking-[-0.02em] text-fg-secondary md:text-[1.55rem]">
          What would you like to understand today?
        </h2>
      </motion.div>
    </div>
  );
}

/** Quick-start prompts as a single row of chips; they adapt once documents are attached. */
export function SuggestionRow({ onSuggestion, sourceCount = 0 }: { onSuggestion: (key: SuggestionKey) => void; sourceCount?: number }) {
  const items = SUGGESTIONS.filter((s) => offered(s, sourceCount));
  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ delay: 0.15, duration: 0.35 }}
      className="mt-4 flex flex-wrap justify-center gap-2"
      role="group"
      aria-label="Suggested questions"
    >
      {items.map((s) => (
        <button
          key={s.key}
          type="button"
          onClick={() => onSuggestion(s.key)}
          className={cn(
            "group inline-flex h-8 items-center gap-1.5 rounded-full border border-border-hairline px-3 text-[13px] text-fg-secondary",
            "transition-colors hover:border-border-strong hover:text-fg-primary"
          )}
        >
          <s.icon className="h-3.5 w-3.5 text-fg-muted transition-colors group-hover:text-ember" />
          {sourceCount > 0 && s.docLabel ? s.docLabel : s.label}
        </button>
      ))}
    </motion.div>
  );
}

/** Greeting line for non-chat pages (Overview). */
export function Greeting({ user }: { user: User | null }) {
  const [greeting, setGreeting] = useState<string | null>(null);
  useEffect(() => setGreeting(greetingFor(user)), [user]);
  return (
    <div>
      <p className="type-greeting text-fg-primary">{greeting ?? " "}</p>
      <p className="mt-2 text-sm text-fg-secondary">Your conversations, documents and the evidence behind every answer.</p>
    </div>
  );
}
