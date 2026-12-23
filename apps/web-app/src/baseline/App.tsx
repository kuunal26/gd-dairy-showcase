'use client';

// The customer app. Visitors browse freely; signing in is asked only for checkout, saving a
// milk plan, and pages about the customer's own account.
import React, { useState, useRef, useEffect } from 'react';
import { Customer, useCustomer, CART_KEY } from './customer';
import { StoreDrawer } from './storefront';
import { Btn, CartDock, Empty, PortalHeader, PortalSidebar, PortalTabBar } from './portal';
import { AccountHub, AccountNotifications, GuestAccount } from './account';
import { cartLines, isCartKeyAvailable, products } from './demo';
import { useCatalogStamp, useCatalogSync } from '@/lib/liveCatalog';
import { Button, Card, Field, Heading, Icon, Row, Type, c } from './ui';
import { SignInSheet, rememberReferral } from './signin';
import { DeliveryCheck } from './area';
import { auth } from '@/lib/firebase';
import { saveLiveName } from './backend';
import { onAuthStateChanged, signOut as fbSignOut } from 'firebase/auth';
import { Lang, LANG_KEY, setCurrentLang, tr } from '@/lib/i18n';
import { INSTANT_DELIVERY } from '@/lib/rules';

type Screen = { route: string; data?: any; pack?: number };
type Nav = { tab: string; stack: Screen[]; login?: { then: Screen | null } | null };

const HOME: Nav = { tab: 'Home', stack: [] };
const GUEST = { role: 'customer', id: '', name: '', phone: '' };
const TABS = ['Home', 'Subscriptions', 'Cart', 'Orders', 'Profile'];
const TAB_ICONS: Record<string, string> = {
  Home: 'home',
  Subscriptions: 'calendar',
  Cart: 'shopping-cart',
  Orders: 'shopping-bag',
  Profile: 'user',
};
const TAB_NAMES: Record<string, string> = {
  Home: 'Home',
  Subscriptions: 'Milk plan',
  Cart: 'Cart',
  Orders: 'Orders',
  Profile: 'Account',
  Categories: 'Categories',
};
// Screens about the customer's own account. Everything else is open to visitors.
const NEEDS_LOGIN = ['checkout', 'wallet', 'rewards', 'location', 'edit-profile', 'notifications', 'order'];
const INFO_ROUTES = ['notifications', 'edit-profile', 'help', 'terms', 'privacy', 'area'];
const TITLES: Record<string, string> = {
  checkout: 'Checkout',
  wallet: 'Wallet',
  terms: 'Terms & Conditions',
  privacy: 'Privacy Policy',
  rewards: 'GD Coins',
  'rewards-info': 'About rewards',
  'rewards-pouch': 'Pouch returns',
  'edit-profile': 'My profile',
  support: 'Help & support',
  help: 'Contact us',
  location: 'Delivery address',
  order: 'Order details',
  notifications: 'Notifications',
  area: 'Delivery area',
};

// Links from the website open a product, or the milk plan, straight away.
function initialNav(): Nav {
  try {
    const q = new URLSearchParams(window.location.search);
    const product = q.get('product');
    if (product !== null && /^\d+$/.test(product) && products[Number(product)]) {
      return { tab: 'Home', stack: [{ route: 'product', data: Number(product), pack: Number(q.get('pack')) || 0 }] };
    }
    const tab = ({ plan: 'Subscriptions', cart: 'Cart', orders: 'Orders' } as Record<string, string>)[q.get('tab') || ''];
    if (tab) return { tab, stack: [] };
  } catch {}
  return HOME;
}

