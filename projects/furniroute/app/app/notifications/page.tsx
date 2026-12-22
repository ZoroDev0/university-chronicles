'use client';

import React from 'react';
import { AppShell } from '../../../components/app/AppShell';
import { NotificationsView } from '../../../components/app/NotificationsView';

export default function NotificationsPage() {
  return (
    <AppShell title="System Notifications" category="System" requiredRole="ANY">
      <NotificationsView />
    </AppShell>
  );
}
