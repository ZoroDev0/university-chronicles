"use client";

import { useEffect, useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Check, Monitor, Moon, Sun } from "lucide-react";
import { apiRequest, errorMessage } from "@/lib/api-client";
import { ME_QUERY_KEY, useAuth } from "@/hooks/use-auth";
import { useTheme, type ThemePreference } from "@/components/theme";
import { greetingFor } from "@/components/chat/Welcome";
import { Avatar } from "@/components/app/AppShell";
import { passwordProblem } from "@/lib/password";
import type { DashboardOverview, HealthInfo, User, UserPreferences } from "@/types/api";
import type { UsageSummary } from "@/components/app/UsageChart";
import { Button } from "@/components/ui/button";
import { InlineAlert, Input, Label, PageHeader, Select, Skeleton } from "@/components/ui/primitives";
import { cn } from "@/lib/utils";

function Panel({ title, description, children, id }: { title: string; description?: string; children: React.ReactNode; id?: string }) {
  return (
    <section id={id} className="scroll-mt-24 grid gap-6 border-t border-border-hairline py-8 md:grid-cols-[220px_minmax(0,1fr)]">
      <div>
        <h2 className="text-sm font-medium text-fg-primary">{title}</h2>
        {description && <p className="mt-1 text-xs leading-relaxed text-fg-muted">{description}</p>}
      </div>
      <div className="min-w-0">{children}</div>
    </section>
  );
}

function Saved({ show }: { show: boolean }) {
  return show ? (
    <span className="inline-flex items-center gap-1 text-xs text-verified">
      <Check className="h-3.5 w-3.5" /> Saved
    </span>
  ) : null;
}

function timezones(): string[] {
  const fn = (Intl as unknown as { supportedValuesOf?: (k: string) => string[] }).supportedValuesOf;
  try {
    return fn ? fn("timeZone") : [];
  } catch {
    return [];
  }
}

export default function SettingsPage() {
  const { user } = useAuth();
  if (!user) {
    return (
      <div className="mx-auto max-w-4xl space-y-4">
        <Skeleton className="h-10 w-48" />
        <Skeleton className="h-40" />
      </div>
    );
  }
  return <SettingsForm user={user} />;
}

