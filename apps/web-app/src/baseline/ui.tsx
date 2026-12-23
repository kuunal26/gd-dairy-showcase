'use client';

import React, { useId, useState } from 'react';
import * as LucideIcons from 'lucide-react';

export const c = {
  blue: '#137A3B',
  blueDark: '#0B5E2C',
  pale: '#E7F7DC',
  ink: '#0C2B1C',
  muted: '#4D6558',
  line: '#E3EAD7',
  lineSoft: '#EDF2E3',
  canvas: '#FBF9EE',
  white: '#FFFFFF',
  green: '#176B49',
  greenSoft: '#E6F6EE',
  amber: '#B8720A',
  amberSoft: '#FFF6E6',
  red: '#A52939',
  redSoft: '#FDF0F1',
};

// The small icon (26 KB). The full logo file is 115 KB and the app only shows it at 28-48 px.
export const logo = '/icon-192.png';

export const fontWeights: Record<string, number> = {
  regular: 400,
  medium: 500,
  semi: 600,
  bold: 700,
};

interface TypeProps extends React.HTMLAttributes<HTMLSpanElement> {
  children?: React.ReactNode;
  size?: number;
  weight?: 'regular' | 'medium' | 'semi' | 'bold';
  color?: string;
  style?: React.CSSProperties;
}

export function Type({
  children,
  size = 14,
  weight = 'regular',
  color = c.ink,
  style,
  className = '',
  ...props
}: TypeProps) {
  return (
    <span
      className={`leading-normal ${className}`}
      style={{
        fontSize: size,
        fontWeight: fontWeights[weight] || 400,
        color,
        fontFamily: "'Plus Jakarta Sans', 'Mukta', sans-serif",
        ...style,
      }}
      {...props}
    >
      {children}
    </span>
  );
}

const iconComponentMap: Record<string, React.ComponentType<any>> = {
  home: LucideIcons.Home,
  grid: LucideIcons.Grid,
  calendar: LucideIcons.Calendar,
  'shopping-bag': LucideIcons.ShoppingBag,
  'shopping-cart': LucideIcons.ShoppingCart,
  user: LucideIcons.User,
  truck: LucideIcons.Truck,
  map: LucideIcons.Map,
  'map-pin': LucideIcons.MapPin,
  'credit-card': LucideIcons.CreditCard,
  layers: LucideIcons.Layers,
  package: LucideIcons.Package,
  'bar-chart-2': LucideIcons.BarChart2,
  droplet: LucideIcons.Droplet,
  activity: LucideIcons.Activity,
  'book-open': LucideIcons.BookOpen,
  gift: LucideIcons.Gift,
  sliders: LucideIcons.Sliders,
  users: LucideIcons.Users,
  settings: LucideIcons.Settings,
  bell: LucideIcons.Bell,
  'bell-off': LucideIcons.BellOff,
  'arrow-left': LucideIcons.ArrowLeft,
  'arrow-right': LucideIcons.ArrowRight,
  'chevron-right': LucideIcons.ChevronRight,
  'chevron-down': LucideIcons.ChevronDown,
  eye: LucideIcons.Eye,
  'eye-off': LucideIcons.EyeOff,
  sun: LucideIcons.Sun,
  feather: LucideIcons.Feather,
  search: LucideIcons.Search,
  plus: LucideIcons.Plus,
  minus: LucideIcons.Minus,
  check: LucideIcons.Check,
  'check-circle': LucideIcons.CheckCircle,
  clock: LucideIcons.Clock,
  sparkles: LucideIcons.Sparkles,
  'shield-check': LucideIcons.ShieldCheck,
  wallet: LucideIcons.Wallet,
  banknote: LucideIcons.Banknote,
  'phone-call': LucideIcons.PhoneCall,
  share: LucideIcons.Share2,
  refresh: LucideIcons.RefreshCw,
  star: LucideIcons.Star,
  tag: LucideIcons.Tag,
  zap: LucideIcons.Zap,
  'trash-2': LucideIcons.Trash2,
  info: LucideIcons.Info,
  alert: LucideIcons.AlertCircle,
  'alert-circle': LucideIcons.AlertCircle,
  menu: LucideIcons.Menu,
  x: LucideIcons.X,
  camera: LucideIcons.Camera,
  navigation: LucideIcons.Navigation,
  'navigation-2': LucideIcons.Navigation2,
  phone: LucideIcons.Phone,
  'qr-code': LucideIcons.QrCode,
  repeat: LucideIcons.Repeat,
  recycle: LucideIcons.Recycle,
  'message-circle': LucideIcons.MessageCircle,
};

export function Icon({
  name,
  size = 21,
  color = c.blue,
  style,
  className = '',
}: {
  name: string;
  size?: number;
  color?: string;
  style?: React.CSSProperties;
  className?: string;
}) {
  const Comp = iconComponentMap[name] || LucideIcons.HelpCircle;
  return <Comp size={size} color={color} style={style} className={`shrink-0 ${className}`} />;
}

