'use client';

import React from 'react';
import { AppShell } from '../../../components/app/AppShell';
import { DriverMobileApp } from '../../../components/app/DriverMobileApp';

export default function DriverPage() {
  return (
    <AppShell title="Driver Run-Sheet" category="Execution" requiredRole="DRIVER">
      <DriverMobileApp />
    </AppShell>
  );
}

