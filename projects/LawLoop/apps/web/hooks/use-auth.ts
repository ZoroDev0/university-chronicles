"use client";

import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { useCallback } from "react";
import { ApiError, apiRequest } from "@/lib/api-client";
import type { User } from "@/types/api";

export const ME_QUERY_KEY = ["auth", "me"] as const;

export function useAuth() {
  const router = useRouter();
  const queryClient = useQueryClient();

  const { data: user, isLoading, error } = useQuery<User | null>({
    queryKey: ME_QUERY_KEY,
    queryFn: async () => {
      try {
        return await apiRequest<User>("/api/auth/me");
      } catch (err) {
        if (err instanceof ApiError && err.status === 401) return null;
        throw err;
      }
    },
    staleTime: 5 * 60_000,
    retry: false,
  });

  const logout = useCallback(async () => {
    try {
      await apiRequest("/api/auth/logout", { method: "POST" });
    } finally {
      queryClient.clear();
      router.replace("/login");
    }
  }, [queryClient, router]);

  return {
    user: user ?? null,
    isAuthenticated: Boolean(user),
    isLoading,
    error,
    logout,
  };
}

export function firstName(user: Pick<User, "display_name" | "full_name"> | null | undefined): string {
  if (!user) return "";
  const preferred = (user.display_name || "").trim();
  if (preferred) return preferred;
  return (user.full_name || "").trim().split(/\s+/)[0] || "";
}

export function initials(user: Pick<User, "display_name" | "full_name"> | null | undefined): string {
  const name = (user?.full_name || user?.display_name || "").trim();
  if (!name) return "?";
  const parts = name.split(/\s+/);
  return ((parts[0]?.[0] || "") + (parts.length > 1 ? parts[parts.length - 1][0] : "")).toUpperCase();
}
