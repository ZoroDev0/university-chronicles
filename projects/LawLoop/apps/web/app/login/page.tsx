"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { ArrowRight } from "lucide-react";
import { apiRequest, errorMessage } from "@/lib/api-client";
import { ME_QUERY_KEY } from "@/hooks/use-auth";
import type { AuthResponse } from "@/types/api";
import { InlineAlert, Input, Label } from "@/components/ui/primitives";
import { Button } from "@/components/ui/button";
import { AuthFrame, safeNext } from "@/components/auth/AuthFrame";

const loginSchema = z.object({
  email: z.string().email("Enter a valid email address."),
  password: z.string().min(1, "Password is required."),
});
type LoginForm = z.infer<typeof loginSchema>;

export default function LoginPage() {
  const router = useRouter();
  const qc = useQueryClient();
  const [serverError, setServerError] = useState<string | null>(null);
  const { data: config } = useQuery({
    queryKey: ["auth-config"],
    queryFn: () => apiRequest<{ registration_enabled: boolean; needs_first_user: boolean }>("/api/auth/config"),
  });
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<LoginForm>({ resolver: zodResolver(loginSchema) });

  const onSubmit = async (values: LoginForm) => {
    setServerError(null);
    try {
      const res = await apiRequest<AuthResponse>("/api/auth/login", { method: "POST", body: JSON.stringify(values) });
      qc.setQueryData(ME_QUERY_KEY, res.user);
      router.replace(safeNext());
    } catch (err) {
      setServerError(errorMessage(err));
    }
  };

  return (
    <AuthFrame
      eyebrow="Your workspace"
      headline={
        <>
          <span className="mk-fade block">Every answer</span>
          <span className="block">proven.</span>
        </>
      }
      copy="Sign in to your conversations, your document Library, and the evidence behind every answer."
    >
      <h2 className="mk-display text-[2.6rem] tracking-[-0.04em]">Welcome back</h2>
      {config?.needs_first_user ? (
        <InlineAlert tone="info" className="mt-4">
          No accounts exist yet.{" "}
          <Link href="/register" className="font-medium underline">
            Create the first account
          </Link>{" "}
          — it becomes the workspace administrator.
        </InlineAlert>
      ) : config?.registration_enabled ? (
        <p className="mt-2 text-sm text-fg-secondary">
          New here?{" "}
          <Link href="/register" className="font-medium text-cobalt hover:underline">
            Create an account
          </Link>
        </p>
      ) : null}

      {serverError && <InlineAlert className="mt-6">{serverError}</InlineAlert>}

      <form onSubmit={handleSubmit(onSubmit)} className="mt-7 space-y-5" noValidate>
        <div>
          <Label htmlFor="email">Email address</Label>
          <Input id="email" type="email" autoComplete="email" {...register("email")} aria-invalid={Boolean(errors.email)} />
          {errors.email && <p className="mt-1 text-xs text-danger">{errors.email.message}</p>}
        </div>
        <div>
          <Label htmlFor="password">Password</Label>
          <Input id="password" type="password" autoComplete="current-password" {...register("password")} aria-invalid={Boolean(errors.password)} />
          {errors.password && <p className="mt-1 text-xs text-danger">{errors.password.message}</p>}
        </div>
        <Button type="submit" size="lg" className="w-full" disabled={isSubmitting}>
          {isSubmitting ? "Signing in…" : "Sign in"}
          <ArrowRight className="h-4 w-4" />
        </Button>
      </form>
      <p className="mt-4 text-xs text-fg-muted">
        Forgot your password? An administrator can reset it with <code className="font-mono">python -m app.cli reset-password</code>.
      </p>
    </AuthFrame>
  );
}
