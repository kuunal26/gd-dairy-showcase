'use client';

// Presentation kit and shell for the customer portal. No data access lives here.
import React, { useEffect, useState } from 'react';
import { Icon, logo } from './ui';
import { DemoProduct, products, rupees } from './demo';
import { tr, Lang } from '@/lib/i18n';
import { MR } from '@/lib/i18n-mr';
import { COMING_SOON_CATEGORIES } from '@/lib/rules';

// What the shop sells right now. A function, because the live price list can switch a product off while the app is open.
export const sellableProducts = () => products.filter((p) => !COMING_SOON_CATEGORIES.includes(p.category) && p.available !== false);

// ─── Building blocks ───
export function Photo({
  src,
  alt,
  hero = false,
  children,
}: {
  src: string;
  alt: string;
  hero?: boolean;
  children: React.ReactNode;
}) {
  return (
    <section className={`gd-photo ${hero ? 'gd-photo--hero' : ''}`}>
      <img src={src} alt={alt} />
      <span className="gd-note">{tr('Illustrative image')}</span>
      <div className="gd-photo__body">{children}</div>
    </section>
  );
}

export function SectionHead({
  title,
  sub,
  action,
  onAction,
}: {
  title: React.ReactNode;
  sub?: React.ReactNode;
  action?: string;
  onAction?: () => void;
}) {
  return (
    <div className="gd-h">
      <div className="min-w-0">
        <h2>{title}</h2>
        {sub && <p>{sub}</p>}
      </div>
      {action && (
        <button type="button" onClick={onAction}>
          {action}
          <Icon name="chevron-right" size={15} color="currentColor" />
        </button>
      )}
    </div>
  );
}

export function Btn({
  children,
  onClick,
  tone = 'primary',
  block = false,
  disabled = false,
  icon,
}: {
  children: React.ReactNode;
  onClick?: () => void;
  tone?: 'primary' | 'sun' | 'soft' | 'ghost' | 'danger';
  block?: boolean;
  disabled?: boolean;
  icon?: string;
}) {
  return (
    <button
      type="button"
      disabled={disabled}
      onClick={onClick}
      className={`gd-btn gd-btn--${tone} ${block ? 'gd-btn--block' : ''}`}
    >
      {icon && <Icon name={icon} size={16} color="currentColor" />}
      <span>{children}</span>
    </button>
  );
}

export function Chips({
  options,
  value,
  onChange,
  wrap = false,
  label,
}: {
  options: string[];
  value: string;
  onChange: (value: string) => void;
  wrap?: boolean;
  label?: (option: string) => React.ReactNode;
}) {
  return (
    <div className={`gd-chips ${wrap ? 'gd-chips--wrap' : ''}`}>
      {options.map((option) => (
        <button
          key={option}
          type="button"
          className="gd-chip"
          aria-pressed={value === option}
          onClick={() => onChange(option)}
        >
          {label ? label(option) : option}
        </button>
      ))}
    </div>
  );
}

export function Stepper({
  value,
  onMinus,
  onPlus,
  name,
  large = false,
}: {
  value: React.ReactNode;
  onMinus: () => void;
  onPlus: () => void;
  name: string;
  large?: boolean;
}) {
  return (
    <div className={`gd-step ${large ? 'gd-step--lg' : ''}`}>
      <button type="button" onClick={onMinus} aria-label={tr('Remove one {name}', { name })}>
        <Icon name="minus" size={large ? 18 : 14} color="#fff" />
      </button>
      <span aria-live="polite">{value}</span>
      <button type="button" onClick={onPlus} aria-label={tr('Add one {name}', { name })}>
        <Icon name="plus" size={large ? 18 : 14} color="#fff" />
      </button>
    </div>
  );
}

export function ProductCard({
  product,
  quantity,
  onOpen,
  onChange,
  index = 0,
}: {
  product: DemoProduct;
  quantity: number;
  onOpen: () => void;
  onChange: (by: number) => void;
  index?: number;
}) {
  return (
    <article className="gd-prod" style={{ animationDelay: `${Math.min(index, 8) * 45}ms` }}>
      <button type="button" className="gd-prod__open" onClick={onOpen}>
        <span className="gd-stage">
          <img src={product.image} alt="" loading="lazy" />
        </span>
        <span className="gd-prod__name">{tr(product.name)}</span>
        <span className="gd-prod__unit">{tr(product.unit)}</span>
      </button>
      <div className="gd-prod__foot">
        <span className="gd-price">{rupees(product.price)}</span>
        {quantity > 0 ? (
          <Stepper value={quantity} name={tr(product.name)} onMinus={() => onChange(-1)} onPlus={() => onChange(1)} />
        ) : (
          <button type="button" className="gd-add" onClick={() => onChange(1)} aria-label={tr('Add {name} to cart', { name: tr(product.name) })}>
            <Icon name="plus" size={13} color="currentColor" /> {tr('Add')}
          </button>
        )}
      </div>
    </article>
  );
}

