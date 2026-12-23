'use client';

import React from 'react';
import { useRouter } from 'next/navigation';
import FpcTermsView from '@/components/fpc/FpcTermsView';

export default function FpcTermsPage() {
  const router = useRouter();

  return (
    <FpcTermsView
      onBack={() => router.push('/fpc')}
      onRegister={() => router.push('/fpc/register')}
    />
  );
}