export default function BaselineApp() {
  const [session, setSession] = useState<any>(null);
  const [loaded, setLoaded] = useState(false);
  // Bumped on sign-out so nothing of the previous customer stays on screen.
  const [generation, setGeneration] = useState(0);
  const [lang, setLang] = useState<Lang>('en');
  const uidRef = useRef('');
  setCurrentLang(lang);
  // Keeps the prices current: the live price list from the admin panel, now and every minute (lib/liveCatalog.ts).
  useCatalogSync();

  useEffect(() => {
    rememberReferral();
    try {
      localStorage.removeItem('gddairy_session');
      if (localStorage.getItem(LANG_KEY) === 'mr') setLang('mr');
    } catch {}
  }, []);

  useEffect(() => {
    document.documentElement.lang = lang;
  }, [lang]);

  useEffect(
    () =>
      onAuthStateChanged(auth, (fbUser) => {
        // A browser holds one login. An admin or staff login must not be treated as a customer.
        const isCustomer = !!fbUser && (!fbUser.email || fbUser.email.endsWith('@customer.gddairy.in'));
        const uid = isCustomer ? fbUser!.uid : '';
        if (uidRef.current && uidRef.current !== uid) {
          try {
            localStorage.removeItem(CART_KEY);
          } catch {}
          setGeneration((g) => g + 1);
        }
        uidRef.current = uid;
        const phone = uid
          ? fbUser!.phoneNumber?.replace(/\D/g, '').slice(-10) || fbUser!.email?.match(/^(\d{10})@customer\./)?.[1] || ''
          : '';
        setSession(uid ? { role: 'customer', id: uid, name: '', phone } : null);
        setLoaded(true);
      }),
    []
  );

  const changeLang = (next: Lang) => {
    setCurrentLang(next);
    setLang(next);
    try {
      localStorage.setItem(LANG_KEY, next);
    } catch {}
  };

  if (!loaded) return <div className="flex-1 min-h-screen bg-[#FBF9EE]" />;

  return (
    <div className="flex-1 min-h-0 h-full flex flex-col w-full bg-[#FBF9EE] font-sans antialiased text-[#0C2B1C] relative overflow-hidden">
      <Workspace key={generation} session={session || GUEST} lang={lang} onLang={changeLang} />
    </div>
  );
}

