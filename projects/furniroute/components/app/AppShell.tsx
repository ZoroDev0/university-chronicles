'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { useRouter, usePathname } from 'next/navigation';
import {
  Truck,
  LayoutDashboard,
  Package,
  Layers,
  MapPin,
  Car,
  Users,
  Store,
  FileText,
  DollarSign,
  TrendingUp,
  Settings,
  Bell,
  LogOut,
  ChevronDown,
  ChevronRight,
  Menu,
  X,
  ShieldCheck,
  CreditCard,
  Lock,
} from 'lucide-react';
import { useAuth } from '../../lib/auth/session';
import { RBAC } from '../../lib/auth/rbac';

interface AppShellProps {
  children: React.ReactNode;
  title: string;
  category?: string;
  requiredRole?: 'ANY' | 'OPERATIONS' | 'ADMIN' | 'SHOP' | 'DRIVER' | 'FINANCE';
}

export function AppShell({
  children,
  title,
  category = 'Overview',
  requiredRole = 'ANY',
}: AppShellProps) {
  const router = useRouter();
  const pathname = usePathname();
  const { user, role, logout, loading } = useAuth();

  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [notifications, setNotifications] = useState<any[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);

  const refreshNotifications = () => {
    const params = new URLSearchParams();
    if (role) params.set('role', role);
    if (user?.shopId) params.set('shopId', user.shopId);

    fetch(`/api/notifications?${params.toString()}`)
      .then((res) => res.json())
      .then((data) => {
        if (data.notifications) {
          setNotifications(data.notifications);
          const unread = data.notifications.filter((n: any) => !n.isRead && !n.read).length;
          setUnreadCount(unread);
        }
      })
      .catch(() => {});
  };

  useEffect(() => {
    refreshNotifications();
  }, [role, user?.shopId]);

  const handleMarkNotificationsRead = async () => {
    try {
      await fetch('/api/notifications', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ all: true, role, shopId: user?.shopId }),
      });
      setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true, read: true })));
      setUnreadCount(0);
    } catch (e) {}
  };

  const handleMarkOneRead = async (id: string) => {
    try {
      await fetch('/api/notifications', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id }),
      });
      setNotifications((prev) =>
        prev.map((n) => (n.id === id ? { ...n, isRead: true, read: true } : n))
      );
      setUnreadCount((prev) => Math.max(0, prev - 1));
    } catch (e) {}
  };

  const handleLogout = async () => {
    try {
      await fetch('/api/auth/logout', { method: 'POST' });
    } catch (e) {}
    logout();
    router.push('/login');
  };

  const hasAccess = () => {
    if (requiredRole === 'ANY') return true;
    if (requiredRole === 'ADMIN') return RBAC.canAccessAdmin(role);
    if (requiredRole === 'OPERATIONS') return RBAC.canAccessOperations(role);
    if (requiredRole === 'SHOP') return RBAC.canAccessShop(role);
    if (requiredRole === 'DRIVER') return RBAC.canAccessDriver(role);
    if (requiredRole === 'FINANCE') return RBAC.canAccessFinance(role);
    return true;
  };

  const navSections = [
    {
      label: 'OVERVIEW',
      items: [
        {
          label: role === 'OWNER' ? 'Executive Dashboard' : 'Operations Dashboard',
          href: '/app/dashboard',
          icon: LayoutDashboard,
          show: role !== 'DRIVER',
        },
      ],
    },
    {
      label: 'PARTNER SHOPS',
      items: [
        {
          label: 'Retail Showrooms',
          href: '/app/shops',
          icon: Store,
          show: RBAC.canAccessOperations(role),
        },
      ],
    },
    {
      label: 'OPERATIONS & CORRIDORS',
      items: [
        {
          label: 'All Orders',
          href: '/app/orders',
          icon: Package,
          show: RBAC.canAccessOperations(role),
        },
        {
          label: 'Order Pool & Consolidation',
          href: '/app/order-pool',
          icon: Layers,
          badge: '14-ft',
          show: RBAC.canAccessOperations(role),
        },
        {
          label: 'Routes & Corridors',
          href: '/app/routes',
          icon: MapPin,
          show: RBAC.canAccessOperations(role),
        },
      ],
    },
    {
      label: 'FLEET & CREW',
      items: [
        {
          label: '14-ft Fleet & Vehicles',
          href: '/app/vehicles',
          icon: Car,
          show: RBAC.canAccessOperations(role),
        },
        {
          label: 'Drivers & Attendance',
          href: '/app/drivers',
          icon: Users,
          show: RBAC.canAccessOperations(role),
        },
      ],
    },
    {
      label: 'EXECUTION',
      items: [
        {
          label: 'Driver Run-Sheet',
          href: '/app/driver',
          icon: Truck,
          show: RBAC.canAccessDriver(role),
        },
        {
          label: 'Shop Portal',
          href: '/app/shop',
          icon: Store,
          show: RBAC.canAccessShop(role),
        },
      ],
    },
    {
      label: 'FINANCE & BILLING',
      items: [
        {
          label: 'Invoices & Billing',
          href: '/app/invoices',
          icon: FileText,
          show: RBAC.canAccessFinance(role),
        },
        {
          label: 'Payments & Settlement',
          href: '/app/payments',
          icon: DollarSign,
          show: RBAC.canAccessFinance(role),
        },
        {
          label: 'Shop Subscriptions',
          href: '/app/subscriptions',
          icon: CreditCard,
          show: RBAC.canAccessFinance(role),
        },
        {
          label: 'Unit Economics (₹400/ord)',
          href: '/app/analytics',
          icon: TrendingUp,
          show: RBAC.canAccessFinance(role) || role === 'OPERATIONS',
        },
      ],
    },
    {
      label: 'SYSTEM & ADMIN',
      items: [
        {
          label: 'User Management (RBAC)',
          href: '/app/users',
          icon: ShieldCheck,
          show: role === 'OWNER',
        },
        {
          label: 'Audit Log & Diagnostics',
          href: '/app/admin',
          icon: Settings,
          show: RBAC.canAccessAdmin(role),
        },
        {
          label: 'Notifications',
          href: '/app/notifications',
          icon: Bell,
          badge: unreadCount > 0 ? String(unreadCount) : undefined,
          show: true,
        },
      ],
    },
  ];

  return (
    <div className="min-h-screen bg-[#FAF9F5] text-[#12151A] flex selection:bg-[#0E0F18] selection:text-white font-sans">
      {/* 1. SIDEBAR (DESKTOP) */}
      <aside
        className={`hidden md:flex flex-col bg-[#F4F5F0] border-r-2 border-[#0E0F18] transition-all duration-300 z-30 shrink-0 select-none ${
          collapsed ? 'w-20' : 'w-72'
        }`}
      >
        <div className="h-20 border-b-2 border-[#0E0F18] px-6 flex items-center justify-between bg-[#FAF9F5]">
          <Link href="/" className="flex items-center gap-3 overflow-hidden">
            <div className="w-10 h-10 bg-[#0E0F18] text-white flex items-center justify-center shrink-0 border border-black shadow-[2px_2px_0px_#0E0F18]">
              <Truck className="w-5 h-5 text-white" />
            </div>
            {!collapsed && (
              <div className="truncate">
                <span className="font-display font-black text-xl tracking-tight text-[#0E0F18] block leading-tight">
                  FurniRoute
                </span>
                <span className="text-[10px] font-mono font-bold text-slate-500 uppercase tracking-widest block">
                  Logistics OS
                </span>
              </div>
            )}
          </Link>

          <button
            onClick={() => setCollapsed(!collapsed)}
            className="p-1.5 rounded hover:bg-slate-200 text-slate-400 hover:text-[#0E0F18] transition-colors"
            title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          >
            {collapsed ? <ChevronRight className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-4 py-6 space-y-6">
          {navSections.map((sec) => {
            const visibleItems = sec.items.filter((item) => item.show);
            if (visibleItems.length === 0) return null;

            return (
              <div key={sec.label} className="space-y-1.5">
                {!collapsed && (
                  <span className="px-3 text-[10px] font-mono font-bold uppercase tracking-widest text-slate-400 block">
                    {sec.label}
                  </span>
                )}

                {visibleItems.map((item) => {
                  const isActive = pathname === item.href || pathname?.startsWith(item.href + '/');
                  const Icon = item.icon;

                  return (
                    <Link
                      key={item.href}
                      href={item.href}
                      className={`flex items-center gap-3 px-3 py-2.5 rounded text-xs font-bold transition-all ${
                        isActive
                          ? 'bg-[#0E0F18] text-white shadow-[2px_2px_0px_rgba(14,15,24,0.15)]'
                          : 'text-slate-600 hover:text-[#0E0F18] hover:bg-[#FAF9F5]'
                      }`}
                      title={collapsed ? item.label : undefined}
                    >
                      <Icon className={`w-4 h-4 shrink-0 ${isActive ? 'text-emerald-400' : 'text-slate-500'}`} />
                      {!collapsed && <span className="truncate flex-1">{item.label}</span>}
                      {!collapsed && item.badge && (
                        <span
                          className={`text-[9px] font-mono font-bold px-1.5 py-0.5 rounded ${
                            isActive
                              ? 'bg-emerald-500 text-[#0E0F18]'
                              : 'bg-emerald-100 text-emerald-800'
                          }`}
                        >
                          {item.badge}
                        </span>
                      )}
                    </Link>
                  );
                })}
              </div>
            );
          })}
        </div>

        <div className="border-t-2 border-[#0E0F18] p-4 bg-[#FAF9F5]">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-3 overflow-hidden">
              <div className="w-9 h-9 bg-[#0E0F18] text-white flex items-center justify-center font-bold text-xs shrink-0 border border-black">
                {user?.name ? user.name.slice(0, 2).toUpperCase() : role.slice(0, 2)}
              </div>
              {!collapsed && (
                <div className="truncate text-xs">
                  <span className="font-bold text-[#0E0F18] block truncate">
                    {user?.name || 'Authorized User'}
                  </span>
                  <span className="text-[10px] font-mono font-bold text-emerald-700 bg-emerald-100 px-1.5 py-0.5 rounded inline-block mt-0.5">
                    {role}
                  </span>
                </div>
              )}
            </div>

            <button
              onClick={handleLogout}
              className="p-1.5 rounded hover:bg-slate-200 text-slate-500 hover:text-rose-600 transition-colors"
              title="Sign Out"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </div>
      </aside>

      {/* MOBILE DRAWER */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 md:hidden flex">
          <div
            className="fixed inset-0 bg-black/60 backdrop-blur-sm"
            onClick={() => setMobileOpen(false)}
          />
          <div className="relative w-72 max-w-[80vw] bg-[#F4F5F0] border-r-2 border-[#0E0F18] flex flex-col h-full z-10">
            <div className="h-16 border-b-2 border-[#0E0F18] px-6 flex items-center justify-between bg-[#FAF9F5]">
              <span className="font-display font-black text-lg text-[#0E0F18]">FurniRoute OS</span>
              <button onClick={() => setMobileOpen(false)} className="p-1 text-slate-600">
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto px-4 py-4 space-y-4">
              {navSections.map((sec) => {
                const visible = sec.items.filter((i) => i.show);
                if (visible.length === 0) return null;
                return (
                  <div key={sec.label} className="space-y-1">
                    <span className="px-3 text-[10px] font-mono font-bold uppercase text-slate-400 block">
                      {sec.label}
                    </span>
                    {visible.map((item) => (
                      <Link
                        key={item.href}
                        href={item.href}
                        onClick={() => setMobileOpen(false)}
                        className={`flex items-center gap-3 px-3 py-2 rounded text-xs font-bold ${
                          pathname === item.href ? 'bg-[#0E0F18] text-white' : 'text-slate-700'
                        }`}
                      >
                        <item.icon className="w-4 h-4" />
                        <span>{item.label}</span>
                      </Link>
                    ))}
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* 2. MAIN APPLICATION WORKSPACE */}
      <div className="flex-1 flex flex-col min-w-0">
        <header className="h-20 border-b-2 border-[#0E0F18] bg-white px-6 sm:px-10 flex items-center justify-between sticky top-0 z-20">
          <div className="flex items-center gap-4">
            <button
              onClick={() => setMobileOpen(!mobileOpen)}
              className="md:hidden p-2 rounded border border-black/[0.1] text-slate-700"
            >
              <Menu className="w-5 h-5" />
            </button>

            <div>
              <div className="flex items-center gap-2 text-[11px] font-mono text-slate-400 uppercase tracking-wider">
                <span>{category}</span>
                <span>/</span>
                <span className="text-slate-600 font-bold">{title}</span>
              </div>
              <h1 className="font-display font-black text-xl sm:text-2xl text-[#0E0F18] tracking-tight leading-none mt-0.5">
                {title}
              </h1>
            </div>
          </div>

          <div className="flex items-center gap-3 sm:gap-5">
            <div className="hidden lg:flex items-center gap-2 text-xs font-mono px-3 py-1.5 bg-[#FAF9F5] border border-black/[0.12] rounded">
              <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
              <span className="text-slate-500">Corridor:</span>
              <span className="font-bold text-[#0E0F18]">Sion-Panvel Highway Spine</span>
            </div>

            <div className="relative">
              <button
                onClick={() => setNotifOpen(!notifOpen)}
                className="p-2.5 rounded border-2 border-black/[0.1] hover:border-[#0E0F18] relative transition-all bg-[#FAF9F5]"
                title="Notifications"
              >
                <Bell className="w-4 h-4 text-[#0E0F18]" />
                {unreadCount > 0 && (
                  <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 absolute top-1.5 right-1.5 ring-2 ring-white" />
                )}
              </button>

              {notifOpen && (
                <div className="absolute right-0 mt-3 w-80 sm:w-96 bg-white border-2 border-[#0E0F18] shadow-[6px_6px_0px_rgba(14,15,24,0.15)] z-50 p-4 space-y-3">
                  <div className="flex items-center justify-between border-b pb-2">
                    <span className="text-xs font-mono font-bold uppercase tracking-wider text-[#0E0F18]">
                      Operational Alerts ({notifications.length})
                    </span>
                    <button
                      onClick={handleMarkNotificationsRead}
                      className="text-[11px] font-mono text-emerald-700 hover:underline font-bold"
                    >
                      Mark all read
                    </button>
                  </div>

                  <div className="max-h-72 overflow-y-auto space-y-2">
                    {notifications.length === 0 ? (
                      <p className="text-xs text-slate-400 py-4 text-center">No alerts at this time.</p>
                    ) : (
                      notifications.map((n) => {
                        const isRead = n.isRead || n.read;
                        return (
                          <div
                            key={n.id}
                            onClick={() => !isRead && handleMarkOneRead(n.id)}
                            className={`p-3 rounded border text-xs space-y-1.5 transition-colors cursor-pointer ${
                              isRead
                                ? 'bg-slate-50 border-black/[0.06] opacity-75'
                                : 'bg-emerald-50/70 border-emerald-300 hover:bg-emerald-100/70'
                            }`}
                          >
                            <div className="flex items-center justify-between font-bold text-[#0E0F18]">
                              <div className="flex items-center gap-1.5">
                                {!isRead && (
                                  <span className="w-2 h-2 rounded-full bg-emerald-500 shrink-0" />
                                )}
                                <span className="font-semibold">{n.title}</span>
                              </div>
                              <span className="text-[10px] text-slate-400 font-mono">
                                {n.timestamp
                                  ? new Date(n.timestamp).toLocaleTimeString('en-IN', {
                                      hour: '2-digit',
                                      minute: '2-digit',
                                    })
                                  : 'Just now'}
                              </span>
                            </div>
                            <p className="text-slate-600 text-[11px] leading-relaxed pl-3.5">
                              {n.message}
                            </p>
                          </div>
                        );
                      })
                    )}
                  </div>
                </div>
              )}
            </div>

            <div className="relative">
              <button
                onClick={() => setProfileOpen(!profileOpen)}
                className="flex items-center gap-2.5 p-1.5 rounded border-2 border-black/[0.1] hover:border-[#0E0F18] bg-white"
              >
                <div className="w-7 h-7 bg-[#0E0F18] text-white flex items-center justify-center font-bold text-xs">
                  {user?.name ? user.name.slice(0, 1) : 'U'}
                </div>
                <span className="text-xs font-bold text-[#0E0F18] hidden sm:inline">
                  {user?.name ? user.name.split(' ')[0] : 'User'}
                </span>
                <ChevronDown className="w-3.5 h-3.5 text-slate-400" />
              </button>

              {profileOpen && (
                <div className="absolute right-0 mt-3 w-56 bg-white border-2 border-[#0E0F18] shadow-[6px_6px_0px_rgba(14,15,24,0.15)] z-50 p-3 space-y-2">
                  <div className="border-b pb-2">
                    <span className="font-bold text-xs text-[#0E0F18] block truncate">
                      {user?.name || 'Guest User'}
                    </span>
                    <span className="text-[10px] font-mono text-slate-400 block truncate">
                      {user?.email || 'unauthenticated'}
                    </span>
                    <span className="text-[10px] font-mono font-bold text-emerald-700 bg-emerald-50 px-1.5 py-0.5 rounded inline-block mt-1">
                      {role}
                    </span>
                  </div>

                  <Link
                    href="/login"
                    onClick={() => setProfileOpen(false)}
                    className="flex items-center gap-2 px-2 py-1.5 text-xs text-slate-700 hover:bg-slate-100 rounded font-medium"
                  >
                    <Users className="w-3.5 h-3.5" />
                    <span>Switch Role / Account</span>
                  </Link>

                  <button
                    onClick={handleLogout}
                    className="w-full text-left flex items-center gap-2 px-2 py-1.5 text-xs text-rose-600 hover:bg-rose-50 rounded font-bold"
                  >
                    <LogOut className="w-3.5 h-3.5" />
                    <span>Sign Out</span>
                  </button>
                </div>
              )}
            </div>
          </div>
        </header>

        <main className="flex-1 max-w-[1400px] w-full mx-auto px-6 sm:px-10 lg:px-12 py-8">
          {hasAccess() ? (
            children
          ) : (
            <div className="max-w-lg mx-auto my-16 bg-white border-2 border-[#0E0F18] p-10 shadow-[8px_8px_0px_rgba(14,15,24,0.15)] text-center space-y-5">
              <div className="w-12 h-12 rounded-full bg-rose-100 text-rose-600 flex items-center justify-center mx-auto">
                <Lock className="w-6 h-6" />
              </div>
              <div className="space-y-2">
                <span className="text-xs font-mono font-bold uppercase tracking-widest text-slate-400 block">
                  Access Restriction (403)
                </span>
                <h2 className="font-display font-black text-2xl text-[#0E0F18]">
                  You don't have access to this area.
                </h2>
                <p className="text-xs sm:text-sm text-slate-600">
                  Your current account role (<strong>{role}</strong>) does not have authorization to view this section of the operations platform.
                </p>
              </div>

              <div className="pt-2 flex justify-center gap-3">
                <Link
                  href="/login"
                  className="px-5 py-2.5 bg-[#0E0F18] text-white text-xs font-bold uppercase tracking-wider border-2 border-[#0E0F18]"
                >
                  Switch Role
                </Link>
                <Link
                  href={role === 'DRIVER' ? '/app/driver' : role === 'SHOP_ADMIN' ? '/app/shop' : '/app/dashboard'}
                  className="px-5 py-2.5 bg-white text-[#0E0F18] text-xs font-bold uppercase tracking-wider border-2 border-[#0E0F18]"
                >
                  Return to My Workspace
                </Link>
              </div>
            </div>
          )}
        </main>
      </div>
    </div>
  );
}
