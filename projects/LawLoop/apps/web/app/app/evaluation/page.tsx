"use client";

import Link from "next/link";
import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  AlertCircle,
  ArrowUpRight,
  CheckCircle2,
  FlaskConical,
  Play,
  Repeat,
  Scale,
  XCircle,
} from "lucide-react";
import { apiRequest, ApiError } from "@/lib/api-client";
import type {
  EvaluationDataset,
  ExperimentSummary,
  ToolComparisonData,
} from "@/types/api";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  Dialog,
  DialogContent,
  Input,
  Textarea,
} from "@/components/ui/primitives";

/** Each case = 1 query embedding + 1 grounded answer. Failed attempts may retry up to twice more. */
const REQUESTS_PER_CASE = 2;
const MAX_RETRIES_PER_CASE = 2;

type PendingRun = { title: string; cases: number; run: () => void };

function ConfirmRunDialog({ pending, onClose }: { pending: PendingRun | null; onClose: () => void }) {
  const expected = (pending?.cases ?? 0) * REQUESTS_PER_CASE;
  const worst = (pending?.cases ?? 0) * (REQUESTS_PER_CASE + MAX_RETRIES_PER_CASE);
  return (
    <Dialog open={Boolean(pending)} onOpenChange={(o) => !o && onClose()}>
      <DialogContent title={pending?.title ?? ""} description="This sends real requests to the Gemini API.">
        <dl className="grid grid-cols-2 gap-4 border-y border-border-hairline py-4 text-sm">
          <div>
            <dt className="text-xs text-fg-muted">Cases to answer</dt>
            <dd className="mt-0.5 font-display text-2xl font-medium tracking-[-0.03em] text-fg-primary">{pending?.cases}</dd>
          </div>
          <div>
            <dt className="text-xs text-fg-muted">Estimated Gemini requests</dt>
            <dd className="mt-0.5 font-display text-2xl font-medium tracking-[-0.03em] text-fg-primary">
              ≈ {expected}
              <span className="ml-1.5 text-xs font-normal text-fg-muted">up to {worst} with retries</span>
            </dd>
          </div>
        </dl>
        <p className="mt-3 text-xs leading-relaxed text-fg-muted">
          Estimate: one embedding and one answer per case. Free-tier keys have low per-minute limits; large runs may be rate-limited part-way, and any
          LawLoop daily budget set in Settings still applies.
        </p>
        <div className="mt-5 flex justify-end gap-2">
          <Button variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button
            onClick={() => {
              pending?.run();
              onClose();
            }}
          >
            Run {pending?.cases === 1 ? "1 case" : `${pending?.cases} cases`}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
import { Badge, ValidationStatusBadge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { formatMs, formatPercent } from "@/lib/utils";

const CATEGORIES = [
  "",
  "direct_extraction",
  "payment",
  "termination",
  "liability",
  "multi_clause",
  "ambiguous",
  "missing_information",
  "contradictory_information",
  "unsupported",
];

export default function EvaluationLabPage() {
  const queryClient = useQueryClient();
  const [activeTab, setActiveTab] = useState<"bank" | "tenrun" | "compare">("bank");
  const [categoryFilter, setCategoryFilter] = useState("");
  const [selectedTenRunCaseId, setSelectedTenRunCaseId] = useState("");
  const [tenRunTemp, setTenRunTemp] = useState(0.2);
  const [tenRunTopK, setTenRunTopK] = useState(6);
  const [latestExperiment, setLatestExperiment] = useState<ExperimentSummary | null>(null);
  const [evalError, setEvalError] = useState<string | null>(null);

  // Tool Comparison Form State
  const [toolName, setToolName] = useState("ChatGPT Free Tier (Consumer Web)");
  const [accessTier, setAccessTier] = useState<"consumer_free_tier" | "api_free_tier" | "api_payg">(
    "consumer_free_tier"
  );
  const [compQuestion, setCompQuestion] = useState("");
  const [compAnswer, setCompAnswer] = useState("");
  const [compEvidence, setCompEvidence] = useState("");
  const [compAccuracy, setCompAccuracy] = useState(0.8);
  const [compEvidenceQuality, setCompEvidenceQuality] = useState(0.6);
  const [compHallucinated, setCompHallucinated] = useState(false);
  const [compLatency, setCompLatency] = useState("");
  const [compAvailability, setCompAvailability] = useState(
    "Consumer web tier enforces dynamic message/upload caps; API access is billed separately."
  );
  const [compUsability, setCompUsability] = useState("");

  const { data: datasets = [], isLoading: dsLoading } = useQuery<EvaluationDataset[]>({
    queryKey: ["evaluation", "datasets"],
    queryFn: () => apiRequest<EvaluationDataset[]>("/api/evaluation/datasets"),
  });

  const { data: experiments = [] } = useQuery<ExperimentSummary[]>({
    queryKey: ["evaluation", "experiments"],
    queryFn: () => apiRequest<ExperimentSummary[]>("/api/evaluation/experiments"),
  });

  const { data: toolData } = useQuery<ToolComparisonData>({
    queryKey: ["evaluation", "tool-comparisons"],
    queryFn: () => apiRequest<ToolComparisonData>("/api/evaluation/tool-comparisons"),
  });

  const dataset = datasets[0] || null;
  const cases = dataset?.cases || [];
  const filteredCases = categoryFilter
    ? cases.filter((c) => c.category === categoryFilter)
    : cases;

  const [pendingRun, setPendingRun] = useState<PendingRun | null>(null);

  const bootstrapMutation = useMutation({
    mutationFn: () => {
      setEvalError(null);
      return apiRequest("/api/evaluation/bootstrap", { method: "POST" });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["evaluation", "datasets"] });
      queryClient.invalidateQueries({ queryKey: ["documents"] });
      queryClient.invalidateQueries({ queryKey: ["analytics", "overview"] });
    },
    onError: (err) => setEvalError(err instanceof ApiError ? err.detail : "Bootstrap failed."),
  });

  const runCasesMutation = useMutation({
    mutationFn: (caseIds?: string[]) => {
      if (!dataset) throw new Error("No dataset");
      setEvalError(null);
      return apiRequest<ExperimentSummary>(`/api/evaluation/datasets/${dataset.id}/run`, {
        method: "POST",
        body: JSON.stringify({ case_ids: caseIds || null, top_k: 6, temperature: 0.0 }),
      });
    },
    onSuccess: (res) => {
      setLatestExperiment(res);
      queryClient.invalidateQueries({ queryKey: ["evaluation", "experiments"] });
      queryClient.invalidateQueries({ queryKey: ["analytics"] });
    },
    onError: (err) => setEvalError(err instanceof ApiError ? err.detail : "Evaluation failed."),
  });

  const tenRunMutation = useMutation({
    mutationFn: () => {
      if (!dataset) throw new Error("No dataset");
      const targetId = selectedTenRunCaseId || cases[0]?.id;
      if (!targetId) throw new Error("Select a test case");
      setEvalError(null);
      return apiRequest<ExperimentSummary>(`/api/evaluation/datasets/${dataset.id}/ten-run`, {
        method: "POST",
        body: JSON.stringify({
          case_id: targetId,
          runs: 10,
          top_k: tenRunTopK,
          temperature: tenRunTemp,
        }),
      });
    },
    onSuccess: (res) => {
      setLatestExperiment(res);
      queryClient.invalidateQueries({ queryKey: ["evaluation", "experiments"] });
      queryClient.invalidateQueries({ queryKey: ["analytics"] });
    },
    onError: (err) => setEvalError(err instanceof ApiError ? err.detail : "10-run experiment failed."),
  });

  const recordToolMutation = useMutation({
    mutationFn: () =>
      apiRequest("/api/evaluation/tool-comparisons", {
        method: "POST",
        body: JSON.stringify({
          tool_name: toolName,
          access_tier: accessTier,
          question_text: compQuestion,
          observed_answer: compAnswer,
          evidence_provided: compEvidence,
          accuracy_score: Number(compAccuracy),
          evidence_quality_score: Number(compEvidenceQuality),
          hallucination_observed: compHallucinated,
          latency_ms: compLatency ? Number(compLatency) : null,
          availability_notes: compAvailability,
          usability_notes: compUsability,
        }),
      }),
    onSuccess: () => {
      setCompQuestion("");
      setCompAnswer("");
      setCompEvidence("");
      queryClient.invalidateQueries({ queryKey: ["evaluation", "tool-comparisons"] });
    },
  });

  const shownExperiment = latestExperiment || experiments[0] || null;

  return (
    <div className="space-y-6">
      <ConfirmRunDialog pending={pendingRun} onClose={() => setPendingRun(null)} />
      {/* Header */}
      <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <h2 className="mt-1 font-display font-medium tracking-[-0.035em] text-3xl text-fg-primary">Evaluation Lab</h2>
          <p className="mt-1 max-w-2xl text-sm leading-relaxed text-fg-secondary">
            The academic reliability test for LawLoop. It asks 30 questions with known answers about a synthetic 50-page agreement and
            measures answer correctness, evidence and citation accuracy, hallucination rate, correct abstention when the answer is not in the
            document, and consistency across ten repeated runs.
          </p>
          <p className="mt-2 max-w-2xl text-xs leading-relaxed text-fg-muted">
            Nothing runs when this page opens. Every run starts only from a button, shows its estimated Gemini request count first, and records
            real results only.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {dataset?.document_id && (
            <Button variant="outline" size="sm" asChild>
              <Link href={`/app/documents/${dataset.document_id}`}>
                Inspect 50-Page PDF <ArrowUpRight className="h-3.5 w-3.5" />
              </Link>
            </Button>
          )}
          <Button
            variant="primary"
            size="sm"
            onClick={() => bootstrapMutation.mutate()}
            disabled={bootstrapMutation.isPending}
          >
            <FlaskConical className="h-3.5 w-3.5" />
            {bootstrapMutation.isPending
              ? "Generating 50-Page Agreement..."
              : dataset
              ? "Synthetic Dataset Ready (30 Cases)"
              : "Bootstrap 50-Page Synthetic Dataset"}
          </Button>
        </div>
      </div>

      {evalError && (
        <div className="flex items-start gap-2.5 rounded-md border border-danger/30 bg-danger-soft px-4 py-3 text-xs text-danger">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{evalError}</span>
        </div>
      )}

      {/* Navigation Tabs */}
      <div className="flex flex-wrap gap-1.5 border-b border-border-hairline pb-3">
        {[
          { id: "bank", label: "30-Case Question Bank", icon: FlaskConical },
          { id: "tenrun", label: "Ten-Run Reliability Experiment", icon: Repeat },
          { id: "compare", label: "Tool Comparison (Gemini vs. External)", icon: Scale },
        ].map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setActiveTab(tab.id as "bank" | "tenrun" | "compare")}
            className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-md border font-mono text-[11px] uppercase tracking-[0.06em] transition-colors cursor-pointer ${
              activeTab === tab.id
                ? "border-ink bg-ink text-fg-on-ink"
                : "border-border-hairline bg-surface text-fg-secondary hover:border-ink/40"
            }`}
          >
            <tab.icon className="h-3.5 w-3.5" />
            {tab.label}
          </button>
        ))}
      </div>

      {/* ================================================================
          TAB 1: 30-CASE QUESTION BANK
         ================================================================ */}
      {activeTab === "bank" && (
        <div className="space-y-5">
          {dsLoading ? (
            <div className="p-8 text-xs text-fg-muted">Loading evaluation datasets...</div>
          ) : !dataset ? (
            <Card className="border-dashed">
              <CardContent className="py-12 text-center max-w-lg mx-auto">
                <FlaskConical className="mx-auto h-7 w-7 text-cobalt" />
                <h3 className="mt-3 font-display font-medium tracking-[-0.035em] text-2xl text-fg-primary">
                  Initialize Synthetic Benchmark Dataset
                </h3>
                <p className="mt-2 text-xs leading-relaxed text-fg-secondary">
                  Click below to deterministically generate a fictional 50-page Master Services &amp;
                  Data Processing Agreement PDF, run it through PyMuPDF + chunking + clause
                  classification, and seed all 30 ground-truth evaluation questions.
                </p>
                <Button
                  className="mt-5"
                  variant="primary"
                  onClick={() => bootstrapMutation.mutate()}
                  disabled={bootstrapMutation.isPending}
                >
                  Generate 50-Page Agreement &amp; 30 Test Cases
                </Button>
              </CardContent>
            </Card>
          ) : (
            <>
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap gap-1.5">
                  {CATEGORIES.map((cat) => (
                    <button
                      key={cat || "all"}
                      type="button"
                      onClick={() => setCategoryFilter(cat)}
                      className={`px-2.5 py-1 rounded-sm border font-mono text-[10px] uppercase tracking-[0.06em] cursor-pointer ${
                        categoryFilter === cat
                          ? "border-cobalt bg-cobalt text-fg-on-ink"
                          : "border-border-hairline bg-surface text-fg-secondary hover:border-ink/40"
                      }`}
                    >
                      {cat ? cat.replace(/_/g, " ") : `All (${cases.length})`}
                    </button>
                  ))}
                </div>
                <Button
                  variant="cobalt"
                  size="sm"
                  onClick={() =>
                    setPendingRun({
                      title: `Run ${filteredCases.length} evaluation case${filteredCases.length === 1 ? "" : "s"}?`,
                      cases: filteredCases.length,
                      run: () => runCasesMutation.mutate(filteredCases.map((c) => c.id)),
                    })
                  }
                  disabled={runCasesMutation.isPending}
                >
                  <Play className="h-3.5 w-3.5" />
                  {runCasesMutation.isPending
                    ? "Running Suite..."
                    : `Run ${filteredCases.length} Visible Case(s)`}
                </Button>
              </div>

              <Card>
                <CardContent className="p-0 overflow-x-auto">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="border-b border-border-hairline bg-recessed/50 font-mono text-[10px] uppercase tracking-[0.1em] text-fg-muted">
                        <th className="px-4 py-3">Code</th>
                        <th className="px-4 py-3">Category</th>
                        <th className="px-4 py-3">Question &amp; Expected Ground Truth</th>
                        <th className="px-4 py-3">Expected Refs</th>
                        <th className="px-4 py-3">Expected Status</th>
                        <th className="px-4 py-3 text-right">Action</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border-hairline text-xs">
                      {filteredCases.map((c) => (
                        <tr key={c.id} className="hover:bg-canvas/60">
                          <td className="px-4 py-3 font-mono font-semibold text-cobalt align-top">
                            {c.case_code}
                          </td>
                          <td className="px-4 py-3 align-top">
                            <Badge variant="neutral">{c.category.replace(/_/g, " ")}</Badge>
                          </td>
                          <td className="px-4 py-3 max-w-xl align-top">
                            <div className="font-medium text-fg-primary">{c.question_text}</div>
                            <div className="mt-1 text-fg-secondary">{c.expected_answer}</div>
                          </td>
                          <td className="px-4 py-3 font-mono text-[11px] text-fg-muted align-top whitespace-nowrap">
                            {c.expected_clause_ids.length > 0
                              ? `Cl. ${c.expected_clause_ids.join(", ")} · P.${c.expected_pages.join(",")}`
                              : "None (Absent)"}
                          </td>
                          <td className="px-4 py-3 align-top">
                            <Badge
                              variant={
                                c.expected_status === "supported"
                                  ? "verified"
                                  : c.expected_status === "not_found"
                                  ? "neutral"
                                  : "warning"
                              }
                            >
                              {c.expected_status}
                            </Badge>
                          </td>
                          <td className="px-4 py-3 text-right align-top">
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() =>
                                setPendingRun({ title: `Run case ${c.case_code}?`, cases: 1, run: () => runCasesMutation.mutate([c.id]) })
                              }
                              disabled={runCasesMutation.isPending}
                            >
                              <Play className="h-3 w-3" /> Run
                            </Button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </CardContent>
              </Card>
            </>
          )}
        </div>
      )}

      {/* ================================================================
          TAB 2: TEN-RUN RELIABILITY EXPERIMENT
         ================================================================ */}
      {activeTab === "tenrun" && (
        <div className="space-y-6">
          <Card>
            <CardHeader>
              <div>
                <CardTitle>Configure Locked 10-Run Reliability Trial</CardTitle>
                <CardDescription>
                  Executes 10 independent runs keeping Document, Question, Prompt Version, Model,
                  Top-K, and Temperature identical to measure consistency and hallucination drift.
                </CardDescription>
              </div>
            </CardHeader>
            <CardContent className="grid grid-cols-1 gap-4 md:grid-cols-12 md:items-end">
              <div className="md:col-span-6">
                <label className="block font-mono text-[10px] uppercase tracking-[0.1em] text-fg-muted mb-1.5">
                  Select Evaluation Test Case
                </label>
                <select
                  value={selectedTenRunCaseId || cases[0]?.id || ""}
                  onChange={(e) => setSelectedTenRunCaseId(e.target.value)}
                  className="h-10 w-full rounded-md border border-border-hairline bg-surface px-3 text-xs text-fg-primary"
                >
                  {cases.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.case_code} [{c.category}] — {c.question_text}
                    </option>
                  ))}
                </select>
              </div>
              <div className="md:col-span-2">
                <label className="block font-mono text-[10px] uppercase tracking-[0.1em] text-fg-muted mb-1.5">
                  Top-K
                </label>
                <Input
                  type="number"
                  min={1}
                  max={20}
                  value={tenRunTopK}
                  onChange={(e) => setTenRunTopK(Number(e.target.value))}
                />
              </div>
              <div className="md:col-span-2">
                <label className="block font-mono text-[10px] uppercase tracking-[0.1em] text-fg-muted mb-1.5">
                  Temperature
                </label>
                <Input
                  type="number"
                  step="0.1"
                  min={0}
                  max={1}
                  value={tenRunTemp}
                  onChange={(e) => setTenRunTemp(Number(e.target.value))}
                />
              </div>
              <div className="md:col-span-2">
                <Button
                  variant="primary"
                  className="w-full"
                  onClick={() =>
                    setPendingRun({ title: "Run the 10-run consistency experiment?", cases: 10, run: () => tenRunMutation.mutate() })
                  }
                  disabled={tenRunMutation.isPending || cases.length === 0}
                >
                  <Repeat className="h-3.5 w-3.5" />
                  {tenRunMutation.isPending ? "Running 10x..." : "Execute 10 Runs"}
                </Button>
              </div>
            </CardContent>
          </Card>

          {/* Recorded Experiment Summary */}
          {shownExperiment ? (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs text-fg-muted">
                  Showing experiment <span className="font-mono">{shownExperiment.experiment_group_id.slice(0, 8)}</span>
                </span>
                <span className="flex gap-2">
                  <Button asChild size="xs" variant="outline">
                    <a href={`/api/evaluation/experiments/${shownExperiment.experiment_group_id}/export?format=csv`} download>
                      Export CSV
                    </a>
                  </Button>
                  <Button asChild size="xs" variant="outline">
                    <a href={`/api/evaluation/experiments/${shownExperiment.experiment_group_id}/export?format=json`} download>
                      Export JSON
                    </a>
                  </Button>
                </span>
              </div>
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                {[
                  { label: "Answer Correctness", val: formatPercent(shownExperiment.metrics.answer_correctness_rate) },
                  { label: "Evidence Accuracy", val: formatPercent(shownExperiment.metrics.evidence_accuracy_rate) },
                  { label: "Citation Accuracy", val: formatPercent(shownExperiment.metrics.citation_accuracy_rate) },
                  { label: "Semantic Consistency", val: formatPercent(shownExperiment.metrics.semantic_consistency) },
                  { label: "Hallucination Rate", val: formatPercent(shownExperiment.metrics.hallucination_rate) },
                  { label: "Validation Success", val: formatPercent(shownExperiment.metrics.validation_success_rate) },
                  { label: "Human Review Rate", val: formatPercent(shownExperiment.metrics.human_review_rate) },
                  { label: "Average Latency", val: formatMs(shownExperiment.metrics.avg_latency_ms) },
                ].map((m) => (
                  <Card key={m.label}>
                    <CardContent className="py-4">
                      <div className="font-mono text-[10px] uppercase tracking-[0.1em] text-fg-muted">
                        {m.label}
                      </div>
                      <div className="mt-2 font-display font-medium tracking-[-0.035em] text-3xl text-fg-primary">{m.val}</div>
                    </CardContent>
                  </Card>
                ))}
              </div>

              <Card>
                <CardHeader>
                  <div>
                    <CardTitle>
                      Recorded Run Results ({shownExperiment.total_runs} runs ·{" "}
                      {shownExperiment.experiment_type})
                    </CardTitle>
                    <CardDescription>
                      Model: {shownExperiment.model_name} · Top-K: {shownExperiment.retrieval_top_k}{" "}
                      · Temp: {shownExperiment.temperature}
                    </CardDescription>
                  </div>
                </CardHeader>
                <CardContent className="p-0 overflow-x-auto">
                  <table className="w-full text-left border-collapse text-xs">
                    <thead>
                      <tr className="border-b border-border-hairline bg-recessed/50 font-mono text-[10px] uppercase tracking-[0.1em] text-fg-muted">
                        <th className="px-4 py-2.5">Run #</th>
                        <th className="px-4 py-2.5">Answer Excerpt</th>
                        <th className="px-4 py-2.5">Validation</th>
                        <th className="px-4 py-2.5">Correct</th>
                        <th className="px-4 py-2.5">Hallucination</th>
                        <th className="px-4 py-2.5">Latency</th>
                        <th className="px-4 py-2.5">Failure Mode</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border-hairline">
                      {shownExperiment.runs.map((r) => (
                        <tr key={r.id}>
                          <td className="px-4 py-2.5 font-mono font-semibold">#{r.run_number}</td>
                          <td className="px-4 py-2.5 max-w-md text-fg-secondary">{r.actual_answer}</td>
                          <td className="px-4 py-2.5">
                            <ValidationStatusBadge status={r.validation_status} />
                          </td>
                          <td className="px-4 py-2.5">
                            {r.answer_correct ? (
                              <CheckCircle2 className="h-4 w-4 text-verified" />
                            ) : (
                              <XCircle className="h-4 w-4 text-danger" />
                            )}
                          </td>
                          <td className="px-4 py-2.5 font-mono">
                            {r.hallucination_detected ? (
                              <Badge variant="danger">Yes</Badge>
                            ) : (
                              <Badge variant="verified">No</Badge>
                            )}
                          </td>
                          <td className="px-4 py-2.5 font-mono text-fg-muted">
                            {formatMs(r.latency_ms)}
                          </td>
                          <td className="px-4 py-2.5 font-mono text-[11px] text-fg-muted">
                            {r.failure_category || "—"}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </CardContent>
              </Card>
            </div>
          ) : (
            <Card className="border-dashed">
              <CardContent className="py-12 text-center text-xs text-fg-muted">
                No experiments recorded yet. Run a single case, full suite, or 10-run trial above
                to populate real metrics.
              </CardContent>
            </Card>
          )}
        </div>
      )}

      {/* ================================================================
          TAB 3: TOOL COMPARISON FRAMEWORK
         ================================================================ */}
      {activeTab === "compare" && (
        <div className="space-y-6">
          <div className="border-l-2 border-border-strong py-1 pl-4 text-xs leading-relaxed text-fg-secondary">
            <strong className="text-fg-primary">Methodology &amp; Pricing Transparency:</strong>{" "}
            Record identical test cases executed on LawLoop (Google Gemini API) alongside external
            tools such as ChatGPT Consumer Free Tier. Always distinguish{" "}
            <strong>consumer web free-tier access</strong> (subject to provider-defined dynamic
            session limits) from <strong>programmatic API access</strong> (metered per token with
            separate rate/billing tiers). Do not invent unpublished quota numbers.
          </div>

          {/* Aggregates */}
          {toolData && toolData.aggregates.length > 0 && (
            <Card>
              <CardHeader>
                <CardTitle>Recorded Tool Benchmark Summary</CardTitle>
              </CardHeader>
              <CardContent className="p-0 overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="border-b border-border-hairline bg-recessed/50 font-mono text-[10px] uppercase tracking-[0.1em] text-fg-muted">
                      <th className="px-4 py-3">Tool / System</th>
                      <th className="px-4 py-3">Access Tier</th>
                      <th className="px-4 py-3">Samples</th>
                      <th className="px-4 py-3">Avg Accuracy</th>
                      <th className="px-4 py-3">Evidence Quality</th>
                      <th className="px-4 py-3">Hallucination Rate</th>
                      <th className="px-4 py-3">Avg Latency</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border-hairline">
                    {toolData.aggregates.map((agg) => (
                      <tr key={agg.tool_name}>
                        <td className="px-4 py-3 font-medium text-fg-primary">{agg.tool_name}</td>
                        <td className="px-4 py-3">
                          <Badge variant="neutral">{agg.access_tier.replace(/_/g, " ")}</Badge>
                        </td>
                        <td className="px-4 py-3 font-mono">{agg.sample_count}</td>
                        <td className="px-4 py-3 font-mono">{formatPercent(agg.avg_accuracy)}</td>
                        <td className="px-4 py-3 font-mono">
                          {formatPercent(agg.avg_evidence_quality)}
                        </td>
                        <td className="px-4 py-3 font-mono">
                          {formatPercent(agg.hallucination_rate)}
                        </td>
                        <td className="px-4 py-3 font-mono">{formatMs(agg.avg_latency_ms)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </CardContent>
            </Card>
          )}

          {/* Log New Observed Comparison */}
          <Card>
            <CardHeader>
              <div>
                <CardTitle>Log Observed External Tool Comparison</CardTitle>
                <CardDescription>
                  Record actual observed outputs from Gemini API or ChatGPT Free Tier on identical
                  test questions
                </CardDescription>
              </div>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
                <div>
                  <label className="block text-xs font-medium mb-1">Tool Name</label>
                  <Input value={toolName} onChange={(e) => setToolName(e.target.value)} />
                </div>
                <div>
                  <label className="block text-xs font-medium mb-1">Access Tier</label>
                  <select
                    value={accessTier}
                    onChange={(e) =>
                      setAccessTier(
                        e.target.value as "consumer_free_tier" | "api_free_tier" | "api_payg"
                      )
                    }
                    className="h-10 w-full rounded-md border border-border-hairline bg-surface px-3 text-xs"
                  >
                    <option value="consumer_free_tier">Consumer Free Tier (Web UI)</option>
                    <option value="api_free_tier">API Free Tier</option>
                    <option value="api_payg">API Pay-As-You-Go</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium mb-1">Observed Latency (ms, optional)</label>
                  <Input
                    type="number"
                    value={compLatency}
                    onChange={(e) => setCompLatency(e.target.value)}
                    placeholder="e.g. 1420"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium mb-1">Test Question</label>
                <Input
                  value={compQuestion}
                  onChange={(e) => setCompQuestion(e.target.value)}
                  placeholder="Paste identical test question from Q01–Q30..."
                />
              </div>

              <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                <div>
                  <label className="block text-xs font-medium mb-1">Observed Tool Answer</label>
                  <Textarea
                    value={compAnswer}
                    onChange={(e) => setCompAnswer(e.target.value)}
                    placeholder="Record exact answer returned by the tool..."
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium mb-1">Evidence / Citations Provided</label>
                  <Textarea
                    value={compEvidence}
                    onChange={(e) => setCompEvidence(e.target.value)}
                    placeholder="Did it cite verbatim quotes, clause IDs, and page numbers?"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                <div>
                  <label className="block text-xs font-medium mb-1">Accuracy Score (0.0–1.0)</label>
                  <Input
                    type="number"
                    step="0.05"
                    min={0}
                    max={1}
                    value={compAccuracy}
                    onChange={(e) => setCompAccuracy(Number(e.target.value))}
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium mb-1">Evidence Quality (0.0–1.0)</label>
                  <Input
                    type="number"
                    step="0.05"
                    min={0}
                    max={1}
                    value={compEvidenceQuality}
                    onChange={(e) => setCompEvidenceQuality(Number(e.target.value))}
                  />
                </div>
                <div className="flex items-end pb-2.5">
                  <label className="inline-flex items-center gap-2 text-xs cursor-pointer">
                    <input
                      type="checkbox"
                      checked={compHallucinated}
                      onChange={(e) => setCompHallucinated(e.target.checked)}
                    />
                    Hallucination or ungrounded extrapolation observed
                  </label>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                <div>
                  <label className="block text-xs font-medium mb-1">Availability &amp; Access Notes</label>
                  <Input
                    value={compAvailability}
                    onChange={(e) => setCompAvailability(e.target.value)}
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium mb-1">Practical Usability Notes</label>
                  <Input
                    value={compUsability}
                    onChange={(e) => setCompUsability(e.target.value)}
                    placeholder="e.g., Manual PDF upload required; no deterministic quote checker."
                  />
                </div>
              </div>

              <Button
                variant="primary"
                size="sm"
                onClick={() => recordToolMutation.mutate()}
                disabled={recordToolMutation.isPending || !compQuestion.trim() || !compAnswer.trim()}
              >
                Save Observed Comparison Record
              </Button>
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  );
}