function SettingsForm({ user }: { user: User }) {
  const qc = useQueryClient();
  const { preference, setPreference } = useTheme();
  const { data: health, error: healthError } = useQuery<HealthInfo>({
    queryKey: ["health"],
    queryFn: () => apiRequest<HealthInfo>("/api/health"),
  });

  // ---- Profile -----------------------------------------------------------------
  const [fullName, setFullName] = useState(user.full_name);
  const [displayName, setDisplayName] = useState(user.display_name ?? "");
  const [email, setEmail] = useState(user.email);
  const [avatarUrl, setAvatarUrl] = useState(user.avatar_url ?? "");
  const [profileSaved, setProfileSaved] = useState(false);

  const patchMe = (body: Record<string, unknown>) =>
    apiRequest<User>("/api/auth/me", { method: "PATCH", body: JSON.stringify(body) }).then((u) => {
      qc.setQueryData(ME_QUERY_KEY, u);
      return u;
    });

  const profile = useMutation({
    mutationFn: () =>
      patchMe({
        full_name: fullName.trim(),
        display_name: displayName.trim(),
        email: email.trim(),
        avatar_url: avatarUrl.trim() || null,
      }),
    onSuccess: () => {
      setProfileSaved(true);
      setTimeout(() => setProfileSaved(false), 2500);
    },
  });

  // ---- Preferences (saved immediately) ----------------------------------------
  const prefs = user.preferences ?? {};
  const prefsMutation = useMutation({ mutationFn: (p: Partial<UserPreferences>) => patchMe({ preferences: p }) });
  const zones = useMemo(timezones, []);
  const [browserZone, setBrowserZone] = useState("");
  useEffect(() => setBrowserZone(Intl.DateTimeFormat().resolvedOptions().timeZone), []);
  const [preview, setPreview] = useState<string | null>(null);
  useEffect(() => setPreview(greetingFor(user)), [user]);

  const chooseTheme = (t: ThemePreference) => {
    setPreference(t);
    prefsMutation.mutate({ theme: t });
  };

  // ---- Password --------------------------------------------------------------
  const [current, setCurrent] = useState("");
  const [next, setNext] = useState("");
  const [confirm, setConfirm] = useState("");
  const [pwError, setPwError] = useState<string | null>(null);
  const [pwSaved, setPwSaved] = useState(false);
  const password = useMutation({
    mutationFn: () => apiRequest("/api/auth/change-password", { method: "POST", body: JSON.stringify({ current_password: current, new_password: next }) }),
    onSuccess: () => {
      setCurrent("");
      setNext("");
      setConfirm("");
      setPwSaved(true);
      setTimeout(() => setPwSaved(false), 2500);
    },
    onError: (e) => setPwError(errorMessage(e)),
  });

  const draftUser: User = { ...user, full_name: fullName, display_name: displayName, avatar_url: avatarUrl || null };

  return (
    <div className="mx-auto max-w-4xl">
      <PageHeader eyebrow="Account" title="Settings" description="Your profile, how LawLoop greets you, and the state of the AI service." />

      <Panel title="Profile" description="Your display name is used in greetings. Leave it blank to use your first name.">
        <form
          className="space-y-4"
          onSubmit={(e) => {
            e.preventDefault();
            profile.mutate();
          }}
        >
          <div className="flex items-center gap-4">
            <Avatar user={draftUser} size={48} />
            <div className="text-xs text-fg-muted">
              Role: <span className="font-medium text-fg-primary">{user.role}</span>
            </div>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <Label htmlFor="full_name">Full name</Label>
              <Input id="full_name" value={fullName} onChange={(e) => setFullName(e.target.value)} autoComplete="name" />
            </div>
            <div>
              <Label htmlFor="display_name">Display name</Label>
              <Input id="display_name" value={displayName} onChange={(e) => setDisplayName(e.target.value)} placeholder={fullName.split(" ")[0]} />
            </div>
            <div>
              <Label htmlFor="email">Email</Label>
              <Input id="email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" />
            </div>
            <div>
              <Label htmlFor="avatar">Avatar image URL</Label>
              <Input id="avatar" value={avatarUrl} onChange={(e) => setAvatarUrl(e.target.value)} placeholder="https://…" inputMode="url" />
            </div>
          </div>
          {profile.error && <InlineAlert>{errorMessage(profile.error)}</InlineAlert>}
          <div className="flex items-center gap-3">
            <Button type="submit" size="sm" disabled={profile.isPending || fullName.trim().length < 2}>
              {profile.isPending ? "Saving…" : "Save profile"}
            </Button>
            <Saved show={profileSaved} />
          </div>
        </form>
      </Panel>

      <Panel title="Appearance" description="Light and dark are designed separately. System follows your device.">
        <div role="radiogroup" aria-label="Theme" className="grid max-w-md grid-cols-3 gap-2">
          {(
            [
              ["light", "Light", Sun],
              ["dark", "Dark", Moon],
              ["system", "System", Monitor],
            ] as const
          ).map(([value, label, Icon]) => (
            <button
              key={value}
              type="button"
              role="radio"
              aria-checked={preference === value}
              onClick={() => chooseTheme(value)}
              className={cn(
                "flex flex-col items-center gap-2 rounded-lg border px-3 py-4 text-sm transition-colors",
                preference === value ? "border-cobalt bg-cobalt-soft text-fg-primary" : "border-border-hairline bg-surface text-fg-secondary hover:border-border-strong"
              )}
            >
              <Icon className="h-4 w-4" /> {label}
            </button>
          ))}
        </div>
      </Panel>

      <Panel title="Greeting" description="Shown at the top of new conversations and the Overview, using your local time.">
        <div className="grid max-w-xl gap-4 sm:grid-cols-2 [&>*]:min-w-0">
          <div>
            <Label htmlFor="greeting">Style</Label>
            <Select id="greeting" className="w-full" value={prefs.greeting ?? "time_of_day"} onChange={(e) => prefsMutation.mutate({ greeting: e.target.value as UserPreferences["greeting"] })}>
              <option value="time_of_day">Time of day (Good morning…)</option>
              <option value="simple">Simple (Hello…)</option>
              <option value="off">No greeting</option>
            </Select>
          </div>
          <div>
            <Label htmlFor="tz">Time zone</Label>
            <Select id="tz" className="w-full" value={prefs.timezone ?? ""} onChange={(e) => prefsMutation.mutate({ timezone: e.target.value })}>
              <option value="">Use this device ({browserZone || "detecting…"})</option>
              {zones.map((z) => (
                <option key={z} value={z}>
                  {z}
                </option>
              ))}
            </Select>
          </div>
        </div>
        <p className="mt-4 font-display font-medium tracking-[-0.035em] text-2xl text-fg-primary">{preview ?? <span className="text-fg-muted">No greeting</span>}</p>
        {prefsMutation.error && <InlineAlert className="mt-3">{errorMessage(prefsMutation.error)}</InlineAlert>}
      </Panel>

      <Panel title="Password" description="At least 10 characters with an uppercase letter, a lowercase letter and a number.">
        <form
          className="max-w-md space-y-3"
          onSubmit={(e) => {
            e.preventDefault();
            setPwError(null);
            const problem = passwordProblem(next);
            if (problem) return setPwError(problem);
            if (next !== confirm) return setPwError("New passwords do not match.");
            password.mutate();
          }}
        >
          <div>
            <Label htmlFor="current">Current password</Label>
            <Input id="current" type="password" value={current} onChange={(e) => setCurrent(e.target.value)} autoComplete="current-password" />
          </div>
          <div>
            <Label htmlFor="new">New password</Label>
            <Input id="new" type="password" value={next} onChange={(e) => setNext(e.target.value)} autoComplete="new-password" />
          </div>
          <div>
            <Label htmlFor="confirm">Confirm new password</Label>
            <Input id="confirm" type="password" value={confirm} onChange={(e) => setConfirm(e.target.value)} autoComplete="new-password" />
          </div>
          {pwError && <InlineAlert>{pwError}</InlineAlert>}
          <div className="flex items-center gap-3">
            <Button type="submit" size="sm" variant="outline" disabled={password.isPending || !current || !next}>
              Change password
            </Button>
            <Saved show={pwSaved} />
          </div>
        </form>
      </Panel>

      <Panel title="AI & storage status" description="Read from the server. Keys are never sent to the browser.">
        {healthError ? (
          <InlineAlert>The API is unreachable: {errorMessage(healthError)}</InlineAlert>
        ) : !health ? (
          <Skeleton className="h-32" />
        ) : (
          <dl className="divide-y divide-border-hairline border-y border-border-strong text-sm">
            {(
              [
                ["AI model key", health.gemini_key_present === false ? "Not configured — questions will fail until GEMINI_API_KEY is set" : "Present on the server (never sent to the browser)", health.gemini_key_present !== false],
                ["Live AI calls", health.ai_calls_enabled === false ? "Switched off (AI_CALLS_ENABLED=false)" : "Enabled", health.ai_calls_enabled !== false],
                ["Default model", health.gemini_model, true],
                ["Selectable models", health.available_models.join(", "), true],
                ["Embedding model", health.embedding_model, true],
                ["Retrieval backend", health.vector_backend === "pgvector" ? "pgvector" : "In-process cosine (no pgvector)", true],
                ["Database", health.database, true],
                ["File storage", health.storage_writable ? "Writable" : "Not writable — uploads will fail", health.storage_writable],
                ["General questions (no document)", health.general_chat_enabled ? "Enabled" : "Disabled", true],
                ["Self-registration", health.registration_enabled ? "Open" : "Closed", true],
                ["Environment", health.environment, true],
              ] as const
            ).map(([k, v, ok]) => (
              <div key={k} className="grid grid-cols-1 gap-1 py-2.5 sm:grid-cols-[200px_minmax(0,1fr)]">
                <dt className="text-fg-muted">{k}</dt>
                <dd className={cn("break-words font-mono text-xs leading-5", ok ? "text-fg-primary" : "text-warning")}>{v}</dd>
              </div>
            ))}
          </dl>
        )}
      </Panel>

      <Panel id="ai-usage" title="AI usage & budget" description="Requests LawLoop has sent to Gemini, and an optional daily cap for demonstrations.">
        <AiBudget isAdmin={user.role === "admin"} />
      </Panel>

      <Panel id="demo" title="Demo readiness" description="Checks you can run before presenting. Nothing here calls the AI model.">
        <DemoReadiness health={health} healthError={healthError} />
      </Panel>
    </div>
  );
}

