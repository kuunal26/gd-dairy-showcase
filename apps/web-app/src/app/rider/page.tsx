'use client';

import React from 'react';
import StaffPortalLoginGate from '@/components/auth/StaffPortalLoginGate';
import RiderShell from '@/components/RiderShell';

export default function RiderPage() {
  return (
    <StaffPortalLoginGate
      role="RIDER"
      badgeText="GD Dairy Logistics"
      title="Delivery Partner Login"
      subtitle="Authorized Satara delivery personnel only. Sign in with your registered mobile credentials."
      accentBgClass="bg-[#0079BF] hover:bg-[#00649E]"
    >
      {(user, handleLogout) => <RiderShell user={user} onLogout={handleLogout} />}
    </StaffPortalLoginGate>
  );
}
