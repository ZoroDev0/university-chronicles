/** Mirrors the server policy in apps/api/app/core/security.py::validate_password_strength. */
export const PASSWORD_RULES: { label: string; test: (v: string) => boolean }[] = [
  { label: "At least 10 characters", test: (v) => v.length >= 10 },
  { label: "An uppercase letter", test: (v) => /[A-Z]/.test(v) },
  { label: "A lowercase letter", test: (v) => /[a-z]/.test(v) },
  { label: "A number", test: (v) => /\d/.test(v) },
];

export function passwordProblem(v: string): string | null {
  if (!PASSWORD_RULES.every((r) => r.test(v))) return "Password must be at least 10 characters with an uppercase letter, a lowercase letter and a number.";
  if (new TextEncoder().encode(v).length > 72) return "Password is too long (72 bytes maximum).";
  return null;
}
