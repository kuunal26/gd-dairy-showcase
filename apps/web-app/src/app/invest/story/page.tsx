'use client';

import React from 'react';

export default function InvestStoryPage() {
  return (
    <div className="fixed inset-0 w-screen h-screen overflow-hidden bg-[#090A0D]">
      <iframe
        src="/invest-story.html"
        title="GD Gramshakti FPC — Cinematic Investor Story"
        className="w-full h-full border-none"
      />
    </div>
  );
}
