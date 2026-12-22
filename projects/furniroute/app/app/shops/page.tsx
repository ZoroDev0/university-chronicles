'use client';

import React from 'react';
import { AppShell } from '../../../components/app/AppShell';
import { ShopsManagementView } from '../../../components/app/ShopsManagementView';

export default function ShopsPage() {
  return (
    <AppShell title="Retail Showrooms" category="Partner Shops" requiredRole="OPERATIONS">
      <ShopsManagementView />
    </AppShell>
  );
}

