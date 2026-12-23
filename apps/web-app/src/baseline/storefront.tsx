'use client';

// The customer app's side menu.
import { tr } from '@/lib/i18n';
import React from 'react';
import { Icon, logo } from './ui';
import { useDismiss } from './portal';

// Side menu
export function StoreDrawer({
  name,
  signedIn,
  lang,
  onClose,
  onNavigate,
}: {
  name?: string;
  signedIn: boolean;
  lang: 'en' | 'mr';
  onClose: () => void;
  onNavigate: (item: string) => void;
}) {
  const items: [string, string, string][] = [
    ['Home', 'home', 'Home'],
    ['Categories', 'grid', 'Categories'],
    ['Subscriptions', 'calendar', 'Milk plan'],
    ['Cart', 'shopping-cart', 'Cart'],
    ['Orders', 'shopping-bag', 'Orders'],
    ['Profile', 'user', 'Account'],
    ...(signedIn
      ? ([
          ['Wallet', 'wallet', 'Wallet'],
          ['Rewards', 'gift', 'GD Coins'],
        ] as [string, string, string][])
      : []),
    ['Area', 'map-pin', 'Do we deliver to you?'],
    ['Support', 'phone-call', 'Help & support'],
    ['FPC', 'users', 'Farmer company (FPC)'],
  ];
  useDismiss(onClose);

  const row = 'flex items-center gap-3 w-full min-h-[44px] px-3 rounded-2xl border-none bg-transparent hover:bg-[#EEF6E2] text-left text-[14px] font-bold text-[#0C2B1C]';

  return (
    <div className="gd-overlay !items-stretch !justify-start !p-0" role="dialog" aria-modal="true" aria-label={tr('Menu')}>
      <div className="fixed inset-0" onClick={onClose} />
      <div className="gd-drawer">
        <div className="flex items-center gap-3 bg-[#0f5a2d] p-4 text-white shrink-0">
          <img src={logo} alt="" className="w-12 h-12 rounded-2xl bg-white p-1 object-contain" />
          <div className="min-w-0 flex-1">
            <h2 className="text-[20px] font-extrabold truncate">GD Dairy</h2>
            {name && <p className="text-[12px] truncate">{name}</p>}
          </div>
          <button type="button" onClick={onClose} className="w-9 h-9 rounded-xl border-none bg-white/15 grid place-items-center" aria-label={tr('Close menu')}>
            <Icon name="x" size={18} color="#fff" />
          </button>
        </div>

        <div className="flex flex-col p-3 gap-0.5 overflow-y-auto">
          {items.map(([key, icon, label]) => (
            <button key={key} type="button" className={row} onClick={() => onNavigate(key)}>
              <Icon name={icon} size={19} color="#137A3B" />
              {tr(label)}
            </button>
          ))}
          <button type="button" className={row} onClick={() => onNavigate('Language')}>
            <Icon name="book-open" size={19} color="#137A3B" />
            {lang === 'mr' ? 'English' : 'मराठी'}
          </button>
        </div>

        <div className="mt-auto p-4 border-t border-[#E6EBD8]">
          <button
            type="button"
            onClick={() => onNavigate(signedIn ? 'Logout' : 'Login')}
            className={`gd-btn gd-btn--block ${signedIn ? 'gd-btn--danger' : 'gd-btn--primary'}`}
          >
            {signedIn ? tr('Log out') : tr('Log in')}
          </button>
        </div>
      </div>
    </div>
  );
}
