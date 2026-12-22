'use client';

import React from 'react';
import { AppShell } from '../../../components/app/AppShell';
import { OperationsDashboard } from '../../../components/app/OperationsDashboard';

export default function AnalyticsPage() {
  return (
    <AppShell title="Corridor Telemetry & Analytics" category="Analytics" requiredRole="OPERATIONS">
      <OperationsDashboard onNavigateTab={() => {}} />
    </AppShell>
  );
}