export function Empty({
  title,
  text,
  image,
  children,
}: {
  title: string;
  text?: string;
  image?: string;
  children?: React.ReactNode;
}) {
  return (
    <div className="gd-card gd-empty">
      {image && (
        <span className="gd-stage">
          <img src={image} alt="" />
        </span>
      )}
      <h2 className="gd-title">{title}</h2>
      {text && <p className="gd-muted">{text}</p>}
      {children}
    </div>
  );
}

// ─── Shell: header ───
function Search({ onPick, wideOnly }: { onPick: (id: number) => void; wideOnly: boolean }) {
  const [query, setQuery] = useState('');
  const words = query.trim().toLowerCase();
  const matches = words
    ? sellableProducts().filter((p) => `${p.name} ${p.category} ${MR[p.name] ?? ''} ${tr(p.name)}`.toLowerCase().includes(words)).slice(0, 7)
    : [];

  return (
    <div className={`gd-search ${wideOnly ? 'gd-search--wide' : ''}`}>
      <label>
        <Icon name="search" size={18} color="#55705F" />
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Escape') setQuery('');
            if (e.key === 'Enter' && matches[0]) {
              setQuery('');
              onPick(matches[0].id);
            }
          }}
          placeholder={tr('Search milk, ghee, paneer…')}
          aria-label={tr('Search products')}
        />
      </label>
      {!!words && (
        <div className="gd-results">
          {matches.length ? (
            <div className="gd-list">
              {matches.map((p) => (
                <button
                  key={p.id}
                  type="button"
                  className="gd-item"
                  onClick={() => {
                    setQuery('');
                    onPick(p.id);
                  }}
                >
                  <span className="gd-thumb">
                    <img src={p.image} alt="" />
                  </span>
                  <span className="gd-item__body">
                    <b>{tr(p.name)}</b>
                    <small>{tr(p.unit)}</small>
                  </span>
                  <span className="gd-item__end">{rupees(p.price)}</span>
                </button>
              ))}
            </div>
          ) : (
            <p>{tr('No products match “{words}”.', { words: query.trim() })}</p>
          )}
        </div>
      )}
    </div>
  );
}

export function PortalHeader({
  title,
  subtitle,
  onSubtitle,
  onBack,
  onMenu,
  lang,
  onLang,
  signedIn,
  onLogin,
  onBell,
  unread,
  onPick,
  searchOnPhone,
}: {
  title: string;
  subtitle?: string;
  onSubtitle?: () => void;
  onBack?: () => void;
  onMenu: () => void;
  lang: Lang;
  onLang: () => void;
  signedIn: boolean;
  onLogin: () => void;
  onBell: () => void;
  unread: boolean;
  onPick: (id: number) => void;
  searchOnPhone: boolean;
}) {
  const sub = subtitle && (
    <>
      <Icon name="map-pin" size={12} color="currentColor" />
      <em>{subtitle}</em>
      {onSubtitle && <Icon name="chevron-down" size={13} color="currentColor" />}
    </>
  );

  return (
    <header className="gd-top">
      <div className="gd-top__row">
        {onBack ? (
          <button type="button" className="gd-iconbtn" onClick={onBack} aria-label={tr('Back')}>
            <Icon name="arrow-left" size={21} color="currentColor" />
          </button>
        ) : (
          <button type="button" className="gd-iconbtn gd-menubtn" onClick={onMenu} aria-label={tr('Open menu')}>
            <Icon name="menu" size={22} color="currentColor" />
          </button>
        )}
        <div className="gd-top__title">
          <b className="gd-display">{title}</b>
          {onSubtitle ? (
            <button type="button" onClick={onSubtitle}>
              {sub}
            </button>
          ) : (
            sub && <span>{sub}</span>
          )}
        </div>
        <button type="button" className="gd-langbtn" onClick={onLang} lang={lang === 'mr' ? 'en' : 'mr'}>
          {lang === 'mr' ? 'English' : 'मराठी'}
        </button>
        {signedIn ? (
          <button type="button" className="gd-iconbtn" onClick={onBell} aria-label={tr('Notifications')}>
            <Icon name="bell" size={20} color="currentColor" />
            {unread && <i className="dot" />}
          </button>
        ) : (
          <button type="button" className="gd-loginbtn" onClick={onLogin}>
            {tr('Log in')}
          </button>
        )}
      </div>
      <Search onPick={onPick} wideOnly={!searchOnPhone} />
    </header>
  );
}

