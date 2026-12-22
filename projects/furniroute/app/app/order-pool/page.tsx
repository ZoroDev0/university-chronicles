'use client';

import React from 'react';
import { AppShell } from '../../../components/app/AppShell';
import { OrderPoolView } from '../../../components/app/OrderPoolView';

export default function OrderPoolPage() {
  return (
    <AppShell title="Order Pool & Consolidation" category="Operations" requiredRole="OPERATIONS">
      <OrderPoolView onNavigateTab={(tab) => {
        window.location.href = tab === 'dashboard' ? '/app' : ('/app/' + tab);
      }} />
    </AppShell>
  );
}
