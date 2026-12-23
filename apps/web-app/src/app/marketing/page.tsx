'use client';

import React from 'react';
import StaffPortalLoginGate from '@/components/auth/StaffPortalLoginGate';
import MarketingPortal from '@/components/marketing/MarketingPortal';

export default function MarketingPage() {
  return (
    <StaffPortalLoginGate
      role="MARKETING"
      badgeText="GD Gramshakti SHG · BA Desk"
      title="Business Associate Portal"
      subtitle="Single Individual Business Associate Portal · 8-Marki Plan & GDBIOGAS BA Network"
      accentBgClass="bg-[#0B5E2C] hover:bg-[#084A22]"
    >
      {(user, handleLogout) => (
        <MarketingPortal
          currentStaff={{
            id: user.id,
            name: user.name,
            phone: user.phone || '',
            referralCode: user.meta?.referralCode,
            upiId: user.meta?.upiId,
          }}
          onLogout={handleLogout}
          onSwitchToCustomer={() => {
            window.location.href = '/app';
          }}
        />
      )}
    </StaffPortalLoginGate>
  );
}
