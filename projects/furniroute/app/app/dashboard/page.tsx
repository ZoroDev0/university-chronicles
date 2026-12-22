'use client';

import React from 'react';
import { AppShell } from '../../../components/app/AppShell';
import { WorkingDashboard } from '../../../components/app/WorkingDashboard';

export default function DashboardPage() {
  return (
    <AppShell title="Operations Dashboard" category="Overview" requiredRole="OPERATIONS">
      <WorkingDashboard />
    </AppShell>
  );
}
