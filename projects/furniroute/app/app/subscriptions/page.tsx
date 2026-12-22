'use client';

import React from 'react';
import { AppShell } from '../../../components/app/AppShell';
import { SubscriptionsView } from '../../../components/app/SubscriptionsView';

export default function SubscriptionsPage() {
  return (
    <AppShell title="Shop Subscriptions" category="Finance & Billing" requiredRole="FINANCE">
      <SubscriptionsView />
    </AppShell>
  );
}

