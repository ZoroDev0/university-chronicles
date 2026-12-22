'use client';

import React from 'react';
import { AppShell } from '../../../components/app/AppShell';
import { ShopPortalView } from '../../../components/app/ShopPortalView';

export default function ShopPage() {
  return (
    <AppShell title="Shop Portal" category="Execution" requiredRole="SHOP">
      <ShopPortalView />
    </AppShell>
  );
}

