'use client';

import React from 'react';
import { useRouter } from 'next/navigation';
import FpcBenefitsView from '@/components/fpc/FpcBenefitsView';

export default function FpcBenefitsPage() {
  const router = useRouter();

  return (
    <FpcBenefitsView
      onBack={() => router.push('/fpc')}
      onRegister={() => router.push('/fpc/register')}
      onTerms={() => router.push('/fpc/terms')}
    />
  );
}
