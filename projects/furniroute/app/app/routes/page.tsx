'use client';

import React from 'react';
import { AppShell } from '../../../components/app/AppShell';
import { RoutesView } from '../../../components/app/RoutesView';

export default function RoutesPage() {
  return (
    <AppShell title="Routes & Corridors" category="Operations" requiredRole="OPERATIONS">
      <RoutesView />
    </AppShell>
  );
}

