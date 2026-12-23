import React, { Suspense } from 'react';
import InvestApplyWizardView from '@/components/invest/InvestApplyWizardView';

export const metadata = {
  title: 'डिजिटल गुंतवणूकदार नोंदणी व KYC अर्ज | जीडी ग्रामशक्ती',
  description: '५-टप्पी डिजिटल KYC अर्ज — पॅन, आधार, वारसदार (Nominee) घोषणा व अधिकृत बँक तपशील.',
};

export default function InvestApplyPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-[#F8F6F2] flex items-center justify-center p-8">Loading Application Wizard...</div>}>
      <InvestApplyWizardView />
    </Suspense>
  );
}
