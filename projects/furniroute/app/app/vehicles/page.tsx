'use client';

import React from 'react';
import { AppShell } from '../../../components/app/AppShell';
import { FleetView } from '../../../components/app/FleetView';

export default function VehiclesPage() {
  return (
    <AppShell title="Vehicle Telemetry" category="Fleet & Crew" requiredRole="OPERATIONS">
      <FleetView />
    </AppShell>
  );
}
