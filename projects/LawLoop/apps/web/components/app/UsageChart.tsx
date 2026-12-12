"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { ArrowUpRight } from "lucide-react";
import { apiRequest } from "@/lib/api-client";
import { cn } from "@/lib/utils";

export type UsageDay = {
  date: string;
  requests: number;
  failed: number;
  rate_limited: number;
  input_tokens: number;
  output_tokens: number;
  total_tokens: number;
};

export type UsageSummary = {
  range_days: number;
  series: UsageDay[];
  totals: Omit<UsageDay, "date">;
  today: UsageDay;
  by_model: { model: string; requests: number; total_tokens: number }[];
  by_operation: Record<string, number>;
  recorded_since: string | null;
  all_time_requests: number;
  budget: { daily_requests: number | null; source: string | null; used_today: number; remaining_today: number | null; note: string };
  provider_quota: { available: false; note: string; usage_url: string; rate_limits_url: string; docs_url: string };
  config: { model: string; embedding_model: string; gemini_key_present: boolean; ai_calls_enabled: boolean };
};

const nf = new Intl.NumberFormat();
const compact = new Intl.NumberFormat(undefined, { notation: "compact", maximumFractionDigits: 1 });
const fmtDay = (iso: string) => new Date(`${iso}T00:00:00Z`).toLocaleDateString(undefined, { month: "short", day: "numeric", timeZone: "UTC" });

/**
 * Observed Gemini usage: requests or tokens per UTC day (one series, so no legend).
 * Values come from LawLoop's own request log with Google's usage metadata. The optional
 * budget line is a LawLoop setting; Google's account quota is never estimated here.
 */
