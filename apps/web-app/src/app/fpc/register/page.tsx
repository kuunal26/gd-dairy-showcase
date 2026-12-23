'use client';

import React from 'react';
import { useRouter } from 'next/navigation';
import FpcRegisterWizard from '@/components/fpc/FpcRegisterWizard';

export default function FpcRegisterPage() {
  const router = useRouter();

  return (
    <FpcRegisterWizard
      onBack={() => router.push('/fpc')}
      onSuccess={(appId) => {
        console.log('FPC application submitted:', appId);
      }}
      onTrack={(appId) => {
        if (appId) {
          router.push(`/fpc/track?id=${appId}`);
        } else {
          router.push('/fpc/track');
        }
      }}
    />
  );
}
