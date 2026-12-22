'use client';

import React from 'react';
import { AppShell } from '../../../components/app/AppShell';
import { FinanceView } from '../../../components/app/FinanceView';

export default function FinancePage() {
  return (
    <AppShell title="Finance & Commercial Ledger" category="Finance & Billing" requiredRole="FINANCE">
      <FinanceView />
    </AppShell>
  );
}
