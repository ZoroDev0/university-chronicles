"use client";

import { useMemo, useState } from "react";

type Day = { date: string; questions: number; verified: number; review: number };

/** Single-series bar chart of questions per UTC day for the last 30 days. No legend (one series); hover tooltip + table view. */
export function DailyChart({ data, days = 30 }: { data: Day[]; days?: number }) {
  const [hover, setHover] = useState<number | null>(null);
  const [showTable, setShowTable] = useState(false);

  const series = useMemo(() => {
    const byDate = new Map(data.map((d) => [d.date, d]));
    const out: Day[] = [];
    const today = new Date();
    for (let i = days - 1; i >= 0; i--) {
      const d = new Date(Date.UTC(today.getUTCFullYear(), today.getUTCMonth(), today.getUTCDate() - i));
      const key = d.toISOString().slice(0, 10);
      out.push(byDate.get(key) ?? { date: key, questions: 0, verified: 0, review: 0 });
    }
    return out;
  }, [data, days]);

  const max = Math.max(1, ...series.map((d) => d.questions));
  const total = series.reduce((a, d) => a + d.questions, 0);
  const fmt = (iso: string) => new Date(`${iso}T00:00:00Z`).toLocaleDateString(undefined, { month: "short", day: "numeric", timeZone: "UTC" });

  if (total === 0) return <p className="py-8 text-center text-sm text-fg-muted">No questions in the last {days} days.</p>;

  const H = 160;
  return (
    <div>
      <div className="relative">
        {/* recessive gridline at max */}
        <div className="pointer-events-none absolute inset-x-0 top-0 border-t border-dashed border-border-hairline" />
        <span className="pointer-events-none absolute -top-2 right-0 bg-surface pl-1 font-mono text-[10px] text-fg-muted">{max}</span>
        <div className="flex items-end gap-[2px]" style={{ height: H }} role="img" aria-label={`${total} questions over the last ${days} days`}>
          {series.map((d, i) => (
            <div
              key={d.date}
              className="relative flex h-full flex-1 items-end"
              onMouseEnter={() => setHover(i)}
              onMouseLeave={() => setHover(null)}
            >
              <div
                className="w-full rounded-t-[4px] transition-opacity"
                style={{
                  height: d.questions ? Math.max(3, (d.questions / max) * H) : 0,
                  background: "var(--cobalt)",
                  opacity: hover === null || hover === i ? 1 : 0.45,
                }}
              />
              {hover === i && (
                <div className="pointer-events-none absolute bottom-full left-1/2 z-10 mb-2 -translate-x-1/2 whitespace-nowrap rounded-md border border-border-hairline bg-surface px-2.5 py-1.5 text-xs shadow-sm">
                  <div className="font-medium text-fg-primary">{fmt(d.date)}</div>
                  <div className="text-fg-secondary">
                    {d.questions} questions · {d.verified} verified · {d.review} to review
                  </div>
                </div>
              )}
            </div>
          ))}
        </div>
        <div className="mt-1.5 flex justify-between border-t border-border-hairline pt-1.5 font-mono text-[10px] text-fg-muted">
          <span>{fmt(series[0].date)}</span>
          <span>{fmt(series[series.length - 1].date)} (UTC)</span>
        </div>
      </div>
      <button type="button" onClick={() => setShowTable((v) => !v)} className="mt-3 text-xs text-fg-secondary underline underline-offset-2">
        {showTable ? "Hide table" : "Show as table"}
      </button>
      {showTable && (
        <table className="mt-2 w-full text-left text-xs">
          <thead className="text-fg-muted">
            <tr>
              <th className="py-1 font-medium">Date</th>
              <th className="py-1 font-medium">Questions</th>
              <th className="py-1 font-medium">Verified</th>
              <th className="py-1 font-medium">To review</th>
            </tr>
          </thead>
          <tbody className="font-mono text-fg-secondary">
            {series
              .filter((d) => d.questions)
              .map((d) => (
                <tr key={d.date} className="border-t border-border-hairline">
                  <td className="py-1">{d.date}</td>
                  <td className="py-1">{d.questions}</td>
                  <td className="py-1">{d.verified}</td>
                  <td className="py-1">{d.review}</td>
                </tr>
              ))}
          </tbody>
        </table>
      )}
    </div>
  );
}
