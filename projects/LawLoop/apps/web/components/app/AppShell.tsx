"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useMemo, useState, type ReactNode } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  BarChart3,
  BookOpenCheck,
  ChevronDown,
  ChevronsLeft,
  ChevronsRight,
  FileText,
  FlaskConical,
  LayoutGrid,
  Library,
  LogOut,
  Menu,
  MessagesSquare,
  Monitor,
  Moon,
  Plus,
  Scale,
  ScrollText,
  Search,
  Settings,
  SlidersHorizontal,
  Sun,
} from "lucide-react";
import { firstName, initials, useAuth } from "@/hooks/use-auth";
import { groupConversations, useConversationList } from "@/lib/conversations";
import { useTheme, type ThemePreference } from "@/components/theme";
import { ConversationRowLink } from "@/components/app/ConversationActions";
import { SearchDialog } from "@/components/app/SearchDialog";
import {
  BrandMark,
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
  Skeleton,
} from "@/components/ui/primitives";
import { cn } from "@/lib/utils";

type NavItem = {
  href: string;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  exact?: boolean;
  /** Extra path prefixes that should highlight this item. */
  also?: string[];
  hint?: string;
};

/** Everyday work. */
const PRIMARY: NavItem[] = [
  { href: "/app", label: "Overview", icon: LayoutGrid, exact: true },
  { href: "/app/chat", label: "AI Assistant", icon: MessagesSquare, also: ["/app/conversations"], hint: "Ask questions about your agreements" },
  { href: "/app/library", label: "Library", icon: Library, hint: "Upload and manage files" },
  { href: "/app/documents", label: "Documents", icon: FileText, hint: "Read original PDFs page by page" },
];

/** Checking and records. */
const SECONDARY: NavItem[] = [
  { href: "/app/clauses", label: "Clause Explorer", icon: Scale, hint: "Browse classified clauses across documents" },
  { href: "/app/review", label: "Review Centre", icon: BookOpenCheck, hint: "Approve or correct answers that need a human" },
  { href: "/app/audit", label: "Audit Logs", icon: ScrollText, hint: "Every action, who did it, and when" },
];

/** Academic and developer tools, folded away by default. */
const ADVANCED: NavItem[] = [
  { href: "/app/evaluation", label: "Evaluation Lab", icon: FlaskConical, hint: "Measure answer and citation reliability" },
  { href: "/app/prompts", label: "Prompt Workspace", icon: SlidersHorizontal, hint: "Versioned system prompts (developer tool)" },
  { href: "/app/analytics", label: "Analytics", icon: BarChart3, hint: "Validation and latency metrics" },
];

const ALL_ITEMS: NavItem[] = [...PRIMARY, ...SECONDARY, ...ADVANCED, { href: "/app/settings", label: "Settings", icon: Settings }];
const COLLAPSE_KEY = "lawloop-sidebar-collapsed";
const ADVANCED_KEY = "lawloop-nav-advanced";

const matches = (item: NavItem, pathname: string) =>
  item.exact
    ? pathname === item.href
    : [item.href, ...(item.also ?? [])].some((h) => pathname === h || pathname.startsWith(`${h}/`));

