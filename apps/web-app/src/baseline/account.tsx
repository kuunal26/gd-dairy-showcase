'use client';

// Account page (signed in and visitor) and notifications.
import React from 'react';
import { Icon } from './ui';
import { rupees } from './demo';
import { Btn, Chips, Empty } from './portal';
import { InstallCard } from './install';
import { Lang, statusText, tr } from '@/lib/i18n';
import { orderNo } from '@/lib/orderNumber';

export interface AccountData {
  phone: string;
  address: string;
  balance: number;
  coins: number;
  orders: any[];
  subscription: any;
}

function MenuRow({ icon, title, detail, onClick }: { icon: string; title: string; detail?: string; onClick: () => void }) {
  return (
    <button type="button" className="gd-item" onClick={onClick}>
      <span className="gd-badge">
        <Icon name={icon} size={19} color="currentColor" />
      </span>
      <span className="gd-item__body">
        <b>{title}</b>
        {detail && <small>{detail}</small>}
      </span>
      <Icon name="chevron-right" size={17} color="#55705F" />
    </button>
  );
}

function LanguageCard({ lang, onLang }: { lang: Lang; onLang: (lang: Lang) => void }) {
  return (
    <div className="gd-card">
      <h2 className="gd-title">{tr('Language')}</h2>
      <Chips wrap options={['English', 'मराठी']} value={lang === 'mr' ? 'मराठी' : 'English'} onChange={(v) => onLang(v === 'मराठी' ? 'mr' : 'en')} />
    </div>
  );
}

function InfoRows({ open }: { open: (route: string) => void }) {
  return (
    <div className="gd-card gd-list !gap-0 !py-1">
      <MenuRow icon="users" title={tr('Farmer company (FPC)')} detail={tr('Join GD Gramshakti')} onClick={() => open('fpc')} />
      <MenuRow icon="book-open" title={tr('Terms & Conditions')} onClick={() => open('terms')} />
      <MenuRow icon="shield-check" title={tr('Privacy Policy')} onClick={() => open('privacy')} />
    </div>
  );
}

export function GuestAccount({
  lang,
  onLang,
  open,
  goTab,
  onLogin,
}: {
  lang: Lang;
  onLang: (lang: Lang) => void;
  open: (route: string, data?: any) => void;
  goTab: (tab: string) => void;
  onLogin: () => void;
}) {
  return (
    <>
      <div className="gd-card gd-card--dark">
        <h2 className="gd-display text-[22px] font-extrabold leading-tight">{tr('Welcome to GD Dairy')}</h2>
        <p className="text-[12.5px] text-white/80">{tr('Log in to see your orders, wallet and milk plan.')}</p>
        <Btn block tone="sun" onClick={onLogin}>
          {tr('Log in or sign up')}
        </Btn>
      </div>
      <div className="gd-card gd-list !gap-0 !py-1">
        <MenuRow icon="map-pin" title={tr('Do we deliver to you?')} onClick={() => open('area')} />
        <MenuRow icon="calendar" title={tr('Milk plan')} onClick={() => goTab('Subscriptions')} />
        <MenuRow icon="phone-call" title={tr('Help & support')} onClick={() => open('help')} />
      </div>
      <LanguageCard lang={lang} onLang={onLang} />
      <InfoRows open={open} />
    </>
  );
}