function AiBudget({ isAdmin }: { isAdmin: boolean }) {
  const qc = useQueryClient();
  const { data } = useQuery<UsageSummary>({ queryKey: ["usage", 30], queryFn: () => apiRequest<UsageSummary>("/api/usage/summary?days=30") });
  const [value, setValue] = useState("");
  const [saved, setSaved] = useState(false);
  useEffect(() => {
    if (data) setValue(data.budget.daily_requests ? String(data.budget.daily_requests) : "");
  }, [data]);
  const save = useMutation({
    mutationFn: (daily: number | null) =>
      apiRequest("/api/usage/budget", { method: "PUT", body: JSON.stringify({ daily_requests: daily }) }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["usage"] });
      setSaved(true);
      setTimeout(() => setSaved(false), 2000);
    },
  });
  if (!data) return <Skeleton className="h-24" />;
  const b = data.budget;
  return (
    <div className="space-y-5 text-sm">
      <dl className="grid grid-cols-2 gap-x-6 gap-y-3 sm:grid-cols-4">
        {[
          ["Today", `${data.today.requests} requests`],
          ["Last 30 days", `${data.totals.requests} requests`],
          ["Tokens (30 days)", new Intl.NumberFormat().format(data.totals.total_tokens)],
          ["Rate-limited (30 days)", String(data.totals.rate_limited)],
        ].map(([k, v]) => (
          <div key={k}>
            <dt className="text-xs text-fg-muted">{k}</dt>
            <dd className="mt-0.5 font-mono text-[13px] text-fg-primary">{v}</dd>
          </div>
        ))}
      </dl>

      <form
        className="flex flex-wrap items-end gap-3"
        onSubmit={(e) => {
          e.preventDefault();
          const n = value.trim() ? Number(value) : null;
          save.mutate(n && n > 0 ? Math.floor(n) : null);
        }}
      >
        <div>
          <Label htmlFor="budget">Daily request budget</Label>
          <Input
            id="budget"
            inputMode="numeric"
            className="mt-1.5 w-40"
            placeholder="No limit"
            value={value}
            disabled={!isAdmin}
            onChange={(e) => setValue(e.target.value.replace(/\D/g, ""))}
          />
        </div>
        {isAdmin && (
          <Button type="submit" variant="outline" disabled={save.isPending}>
            {save.isPending ? "Saving…" : "Save budget"}
          </Button>
        )}
        <Saved show={saved} />
      </form>
      <p className="text-xs leading-relaxed text-fg-muted">
        {b.daily_requests != null
          ? `${b.used_today} of ${b.daily_requests} requests used today (set by ${b.source}). Further requests are refused with a clear message until midnight UTC.`
          : "No budget is set, so LawLoop does not cap requests."}{" "}
        {b.note} {!isAdmin && "Only an administrator can change it."}
      </p>
      {save.error && <InlineAlert>{errorMessage(save.error)}</InlineAlert>}
      <p className="text-xs leading-relaxed text-fg-muted">
        {data.provider_quota.note}{" "}
        <a className="underline underline-offset-2" href={data.provider_quota.usage_url} target="_blank" rel="noopener noreferrer">AI Studio usage</a>
        {" · "}
        <a className="underline underline-offset-2" href={data.provider_quota.rate_limits_url} target="_blank" rel="noopener noreferrer">rate limits</a>
      </p>
    </div>
  );
}