export function UsageChart() {
  const [days, setDays] = useState<7 | 30>(30);
  const [metric, setMetric] = useState<"requests" | "tokens">("requests");
  const [hover, setHover] = useState<number | null>(null);
  const [table, setTable] = useState(false);

  const { data, isLoading, error } = useQuery<UsageSummary>({
    queryKey: ["usage", days],
    queryFn: () => apiRequest<UsageSummary>(`/api/usage/summary?days=${days}`),
    refetchInterval: 60_000,
  });

  const values = useMemo(
    () => (data?.series ?? []).map((d) => (metric === "requests" ? d.requests : d.total_tokens)),
    [data, metric]
  );
  const budget = metric === "requests" ? data?.budget.daily_requests ?? null : null;
  const max = Math.max(1, ...values, budget ?? 0);
  const H = 168;

  const toggle = (active: boolean) =>
    cn("h-7 rounded-md px-2.5 text-[12px] transition-colors", active ? "bg-recessed text-fg-primary" : "text-fg-muted hover:text-fg-primary");

  return (
    <section aria-labelledby="usage-title">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 id="usage-title" className="text-[15px] font-medium tracking-[-0.01em] text-fg-primary">
            Gemini usage
          </h2>
          <p className="mt-0.5 text-[12.5px] text-fg-muted">Requests LawLoop sent and the tokens Google reported, per UTC day.</p>
        </div>
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-0.5" role="group" aria-label="Measure">
            <button type="button" className={toggle(metric === "requests")} aria-pressed={metric === "requests"} onClick={() => setMetric("requests")}>
              Requests
            </button>
            <button type="button" className={toggle(metric === "tokens")} aria-pressed={metric === "tokens"} onClick={() => setMetric("tokens")}>
              Tokens
            </button>
          </div>
          <div className="flex items-center gap-0.5" role="group" aria-label="Range">
            {([7, 30] as const).map((d) => (
              <button key={d} type="button" className={toggle(days === d)} aria-pressed={days === d} onClick={() => setDays(d)}>
                {d}d
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Headline figures */}
      <dl className="mt-5 grid grid-cols-2 gap-x-6 gap-y-4 sm:grid-cols-4">
        {[
          ["Requests today", data ? nf.format(data.today.requests) : "–"],
          [`Requests · ${days}d`, data ? nf.format(data.totals.requests) : "–"],
          [`Tokens · ${days}d`, data ? compact.format(data.totals.total_tokens) : "–", data ? `${compact.format(data.totals.input_tokens)} in · ${compact.format(data.totals.output_tokens)} out` : ""],
          ["Failed · rate-limited", data ? `${nf.format(data.totals.failed)} · ${nf.format(data.totals.rate_limited)}` : "–"],
        ].map(([k, v, sub]) => (
          <div key={k}>
            <dt className="text-[11.5px] text-fg-muted">{k}</dt>
            <dd className="mt-0.5 font-display text-[1.45rem] font-medium tracking-[-0.03em] text-fg-primary tabular-nums">{v}</dd>
            {sub && <dd className="text-[11px] text-fg-muted">{sub}</dd>}
          </div>
        ))}
      </dl>

      <div className="mt-6">
        {error ? (
          <p className="py-10 text-center text-sm text-fg-muted">Usage could not be loaded.</p>
        ) : isLoading || !data ? (
          <div className="h-[168px] animate-pulse rounded-md bg-recessed/60" />
        ) : data.totals.requests === 0 ? (
          <div className="flex h-[168px] flex-col items-center justify-center border-y border-dashed border-border-hairline text-center">
            <p className="text-sm text-fg-secondary">No Gemini requests in the last {days} days.</p>
            <p className="mt-1 max-w-sm text-[12px] text-fg-muted">
              Usage appears here after a question is asked or a document is embedded. Opening this page never calls the API.
            </p>
          </div>
        ) : (
          <div className="relative">
            <div className="pointer-events-none absolute inset-x-0 top-0 border-t border-border-hairline" />
            <span className="pointer-events-none absolute -top-2 left-0 bg-canvas pr-1 font-mono text-[10px] text-fg-muted">{compact.format(max)}</span>
            {budget != null && (
              <div className="pointer-events-none absolute inset-x-0 z-[1] border-t border-dashed border-fg-secondary" style={{ bottom: (budget / max) * H + 0 }}>
                <span className="absolute -top-4 right-0 bg-canvas pl-1 text-[10.5px] text-fg-secondary">LawLoop daily budget · {budget}</span>
              </div>
            )}
            <div className="flex items-end gap-[2px]" style={{ height: H }} role="img" aria-label={`${nf.format(metric === "requests" ? data.totals.requests : data.totals.total_tokens)} ${metric} over ${days} days`}>
              {data.series.map((d, i) => {
                const v = values[i];
                return (
                  <div key={d.date} className="relative flex h-full flex-1 items-end" onMouseEnter={() => setHover(i)} onMouseLeave={() => setHover(null)}>
                    <div
                      className="w-full rounded-t-[4px] transition-opacity"
                      style={{ height: v ? Math.max(3, (v / max) * H) : 0, background: "var(--fg-primary)", opacity: hover === null || hover === i ? 0.85 : 0.3 }}
                    />
                    {hover === i && (
                      <div
                        className={cn(
                          "pointer-events-none absolute bottom-full z-10 mb-2 whitespace-nowrap rounded-md border border-border-hairline bg-surface px-2.5 py-1.5 text-[11.5px] shadow-[var(--shadow-float)]",
                          i < 4 ? "left-0" : i > data.series.length - 5 ? "right-0" : "left-1/2 -translate-x-1/2"
                        )}
                      >
                        <div className="font-medium text-fg-primary">{fmtDay(d.date)}</div>
                        <div className="text-fg-secondary">
                          {nf.format(d.requests)} requests
                          {d.failed ? ` · ${d.failed} failed` : ""}
                          {d.rate_limited ? ` · ${d.rate_limited} rate-limited` : ""}
                        </div>
                        <div className="text-fg-muted">
                          {nf.format(d.input_tokens)} in · {nf.format(d.output_tokens)} out · {nf.format(d.total_tokens)} total
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
            <div className="mt-1.5 flex justify-between border-t border-border-strong pt-1.5 font-mono text-[10px] text-fg-muted">
              <span>{fmtDay(data.series[0].date)}</span>
              <span>{fmtDay(data.series[data.series.length - 1].date)} (UTC)</span>
            </div>
          </div>
        )}
      </div>

      {data && (
        <div className="mt-4 flex flex-wrap items-start justify-between gap-x-8 gap-y-3 text-[12px] leading-relaxed text-fg-muted">
          <p className="max-w-xl">
            {data.provider_quota.note}{" "}
            <a href={data.provider_quota.usage_url} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-0.5 text-fg-secondary underline underline-offset-2 hover:text-fg-primary">
              Usage <ArrowUpRight className="h-3 w-3" />
            </a>{" "}
            ·{" "}
            <a href={data.provider_quota.rate_limits_url} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-0.5 text-fg-secondary underline underline-offset-2 hover:text-fg-primary">
              Rate limits <ArrowUpRight className="h-3 w-3" />
            </a>
          </p>
          <p className="shrink-0">
            {data.budget.daily_requests != null ? (
              <>
                LawLoop budget: {data.budget.used_today}/{data.budget.daily_requests} today ·{" "}
              </>
            ) : (
              <>No LawLoop budget set · </>
            )}
            <Link href="/app/settings#ai-usage" className="text-fg-secondary underline underline-offset-2 hover:text-fg-primary">
              Configure
            </Link>
            <button type="button" onClick={() => setTable((t) => !t)} className="ml-3 text-fg-secondary underline underline-offset-2 hover:text-fg-primary">
              {table ? "Hide table" : "Table"}
            </button>
          </p>
        </div>
      )}

      {table && data && (
        <div className="mt-3 overflow-x-auto">
          <table className="w-full min-w-[520px] text-left text-[12px]">
            <thead className="text-fg-muted">
              <tr>
                {["Date (UTC)", "Requests", "Failed", "Rate-limited", "Input tokens", "Output tokens", "Total"].map((h) => (
                  <th key={h} className="py-1.5 pr-3 font-medium">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody className="font-mono text-fg-secondary">
              {data.series.filter((d) => d.requests).map((d) => (
                <tr key={d.date} className="border-t border-border-hairline">
                  <td className="py-1.5 pr-3">{d.date}</td>
                  <td className="py-1.5 pr-3">{d.requests}</td>
                  <td className="py-1.5 pr-3">{d.failed}</td>
                  <td className="py-1.5 pr-3">{d.rate_limited}</td>
                  <td className="py-1.5 pr-3">{nf.format(d.input_tokens)}</td>
                  <td className="py-1.5 pr-3">{nf.format(d.output_tokens)}</td>
                  <td className="py-1.5 pr-3">{nf.format(d.total_tokens)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