export function AppShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const { user, isAuthenticated, isLoading, logout } = useAuth();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [collapsed, setCollapsed] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);

  useEffect(() => {
    setCollapsed(localStorage.getItem(COLLAPSE_KEY) === "1");
  }, []);

  useEffect(() => {
    if (!isLoading && !isAuthenticated) {
      const next = encodeURIComponent(pathname || "/app");
      router.replace(`/login?next=${next}`);
    }
  }, [isLoading, isAuthenticated, router, pathname]);

  useEffect(() => setMobileOpen(false), [pathname]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setSearchOpen(true);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const toggleCollapsed = () => {
    setCollapsed((c) => {
      localStorage.setItem(COLLAPSE_KEY, c ? "0" : "1");
      return !c;
    });
  };

  if (isLoading || !isAuthenticated) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-canvas">
        <div className="flex flex-col items-center gap-4">
          <BrandMark />
          <div className="h-0.5 w-24 overflow-hidden rounded-full bg-recessed">
            <motion.div
              className="h-full w-1/2 bg-ink"
              animate={{ x: ["-100%", "200%"] }}
              transition={{ repeat: Infinity, duration: 1.1, ease: "easeInOut" }}
            />
          </div>
        </div>
      </div>
    );
  }

  const isChat = pathname === "/app/chat" || pathname.startsWith("/app/chat/");
  const isReader = pathname.startsWith("/app/documents/");
  const fullBleed = isChat || isReader;
  const active = ALL_ITEMS.find((i) => matches(i, pathname));
  const title = isChat ? "Conversation" : isReader ? "Document" : active?.label ?? "Workspace";

  return (
    <div className="flex h-dvh overflow-hidden bg-canvas text-fg-primary">
      {/* Desktop sidebar */}
      <aside
        className={cn(
          "hidden lg:flex shrink-0 flex-col border-r border-border-hairline bg-canvas transition-[width] duration-200 ease-out",
          collapsed ? "w-[68px]" : "w-[276px]"
        )}
        aria-label="Workspace"
      >
        <SidebarBody
          collapsed={collapsed}
          onToggleCollapsed={toggleCollapsed}
          onSearch={() => setSearchOpen(true)}
          user={user}
          onLogout={logout}
        />
      </aside>

      {/* Mobile drawer */}
      <AnimatePresence>
        {mobileOpen && (
          <div className="fixed inset-0 z-50 lg:hidden">
            <motion.div
              className="absolute inset-0 bg-black/40"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setMobileOpen(false)}
            />
            <motion.aside
              className="absolute inset-y-0 left-0 flex w-[86vw] max-w-[300px] flex-col border-r border-border-hairline bg-canvas shadow-[var(--shadow-float)]"
              initial={{ x: "-100%" }}
              animate={{ x: 0 }}
              exit={{ x: "-100%" }}
              transition={{ type: "tween", duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
              aria-label="Workspace"
            >
              <SidebarBody
                collapsed={false}
                onSearch={() => {
                  setMobileOpen(false);
                  setSearchOpen(true);
                }}
                user={user}
                onLogout={logout}
                onNavigate={() => setMobileOpen(false)}
              />
            </motion.aside>
          </div>
        )}
      </AnimatePresence>

      <div className="flex min-w-0 flex-1 flex-col">
        {/* Mobile top bar (and desktop title bar for non-chat pages) */}
        <header
          className={cn(
            "flex h-14 shrink-0 items-center gap-3 border-b border-border-hairline bg-canvas/90 px-3 backdrop-blur md:px-6",
            fullBleed && "lg:hidden"
          )}
        >
          <button
            type="button"
            onClick={() => setMobileOpen(true)}
            className="inline-flex h-9 w-9 items-center justify-center rounded-lg text-fg-secondary hover:bg-recessed lg:hidden"
            aria-label="Open navigation"
          >
            <Menu className="h-5 w-5" />
          </button>
          <span className="truncate text-sm font-medium text-fg-primary">{title}</span>
          <div className="ml-auto flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setSearchOpen(true)}
              className="inline-flex h-9 w-9 items-center justify-center rounded-lg text-fg-secondary hover:bg-recessed lg:hidden"
              aria-label="Search conversations"
            >
              <Search className="h-4 w-4" />
            </button>
            <Link
              href="/app/chat"
              className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-ink px-3 text-xs font-medium text-fg-on-ink hover:bg-ink-elevated"
            >
              <Plus className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">New conversation</span>
            </Link>
          </div>
        </header>

        <main id="main" className={cn("min-h-0 flex-1", fullBleed ? "flex flex-col" : "overflow-y-auto")}>
          {fullBleed ? (
            children
          ) : (
            <motion.div
              key={pathname}
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
              className="mx-auto w-full max-w-[1320px] px-4 py-6 md:px-8 md:py-10"
            >
              {children}
            </motion.div>
          )}
        </main>
      </div>

      <SearchDialog open={searchOpen} onOpenChange={setSearchOpen} />
    </div>
  );
}

