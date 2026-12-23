'use client';

import React from 'react';
import StaffPortalLoginGate from '@/components/auth/StaffPortalLoginGate';
import WarehouseShell from '@/components/WarehouseShell';

export default function WarehousePage() {
  return (
    <StaffPortalLoginGate
      role="WAREHOUSE"
      badgeText="Satara Chilling Hub"
      title="Warehouse Operations Login"
      subtitle="Authorized cold-chain hub personnel only. Sign in to access FEFO batches and crate packing."
      accentBgClass="bg-[#0F4C81] hover:bg-[#0B3A63]"
    >
      {(user, handleLogout) => <WarehouseShell user={user} onLogout={handleLogout} />}
    </StaffPortalLoginGate>
  );
}