function DemoReadiness({ health, healthError }: { health?: HealthInfo; healthError: unknown }) {
  const { data: overview } = useQuery<DashboardOverview>({
    queryKey: ["analytics", "overview"],
    queryFn: () => apiRequest<DashboardOverview>("/api/analytics/overview"),
  });
  const { data: usage } = useQuery<UsageSummary>({ queryKey: ["usage", 30], queryFn: () => apiRequest<UsageSummary>("/api/usage/summary?days=30") });
  const [pdfjs, setPdfjs] = useState<string | null | undefined>(undefined);
  useEffect(() => {
    import("react-pdf")
      .then((m) => setPdfjs(m.pdfjs.version))
      .catch(() => setPdfjs(null));
  }, []);

  type Row = { label: string; state: "ok" | "warn" | "fail" | "wait"; detail: string };
  const rows: Row[] = [
    healthError
      ? { label: "API server", state: "fail", detail: "Unreachable from the web app." }
      : !health
        ? { label: "API server", state: "wait", detail: "Checking…" }
        : { label: "API server", state: "ok", detail: `Responding (${health.environment}).` },
    !health
      ? { label: "Database", state: "wait", detail: "Checking…" }
      : health.database_ok === false
        ? { label: "Database", state: "fail", detail: "The API cannot reach the database." }
        : { label: "Database", state: "ok", detail: `Connected (${health.database}).` },
    !health
      ? { label: "Gemini", state: "wait", detail: "Checking…" }
      : health.gemini_key_present === false
        ? { label: "Gemini", state: "fail", detail: "No GEMINI_API_KEY on the server." }
        : health.ai_calls_enabled === false
          ? { label: "Gemini", state: "warn", detail: "Key present, live calls switched off (AI_CALLS_ENABLED=false)." }
          : { label: "Gemini", state: "ok", detail: `Key present, model ${health.gemini_model}. Not tested live here; run “python -m app.cli ai-smoke --yes” once to confirm.` },
    !overview
      ? { label: "Documents", state: "wait", detail: "Checking…" }
      : overview.counts.processed_documents === 0
        ? { label: "Documents", state: "warn", detail: "No processed document yet. Upload the contract you will present." }
        : {
            label: "Documents",
            state: overview.counts.failed_documents ? "warn" : "ok",
            detail: `${overview.counts.processed_documents} ready${overview.counts.failed_documents ? `, ${overview.counts.failed_documents} failed` : ""}.`,
          },
    pdfjs === undefined
      ? { label: "PDF viewer", state: "wait", detail: "Loading PDF.js…" }
      : pdfjs
        ? { label: "PDF viewer", state: "ok", detail: `PDF.js ${pdfjs} loaded in this browser.` }
        : { label: "PDF viewer", state: "fail", detail: "PDF.js failed to load." },
    !usage
      ? { label: "API usage", state: "wait", detail: "Checking…" }
      : usage.budget.daily_requests != null && usage.budget.remaining_today === 0
        ? { label: "API usage", state: "fail", detail: "Today's LawLoop budget is used up." }
        : {
            label: "API usage",
            state: usage.totals.rate_limited ? "warn" : "ok",
            detail: `${usage.today.requests} requests today${usage.budget.daily_requests != null ? ` of ${usage.budget.daily_requests} budgeted` : ""}${usage.totals.rate_limited ? `; ${usage.totals.rate_limited} rate-limited in 30 days` : ""}.`,
          },
  ];
  const tone = { ok: "text-verified", warn: "text-warning", fail: "text-danger", wait: "text-fg-muted" } as const;
  const word = { ok: "Ready", warn: "Check", fail: "Not ready", wait: "…" } as const;
  return (
    <dl className="divide-y divide-border-hairline border-y border-border-strong text-sm">
      {rows.map((r) => (
        <div key={r.label} className="grid grid-cols-[110px_80px_minmax(0,1fr)] items-baseline gap-3 py-2.5">
          <dt className="text-fg-secondary">{r.label}</dt>
          <dd className={cn("text-xs font-medium", tone[r.state])}>{word[r.state]}</dd>
          <dd className="text-xs leading-5 text-fg-muted">{r.detail}</dd>
        </div>
      ))}
    </dl>
  );
}