function Workspace({ session, lang, onLang }: { session: any; lang: Lang; onLang: (lang: Lang) => void }) {
  const signedIn = !!session.id;
  const customer = useCustomer(session);
  // Redraws everything when the live price list changes, and takes anything that went off sale out of the cart.
  const catalogStamp = useCatalogStamp();
  useEffect(() => {
    const gone = Object.keys(customer.state.cart).map(Number).filter((key) => !isCartKeyAvailable(key));
    if (!gone.length) return;
    customer.update((old) => {
      const cart = { ...old.cart };
      gone.forEach((key) => delete cart[key]);
      return { ...old, cart, toast: tr('Some items are no longer available and were removed from your cart.') };
    });
  }, [catalogStamp, customer.state.cart]);
  const [nav, setNav] = useState<Nav>(initialNav);
  const [seen, setSeen] = useState(false);
  const [drawer, setDrawer] = useState(false);
  const scrollRef = useRef<HTMLElement>(null);
  const navRef = useRef(nav);
  navRef.current = nav;
  const depth = useRef(0);
  // Set while the finished checkout is being removed from the history (see `placed`).
  const afterPop = useRef<Nav | null>(null);

  const name = customer.state.name || (session.phone ? `${tr('Customer')} ${session.phone.slice(-4)}` : '');

  // The phone's back button and the browser history follow the app's screens.
  useEffect(() => {
    const url = new URL(window.location.href);
    ['product', 'pack', 'tab'].forEach((key) => url.searchParams.delete(key));
    depth.current = 0;
    window.history.replaceState({ gd: navRef.current, n: 0 }, '', url.pathname + url.search + url.hash);
    const onPop = (e: PopStateEvent) => {
      depth.current = e.state?.n || 0;
      setDrawer(false);
      const replacement = afterPop.current;
      if (replacement) {
        // The cart entry under the finished checkout becomes the order screen.
        afterPop.current = null;
        navRef.current = replacement;
        window.history.replaceState({ gd: replacement, n: depth.current }, '');
        setNav(replacement);
        return;
      }
      setNav(e.state?.gd || HOME);
    };
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, []);

  const go = (next: Nav) => {
    depth.current += 1;
    navRef.current = next;
    window.history.pushState({ gd: next, n: depth.current }, '');
    setNav(next);
  };
  const swap = (next: Nav) => {
    navRef.current = next;
    window.history.replaceState({ gd: next, n: depth.current }, '');
    setNav(next);
  };
  const back = () => {
    if (depth.current > 0) return window.history.back();
    const now = navRef.current;
    swap(now.login ? { ...now, login: null } : now.stack.length ? { tab: now.tab, stack: now.stack.slice(0, -1) } : HOME);
  };

  const askLogin = (then: Screen | null = null) => go({ ...navRef.current, login: { then } });

  const goTab = (tab: string) => {
    setDrawer(false);
    const now = navRef.current;
    if (now.tab === tab && !now.stack.length && !now.login) return scrollRef.current?.scrollTo({ top: 0 });
    go({ tab, stack: [] });
  };

  const open = (route: string, data?: any) => {
    if (route === 'fpc' || route === 'invest') {
      window.location.href = `/${route}`;
      return;
    }
    if (route === 'cart') return goTab('Cart');
    if (!signedIn && route === 'support') route = 'help';
    if (!signedIn && route === 'location') route = 'area';
    if (!signedIn && NEEDS_LOGIN.includes(route)) return askLogin({ route, data });
    const now = navRef.current;
    const top = now.stack[now.stack.length - 1];
    if (top && top.route === route && top.data === data) return;
    go({ tab: now.tab, stack: [...now.stack, { route, data }] });
  };

  // After an order: show it, and do not go "back" into the finished checkout or the empty cart.
  // The order screen takes the cart's place in the history, so Back goes to what came before the cart.
  const placed = (orderId: string) => {
    const next: Nav = { tab: 'Orders', stack: [{ route: 'order', data: orderId }] };
    if (depth.current >= 2) {
      afterPop.current = next;
      navRef.current = next;
      setNav(next);
      window.history.back();
      // If the browser never reports the step back, do not let it hijack a later real Back.
      setTimeout(() => (afterPop.current = null), 1500);
      return;
    }
    swap(next);
  };

  // Sidebar destinations replace the current stack instead of piling onto it.
  const jump = (route: string) => {
    if (!signedIn && NEEDS_LOGIN.includes(route)) return askLogin({ route });
    go({ tab: navRef.current.tab, stack: [{ route: !signedIn && route === 'support' ? 'help' : route }] });
  };

  const onSignedIn = () => {
    const then = navRef.current.login?.then;
    if (then) swap({ tab: navRef.current.tab, stack: [...navRef.current.stack, then] });
    else back();
  };

  const signOut = () => {
    if (confirm(tr('Log out of GD Dairy?'))) fbSignOut(auth);
  };

  const screen = nav.stack[nav.stack.length - 1];
  const route = screen?.route;
  const tab = nav.tab;

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: 0, behavior: 'instant' as any });
  }, [tab, route, screen?.data]);

  useEffect(() => {
    if (!customer.state.toast) return;
    // A long message (such as when an order will be sent) stays up longer, so it can be read.
    const timer = setTimeout(() => customer.update((old) => ({ ...old, toast: '' })), customer.state.toast.length > 60 ? 5000 : 2600);
    return () => clearTimeout(timer);
  }, [customer.state.toast]);

  const lines = cartLines(customer.state.cart);
  const count = lines.reduce((sum, line) => sum + line.quantity, 0);
  const amount = lines.reduce((sum, line) => sum + line.price * line.quantity, 0);
  const locked = !signedIn && !!route && NEEDS_LOGIN.includes(route);
  const info = !route ? tab === 'Profile' : INFO_ROUTES.includes(route);
  const detail = screen || (tab === 'Cart' ? { route: 'cart' } : undefined);
  const showDock = !route && count > 0 && ['Home', 'Categories', 'Orders'].includes(tab);
  const narrow = ['rewards-info', 'rewards-pouch', 'location', 'order', 'notifications', 'edit-profile', 'help', 'terms', 'privacy', 'area'].includes(route || '');
  const atHome = !route && tab === 'Home';
  const title = !route
    ? tab === 'Home'
      ? 'GD Dairy'
      : tr(TAB_NAMES[tab] || tab)
    : route === 'product'
    ? tr(products[screen.data]?.name || 'Product')
    : tr(TITLES[route] || route);
  const labels = Object.fromEntries(TABS.map((key) => [key, tr(TAB_NAMES[key])]));

  const account = {
    phone: session.phone,
    address: customer.state.address,
    balance: customer.state.balance,
    coins: customer.state.coins,
    orders: customer.state.orders,
    subscription: customer.state.subscription,
  };

  return (
    <div className={`gd-portal ${showDock ? 'has-dock' : ''}`}>
      {drawer && (
        <StoreDrawer
          name={signedIn ? name : ''}
          signedIn={signedIn}
          lang={lang}
          onClose={() => setDrawer(false)}
          onNavigate={(item) => {
            setDrawer(false);
            if (item === 'Login') return askLogin();
            if (item === 'Logout') return signOut();
            if (item === 'Language') return onLang(lang === 'mr' ? 'en' : 'mr');
            if (item === 'Area') return open('area');
            if (['Wallet', 'Rewards', 'Support', 'FPC'].includes(item)) return open(item.toLowerCase());
            goTab(item);
          }}
        />
      )}

      <PortalSidebar
        tabs={TABS}
        icons={TAB_ICONS}
        labels={labels}
        tab={tab}
        route={route}
        signedIn={signedIn}
        onTab={goTab}
        onRoute={jump}
        onLogin={() => askLogin()}
      />

      <div className="gd-col">
        {customer.state.toast && (
          <div className="gd-toast" role="status">
            <div>
              <Icon name="check-circle" size={16} color="#8BD35A" />
              <span>{customer.state.toast}</span>
            </div>
          </div>
        )}

        <PortalHeader
          title={title}
          subtitle={atHome ? (signedIn ? customer.state.address || tr('Add delivery address') : INSTANT_DELIVERY ? tr('Delivery in 15 minutes') : tr('Morning and evening delivery')) : undefined}
          onSubtitle={atHome ? () => open(signedIn ? 'location' : 'area') : undefined}
          onBack={screen || !TABS.includes(tab) ? back : undefined}
          onMenu={() => setDrawer(true)}
          lang={lang}
          onLang={() => onLang(lang === 'mr' ? 'en' : 'mr')}
          signedIn={signedIn}
          onLogin={() => askLogin()}
          onBell={() => open('notifications')}
          unread={!seen && customer.state.orders.length > 0}
          onPick={(id) => open('product', id)}
          searchOnPhone={atHome}
        />
        {customer.state.alert && (
          <div role="alert" className="mx-4 mt-3 shrink-0 flex items-start gap-2 rounded-2xl border border-[#FACED3] bg-[#FDF0F1] px-3.5 py-3 text-xs font-semibold text-[#A52939]">
            <span className="flex-1">{customer.state.alert}</span>
            <a href="tel:+910000000000" className="underline shrink-0">{tr('Call')}</a>
            <button type="button" aria-label={tr('Close')} className="shrink-0 border-none bg-transparent p-0 font-bold text-[#A52939]" onClick={() => customer.update((old) => ({ ...old, alert: '' }))}>
              ✕
            </button>
          </div>
        )}

        <main ref={scrollRef} className="gd-scroll">
          <div className={`gd-page ${narrow ? 'gd-page--narrow' : ''}`}>
            {locked ? (
              <Empty title={tr('Please log in')} text={tr('Log in with your mobile number to continue.')}>
                <Btn onClick={() => askLogin()}>{tr('Log in')}</Btn>
              </Empty>
            ) : info ? (
              !route ? (
                signedIn ? (
                  <AccountHub name={name} data={account} lang={lang} onLang={onLang} open={open} goTab={goTab} signOut={signOut} />
                ) : (
                  <GuestAccount lang={lang} onLang={onLang} open={open} goTab={goTab} onLogin={() => askLogin()} />
                )
              ) : route === 'notifications' ? (
                <AccountNotifications data={account} seen={seen} setSeen={setSeen} open={open} goTab={goTab} />
              ) : (
                <InfoScreen route={route} phone={session.phone} name={name} back={back} open={open} signOut={signOut} />
              )
            ) : (
              // Stays mounted across tabs and screens: it holds form drafts and handles payment returns.
              <Customer
                tab={tab}
                detail={detail}
                open={open}
                goTab={goTab}
                placed={placed}
                model={customer}
                signedIn={signedIn}
                askLogin={askLogin}
              />
            )}
          </div>
        </main>

        {showDock && <CartDock count={count} total={amount} onOpen={() => goTab('Cart')} />}
        <PortalTabBar tabs={TABS} icons={TAB_ICONS} labels={labels} tab={tab} badges={{ Cart: count }} onTab={goTab} />
      </div>

      {nav.login && !signedIn && <SignInSheet onClose={back} onDone={onSignedIn} />}
    </div>
  );
}