// ─── Shell: sidebar (wide screens) and tab bar (phones) ───
const sideRoutes: [string, string, string][] = [
  ['wallet', 'Wallet', 'wallet'],
  ['rewards', 'GD Coins', 'gift'],
  ['support', 'Help & support', 'phone-call'],
];

export function PortalSidebar({
  tabs,
  icons,
  labels,
  tab,
  route,
  signedIn,
  onTab,
  onRoute,
  onLogin,
}: {
  tabs: string[];
  icons: Record<string, string>;
  labels?: Record<string, string>;
  tab: string;
  route?: string;
  signedIn: boolean;
  onTab: (tab: string) => void;
  onRoute: (route: string) => void;
  onLogin: () => void;
}) {
  const inSide = sideRoutes.some(([key]) => key === route);
  return (
    <aside className="gd-side">
      <div className="gd-side__brand gd-display">
        <img src={logo} alt="" width={42} height={42} loading="lazy" decoding="async" />
        GD Dairy
      </div>
      {tabs.map((item) => (
        <button
          key={item}
          type="button"
          className="gd-nav"
          aria-current={!inSide && tab === item ? 'page' : undefined}
          onClick={() => onTab(item)}
        >
          <Icon name={icons[item] || 'grid'} size={19} color="currentColor" />
          {labels?.[item] || item}
        </button>
      ))}
      <span className="gd-side__label">{tr('Your account')}</span>
      {sideRoutes
        .filter(([key]) => signedIn || key === 'support')
        .map(([key, title, icon]) => (
          <button
            key={key}
            type="button"
            className="gd-nav"
            aria-current={route === key ? 'page' : undefined}
            onClick={() => onRoute(key)}
          >
            <Icon name={icon} size={19} color="currentColor" />
            {tr(title)}
          </button>
        ))}
      {!signedIn && (
        <button type="button" className="gd-nav" onClick={onLogin}>
          <Icon name="user" size={19} color="currentColor" />
          {tr('Log in')}
        </button>
      )}
    </aside>
  );
}

export function PortalTabBar({
  tabs,
  icons,
  labels,
  tab,
  badges = {},
  onTab,
}: {
  tabs: string[];
  icons: Record<string, string>;
  labels?: Record<string, string>;
  tab: string;
  badges?: Record<string, number>;
  onTab: (tab: string) => void;
}) {
  return (
    <nav className="gd-tabbar" aria-label="Main">
      {tabs.map((item) => {
        const label = labels?.[item] || item;
        const badge = badges[item] || 0;
        return (
          <button
            key={item}
            type="button"
            aria-label={badge ? `${label} (${badge})` : label}
            aria-current={tab === item ? 'page' : undefined}
            onClick={() => onTab(item)}
          >
            <i>
              <Icon name={icons[item] || 'grid'} size={18} color="currentColor" />
              {badge > 0 && <b className="gd-tabbadge">{badge}</b>}
            </i>
            <span>{label}</span>
          </button>
        );
      })}
    </nav>
  );
}

export function CartDock({ count, total, onOpen }: { count: number; total: number; onOpen: () => void }) {
  return (
    <div className="gd-dock">
      <button type="button" onClick={onOpen}>
        <Icon name="shopping-bag" size={22} color="#FFD23F" />
        <span>
          <b>{rupees(total)}</b>
          <small>{count === 1 ? tr('1 item in cart') : tr('{count} items in cart', { count })}</small>
        </span>
        <em>
          {tr('View cart')} <Icon name="arrow-right" size={14} color="currentColor" />
        </em>
      </button>
    </div>
  );
}

/** Closes a modal surface on Escape. */
export function useDismiss(onClose: () => void) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);
}