function SidebarBody({
  collapsed,
  onToggleCollapsed,
  onSearch,
  user,
  onLogout,
  onNavigate,
}: {
  collapsed: boolean;
  onToggleCollapsed?: () => void;
  onSearch: () => void;
  user: ReturnType<typeof useAuth>["user"];
  onLogout: () => void;
  onNavigate?: () => void;
}) {
  const pathname = usePathname();
  const { data: conversations, isLoading } = useConversationList("active");
  const groups = useMemo(() => groupConversations(conversations ?? []), [conversations]);
  const isActive = (item: NavItem) => matches(item, pathname);
  const inAdvanced = ADVANCED.some(isActive);
  const [advancedOpen, setAdvancedOpen] = useState(false);
  useEffect(() => {
    setAdvancedOpen(inAdvanced || localStorage.getItem(ADVANCED_KEY) === "1");
  }, [inAdvanced]);
  const toggleAdvanced = () =>
    setAdvancedOpen((o) => {
      localStorage.setItem(ADVANCED_KEY, o ? "0" : "1");
      return !o;
    });

  const navLink = (item: NavItem) => (
    <Link
      key={item.href}
      href={item.href}
      onClick={onNavigate}
      title={collapsed ? item.label : item.hint}
      aria-current={isActive(item) ? "page" : undefined}
      className={cn(
        "flex items-center gap-3 rounded-md text-[13px] transition-colors",
        collapsed ? "h-9 w-9 justify-center mx-auto" : "px-2.5 py-[7px]",
        isActive(item) ? "bg-sunken font-medium text-fg-primary" : "text-fg-secondary hover:bg-recessed hover:text-fg-primary"
      )}
    >
      <item.icon className="h-4 w-4 shrink-0" />
      {!collapsed && <span className="truncate">{item.label}</span>}
    </Link>
  );

  return (
    <div className="flex h-full min-h-0 flex-col">
      <div className={cn("flex h-14 shrink-0 items-center", collapsed ? "justify-center" : "justify-between px-4")}>
        <Link href="/app" onClick={onNavigate} aria-label="LawLoop overview">
          <BrandMark compact={collapsed} />
        </Link>
        {onToggleCollapsed && !collapsed && (
          <button
            type="button"
            onClick={onToggleCollapsed}
            className="inline-flex h-8 w-8 items-center justify-center rounded-md text-fg-muted hover:bg-recessed hover:text-fg-primary"
            aria-label="Collapse sidebar"
          >
            <ChevronsLeft className="h-4 w-4" />
          </button>
        )}
      </div>

      <div className={cn("space-y-1 pb-3", collapsed ? "px-2" : "px-3")}>
        <Link
          href="/app/chat"
          onClick={onNavigate}
          title={collapsed ? "New conversation" : undefined}
          className={cn(
            "flex items-center gap-2.5 rounded-lg bg-ink text-[13px] font-medium text-fg-on-ink transition-colors hover:bg-ink-elevated",
            collapsed ? "mx-auto h-9 w-9 justify-center" : "h-9 px-3"
          )}
        >
          <Plus className="h-4 w-4 shrink-0" />
          {!collapsed && "New conversation"}
        </Link>
        <button
          type="button"
          onClick={onSearch}
          title={collapsed ? "Search conversations" : undefined}
          className={cn(
            "flex w-full items-center gap-2.5 rounded-lg text-[13px] text-fg-secondary transition-colors hover:bg-recessed hover:text-fg-primary",
            collapsed ? "mx-auto h-9 w-9 justify-center" : "h-9 px-3"
          )}
        >
          <Search className="h-4 w-4 shrink-0" />
          {!collapsed && (
            <>
              <span className="flex-1 text-left">Search</span>
              <kbd className="hidden rounded border border-border-hairline px-1.5 font-mono text-[10px] text-fg-muted md:inline">Ctrl K</kbd>
            </>
          )}
        </button>
      </div>

      <div className={cn("min-h-0 flex-1 overflow-y-auto", collapsed ? "px-2" : "px-3")}>
        <nav className="space-y-0.5" aria-label="Primary">
          {PRIMARY.map(navLink)}
        </nav>

        {!collapsed && (
          <section className="mt-6" aria-label="Recent conversations">
            {isLoading && (
              <div className="space-y-2 px-2.5">
                <Skeleton className="h-3 w-24" />
                <Skeleton className="h-3 w-40" />
                <Skeleton className="h-3 w-32" />
              </div>
            )}
            {!isLoading && groups.length === 0 && (
              <p className="px-2.5 text-xs leading-relaxed text-fg-muted">Your conversations will appear here.</p>
            )}
            {!isLoading && groups.length > 0 && (
              <Link
                href="/app/conversations"
                onClick={onNavigate}
                className="mb-2 flex items-center justify-between rounded-md px-2.5 py-1 text-[11px] font-medium text-fg-muted hover:text-fg-primary"
              >
                Recent conversations <span className="font-normal">View all</span>
              </Link>
            )}
            {groups.map((g) => (
              <div key={g.label} className="mb-4">
                <h3 className="px-2.5 pb-1.5 text-[11px] font-medium text-fg-muted">{g.label}</h3>
                <div className="space-y-px">
                  {g.items.slice(0, g.label === "Older" ? 10 : 30).map((c) => (
                    <ConversationRowLink
                      key={c.id}
                      conversation={c}
                      active={pathname === `/app/chat/${c.id}`}
                      onNavigate={onNavigate}
                      compact
                    />
                  ))}
                </div>
              </div>
            ))}
          </section>
        )}

        <nav className={cn(collapsed ? "mt-4 space-y-1 border-t border-border-hairline pt-4" : "mt-5")} aria-label="Review and records">
          {!collapsed && <h3 className="px-2.5 pb-1.5 text-[11px] font-medium text-fg-muted">Review &amp; records</h3>}
          <div className="space-y-0.5">{SECONDARY.map(navLink)}</div>
        </nav>

        <nav className={cn(collapsed ? "mt-4 space-y-1 border-t border-border-hairline pt-4" : "mt-5")} aria-label="Advanced tools">
          {!collapsed && (
            <button
              type="button"
              onClick={toggleAdvanced}
              aria-expanded={advancedOpen}
              className="flex w-full items-center justify-between rounded-md px-2.5 pb-1.5 text-[11px] font-medium text-fg-muted hover:text-fg-primary"
              title="Evaluation, prompts and analytics: academic and developer tools"
            >
              Advanced
              <ChevronDown className={cn("h-3.5 w-3.5 transition-transform", advancedOpen && "rotate-180")} />
            </button>
          )}
          {(collapsed || advancedOpen) && <div className="space-y-0.5">{ADVANCED.map(navLink)}</div>}
        </nav>
        <div className="h-4" />
      </div>

      <div className={cn("shrink-0 border-t border-border-hairline", collapsed ? "p-2" : "p-3")}>
        {collapsed && onToggleCollapsed && (
          <button
            type="button"
            onClick={onToggleCollapsed}
            className="mx-auto mb-2 flex h-9 w-9 items-center justify-center rounded-md text-fg-muted hover:bg-recessed hover:text-fg-primary"
            aria-label="Expand sidebar"
          >
            <ChevronsRight className="h-4 w-4" />
          </button>
        )}
        <UserMenu user={user} collapsed={collapsed} onLogout={onLogout} onNavigate={onNavigate} />
      </div>
    </div>
  );
}

