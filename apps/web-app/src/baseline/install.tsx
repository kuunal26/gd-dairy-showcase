'use client';

// Offers to put GD Dairy on the phone's home screen, after the first order.
import React, { useEffect, useState } from 'react';
import { tr } from '@/lib/i18n';
import { Icon } from './ui';

let promptEvent: any = null;
if (typeof window !== 'undefined') {
  // Android Chrome offers this early, so it is captured as soon as the app loads.
  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault();
    promptEvent = e;
  });
}

const KEY = 'gd_install_done';

export function InstallCard() {
  const [shown, setShown] = useState(false);
  const [help, setHelp] = useState('');

  useEffect(() => {
    try {
      const installed = window.matchMedia('(display-mode: standalone)').matches || (navigator as any).standalone;
      setShown(!installed && !localStorage.getItem(KEY));
    } catch {}
  }, []);

  if (!shown) return null;

  const dismiss = () => {
    setShown(false);
    try {
      localStorage.setItem(KEY, '1');
    } catch {}
  };

  const add = async () => {
    if (promptEvent) {
      promptEvent.prompt();
      const choice = await promptEvent.userChoice;
      promptEvent = null;
      if (choice?.outcome === 'accepted') dismiss();
      return;
    }
    setHelp(
      /iphone|ipad|ipod/i.test(navigator.userAgent)
        ? tr('In Safari, tap the Share button, then “Add to Home Screen”.')
        : tr('Open your browser menu (⋮), then tap “Add to Home screen”.')
    );
  };

  return (
    <section className="gd-card gd-card--leaf">
      <div className="flex items-center gap-3">
        <img src="/icon-192.png" alt="" width={44} height={44} className="h-11 w-11 rounded-xl" />
        <div className="min-w-0 flex-1">
          <b className="block text-[14px]">{tr('Add GD Dairy to your phone')}</b>
          <span className="gd-muted">{tr('Open it like an app and order faster.')}</span>
        </div>
        <button type="button" onClick={dismiss} aria-label={tr('Not now')} className="grid h-11 w-11 shrink-0 place-items-center border-none bg-transparent">
          <Icon name="x" size={16} color="#55705F" />
        </button>
      </div>
      {help && <p className="text-[13px] font-semibold text-[#0C2B1C]">{help}</p>}
      <button type="button" onClick={add} className="gd-btn gd-btn--primary gd-btn--block">
        {tr('Add to home screen')}
      </button>
    </section>
  );
}