function EditProfile({ name, back, signOut }: { name: string; back: () => void; signOut: () => void }) {
  const [draft, setDraft] = useState(name);
  return (
    <Card>
      <Field label={tr('Your name')} value={draft} onChangeText={setDraft} name="name" autoComplete="name" autoCapitalize="words" />
      <Button
        disabled={draft.trim().length < 2}
        onPress={() => {
          saveLiveName(auth.currentUser?.uid || '', draft.trim()).then((ok) => {
            if (!ok) alert(tr('Could not save your name. Check your internet and try again.'));
          });
          back();
        }}
      >
        {tr('Save name')}
      </Button>
      <Button secondary danger onPress={signOut}>
        {tr('Log out')}
      </Button>
    </Card>
  );
}

function InfoScreen({
  route,
  phone,
  name,
  back,
  open,
  signOut,
}: {
  route: string;
  phone: string;
  name: string;
  back: () => void;
  open: (route: string, data?: any) => void;
  signOut: () => void;
}) {
  if (route === 'edit-profile') return <EditProfile name={name} back={back} signOut={signOut} />;

  if (route === 'area') {
    return (
      <>
        <DeliveryCheck phone={phone} />
        <p className="gd-muted">{tr('We deliver within 4 km of the Satara hub.')}</p>
      </>
    );
  }

  if (route === 'help') {
    return (
      <Card>
        <Heading>{tr('Customer support')}</Heading>
        <Type color={c.ink} size={13}>
          {tr('We are here every day from 5:30 AM to 9:00 PM.')}
        </Type>
        <div className="grid grid-cols-2 gap-2">
          <a href="tel:+910000000000" className="gd-btn gd-btn--primary">
            <Icon name="phone" size={16} color="currentColor" /> {tr('Call')}
          </a>
          <a href="https://wa.me/910000000000" target="_blank" rel="noreferrer" className="gd-btn gd-btn--soft">
            <Icon name="message-circle" size={16} color="currentColor" /> WhatsApp
          </a>
        </div>
        <div className="flex flex-col gap-1.5 text-xs text-[#234434]">
          <p>+91 00000 00000 · admin@gddairy.in</p>
          <p>
            GDBIOGAS - GD DAIRY · FSSAI FSSAI-LICENCE-NUMBER
          </p>
          <p>Registered address</p>
        </div>
        <div className="flex gap-5 text-xs font-semibold text-[#137A3B]">
          <a href="/legal" target="_blank" rel="noreferrer" className="inline-block py-3">
            {tr('Legal')} ↗
          </a>
          <a href="/refund" target="_blank" rel="noreferrer" className="inline-block py-3">
            {tr('Refunds')} ↗
          </a>
        </div>
      </Card>
    );
  }

  const isTerms = route === 'terms';
  return (
    <Card>
      <Heading>{tr(isTerms ? 'Terms & Conditions' : 'Privacy Policy')}</Heading>
      <div className="flex flex-col gap-2 text-xs text-[#234434] leading-relaxed">
        <p className="font-bold text-[#137A3B]">GDBIOGAS - GD DAIRY · FSSAI FSSAI-LICENCE-NUMBER</p>
        {(isTerms
          ? [
              'Milk plan deliveries are made between 6–9 AM and 5:30–7:30 PM.',
              'Change or pause a plan by 9 PM the night before (morning) or 3 PM the same day (evening).',
              'Payments and wallet recharges are processed by RBI-authorised payment gateways.',
            ]
          : [
              'We use your name, phone number and delivery location only to deliver your orders and run your account.',
              'If you ask to be told when we reach your area, we keep your number and approximate area only for that.',
              'We do not sell or rent customer information. Payments are processed by the payment gateway over a secure connection.',
            ]
        ).map((line) => (
          <p key={line}>{tr(line)}</p>
        ))}
      </div>
      <a href={isTerms ? '/terms' : '/privacy'} target="_blank" rel="noreferrer" className="inline-block py-3 text-xs font-semibold text-[#137A3B]">
        {tr(isTerms ? 'Read the full terms' : 'Read the full privacy policy')} ↗
      </a>
      <Row title={tr('Help & support')} icon="phone-call" onPress={() => open('help')} />
    </Card>
  );
}
