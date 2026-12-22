'use client';

import React from 'react';
import { AppShell } from '../../../components/app/AppShell';
import { InvoicesView } from '../../../components/app/InvoicesView';

export default function InvoicesPage() {
  return (
    <AppShell title="Invoices & Billing" category="Finance & Billing" requiredRole="FINANCE">
      <InvoicesView />
    </AppShell>
  );
}

