import React, { useEffect } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Clock,
  Inbox,
  Loader2,
  X,
  XCircle,
} from 'lucide-react';
import { useAnimatedPresence } from '@/hooks/useAnimatedPresence';

export const AdminPanel: React.FC<{
  title?: string;
  subtitle?: string;
  actions?: React.ReactNode;
  children: React.ReactNode;
  className?: string;
}> = ({ title, subtitle, actions, children, className = '' }) => (
  <section
    className={`bg-white rounded-[16px] border border-[#EAE2E6] shadow-[0_2px_10px_rgba(23,21,23,0.03)] min-w-0 max-w-full ${className}`}
  >
    {(title || actions) && (
      <header className="px-5 py-4 border-b border-[#F2ECEF] flex flex-wrap items-center justify-between gap-3">
        <div className="space-y-0.5 text-right min-w-0">
          {title && (
            <h2 className="text-sm sm:text-base font-extrabold text-[#171517]">{title}</h2>
          )}
          {subtitle && (
            <p className="text-xs text-[#6D666A] leading-relaxed">{subtitle}</p>
          )}
        </div>
        {actions && <div className="flex items-center gap-2 flex-wrap">{actions}</div>}
      </header>
    )}
    <div className="p-5 min-w-0 max-w-full">{children}</div>
  </section>
);

export type SemanticTone = 'success' | 'warning' | 'danger' | 'info' | 'brand' | 'neutral';

const TONE_MAP: Record<
  SemanticTone,
  { bg: string; text: string; border: string; Icon: React.ElementType }
> = {
  success: {
    bg: 'bg-[#EEFDF5]',
    text: 'text-[#08794C]',
    border: 'border-[#B6E9CE]',
    Icon: CheckCircle2,
  },
  warning: {
    bg: 'bg-[#FEF3C7]',
    text: 'text-[#92400E]',
    border: 'border-[#FCD34D]',
    Icon: AlertCircle,
  },
  danger: {
    bg: 'bg-[#FEE2E2]',
    text: 'text-[#B91C1C]',
    border: 'border-[#FCA5A5]',
    Icon: XCircle,
  },
  info: {
    bg: 'bg-[#EFF6FF]',
    text: 'text-[#0C4A8A]',
    border: 'border-[#BFDBFE]',
    Icon: Clock,
  },
  brand: {
    bg: 'bg-[#FFF0F7]',
    text: 'text-[#9E1E5D]',
    border: 'border-[#F7B9D8]',
    Icon: CheckCircle2,
  },
  neutral: {
    bg: 'bg-[#F5F2F3]',
    text: 'text-[#595452]',
    border: 'border-[#E5DDE1]',
    Icon: Clock,
  },
};

