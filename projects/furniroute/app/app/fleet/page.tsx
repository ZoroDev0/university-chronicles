'use client';

import React from 'react';
import { AppShell } from '../../../components/app/AppShell';
import { FleetView } from '../../../components/app/FleetView';

export default function FleetPage() {
  return (
    <AppShell title="Fleet & Container Staging" category="Fleet & Crew" requiredRole="OPERATIONS">
      <FleetView />
    </AppShell>
  );
}
