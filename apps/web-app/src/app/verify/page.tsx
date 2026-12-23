import React, { Suspense } from 'react';
import InvestVerifyView from '@/components/invest/InvestVerifyView';

export const metadata = {
  title: 'Public Certificate & Collateral Validator | GD Gramshakti FPC',
  description: 'Scan or verify GD Gramshakti share certificates, Sub-Registrar mortgage registration status, and 7/12 land boza records.',
};

export default function VerifyPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-[#F8F6F2] flex items-center justify-center p-8">Loading Certificate Validator...</div>}>
      <InvestVerifyView />
    </Suspense>
  );
}
