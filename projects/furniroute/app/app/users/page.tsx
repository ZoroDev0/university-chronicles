'use client';

import React from 'react';
import { AppShell } from '../../../components/app/AppShell';
import { UsersManagementView } from '../../../components/app/UsersManagementView';

export default function UsersPage() {
  return (
    <AppShell title="User Management (RBAC)" category="System & Admin" requiredRole="ADMIN">
      <UsersManagementView />
    </AppShell>
  );
}

