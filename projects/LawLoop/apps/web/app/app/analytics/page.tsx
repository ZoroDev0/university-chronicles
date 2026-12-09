"use client";

import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { BarChart3, Download } from "lucide-react";
import { apiRequest } from "@/lib/api-client";
import type { DocumentSummary, FilteredAnalytics } from "@/types/api";
import { Card, CardContent, CardDescription, CardHeader, CardTitle, Select } from "@/components/ui/primitives";
import { Button } from "@/components/ui/button";
import { DailyChart } from "@/components/app/DailyChart";
import { ValidationStatusBadge } from "@/components/ui/badge";
import { formatMs, formatPercent } from "@/lib/utils";

export default function AnalyticsPage() {
  const [documentId, setDocumentId] = useState("");
  const [validationStatus, setValidationStatus] = useState("");
  const [modelName, setModelName] = useState("");

  const { data: docs = [] } = useQuery<DocumentSummary[]>({
    queryKey: ["documents"],
    queryFn: () => apiRequest<DocumentSummary[]>("/api/documents"),
  });

  const { data: metrics, isLoading } = useQuery<FilteredAnalytics>({
    queryKey: ["analytics", "metrics", documentId, validationStatus, modelName],
    queryFn: () => {
      const p = new URLSearchParams();
      if (documentId) p.set("document_id", documentId);
      if (validationStatus) p.set("validation_status", validationStatus);
      if (modelName.trim()) p.set("model_name", modelName.trim());
      const qs = p.toString();
      return apiRequest<FilteredAnalytics>(`/api/analytics/metrics${qs ? `?${qs}` : ""}`);
    },
  });

  const exportQs = new URLSearchParams({
    ...(documentId ? { document_id: documentId } : {}),
    ...(validationStatus ? { validation_status: validationStatus } : {}),
  }).toString();

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
      <div>
        <h2 className="mt-1 font-display font-medium tracking-[-0.035em] text-3xl text-fg-primary">Analytics</h2>
        <p className="mt-1 text-sm text-fg-secondary">
          Every figure below is computed directly from real recorded queries, validation results,
          and evaluation runs.
        </p>
      </div>
        <Button asChild variant="outline" size="sm">
          <a href={`/api/analytics/export${exportQs ? `?${exportQs}` : ""}`} download>
            <Download className="h-3.5 w-3.5" /> Export CSV
          </a>
        </Button>
      </div>

      {/* Filters */}
      <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
        <Select
          value={documentId}
          onChange={(e) => setDocumentId(e.target.value)}
          aria-label="Filter analytics by document"
        >
          <option value="">All Documents</option>
          {docs.map((d) => (
            <option key={d.id} value={d.id}>
              {d.title}
            </option>
          ))}
        </Select>

        <Select
          value={validationStatus}
          onChange={(e) => setValidationStatus(e.target.value)}
          aria-label="Filter analytics by validation status"
        >
          <option value="">All Validation Statuses</option>
          <option value="verified">Verified</option>
          <option value="partially_verified">Partially Verified</option>
          <option value="unsupported">Unsupported</option>
          <option value="citation_mismatch">Citation Mismatch</option>
          <option value="not_found">Not Found (Abstained)</option>
          <option value="human_review_required">Human Review Required</option>
        </Select>

        <Select value={modelName} onChange={(e) => setModelName(e.target.value)} aria-label="Filter analytics by model">
          <option value="">All models</option>
          {(metrics?.models ?? []).map((m) => (
            <option key={m} value={m}>
              {m}
            </option>
          ))}
        </Select>
      </div>

      {isLoading || !metrics ? (
        <div className="p-8 text-xs text-fg-muted">Computing analytics from database...</div>
      ) : (
        <>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {[
              { label: "Total Questions", value: metrics.total_questions },
              { label: "Verified Answers", value: metrics.successful_answers },
              { label: "Unsupported / Mismatched", value: metrics.unsupported_answers },
              {
                label: "Verified Evidence %",
                value: formatPercent(metrics.verified_evidence_percentage),
              },
              { label: "Human Review Rate", value: formatPercent(metrics.human_review_rate) },
              { label: "Avg Response Time", value: formatMs(metrics.avg_response_time_ms) },
              { label: "Doc Processing Failures", value: metrics.document_processing_failures },
              {
                label: "Eval Lab Accuracy",
                value: formatPercent(metrics.evaluation.accuracy),
              },
            ].map((item) => (
              <Card key={item.label}>
                <CardContent className="py-5">
                  <div className="font-mono text-[10px] uppercase tracking-[0.12em] text-fg-muted">
                    {item.label}
                  </div>
                  <div className="mt-2.5 font-display font-medium tracking-[-0.035em] text-4xl text-fg-primary">{item.value}</div>
                </CardContent>
              </Card>
            ))}
          </div>

          <Card>
            <CardHeader>
              <div>
                <CardTitle>Questions per day</CardTitle>
                <CardDescription>Last 30 days, matching the filters above</CardDescription>
              </div>
            </CardHeader>
            <CardContent>
              <DailyChart data={metrics.daily} />
            </CardContent>
          </Card>

          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            {/* Validation Status Distribution */}
            <Card>
              <CardHeader>
                <div>
                  <CardTitle>Validation Status Breakdown</CardTitle>
                  <CardDescription>Distribution across independent validator outcomes</CardDescription>
                </div>
                <BarChart3 className="h-4 w-4 text-fg-muted" />
              </CardHeader>
              <CardContent className="space-y-3">
                {Object.keys(metrics.status_breakdown).length === 0 ? (
                  <p className="text-xs text-fg-muted py-4">No queries recorded matching filters.</p>
                ) : (
                  Object.entries(metrics.status_breakdown).map(([status, count]) => {
                    const pct = metrics.total_questions
                      ? Math.round((count / metrics.total_questions) * 100)
                      : 0;
                    return (
                      <div key={status} className="space-y-1.5">
                        <div className="flex items-center justify-between text-xs">
                          <ValidationStatusBadge status={status} />
                          <span className="font-mono text-fg-secondary">
                            {count} ({pct}%)
                          </span>
                        </div>
                        <div className="h-2 w-full rounded-sm bg-recessed overflow-hidden">
                          <div className="h-full bg-cobalt" style={{ width: `${pct}%` }} />
                        </div>
                      </div>
                    );
                  })
                )}
              </CardContent>
            </Card>

            {/* Evaluation Lab Summary */}
            <Card>
              <CardHeader>
                <div>
                  <CardTitle>Evaluation Lab Reliability Rollup</CardTitle>
                  <CardDescription>Aggregated across all recorded evaluation runs</CardDescription>
                </div>
              </CardHeader>
              <CardContent className="space-y-3 text-sm">
                <div className="flex items-center justify-between border-b border-border-hairline py-2.5">
                  <span className="text-fg-secondary">Total Recorded Eval Runs</span>
                  <span className="font-mono font-semibold">
                    {metrics.evaluation.total_recorded_runs}
                  </span>
                </div>
                <div className="flex items-center justify-between border-b border-border-hairline py-2.5">
                  <span className="text-fg-secondary">Answer Correctness Rate</span>
                  <span className="font-mono font-semibold">
                    {formatPercent(metrics.evaluation.accuracy)}
                  </span>
                </div>
                <div className="flex items-center justify-between border-b border-border-hairline py-2.5">
                  <span className="text-fg-secondary">Observed Hallucination Rate</span>
                  <span className="font-mono font-semibold">
                    {formatPercent(metrics.evaluation.hallucination_rate)}
                  </span>
                </div>
                <div className="flex items-center justify-between py-2.5">
                  <span className="text-fg-secondary">Independent Validation Pass Rate</span>
                  <span className="font-mono font-semibold">
                    {formatPercent(metrics.evaluation.validation_pass_rate)}
                  </span>
                </div>
              </CardContent>
            </Card>
          </div>
        </>
      )}
    </div>
  );
}
