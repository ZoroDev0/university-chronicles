'use client';

import React from 'react';
import { AppShell } from '../../components/app/AppShell';
import { WorkingDashboard } from '../../components/app/WorkingDashboard';
import { OwnerDashboard } from '../../components/app/OwnerDashboard';
import { ShopPortalView } from '../../components/app/ShopPortalView';
import { DriverMobileApp } from '../../components/app/DriverMobileApp';
import { InvoicesView } from '../../components/app/InvoicesView';
import { useAuth } from '../../lib/auth/session';

export default function AppPage() {
  const { user, role, loading } = useAuth();

  if (loading) {
    return (
      <div className="min-h-screen bg-[#FAF9F5] flex items-center justify-center p-6">
        <div className="space-y-4 text-center">
          <div className="w-10 h-10 border-4 border-[#0E0F18] border-t-transparent rounded-full animate-spin mx-auto" />
          <p className="text-xs font-mono text-slate-500 font-bold uppercase tracking-wider">
            Loading FurniRoute OS Workspace...
          </p>
        </div>
      </div>
    );
  }

  const isOwner = role === 'OWNER';
  const isDriver = role === 'DRIVER';
  const isShop = role === 'SHOP_ADMIN' || role === 'SHOP_STAFF';
  const isFinance = role === 'FINANCE';

  let title = 'Operations Dashboard';
  let category = 'Overview';

  if (isOwner) {
    title = 'Executive Dashboard';
    category = 'Overview';
  } else if (isDriver) {
    title = 'Driver Run-Sheet';
    category = 'Execution';
  } else if (isShop) {
    title = 'Shop Portal';
    category = 'Execution';
  } else if (isFinance) {
    title = 'Finance & Billing';
    category = 'Finance & Billing';
  }

  return (
    <AppShell title={title} category={category} requiredRole="ANY">
      {isOwner && <OwnerDashboard />}
      {role === 'OPERATIONS' && <WorkingDashboard />}
      {isDriver && <DriverMobileApp />}
      {isShop && <ShopPortalView />}
      {isFinance && <InvoicesView />}
    </AppShell>
  );
}