export function Button({
  children,
  onPress,
  onClick,
  secondary = false,
  danger = false,
  disabled = false,
  icon,
  style,
  className = '',
}: {
  children: React.ReactNode;
  onPress?: () => void;
  onClick?: () => void;
  secondary?: boolean;
  danger?: boolean;
  disabled?: boolean;
  icon?: string;
  style?: React.CSSProperties;
  className?: string;
}) {
  const handler = onPress || onClick;

  const bgStyle = danger
    ? 'bg-[#A52939] text-white shadow-xs'
    : secondary
    ? 'bg-[#F3FAE9] text-[#137A3B] hover:bg-[#DBF2CC] border border-[#DCEFD0]'
    : 'bg-[#137A3B] text-white hover:bg-[#0F6230] shadow-xs';

  return (
    <button
      type="button"
      disabled={disabled}
      onClick={handler}
      className={`w-full min-h-[46px] rounded-[14px] px-5 py-2.5 flex items-center justify-center gap-2 transition-all duration-150 cursor-pointer border-none select-none active:scale-[0.99] ${
        disabled ? 'opacity-60 cursor-not-allowed shadow-none' : 'hover:brightness-98'
      } ${bgStyle} ${className}`}
      style={style}
    >
      {icon && <Icon name={icon} size={16} color={secondary && !danger ? c.blue : c.white} />}
      {/* A danger button is solid red, so its label is white even when it is also "secondary". */}
      <Type color={secondary && !danger ? c.blue : c.white} weight="semi" size={14}>
        {children}
      </Type>
    </button>
  );
}

export function Link({
  children,
  onPress,
  onClick,
  style,
  icon,
}: {
  children: React.ReactNode;
  onPress?: () => void;
  onClick?: () => void;
  style?: React.CSSProperties;
  icon?: string;
}) {
  const handler = onPress || onClick;
  return (
    <button
      type="button"
      onClick={handler}
      className="min-h-[40px] flex items-center justify-center gap-1 px-1 bg-transparent border-none cursor-pointer hover:underline active:opacity-75 transition-opacity"
      style={style}
    >
      {icon && <Icon name={icon} size={14} color={c.blue} />}
      <Type size={13} weight="semi" color={c.blue}>
        {children}
      </Type>
    </button>
  );
}

export function Field({
  label,
  icon,
  prefix,
  secret = false,
  style,
  value,
  onChangeText,
  onChange,
  placeholder,
  keyboardType,
  multiline,
  ...props
}: any) {
  const [visible, setVisible] = useState(false);
  // The visible label is tied to the box, so screen readers announce it and tapping it focuses the box.
  const autoId = useId();
  const id = props.id || autoId;
  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    if (onChangeText) onChangeText(e.target.value);
    if (onChange) onChange(e);
  };

  return (
    <div className="flex flex-col gap-1 w-full" style={style}>
      {label && (
        <label htmlFor={id} className="text-[12px] font-medium text-[#4B5563] ml-0.5">
          {label}
        </label>
      )}
      <div className={`flex items-center bg-[#F9FAFB] border border-[#E5E7EB] hover:border-[#D1D5DB] rounded-[10px] overflow-hidden focus-within:border-[#137A3B] focus-within:bg-white focus-within:ring-2 focus-within:ring-[#137A3B]/15 transition-all w-full px-3.5 ${multiline ? 'min-h-[96px]' : 'h-[52px]'}`}>
        {prefix && (
          <div className="flex items-center gap-1.5 mr-2.5 text-[#374151] text-xs font-semibold select-none border-r border-[#E5E7EB] pr-2.5 h-6">
            {prefix}
          </div>
        )}
        {icon && <Icon name={icon} size={16} color="#9CA3AF" className="mr-2 shrink-0" />}
        {multiline ? (
          <textarea
            id={id}
            className="flex-1 min-h-[76px] text-[#0C2B1C] text-[14px] py-2.5 outline-none bg-transparent resize-y w-full font-normal placeholder:text-[#9CA3AF]"
            placeholder={placeholder}
            value={value ?? ''}
            onChange={handleInputChange}
            {...props}
          />
        ) : (
          <input
            id={id}
            type={secret && !visible ? 'password' : 'text'}
            className="flex-1 h-full text-[#0C2B1C] text-[14px] outline-none bg-transparent w-full font-normal placeholder:text-[#9CA3AF]"
            placeholder={placeholder}
            value={value ?? ''}
            onChange={handleInputChange}
            {...props}
          />
        )}
        {secret && (
          <button
            type="button"
            aria-label={visible ? 'Hide password' : 'Show password'}
            onClick={() => setVisible(!visible)}
            className="w-8 h-8 flex items-center justify-center bg-transparent border-none cursor-pointer text-[#9CA3AF] hover:text-[#0C2B1C] transition-colors"
          >
            <Icon name={visible ? 'eye-off' : 'eye'} size={16} color="#9CA3AF" />
          </button>
        )}
      </div>
    </div>
  );
}

