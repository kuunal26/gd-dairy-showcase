'use client';

import React from 'react';
import { useRouter } from 'next/navigation';
import FpcLandingView from '@/components/fpc/FpcLandingView';

export default function FpcPage() {
  const router = useRouter();

  return (
    <FpcLandingView
      onRegister={() => router.push('/fpc/register')}
      onBenefits={() => router.push('/fpc/benefits')}
      onTrack={() => router.push('/fpc/track')}
      onTerms={() => router.push('/fpc/terms')}
      onBack={() => router.push('/')}
    />
  );
}
