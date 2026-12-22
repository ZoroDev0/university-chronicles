'use client';

import React from 'react';
import { AppShell } from '../../../components/app/AppShell';
import { OrdersView } from '../../../components/app/OrdersView';

export default function OrdersPage() {
  return (
    <AppShell title="Order Directory & Tracking" category="Operations" requiredRole="ANY">
      <OrdersView />
    </AppShell>
  );
}