export const StatusBadge: React.FC<{
  tone: SemanticTone;
  label: string;
  hideIcon?: boolean;
}> = ({ tone, label, hideIcon = false }) => {
  const cfg = TONE_MAP[tone];
  const Icon = cfg.Icon;
  return (
    <span
      className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-[8px] border text-[11px] font-bold whitespace-nowrap ${cfg.bg} ${cfg.text} ${cfg.border}`}
    >
      {!hideIcon && <Icon className="w-3.5 h-3.5 flex-shrink-0" aria-hidden="true" />}
      <span>{label}</span>
    </span>
  );
};

export const ToggleSwitch: React.FC<{
  id: string;
  label: string;
  description?: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
}> = ({ id, label, description, checked, onChange }) => (
  <div className="flex items-start justify-between gap-4 py-3 border-b border-[#F5F0F2] last:border-b-0">
    <label htmlFor={id} className="flex-1 cursor-pointer text-right space-y-0.5">
      <span className="block text-xs sm:text-[13px] font-bold text-[#171517]">{label}</span>
      {description && (
        <span className="block text-[11px] text-[#6D666A] leading-relaxed">
          {description}
        </span>
      )}
    </label>
    <button
      id={id}
      type="button"
      role="switch"
      aria-checked={checked}
      onClick={() => onChange(!checked)}
      className={`relative inline-flex h-6 w-11 flex-shrink-0 items-center rounded-full border-2 border-transparent transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#9E1E5D] ${
        checked ? 'bg-[#9E1E5D]' : 'bg-[#D6CFD1]'
      }`}
    >
      <span
        aria-hidden="true"
        className={`inline-block h-5 w-5 transform rounded-full bg-white shadow transition-transform ${
          checked ? '-translate-x-5' : 'translate-x-0'
        }`}
      />
    </button>
  </div>
);

export const FieldLabel: React.FC<{
  htmlFor: string;
  label: string;
  hint?: string;
  error?: string;
  children: React.ReactNode;
}> = ({ htmlFor, label, hint, error, children }) => (
  <div className="space-y-1.5 text-right">
    <div className="flex items-center justify-between gap-2">
      <label htmlFor={htmlFor} className="block text-xs font-bold text-[#171517]">
        {label}
      </label>
      {hint && <span className="text-[11px] text-[#6D666A]">{hint}</span>}
    </div>
    {children}
    {error && (
      <p role="alert" className="text-[11px] font-bold text-[#B91C1C] flex items-center gap-1">
        <AlertCircle className="w-3.5 h-3.5 flex-shrink-0" aria-hidden="true" />
        <span>{error}</span>
      </p>
    )}
  </div>
);

export const EmptyState: React.FC<{
  title: string;
  description: string;
  actionLabel?: string;
  onAction?: () => void;
}> = ({ title, description, actionLabel, onAction }) => (
  <div className="py-10 px-4 text-center space-y-3 border border-dashed border-[#E5DDE1] rounded-[14px] bg-[#FCFAF8]">
    <div className="w-11 h-11 rounded-full bg-white border border-[#EAE2E6] flex items-center justify-center text-[#6D666A] mx-auto">
      <Inbox className="w-5 h-5" aria-hidden="true" />
    </div>
    <h3 className="text-sm font-extrabold text-[#171517]">{title}</h3>
    <p className="text-xs text-[#6D666A] max-w-md mx-auto leading-relaxed">{description}</p>
    {actionLabel && onAction && (
      <div className="pt-1">
        <button
          type="button"
          onClick={onAction}
          className="min-h-[40px] px-4 py-2 rounded-[8px] bg-[#9E1E5D] hover:bg-[#83194F] text-white text-xs font-bold transition-colors"
        >
          {actionLabel}
        </button>
      </div>
    )}
  </div>
);

export const LoadingState: React.FC<{ label?: string }> = ({
  label = 'در حال بارگذاری و همگام‌سازی...',
}) => (
  <div
    role="status"
    className="py-10 px-4 flex flex-col items-center justify-center gap-2.5 text-center"
  >
    <Loader2 className="w-6 h-6 text-[#9E1E5D] animate-spin" aria-hidden="true" />
    <span className="text-xs font-bold text-[#595452]">{label}</span>
  </div>
);

export const ErrorNotice: React.FC<{
  message: string;
  onDismiss?: () => void;
}> = ({ message, onDismiss }) => {
  if (!message) return null;
  return (
    <div
      role="alert"
      className="p-3.5 rounded-[10px] bg-[#FEE2E2] border border-[#FCA5A5] text-[#B91C1C] flex items-center justify-between gap-3 text-xs font-bold"
    >
      <div className="flex items-center gap-2">
        <AlertCircle className="w-4 h-4 flex-shrink-0" aria-hidden="true" />
        <span>{message}</span>
      </div>
      {onDismiss && (
        <button
          type="button"
          onClick={onDismiss}
          aria-label="بستن خطا"
          className="p-1 rounded hover:bg-[#FCA5A5]/40"
        >
          <X className="w-4 h-4" />
        </button>
      )}
    </div>
  );
};

export const AdminModal: React.FC<{
  isOpen: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  maxWidthClass?: string;
  children: React.ReactNode;
}> = ({ isOpen, onClose, title, subtitle, maxWidthClass = 'max-w-2xl', children }) => {
  const { shouldRender, isExiting } = useAnimatedPresence(isOpen, 210);

  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isOpen, onClose]);

  useEffect(() => {
    if (!shouldRender) return;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = '';
    };
  }, [shouldRender]);

  if (!shouldRender) return null;

  return (
    <div
      className={`fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5 ${
        isExiting ? 'pointer-events-none' : ''
      }`}
    >
      <div
        className={`fixed inset-0 bg-black/55 backdrop-blur-[2px] ${
          isExiting ? 'animate-fadeOut' : 'animate-fadeIn'
        }`}
        onClick={onClose}
        aria-hidden="true"
      />
      <div
        role="dialog"
        aria-modal="true"
        aria-label={title}
        className={`relative z-10 w-full ${maxWidthClass} max-h-[92vh] bg-white rounded-[18px] border border-[#EAE2E6] shadow-2xl flex flex-col overflow-hidden text-right ${
          isExiting ? 'animate-modalOut' : 'animate-modalIn'
        }`}
      >
        <div className="px-5 py-4 border-b border-[#EFEAEF] flex items-center justify-between gap-3 bg-[#FCFAF8]">
          <div>
            <h3 className="text-sm sm:text-base font-black text-[#171517]">{title}</h3>
            {subtitle && <p className="text-[11px] text-[#6D666A] mt-0.5">{subtitle}</p>}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="بستن پنجره"
            className="w-9 h-9 rounded-[8px] border border-[#E5DDE1] bg-white hover:bg-[#FFF0F7] text-[#171517] hover:text-[#9E1E5D] flex items-center justify-center transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
        <div className="flex-1 overflow-y-auto p-5">{children}</div>
      </div>
    </div>
  );
};

export const AdminPagination: React.FC<{
  page: number;
  pageSize: number;
  totalItems: number;
  onPageChange: (nextPage: number) => void;
}> = ({ page, pageSize, totalItems, onPageChange }) => {
  const totalPages = Math.max(1, Math.ceil(totalItems / pageSize));
  if (totalPages <= 1) return null;
  const safePage = Math.min(Math.max(1, page), totalPages);
  const start = (safePage - 1) * pageSize + 1;
  const end = Math.min(totalItems, safePage * pageSize);

  return (
    <div className="pt-4 mt-4 border-t border-[#F2ECEF] flex flex-wrap items-center justify-between gap-3 text-xs text-[#595452]">
      <span className="font-bold">
        نمایش {start.toLocaleString('fa-IR')} تا {end.toLocaleString('fa-IR')} از{' '}
        {totalItems.toLocaleString('fa-IR')} مورد
      </span>
      <div className="flex items-center gap-1.5">
        <button
          type="button"
          disabled={safePage <= 1}
          onClick={() => onPageChange(safePage - 1)}
          className="min-h-[34px] px-3 rounded-[8px] border border-[#E5DDE1] bg-white hover:border-[#9E1E5D] disabled:opacity-40 font-bold text-[#171517]"
        >
          قبلی
        </button>
        <span className="px-2.5 font-extrabold text-[#171517]">
          صفحه {safePage.toLocaleString('fa-IR')} از {totalPages.toLocaleString('fa-IR')}
        </span>
        <button
          type="button"
          disabled={safePage >= totalPages}
          onClick={() => onPageChange(safePage + 1)}
          className="min-h-[34px] px-3 rounded-[8px] border border-[#E5DDE1] bg-white hover:border-[#9E1E5D] disabled:opacity-40 font-bold text-[#171517]"
        >
          بعدی
        </button>
      </div>
    </div>
  );
};