export function AccountHub({
  name,
  data,
  lang,
  onLang,
  open,
  goTab,
  signOut,
}: {
  name: string;
  data: AccountData;
  lang: Lang;
  onLang: (lang: Lang) => void;
  open: (route: string, data?: any) => void;
  goTab: (tab: string) => void;
  signOut: () => void;
}) {
  const hasPlan = data.subscription.product !== 'None';
  const stats = [
    { label: tr('Wallet'), value: rupees(data.balance), go: () => open('wallet') },
    { label: tr('GD Coins'), value: data.coins, go: () => open('rewards') },
    { label: tr('Orders'), value: data.orders.length, go: () => goTab('Orders') },
    { label: tr('Milk plan'), value: hasPlan ? tr(data.subscription.status) : tr('Not started'), go: () => goTab('Subscriptions') },
  ];

  return (
    <>
      <div className="gd-card gd-card--dark">
        <div className="flex items-center gap-4">
          <span className="gd-display w-16 h-16 shrink-0 rounded-[22px] bg-[#FFD23F] text-[#0C2B1C] grid place-items-center text-[28px] font-extrabold">
            {name.charAt(0).toUpperCase()}
          </span>
          <div className="min-w-0">
            <h2 className="gd-display text-[24px] font-extrabold leading-tight truncate">{name}</h2>
            <p className="text-[12.5px] text-white/75">{data.phone ? `+91 ${data.phone}` : ''}</p>
          </div>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
          {stats.map((stat) => (
            <button key={stat.label} type="button" onClick={stat.go} className="min-w-0 rounded-2xl border-none bg-white/10 hover:bg-white/20 px-3 py-2.5 text-left text-white transition-colors">
              <span className="block text-[11px] text-white/65">{stat.label}</span>
              <b className="block text-[16px] truncate">{stat.value}</b>
            </button>
          ))}
        </div>
      </div>

      <div className="gd-split gd-split--even">
        <div>
          <div className="gd-card gd-list !gap-0 !py-1">
            <MenuRow icon="shopping-bag" title={tr('My orders')} onClick={() => goTab('Orders')} />
            <MenuRow icon="wallet" title={tr('Wallet')} onClick={() => open('wallet')} />
            <MenuRow icon="map-pin" title={tr('Delivery address')} detail={data.address || tr('Not added yet')} onClick={() => open('location')} />
            <MenuRow icon="user" title={tr('My profile')} onClick={() => open('edit-profile')} />
            <MenuRow icon="bell" title={tr('Notifications')} onClick={() => open('notifications')} />
            <MenuRow icon="gift" title={tr('GD Coins & referrals')} onClick={() => open('rewards')} />
            <MenuRow icon="phone-call" title={tr('Help & support')} onClick={() => open('support')} />
          </div>
          <InstallCard />
        </div>
        <div>
          <LanguageCard lang={lang} onLang={onLang} />
          <InfoRows open={open} />
          <Btn block tone="danger" onClick={signOut}>
            {tr('Log out')}
          </Btn>
        </div>
      </div>
    </>
  );
}

export function AccountNotifications({
  data,
  seen,
  setSeen,
  open,
  goTab,
}: {
  data: AccountData;
  seen: boolean;
  setSeen: (value: boolean) => void;
  open: (route: string, data?: any) => void;
  goTab: (tab: string) => void;
}) {
  const items: { key: string; icon: string; title: string; text: string; go?: () => void }[] = [];

  if (data.subscription.product !== 'None') {
    items.push({
      key: 'plan',
      icon: 'calendar',
      title: `${tr('Milk plan')}: ${tr(data.subscription.status)}`,
      text: `${String(data.subscription.product).split(' + ').map((n) => tr(n)).join(' + ')} · ${tr('{litres} L a day', { litres: data.subscription.quantity })}`,
      go: () => goTab('Subscriptions'),
    });
  }
  data.orders.slice(0, 5).forEach((order: any) => {
    items.push({
      key: `order-${order.id}`,
      icon: 'shopping-bag',
      title: tr('Order #{number}', { number: orderNo(order) }),
      text: statusText(order.status),
      go: () => open('order', order.id),
    });
  });

  if (!items.length) {
    return <Empty title={tr('No notifications yet.')} text={tr('Order and plan updates will appear here.')} />;
  }

  return (
    <>
      {!seen && (
        <button type="button" onClick={() => setSeen(true)} className="min-h-[44px] self-end border-none bg-transparent px-1 text-[13px] font-bold text-[#137A3B]">
          {tr('Mark all as read')}
        </button>
      )}
      <div className="gd-card gd-list !gap-0 !py-1">
        {items.map((item) => (
          <button key={item.key} type="button" className="gd-item" onClick={item.go}>
            <span className="gd-badge">
              <Icon name={item.icon} size={19} color="currentColor" />
            </span>
            <span className="gd-item__body">
              <b>{item.title}</b>
              <small>{item.text}</small>
            </span>
            {!seen && <span className="gd-pill gd-pill--sun">{tr('New')}</span>}
          </button>
        ))}
      </div>
    </>
  );
}
