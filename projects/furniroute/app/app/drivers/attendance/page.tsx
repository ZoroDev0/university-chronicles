'use client';

import React from 'react';
import { AppShell } from '../../../../components/app/AppShell';
import { DriversManagementView } from '../../../../components/app/DriversManagementView';

export default function AttendancePage() {
  return (
    <AppShell title="Driver Shift Attendance" category="Fleet & Crew" requiredRole="OPERATIONS">
      <DriversManagementView />
    </AppShell>
  );
}

