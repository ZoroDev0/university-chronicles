'use client';

import React from 'react';
import { AppShell } from '../../../components/app/AppShell';
import { PaymentsView } from '../../../components/app/PaymentsView';

export default function PaymentsPage() {
  return (
    <AppShell title="Payments & Settlement" category="Finance & Billing" requiredRole="FINANCE">
      <PaymentsView />
    </AppShell>
  );
}

