'use client';

import React from 'react';
import Link from 'next/link';
import { Truck, Bell, LogOut } from 'lucide-react';
import { useAuth } from '../../lib/auth/session';
import { UserRole } from '../../lib/db/schema';
import { RBAC } from '../../lib/auth/rbac';

interface AppHeaderProps {
  currentTab: string;
  onTabChange: (tab: string) => void;
}

export function AppHeader({ currentTab, onTabChange }: AppHeaderProps) {
  const { user, role, loginAsRole, logout } = useAuth();

  const navItems = [
    { key: 'dashboard', label: 'Operations', show: RBAC.canAccessOperations(role) },
    { key: 'admin', label: 'Owner Hub', show: RBAC.canAccessAdmin(role) },
    { key: 'order-pool', label: 'Order Pool & Consolidation', show: RBAC.canAccessOperations(role) },
    { key: 'routes', label: 'Routes & Corridors', show: RBAC.canAccessOperations(role) },
    { key: 'fleet', label: 'Vehicles & Drivers', show: RBAC.canAccessOperations(role) },
    { key: 'shop', label: 'Shop Portal', show: RBAC.canAccessShop(role) },
    { key: 'driver', label: 'Driver Execution', show: RBAC.canAccessDriver(role) },
    { key: 'finance', label: 'Finance & Invoices', show: RBAC.canAccessFinance(role) },
  ].filter((item) => item.show);

  return (
    <header className="border-b-2 border-[#0E0F18] bg-white sticky top-0 z-40">
      {/* Top Utility & Role Indicator Bar */}
      <div className="border-b border-black/[0.08] px-6 sm:px-10 py-2.5 flex items-center justify-between text-xs font-mono">
        <div className="flex items-center gap-4">
          <Link href="/" className="font-extrabold text-[#0E0F18] flex items-center gap-1.5 hover:opacity-80">
            <Truck className="w-3.5 h-3.5" />
            <span>FURNIROUTE OPERATING SYSTEM</span>
          </Link>
          <span className="text-slate-300 hidden sm:inline">•</span>
          <span className="text-slate-500 hidden sm:inline">Navi Mumbai Regional Corridors</span>
        </div>

        {/* Live Role Switcher */}
        <div className="flex items-center gap-3">
          <span className="text-slate-400 hidden md:inline">Logged in as:</span>
          <select
            value={role}
            onChange={(e) => loginAsRole(e.target.value as UserRole)}
            className="px-2.5 py-1 bg-[#FAF9F5] border border-black/[0.15] font-bold text-[#0E0F18] text-xs outline-none cursor-pointer"
          >
            <option value="OPERATIONS">Priya Deshmukh (OPERATIONS)</option>
            <option value="OWNER">Vikram Singhania (OWNER)</option>
            <option value="SHOP_ADMIN">Rajesh Sharma (SHOP_ADMIN)</option>
            <option value="DRIVER">Sanjay Yadav (DRIVER)</option>
            <option value="FINANCE">Ananya Mehta (FINANCE)</option>
            <option value="SHOP_STAFF">Amit Roy (SHOP_STAFF)</option>
          </select>

          <Link
            href="/login"
            onClick={logout}
            className="text-slate-400 hover:text-[#0E0F18] p-1"
            title="Switch User / Logout"
          >
            <LogOut className="w-3.5 h-3.5" />
          </Link>
        </div>
      </div>

      {/* Main Tab Navigation */}
      <div className="px-6 sm:px-10 h-16 flex items-center justify-between overflow-x-auto">
        <div className="flex items-center gap-2 sm:gap-4 shrink-0">
          {navItems.map((item) => (
            <button
              key={item.key}
              onClick={() => onTabChange(item.key)}
              className={`px-4 py-2 font-display font-extrabold text-xs sm:text-sm tracking-tight border-2 transition-all ${
                currentTab === item.key
                  ? 'border-[#0E0F18] bg-[#0E0F18] text-white shadow-[3px_3px_0px_rgba(14,15,24,0.15)]'
                  : 'border-transparent text-slate-600 hover:text-[#0E0F18] hover:border-black/[0.1]'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-3 pl-4 shrink-0">
          <button
            onClick={() => onTabChange('notifications')}
            className={`p-2 border-2 border-black/[0.1] hover:border-[#0E0F18] relative transition-all ${
              currentTab === 'notifications' ? 'bg-[#0E0F18] text-white' : 'bg-[#FAF9F5] text-[#0E0F18]'
            }`}
            title="Notifications"
          >
            <Bell className="w-4 h-4" />
            <span className="w-2 h-2 rounded-full bg-emerald-500 absolute top-1 right-1" />
          </button>
        </div>
      </div>
    </header>
  );
}

