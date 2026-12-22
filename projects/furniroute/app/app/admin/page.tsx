'use client';

import React from 'react';
import { AppShell } from '../../../components/app/AppShell';
import { OwnerAdminView } from '../../../components/app/OwnerAdminView';

export default function AdminPage() {
  return (
    <AppShell title="Executive Administration" category="Management" requiredRole="ADMIN">
      <OwnerAdminView />
    </AppShell>
  );
}
