"use client";

import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { AlertCircle, Check, Lock, Plus, SlidersHorizontal } from "lucide-react";
import { apiRequest, ApiError } from "@/lib/api-client";
import type { PromptTemplate } from "@/types/api";
import { useAuth } from "@/hooks/use-auth";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  Input,
  Textarea,
} from "@/components/ui/primitives";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { formatDateTime } from "@/lib/utils";

export default function PromptWorkspacePage() {
  const queryClient = useQueryClient();
  const { user } = useAuth();
  const isAdmin = user?.role === "admin";
  const [selectedCode, setSelectedCode] = useState("P03");
  const [showNewForm, setShowNewForm] = useState(false);
  const [newVersion, setNewVersion] = useState("1.1.0");
  const [newRole, setNewRole] = useState("");
  const [newTask, setNewTask] = useState("");
  const [newChangeNotes, setNewChangeNotes] = useState("");
  const [activateNew, setActivateNew] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const { data: templates = [], isLoading } = useQuery<PromptTemplate[]>({
    queryKey: ["prompts"],
    queryFn: () => apiRequest<PromptTemplate[]>("/api/prompts"),
  });

  const activeTemplate =
    templates.find((t) => t.code === selectedCode) || templates[0] || null;
  const activeVersionObj =
    activeTemplate?.versions.find((v) => v.version === activeTemplate.active_version) ||
    activeTemplate?.versions[0] ||
    null;

  const createVersionMutation = useMutation({
    mutationFn: () => {
      if (!activeTemplate || !activeVersionObj) throw new Error("No template");
      setFormError(null);
      return apiRequest(`/api/prompts/${activeTemplate.code}/versions`, {
        method: "POST",
        body: JSON.stringify({
          version: newVersion.trim(),
          role: newRole.trim() || activeVersionObj.role,
          context: activeVersionObj.context,
          task: newTask.trim() || activeVersionObj.task,
          constraints: activeVersionObj.constraints,
          examples: activeVersionObj.examples,
          output_format: activeVersionObj.output_format,
          change_notes: newChangeNotes.trim() || null,
          activate: activateNew,
        }),
      });
    },
    onSuccess: () => {
      setShowNewForm(false);
      setNewChangeNotes("");
      queryClient.invalidateQueries({ queryKey: ["prompts"] });
    },
    onError: (err) => {
      setFormError(err instanceof ApiError ? err.detail : "Failed to create prompt version.");
    },
  });

  const activateMutation = useMutation({
    mutationFn: (version: string) =>
      apiRequest(`/api/prompts/${activeTemplate!.code}/activate/${encodeURIComponent(version)}`, { method: "POST" }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["prompts"] }),
    onError: (err) => setFormError(err instanceof ApiError ? err.detail : "Failed to activate version."),
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h2 className="mt-1 font-display font-medium tracking-[-0.035em] text-3xl text-fg-primary">Prompt Workspace</h2>
          <p className="mt-1 max-w-2xl text-sm leading-relaxed text-fg-secondary">
            The system instructions LawLoop sends to Gemini, P01–P06. Each has a role, instructions, constraints and an output schema, and
            every change becomes a new immutable version, so evaluation results stay reproducible. It is a developer tool; everyday users never need it.
          </p>
          {!isAdmin && (
            <p className="mt-2 text-xs text-fg-muted">Read-only: only administrators can create or activate prompt versions.</p>
          )}
        </div>
        {isAdmin && activeTemplate && activeVersionObj && (
          <Button
            variant="outline"
            size="sm"
            onClick={() => {
              setNewRole(activeVersionObj.role);
              setNewTask(activeVersionObj.task);
              setShowNewForm((v) => !v);
            }}
          >
            <Plus className="h-3.5 w-3.5" />
            New Version for {activeTemplate.code}
          </Button>
        )}
      </div>

      {isLoading ? (
        <div className="p-8 text-xs text-fg-muted">Loading prompt templates...</div>
      ) : (
        <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
          {/* Left Registry P01 - P06 */}
          <div className="xl:col-span-4 space-y-2">
            {templates.map((tpl) => {
              const selected = tpl.code === activeTemplate?.code;
              return (
                <button
                  key={tpl.id}
                  type="button"
                  onClick={() => {
                    setSelectedCode(tpl.code);
                    setShowNewForm(false);
                  }}
                  className={`w-full text-left rounded-lg border p-4 transition-colors cursor-pointer ${
                    selected
                      ? "border-ink bg-ink text-fg-on-ink"
                      : "border-border-hairline bg-surface text-fg-primary hover:border-ink/40"
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className={`font-mono text-xs font-semibold ${selected ? "text-fg-on-ink" : "text-cobalt"}`}>
                      {tpl.code}
                    </span>
                    <span className={`font-mono text-[10px] ${selected ? "text-fg-on-ink/60" : "text-fg-muted"}`}>
                      active v{tpl.active_version} · {tpl.versions.length} ver
                    </span>
                  </div>
                  <div className="mt-1.5 text-sm font-semibold">{tpl.name}</div>
                  <p className={`mt-1 text-xs line-clamp-2 ${selected ? "text-fg-on-ink/70" : "text-fg-secondary"}`}>
                    {tpl.description}
                  </p>
                </button>
              );
            })}
          </div>

          {/* Right Prompt Inspector & Version History */}
          {activeTemplate && activeVersionObj && (
            <div className="xl:col-span-8 space-y-5">
              {showNewForm && (
                <Card className="border-cobalt/40">
                  <CardHeader>
                    <div>
                      <CardTitle>Create New Immutable Version — {activeTemplate.code}</CardTitle>
                      <CardDescription>
                        Existing versions are locked to protect historical evaluation accuracy
                      </CardDescription>
                    </div>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    {formError && (
                      <div className="flex items-center gap-2 rounded-md border border-danger/30 bg-danger-soft px-3 py-2 text-xs text-danger">
                        <AlertCircle className="h-4 w-4 shrink-0" />
                        <span>{formError}</span>
                      </div>
                    )}
                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                      <div>
                        <label className="block text-xs font-medium mb-1">Version Tag</label>
                        <Input value={newVersion} onChange={(e) => setNewVersion(e.target.value)} placeholder="1.1.0" />
                      </div>
                      <div className="flex items-end pb-2">
                        <label className="inline-flex items-center gap-2 text-xs cursor-pointer">
                          <input
                            type="checkbox"
                            checked={activateNew}
                            onChange={(e) => setActivateNew(e.target.checked)}
                          />
                          Set as active version for new queries
                        </label>
                      </div>
                    </div>
                    <div>
                      <label className="block text-xs font-medium mb-1">Role / System Prompt</label>
                      <Textarea value={newRole} onChange={(e) => setNewRole(e.target.value)} />
                    </div>
                    <div>
                      <label className="block text-xs font-medium mb-1">Task Specification</label>
                      <Textarea value={newTask} onChange={(e) => setNewTask(e.target.value)} />
                    </div>
                    <div>
                      <label className="block text-xs font-medium mb-1">Change Notes</label>
                      <Input
                        value={newChangeNotes}
                        onChange={(e) => setNewChangeNotes(e.target.value)}
                        placeholder="Describe why this version was created..."
                      />
                    </div>
                    <div className="flex gap-2">
                      <Button
                        variant="primary"
                        size="sm"
                        onClick={() => createVersionMutation.mutate()}
                        disabled={createVersionMutation.isPending}
                      >
                        Lock &amp; Save Version
                      </Button>
                      <Button variant="ghost" size="sm" onClick={() => setShowNewForm(false)}>
                        Cancel
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              )}

              <Card>
                <CardHeader>
                  <div>
                    <div className="flex items-center gap-2">
                      <Badge variant="cobalt">{activeTemplate.code}</Badge>
                      <Badge variant="verified">
                        <Lock className="h-3 w-3" /> v{activeVersionObj.version}
                      </Badge>
                    </div>
                    <CardTitle className="text-lg mt-2">{activeTemplate.name}</CardTitle>
                    <CardDescription>{activeTemplate.description}</CardDescription>
                  </div>
                  <SlidersHorizontal className="h-4 w-4 text-fg-muted" />
                </CardHeader>

                <CardContent className="space-y-5">
                  <div>
                    <div className="font-mono text-[10px] uppercase tracking-[0.14em] text-fg-muted">
                      Role &amp; System Boundary
                    </div>
                    <pre className="mt-2 whitespace-pre-wrap [overflow-wrap:anywhere] rounded-md border border-border-hairline bg-canvas p-4 font-mono text-xs leading-relaxed text-fg-primary">
                      {activeVersionObj.role}
                    </pre>
                  </div>

                  <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                    <div className="rounded-md border border-border-hairline bg-canvas/50 p-4">
                      <div className="font-mono text-[10px] uppercase tracking-[0.14em] text-fg-muted">
                        Context
                      </div>
                      <p className="mt-2 text-xs leading-relaxed text-fg-secondary">
                        {activeVersionObj.context}
                      </p>
                    </div>
                    <div className="rounded-md border border-border-hairline bg-canvas/50 p-4">
                      <div className="font-mono text-[10px] uppercase tracking-[0.14em] text-fg-muted">
                        Task
                      </div>
                      <p className="mt-2 text-xs leading-relaxed text-fg-secondary">
                        {activeVersionObj.task}
                      </p>
                    </div>
                  </div>

                  <div>
                    <div className="font-mono text-[10px] uppercase tracking-[0.14em] text-fg-muted mb-2">
                      Hard Constraints
                    </div>
                    <ul className="space-y-1.5">
                      {activeVersionObj.constraints.map((c, idx) => (
                        <li key={idx} className="flex items-start gap-2 text-xs text-fg-secondary">
                          <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-cobalt" />
                          <span>{c}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <div>
                    <div className="font-mono text-[10px] uppercase tracking-[0.14em] text-fg-muted">
                      Structured Output Format
                    </div>
                    <pre className="mt-2 whitespace-pre-wrap [overflow-wrap:anywhere] rounded-md border border-border-hairline bg-ink p-3.5 font-mono text-[11px] text-fg-on-ink/90">
                      {activeVersionObj.output_format}
                    </pre>
                  </div>

                  {/* Version History */}
                  <div className="border-t border-border-hairline pt-4">
                    <div className="font-mono text-[10px] uppercase tracking-[0.14em] text-fg-muted mb-2.5">
                      Version History ({activeTemplate.versions.length})
                    </div>
                    <div className="space-y-2">
                      {activeTemplate.versions.map((v) => (
                        <div
                          key={v.id}
                          className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-border-hairline bg-canvas/60 px-3 py-2 text-xs"
                        >
                          <div className="flex items-center gap-2">
                            <span className="font-mono font-semibold text-fg-primary">v{v.version}</span>
                            {v.version === activeTemplate.active_version && (
                              <Badge variant="verified">Active</Badge>
                            )}
                            <span className="text-fg-secondary">{v.change_notes || "Locked release"}</span>
                          </div>
                          <span className="flex items-center gap-2">
                            {isAdmin && v.version !== activeTemplate.active_version && (
                              <Button
                                size="xs"
                                variant="ghost"
                                disabled={activateMutation.isPending}
                                onClick={() => activateMutation.mutate(v.version)}
                              >
                                Activate
                              </Button>
                            )}
                            <span className="font-mono text-[10px] text-fg-muted">{formatDateTime(v.created_at)}</span>
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                </CardContent>
              </Card>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