function UserMenu({
  user,
  collapsed,
  onLogout,
  onNavigate,
}: {
  user: ReturnType<typeof useAuth>["user"];
  collapsed: boolean;
  onLogout: () => void;
  onNavigate?: () => void;
}) {
  const router = useRouter();
  const { preference, setPreference } = useTheme();
  const themes: { key: ThemePreference; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
    { key: "light", label: "Light", icon: Sun },
    { key: "dark", label: "Dark", icon: Moon },
    { key: "system", label: "System", icon: Monitor },
  ];

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <button
          type="button"
          className={cn(
            "flex w-full items-center gap-2.5 rounded-lg text-left transition-colors hover:bg-recessed data-[state=open]:bg-recessed",
            collapsed ? "mx-auto h-10 w-10 justify-center" : "px-2 py-2"
          )}
          aria-label="Account menu"
        >
          <Avatar user={user} />
          {!collapsed && (
            <span className="min-w-0 flex-1">
              <span className="block truncate text-[13px] font-medium text-fg-primary">{user?.full_name}</span>
              <span className="block truncate text-[11px] capitalize text-fg-muted">{user?.role}</span>
            </span>
          )}
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align={collapsed ? "start" : "end"} side="top" className="w-60">
        <div className="px-2.5 py-2">
          <p className="truncate text-sm font-medium text-fg-primary">{user?.full_name}</p>
          <p className="truncate text-xs text-fg-muted">{user?.email}</p>
        </div>
        <DropdownMenuSeparator />
        <DropdownMenuItem
          icon={Settings}
          onSelect={() => {
            onNavigate?.();
            router.push("/app/settings");
          }}
        >
          Settings & profile
        </DropdownMenuItem>
        <DropdownMenuSeparator />
        <DropdownMenuLabel>Theme</DropdownMenuLabel>
        <div className="grid grid-cols-3 gap-1 px-1 pb-1">
          {themes.map((t) => (
            <button
              key={t.key}
              type="button"
              onClick={() => setPreference(t.key)}
              aria-pressed={preference === t.key}
              className={cn(
                "flex flex-col items-center gap-1 rounded-md py-2 text-[11px] transition-colors",
                preference === t.key ? "bg-sunken text-fg-primary" : "text-fg-secondary hover:bg-recessed"
              )}
            >
              <t.icon className="h-4 w-4" />
              {t.label}
            </button>
          ))}
        </div>
        <DropdownMenuSeparator />
        <DropdownMenuItem icon={LogOut} onSelect={() => onLogout()}>
          Sign out
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

export function Avatar({ user, size = 28 }: { user: ReturnType<typeof useAuth>["user"]; size?: number }) {
  if (user?.avatar_url) {
    // eslint-disable-next-line @next/next/no-img-element
    return (
      <img
        src={user.avatar_url}
        alt=""
        width={size}
        height={size}
        className="shrink-0 rounded-full object-cover"
        style={{ width: size, height: size }}
      />
    );
  }
  return (
    <span
      className="flex shrink-0 items-center justify-center rounded-full bg-ink font-medium text-fg-on-ink"
      style={{ width: size, height: size, fontSize: size * 0.38 }}
      aria-hidden="true"
    >
      {initials(user)}
    </span>
  );
}

export { firstName };
