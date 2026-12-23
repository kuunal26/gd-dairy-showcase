'use client';

import React from 'react';
import StaffPortalLoginGate from '@/components/auth/StaffPortalLoginGate';
import WarehouseShell from '@/components/WarehouseShell';

export default function OpsPage() {
  return (
    <StaffPortalLoginGate
      role="WAREHOUSE"
      badgeText="Satara Chilling Hub"
      title="Warehouse Operations Login"
      subtitle="Authorized hub operations managers only. Authenticate to manage inventory and dispatch."
      accentBgClass="bg-[#0F4C81] hover:bg-[#0B3A63]"
    >
      {(user, handleLogout) => <WarehouseShell user={user} onLogout={handleLogout} />}
    </StaffPortalLoginGate>
  );
}
