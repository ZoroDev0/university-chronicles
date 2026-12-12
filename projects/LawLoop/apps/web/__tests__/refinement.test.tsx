import fs from "fs";
import path from "path";
import { render, screen, waitFor } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { citedSpan, escapeHtml, norm } from "@/lib/pdf-highlight";
import manifest from "@/app/manifest";
import type { UsageSummary } from "@/components/app/UsageChart";

jest.mock("@/lib/api-client", () => ({
  apiRequest: jest.fn(),
  errorMessage: (e: unknown) => String(e),
}));
jest.mock("next/link", () => ({ __esModule: true, default: ({ children, href, ...rest }: any) => <a href={href} {...rest}>{children}</a> }));

// eslint-disable-next-line @typescript-eslint/no-require-imports
const { apiRequest } = require("@/lib/api-client") as { apiRequest: jest.Mock };
// eslint-disable-next-line @typescript-eslint/no-require-imports
const { UsageChart } = require("@/components/app/UsageChart");

function withQuery(ui: React.ReactElement) {
  const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(<QueryClientProvider client={qc}>{ui}</QueryClientProvider>);
}

function summary(over: Partial<UsageSummary> = {}): UsageSummary {
  const day = { requests: 0, failed: 0, rate_limited: 0, input_tokens: 0, output_tokens: 0, total_tokens: 0 };
  const series = Array.from({ length: 30 }, (_, i) => ({ date: `2026-11-${String(i + 1).padStart(2, "0")}`, ...day }));
  return {
    range_days: 30,
    series,
    totals: { ...day },
    today: series[29],
    by_model: [],
    by_operation: {},
    recorded_since: null,
    all_time_requests: 0,
    budget: { daily_requests: null, source: null, used_today: 0, remaining_today: null, note: "A LawLoop limit." },
    provider_quota: {
      available: false,
      note: "Google does not expose remaining quota through the Gemini API.",
      usage_url: "https://aistudio.google.com/usage",
      rate_limits_url: "https://aistudio.google.com/rate-limit",
      docs_url: "https://ai.google.dev/gemini-api/docs/rate-limits",
    },
    config: { model: "gemini-3.5-flash", embedding_model: "gemini-embedding-001", gemini_key_present: true, ai_calls_enabled: true },
    ...over,
  };
}

describe("PDF citation highlighting", () => {
  const quote = norm("Neither party's aggregate liability shall exceed the fees paid in the 12 months preceding the claim.");

  it("marks the cited run of words inside a longer text-layer line", () => {
    const line = "37.2 Limitation of Liability. Neither party's aggregate liability shall exceed the fees paid in the";
    const span = citedSpan(line, quote);
    expect(span).not.toBeNull();
    expect(line.slice(span![0], span![1])).toBe("Neither party's aggregate liability shall exceed the fees paid in the");
  });

  it("does not light up unrelated lines or short common phrases", () => {
    expect(citedSpan("Either party may terminate on 60 days notice.", quote)).toBeNull();
    expect(citedSpan("in the", quote)).toBeNull();
  });

  it("escapes text before it is injected into the text layer", () => {
    expect(escapeHtml(`<b>"x" & 'y'</b>`)).toBe("&lt;b&gt;&quot;x&quot; &amp; &#39;y&#39;&lt;/b&gt;");
  });
});

describe("Gemini usage graph", () => {
  beforeEach(() => apiRequest.mockReset());

  it("shows an honest empty state and never invents a quota", async () => {
    apiRequest.mockResolvedValue(summary());
    withQuery(<UsageChart />);
    expect(await screen.findByText(/No Gemini requests in the last 30 days/)).toBeInTheDocument();
    expect(screen.getByText(/Opening this page never calls the API/)).toBeInTheDocument();
    expect(screen.getByText(/does not expose remaining quota/)).toBeInTheDocument();
    expect(screen.queryByText(/quota remaining|% of quota|remaining quota:/i)).toBeNull();
    expect(apiRequest).toHaveBeenCalledWith("/api/usage/summary?days=30");
  });

  it("plots observed usage and labels the budget as a LawLoop setting", async () => {
    const s = summary();
    s.series[29] = { ...s.series[29], requests: 4, failed: 1, input_tokens: 900, output_tokens: 300, total_tokens: 1200 };
    s.today = s.series[29];
    s.totals = { requests: 4, failed: 1, rate_limited: 0, input_tokens: 900, output_tokens: 300, total_tokens: 1200 };
    s.budget = { daily_requests: 20, source: "administrator", used_today: 4, remaining_today: 16, note: "A LawLoop limit." };
    apiRequest.mockResolvedValue(s);
    withQuery(<UsageChart />);
    expect(await screen.findByText(/LawLoop daily budget · 20/)).toBeInTheDocument();
    expect(screen.getByText(/LawLoop budget: 4\/20 today/)).toBeInTheDocument();
    expect(screen.getByRole("img", { name: /4 requests over 30 days/ })).toBeInTheDocument();
  });
});

describe("evaluation lab", () => {
  it("does not start any run when the page loads", async () => {
    apiRequest.mockReset();
    apiRequest.mockImplementation((url: string) => Promise.resolve(url.includes("tool-comparisons") || url.includes("experiments") ? [] : []));
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const EvaluationPage = require("@/app/app/evaluation/page").default;
    withQuery(<EvaluationPage />);
    await waitFor(() => expect(apiRequest).toHaveBeenCalled());
    const posts = apiRequest.mock.calls.filter(([, init]) => init && (init as RequestInit).method && (init as RequestInit).method !== "GET");
    expect(posts).toEqual([]);
    expect(screen.getByText(/Nothing runs when this page opens/)).toBeInTheDocument();
  });
});

describe("brand assets", () => {
  const web = path.resolve(__dirname, "..");

  it("ships the favicon set Next.js serves from app/", () => {
    for (const f of ["app/favicon.ico", "app/icon.svg", "app/apple-icon.png", "public/icon-192.png", "public/icon-512.png"]) {
      expect(fs.existsSync(path.join(web, f))).toBe(true);
    }
    expect(fs.readFileSync(path.join(web, "app/icon.svg"), "utf8")).toContain("#ff7a3d");
  });

  it("declares manifest icons that exist", () => {
    const m = manifest();
    expect(m.name).toBe("LawLoop");
    for (const icon of m.icons ?? []) expect(fs.existsSync(path.join(web, "public", icon.src))).toBe(true);
  });
});
