"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { ArrowRight, Check } from "lucide-react";
import { apiRequest, errorMessage } from "@/lib/api-client";
import { ME_QUERY_KEY } from "@/hooks/use-auth";
import type { AuthResponse } from "@/types/api";
import { InlineAlert, Input, Label } from "@/components/ui/primitives";
import { Button } from "@/components/ui/button";
import { AuthFrame, safeNext } from "@/components/auth/AuthFrame";
import { cn } from "@/lib/utils";
import { PASSWORD_RULES } from "@/lib/password";

const registerSchema = z
  .object({
    full_name: z.string().trim().min(2, "Enter your name."),
    email: z.string().email("Enter a valid email address."),
    password: z
      .string()
      .refine((v) => PASSWORD_RULES.every((r) => r.test(v)), "Password does not meet the requirements below.")
      .refine((v) => new TextEncoder().encode(v).length <= 72, "Password is too long (72 bytes maximum)."),
    confirm: z.string(),
  })
  .refine((v) => v.password === v.confirm, { path: ["confirm"], message: "Passwords do not match." });
type RegisterForm = z.infer<typeof registerSchema>;

export default function RegisterPage() {
  const router = useRouter();
  const qc = useQueryClient();
  const [serverError, setServerError] = useState<string | null>(null);
  const { data: config, isLoading } = useQuery({
    queryKey: ["auth-config"],
    queryFn: () => apiRequest<{ registration_enabled: boolean; needs_first_user: boolean }>("/api/auth/config"),
  });
  const {
    register,
    handleSubmit,
    watch,
    formState: { errors, isSubmitting },
  } = useForm<RegisterForm>({ resolver: zodResolver(registerSchema), defaultValues: { password: "", confirm: "" } });
  const password = watch("password") ?? "";

  const onSubmit = async ({ full_name, email, password }: RegisterForm) => {
    setServerError(null);
    try {
      const res = await apiRequest<AuthResponse>("/api/auth/register", {
        method: "POST",
        body: JSON.stringify({ full_name, email, password }),
      });
      qc.setQueryData(ME_QUERY_KEY, res.user);
      router.replace(safeNext());
    } catch (err) {
      setServerError(errorMessage(err));
    }
  };

  const closed = !isLoading && config && !config.registration_enabled && !config.needs_first_user;

  return (
    <AuthFrame
      eyebrow="Create your workspace"
      headline={
        <>
          <span className="mk-fade block">Ask your</span>
          <span className="block">contracts.</span>
        </>
      }
      copy="Upload agreements, hold separate conversations about them, and check every answer against the exact page it came from."
    >
      <h2 className="mk-display text-[2.6rem] tracking-[-0.04em]">Create an account</h2>
      <p className="mt-2 text-sm text-fg-secondary">
        Already have one?{" "}
        <Link href="/login" className="font-medium text-cobalt hover:underline">
          Sign in
        </Link>
      </p>

      {config?.needs_first_user && (
        <InlineAlert tone="info" className="mt-4">
          This is the first account in this workspace, so it will be the administrator.
        </InlineAlert>
      )}

      {closed ? (
        <InlineAlert tone="warning" className="mt-6">
          Self-registration is turned off for this workspace. Ask an administrator to create an account for you.
        </InlineAlert>
      ) : (
        <>
          {serverError && <InlineAlert className="mt-6">{serverError}</InlineAlert>}
          <form onSubmit={handleSubmit(onSubmit)} className="mt-7 space-y-5" noValidate>
            <div>
              <Label htmlFor="full_name">Full name</Label>
              <Input id="full_name" autoComplete="name" {...register("full_name")} aria-invalid={Boolean(errors.full_name)} />
              {errors.full_name && <p className="mt-1 text-xs text-danger">{errors.full_name.message}</p>}
            </div>
            <div>
              <Label htmlFor="email">Email address</Label>
              <Input id="email" type="email" autoComplete="email" {...register("email")} aria-invalid={Boolean(errors.email)} />
              {errors.email && <p className="mt-1 text-xs text-danger">{errors.email.message}</p>}
            </div>
            <div>
              <Label htmlFor="password">Password</Label>
              <Input
                id="password"
                type="password"
                autoComplete="new-password"
                {...register("password")}
                aria-invalid={Boolean(errors.password)}
                aria-describedby="password-rules"
              />
              <ul id="password-rules" className="mt-2 grid grid-cols-2 gap-x-4 gap-y-1">
                {PASSWORD_RULES.map((r) => {
                  const ok = r.test(password);
                  return (
                    <li key={r.label} className={cn("flex items-center gap-1.5 text-xs", ok ? "text-verified" : "text-fg-muted")}>
                      <Check className={cn("h-3 w-3", !ok && "opacity-30")} /> {r.label}
                    </li>
                  );
                })}
              </ul>
              {errors.password && <p className="mt-1 text-xs text-danger">{errors.password.message}</p>}
            </div>
            <div>
              <Label htmlFor="confirm">Confirm password</Label>
              <Input id="confirm" type="password" autoComplete="new-password" {...register("confirm")} aria-invalid={Boolean(errors.confirm)} />
              {errors.confirm && <p className="mt-1 text-xs text-danger">{errors.confirm.message}</p>}
            </div>
            <Button type="submit" size="lg" className="w-full" disabled={isSubmitting}>
              {isSubmitting ? "Creating account…" : "Create account"}
              <ArrowRight className="h-4 w-4" />
            </Button>
          </form>
        </>
      )}
    </AuthFrame>
  );
}
