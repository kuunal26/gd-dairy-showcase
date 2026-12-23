'use client';

import React, { Suspense } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import FpcTrackView from '@/components/fpc/FpcTrackView';

function TrackContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const initialAppId = searchParams.get('id') || '';

  return (
    <FpcTrackView
      initialAppId={initialAppId}
      onBack={() => router.push('/fpc')}
      onRegister={() => router.push('/fpc/register')}
    />
  );
}

export default function FpcTrackPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-[#F8F6F2] flex items-center justify-center">
          <div className="w-8 h-8 border-3 border-[#367B45] border-t-transparent rounded-full animate-spin" />
        </div>
      }
    >
      <TrackContent />
    </Suspense>
  );
}
