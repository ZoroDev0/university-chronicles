import { groupConversations, relativeTime } from "@/lib/conversations";
import { precheck, fileKind } from "@/lib/uploads";
import { PASSWORD_RULES, passwordProblem } from "@/lib/password";
import { greetingFor } from "@/components/chat/Welcome";
import { safeNext } from "@/components/auth/AuthFrame";
import type { Conversation, User } from "@/types/api";

function conv(id: string, updated: Date, pinned = false): Conversation {
  return {
    id,
    title: id,
    status: "active",
    pinned,
    retrieval_scope: "attached",
    created_at: updated.toISOString(),
    updated_at: updated.toISOString(),
    message_count: 1,
    attachments: [],
  };
}

function user(prefs: User["preferences"] = {}, extra: Partial<User> = {}): User {
  return {
    id: "u1",
    email: "a@example.com",
    full_name: "Ada Lovelace",
    role: "analyst",
    is_active: true,
    created_at: new Date().toISOString(),
    preferences: prefs,
    ...extra,
  };
}

describe("conversation date grouping", () => {
  const now = new Date(2026, 5, 15, 12, 0, 0); // local noon
  const day = 86_400_000;

  it("buckets by local calendar day and keeps pinned separate", () => {
    const groups = groupConversations(
      [
        conv("today", new Date(now.getTime() - 2 * 3600_000)),
        conv("yesterday", new Date(now.getTime() - day)),
        conv("week", new Date(now.getTime() - 4 * day)),
        conv("month", new Date(now.getTime() - 20 * day)),
        conv("older", new Date(now.getTime() - 90 * day)),
        conv("pinned-old", new Date(now.getTime() - 90 * day), true),
      ],
      now
    );
    const map = Object.fromEntries(groups.map((g) => [g.label, g.items.map((c) => c.id)]));
    expect(map).toEqual({
      Pinned: ["pinned-old"],
      Today: ["today"],
      Yesterday: ["yesterday"],
      "Previous 7 days": ["week"],
      "Previous 30 days": ["month"],
      Older: ["older"],
    });
    expect(groups[0].label).toBe("Pinned");
  });

  it("omits empty groups", () => {
    const groups = groupConversations([conv("t", now)], now);
    expect(groups.map((g) => g.label)).toEqual(["Today"]);
  });

  it("formats relative times", () => {
    expect(relativeTime(new Date(now.getTime() - 10_000).toISOString(), now)).toBe("just now");
    expect(relativeTime(new Date(now.getTime() - 5 * 60_000).toISOString(), now)).toBe("5m ago");
    expect(relativeTime(new Date(now.getTime() - 3 * 3600_000).toISOString(), now)).toBe("3h ago");
  });
});

describe("personalised greeting", () => {
  afterEach(() => jest.useRealTimers());

  it("uses the display name, then the first name", () => {
    jest.useFakeTimers().setSystemTime(new Date(2026, 0, 1, 9, 0, 0));
    expect(greetingFor(user())).toBe("Good morning, Ada.");
    expect(greetingFor(user({}, { display_name: "Countess" }))).toBe("Good morning, Countess.");
  });

  it("follows the local hour", () => {
    jest.useFakeTimers().setSystemTime(new Date(2026, 0, 1, 15, 0, 0));
    expect(greetingFor(user())).toBe("Good afternoon, Ada.");
    jest.setSystemTime(new Date(2026, 0, 1, 21, 0, 0));
    expect(greetingFor(user())).toBe("Good evening, Ada.");
  });

  it("honours the greeting preference", () => {
    expect(greetingFor(user({ greeting: "simple" }))).toBe("Hello, Ada.");
    expect(greetingFor(user({ greeting: "off" }))).toBeNull();
  });

  it("uses the configured time zone", () => {
    jest.useFakeTimers().setSystemTime(new Date(Date.UTC(2026, 0, 1, 8, 0, 0)));
    expect(greetingFor(user({ timezone: "UTC" }))).toBe("Good morning, Ada.");
    expect(greetingFor(user({ timezone: "America/Los_Angeles" }))).toBe("Good evening, Ada."); // 00:00 local
  });

  it("never invents a name", () => {
    jest.useFakeTimers().setSystemTime(new Date(2026, 0, 1, 9, 0, 0));
    expect(greetingFor(null)).toBe("Good morning.");
  });
});

describe("upload precheck", () => {
  const f = (name: string, size: number) => new File([new Uint8Array(size)], name);

  it("accepts supported types", () => {
    for (const n of ["a.pdf", "b.DOCX", "c.txt", "d.md", "e.csv"]) expect(precheck(f(n, 10))).toBeNull();
  });

  it("rejects unsupported, empty and oversized files", () => {
    expect(precheck(f("x.exe", 10))).toMatch(/isn't supported/);
    expect(precheck(f("x.pdf", 0))).toMatch(/empty/);
    const big = f("x.pdf", 1);
    Object.defineProperty(big, "size", { value: 26 * 1024 * 1024 });
    expect(precheck(big)).toMatch(/25 MB/);
  });

  it("classifies file kinds", () => {
    expect(fileKind("report.docx")).toBe("docx");
    expect(fileKind("text/csv")).toBe("csv");
    expect(fileKind("notes.markdown")).toBe("md");
  });
});

describe("password policy mirrors the server", () => {
  it("requires 10+ chars with upper, lower and digit", () => {
    expect(passwordProblem("short1A")).not.toBeNull();
    expect(passwordProblem("alllowercase1")).not.toBeNull();
    expect(passwordProblem("NoDigitsHere")).not.toBeNull();
    expect(passwordProblem("Valid-Passw0rd")).toBeNull();
    expect(PASSWORD_RULES).toHaveLength(4);
  });
});

describe("post-login redirect", () => {
  const setSearch = (s: string) => window.history.replaceState({}, "", `/login${s}`);

  it("allows only same-site relative paths", () => {
    setSearch("?next=/app/chat/123");
    expect(safeNext()).toBe("/app/chat/123");
    setSearch("?next=//evil.example.com");
    expect(safeNext()).toBe("/app");
    setSearch("?next=https://evil.example.com");
    expect(safeNext()).toBe("/app");
    setSearch("");
    expect(safeNext()).toBe("/app");
  });
});
