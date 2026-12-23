'use client';

// The store front: delivery check, categories, products, then the milk plan.
import React from 'react';
import { Icon } from './ui';
import { categories, productByName, rupees } from './demo';
import { Btn, ProductCard, SectionHead } from './portal';
import { DeliveryCheck } from './area';
import { InstallCard } from './install';
import { tr } from '@/lib/i18n';

const SHELVES: { title: string; category: string; items: string[]; three?: boolean }[] = [
  { title: 'Fresh milk', category: 'Fresh Milk', items: ['Cow Milk', 'Buffalo Milk', 'Desi Cow Milk'], three: true },
  { title: 'Milk products', category: 'Dairy Products', items: ['Paneer', 'Curd', 'Cultured Cow Ghee', 'Butter', 'Buttermilk', 'Lassi'] },
  { title: 'Sweets', category: 'Sweets', items: ['Shrikhand', 'Aamrakhand', 'Basundi', 'Khawa'] },
];

export function CustomerHome({
  phone,
  cart,
  changeCart,
  open,
  goTab,
  onCategory,
  lastOrder,
  onReorder,
  subscription,
  onTogglePlan,
}: {
  phone: string;
  cart: Record<number, number>;
  changeCart: (key: number, by: number) => void;
  open: (route: string, data?: any) => void;
  goTab: (tab: string) => void;
  onCategory: (category: string) => void;
  lastOrder: any;
  onReorder: (order: any) => void;
  subscription: any;
  onTogglePlan: () => void;
}) {
  const hasPlan = subscription.product !== 'None';

  return (
    <>
      {/* Existing customers are already served; the check is for new visitors. */}
      {!lastOrder && !hasPlan && <DeliveryCheck phone={phone} hideWhenKnown />}

      <div className="gd-chips">
        {categories.map((item) => (
          <button key={item.name} type="button" className="gd-chip inline-flex items-center gap-1.5" onClick={() => onCategory(item.name)}>
            <Icon name={item.icon} size={15} color="currentColor" />
            {tr(item.name)}
          </button>
        ))}
      </div>

      {lastOrder && (
        <section className="gd-card">
          <div className="flex items-center gap-3">
            <div className="min-w-0 flex-1">
              <b className="block text-[14px]">{tr('Your last order')}</b>
              <span className="gd-muted block truncate">
                {lastOrder.lines?.map((l: any) => `${l.quantity}× ${tr(l.name)}`).join(', ')}
              </span>
            </div>
            <b className="text-[14px]">{rupees(lastOrder.total)}</b>
          </div>
          <Btn block icon="repeat" onClick={() => onReorder(lastOrder)}>
            {tr('Order again')}
          </Btn>
        </section>
      )}

      {SHELVES.map((shelf) => (
        <section key={shelf.title} className="gd-section">
          <SectionHead title={tr(shelf.title)} action={tr('See all')} onAction={() => onCategory(shelf.category)} />
          <div className={shelf.three ? 'gd-grid gd-grid--3' : 'gd-grid'}>
            {shelf.items.map((item, index) => {
              const p = productByName(item)!;
              if (p.available === false) return null; // taken off sale in the admin panel
              return (
                <ProductCard
                  key={item}
                  index={index}
                  product={p}
                  quantity={cart[p.id] || 0}
                  onOpen={() => open('product', p.id)}
                  onChange={(by) => changeCart(p.id, by)}
                />
              );
            })}
          </div>
        </section>
      ))}

      <section className="gd-card gd-card--dark">
        <h2 className="gd-display text-[22px] font-extrabold leading-tight">{tr('Fresh milk at your door every day')}</h2>
        <p className="text-[12.5px] text-white/80">{tr('Morning 6–9 AM or evening 5:30–7:30 PM. Free delivery, pause any time.')}</p>
        {hasPlan && (
          <p className="text-[13px] font-semibold">
            {String(subscription.product).split(' + ').map((n) => tr(n)).join(' + ')} · {tr('{litres} L a day', { litres: subscription.quantity })} · {tr(subscription.status)}
          </p>
        )}
        <div className="gd-btns">
          <Btn tone="sun" icon="calendar" onClick={() => goTab('Subscriptions')}>
            {hasPlan ? tr('Manage plan') : tr('Start a milk plan')}
          </Btn>
          {hasPlan && (
            <Btn tone="ghost" onClick={onTogglePlan}>
              {subscription.status === 'Active' ? tr('Pause plan') : tr('Resume plan')}
            </Btn>
          )}
        </div>
      </section>

      {lastOrder && <InstallCard />}

      <button type="button" className="gd-card !flex-row items-center text-left" onClick={() => open('support')}>
        <span className="gd-badge gd-badge--sky">
          <Icon name="phone-call" size={19} color="currentColor" />
        </span>
        <span className="min-w-0 flex-1">
          <b className="block text-[14px]">{tr('Help & support')}</b>
          <span className="gd-muted">{tr('Call or WhatsApp us')}</span>
        </span>
        <Icon name="chevron-right" size={17} color="#55705F" />
      </button>
    </>
  );
}