export function Card({
  children,
  style,
  className = '',
  onClick,
}: {
  children: React.ReactNode;
  style?: React.CSSProperties;
  className?: string;
  onClick?: () => void;
}) {
  return (
    <div
      onClick={onClick}
      className={`bg-white border border-[#EAF1E0] rounded-[16px] p-4 flex flex-col gap-2.5 w-full shadow-[0_1px_3px_rgba(16,28,41,0.03)] transition-colors ${
        onClick ? 'cursor-pointer active:scale-[0.99] hover:border-[#CFE6BF]' : ''
      } ${className}`}
      style={style}
    >
      {children}
    </div>
  );
}

export function Heading({
  children,
  size = 18,
  weight = 'semi',
  color = c.ink,
  className = '',
}: {
  children: React.ReactNode;
  size?: number;
  weight?: 'regular' | 'medium' | 'semi' | 'bold';
  color?: string;
  className?: string;
}) {
  return (
    <Type size={size} weight={weight} color={color} className={`tracking-tight ${className}`}>
      {children}
    </Type>
  );
}

export function Badge({
  children,
  variant = 'blue',
  size = 'sm',
}: {
  children: React.ReactNode;
  variant?: 'blue' | 'green' | 'amber' | 'red' | 'gray';
  size?: 'xs' | 'sm';
}) {
  const styles = {
    blue: 'bg-[#E7F7DC] text-[#137A3B] border-[#CFE6BF]',
    green: 'bg-[#E6F6EE] text-[#176B49] border-[#C1EAD5]',
    amber: 'bg-[#FFF6E6] text-[#B8720A] border-[#FCE2B8]',
    red: 'bg-[#FDF0F1] text-[#A52939] border-[#FACED3]',
    gray: 'bg-[#F7F5E8] text-[#4D6558] border-[#DCE4EC]',
  }[variant];

  return (
    <span
      className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full font-semibold border ${styles} ${
        size === 'xs' ? 'text-[10px]' : 'text-[11px]'
      }`}
    >
      {children}
    </span>
  );
}

export function Row({
  title,
  detail,
  aside,
  icon = 'chevron-right',
  onPress,
  onClick,
}: {
  title: React.ReactNode;
  detail?: React.ReactNode;
  aside?: React.ReactNode;
  icon?: string;
  onPress?: () => void;
  onClick?: () => void;
}) {
  const handler = onPress || onClick;
  const content = (
    <>
      <div className="flex-1 flex flex-col text-left">
        <Type weight="semi" size={14} color={c.ink}>
          {title}
        </Type>
        {!!detail && (
          <Type size={12} color={c.muted} className="mt-0.5">
            {detail}
          </Type>
        )}
      </div>
      {aside ? (
        <Type size={13} weight="semi" color={c.blue} className="shrink-0 text-right">
          {aside}
        </Type>
      ) : handler ? (
        <Icon name={icon} size={16} color={c.muted} />
      ) : null}
    </>
  );

  if (handler) {
    return (
      <button
        type="button"
        onClick={handler}
        className="flex items-center justify-between gap-2.5 min-h-[46px] py-1.5 w-full bg-transparent border-none text-left cursor-pointer hover:bg-slate-50/60 rounded-[12px] px-1 transition-colors select-none"
      >
        {content}
      </button>
    );
  }

  return (
    <div className="flex items-center justify-between gap-2.5 min-h-[46px] py-1.5 w-full">
      {content}
    </div>
  );
}

export function Choice({
  options,
  value,
  onChange,
}: {
  options: string[];
  value: string;
  onChange: (opt: string) => void;
}) {
  return (
    <div className="flex flex-row flex-wrap gap-2 w-full">
      {options.map((option) => {
        const isSelected = value === option;
        return (
          <button
            key={option}
            type="button"
            onClick={() => onChange(option)}
            className={`min-h-[38px] px-4 rounded-[20px] flex items-center justify-center transition-all duration-150 cursor-pointer border select-none active:scale-95 ${
              isSelected
                ? 'bg-[#137A3B] text-white border-[#137A3B] shadow-[0_2px_8px_rgba(19,122,59,0.22)]'
                : 'bg-[#E7F7DC] text-[#137A3B] border-[#CFE6BF] hover:bg-[#DBF2CC]'
            }`}
          >
            <Type size={12} weight={isSelected ? 'semi' : 'medium'} color={isSelected ? c.white : c.blue}>
              {option}
            </Type>
          </button>
        );
      })}
    </div>
  );
}

export const s = {
  screen: 'flex flex-col min-h-screen bg-[#FBF9EE]',
  content: 'w-full max-w-[560px] mx-auto p-4 flex flex-col gap-3.5',
  row: 'flex flex-row items-center justify-between gap-2.5 min-h-[48px] py-2',
  grow: 'flex-1',
  center: 'text-center',
  error: 'text-[#A52939]',
  divider: 'border-t border-[#E3EAD7]',
};
