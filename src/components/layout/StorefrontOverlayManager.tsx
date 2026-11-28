import React, { useCallback, useEffect, useState } from 'react';
import {
  Copy,
  FileText,
  MessageCircle,
  Phone,
  ShieldAlert,
  Sparkles,
  Tag,
  X,
} from 'lucide-react';
import { ConditionalPopupRule } from '@/types';
import { useStorefrontStore } from '@/stores/useStorefrontStore';
import { useAuthStore } from '@/stores/useAuthStore';
import { useCartStore } from '@/stores/useCartStore';
import { useToastStore } from '@/stores/useToastStore';
import { useRouter } from '@/context/RouterContext';
import { useAnimatedPresence } from '@/hooks/useAnimatedPresence';
import {
  doesPopupMatchContext,
  matchesFloatingWidgetScope,
} from '@/services/popupRules';
import { SmartLink } from '@/components/common/SmartLink';

const POPUP_DISMISSED_KEY = 'beautyland-welcome-popup-dismissed';
const COND_SESSION_KEY = 'beautyland-cond-popups-sess-v1';
const COND_DAY_KEY = 'beautyland-cond-popups-day-v1';

const readSessionDismissed = (): string[] => {
  try {
    const raw = sessionStorage.getItem(COND_SESSION_KEY);
    return raw ? (JSON.parse(raw) as string[]) : [];
  } catch {
    return [];
  }
};

const readDayDismissed = (): Record<string, number> => {
  try {
    const raw = localStorage.getItem(COND_DAY_KEY);
    return raw ? (JSON.parse(raw) as Record<string, number>) : {};
  } catch {
    return {};
  }
};

const resolveFloatingTarget = (
  mode: 'whatsapp' | 'phone' | 'form' | 'link',
  target: string
): { href: string; forceNewTab?: boolean } => {
  const clean = (target || '').trim();
  if (mode === 'whatsapp') {
    if (/^https?:\/\//i.test(clean)) return { href: clean, forceNewTab: true };
    const digits = clean.replace(/[^\d]/g, '');
    const intl = digits.startsWith('0') ? `98${digits.slice(1)}` : digits || '989142225566';
    return { href: `https://wa.me/${intl}`, forceNewTab: true };
  }
  if (mode === 'phone') {
    const tel = clean.replace(/[^\d+]/g, '') || '04131112244';
    return { href: `tel:${tel}` };
  }
  if (mode === 'form') {
    const path = clean.startsWith('/form/') ? clean : `/form/${clean.replace(/^\/+/, '') || 'contact'}`;
    return { href: path };
  }
  return { href: clean || '/contact' };
};

export const StorefrontOverlayManager: React.FC = () => {
  const { cms } = useStorefrontStore();
  const { isAdmin } = useAuthStore();
  const cartTotal = useCartStore((s) => s.getTotal());
  const { showToast } = useToastStore();
  const { path, navigate } = useRouter();
  const [popupOpen, setPopupOpen] = useState(false);
  const [activeCondPopup, setActiveCondPopup] = useState<ConditionalPopupRule | null>(null);

  const popup = cms.welcomePopup;
  const maintenance = cms.maintenanceMode;
  const condRules = cms.conditionalPopups || [];
  const floatingWidget = cms.floatingWidget;

  const popupPresence = useAnimatedPresence(popupOpen && popup.enabled, 210);
  const condPresence = useAnimatedPresence(Boolean(activeCondPopup), 210);

  // Welcome Popup trigger (storefront only)
  useEffect(() => {
    if (!popup.enabled || path.startsWith('/admin')) {
      setPopupOpen(false);
      return;
    }
    const alreadyDismissed = sessionStorage.getItem(POPUP_DISMISSED_KEY);
    if (alreadyDismissed) return;

    const timer = setTimeout(
      () => setPopupOpen(true),
      Math.max(200, (popup.delaySeconds || 2) * 1000)
    );
    return () => clearTimeout(timer);
  }, [popup.enabled, popup.delaySeconds, path]);

  const dismissPopup = useCallback(() => {
    sessionStorage.setItem(POPUP_DISMISSED_KEY, '1');
    setPopupOpen(false);
  }, []);

  const dismissConditionalPopup = useCallback(() => {
    if (!activeCondPopup) return;
    const id = activeCondPopup.id;
    try {
      const prevSess = readSessionDismissed();
      if (!prevSess.includes(id)) {
        sessionStorage.setItem(COND_SESSION_KEY, JSON.stringify([...prevSess, id]));
      }
      const prevDay = readDayDismissed();
      localStorage.setItem(
        COND_DAY_KEY,
        JSON.stringify({ ...prevDay, [id]: Date.now() })
      );
    } catch {
      // Ignore storage failures safely
    }
    setActiveCondPopup(null);
  }, [activeCondPopup]);

  useEffect(() => {
    if (!popupOpen && !activeCondPopup) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (activeCondPopup) dismissConditionalPopup();
        if (popupOpen) dismissPopup();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [popupOpen, activeCondPopup, dismissPopup, dismissConditionalPopup]);

  // Conditional Campaign Popups Evaluator (delay / scroll_pct / exit_intent)
  useEffect(() => {
    if (path.startsWith('/admin') || condRules.length === 0) {
      setActiveCondPopup(null);
      return;
    }
    if (popupOpen || activeCondPopup) return;

    const nowMs = Date.now();
    const sessionDismissedIds = readSessionDismissed();
    const dayDismissedMap = readDayDismissed();

    const eligible = condRules.filter((rule) =>
      doesPopupMatchContext(rule, {
        path,
        cartTotal,
        nowMs,
        sessionDismissedIds,
        dayDismissedMap,
      })
    );
    if (eligible.length === 0) return;

    const timers: number[] = [];
    let fired = false;
    const triggerRule = (rule: ConditionalPopupRule) => {
      if (fired) return;
      fired = true;
      setActiveCondPopup(rule);
    };

    const delayRules = eligible.filter((r) => r.triggerType === 'delay');
    delayRules.forEach((rule) => {
      const t = window.setTimeout(
        () => triggerRule(rule),
        Math.max(250, (rule.triggerValue || 2) * 1000)
      );
      timers.push(t);
    });

    const scrollRules = eligible.filter((r) => r.triggerType === 'scroll_pct');
    const onScroll = () => {
      if (fired || scrollRules.length === 0) return;
      const docEl = document.documentElement;
      const maxScroll = Math.max(1, docEl.scrollHeight - window.innerHeight);
      const pct = Math.min(100, Math.round((window.scrollY / maxScroll) * 100));
      const hit = scrollRules.find((r) => pct >= Math.max(1, Math.min(100, r.triggerValue || 35)));
      if (hit) triggerRule(hit);
    };
    if (scrollRules.length > 0) {
      window.addEventListener('scroll', onScroll, { passive: true });
    }

    const exitRules = eligible.filter((r) => r.triggerType === 'exit_intent');
    const onMouseLeave = (e: MouseEvent) => {
      if (fired || exitRules.length === 0) return;
      if (e.clientY <= 12) {
        triggerRule(exitRules[0]);
      }
    };
    if (exitRules.length > 0) {
      document.addEventListener('mouseleave', onMouseLeave);
    }

    return () => {
      timers.forEach((t) => clearTimeout(t));
      if (scrollRules.length > 0) window.removeEventListener('scroll', onScroll);
      if (exitRules.length > 0) document.removeEventListener('mouseleave', onMouseLeave);
    };
  }, [path, cartTotal, condRules, popupOpen, activeCondPopup]);

  const handleCopyCoupon = (code?: string) => {
    if (!code) return;
    navigator.clipboard?.writeText(code).catch(() => {});
    showToast(`کد تخفیف ${code} کپی شد.`, 'success');
  };

  if (maintenance.enabled && !isAdmin) {
    return (
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="maintenance-title"
        className="fixed inset-0 z-[100] bg-[#FCFAF8] flex items-center justify-center p-5 text-right"
      >
        <div className="max-w-lg w-full bg-white rounded-[20px] border border-[#EAE2E6] p-7 sm:p-9 shadow-xl text-center space-y-5">
          <div className="w-14 h-14 mx-auto rounded-2xl bg-[#FFF0F7] border border-[#F7B9D8] text-[#9E1E5D] flex items-center justify-center">
            <ShieldAlert className="w-7 h-7" aria-hidden="true" />
          </div>
          <div className="space-y-2">
            <h1
              id="maintenance-title"
              className="text-lg sm:text-xl font-black text-[#171517]"
            >
              {maintenance.title}
            </h1>
            <p className="text-xs sm:text-sm text-[#595452] leading-[2]">
              {maintenance.message}
            </p>
          </div>
          {maintenance.estimatedReturn && (
            <div className="inline-flex px-4 py-1.5 rounded-lg bg-[#EEFDF5] border border-[#B6E9CE] text-[#035A30] text-xs font-bold">
              {maintenance.estimatedReturn}
            </div>
          )}
          <div className="pt-3 border-t border-[#EFEAEF] flex flex-wrap items-center justify-center gap-3 text-xs">
            <span className="inline-flex items-center gap-1.5 font-bold text-[#171517]">
              <Phone className="w-4 h-4 text-[#9E1E5D]" aria-hidden="true" />
              <span dir="ltr" className="font-mono">
                {cms.footer.phone}
              </span>
            </span>
            <button
              type="button"
              onClick={() => navigate('/admin')}
              className="px-3.5 py-2 rounded-[8px] border border-[#E5DDE1] text-[#595452] hover:border-[#9E1E5D] hover:text-[#9E1E5D] font-bold"
            >
              ورود مدیر
            </button>
          </div>
        </div>
      </div>
    );
  }

  const showFloating =
    floatingWidget?.enabled && matchesFloatingWidgetScope(floatingWidget.pageScope, path);
  const floatTarget = showFloating
    ? resolveFloatingTarget(floatingWidget.mode, floatingWidget.target)
    : null;

  return (
    <>
      {maintenance.enabled && isAdmin && !path.startsWith('/admin') && (
        <div
          role="status"
          className="fixed bottom-4 right-4 z-50 bg-[#FEF3C7] border border-[#FCD34D] text-[#92400E] px-4 py-2.5 rounded-[10px] shadow-md text-xs font-bold flex items-center gap-2.5"
        >
          <ShieldAlert className="w-4 h-4 flex-shrink-0" aria-hidden="true" />
          <span>حالت تعمیر فعال است (فقط مدیر ویترین را می‌بیند)</span>
          <button
            type="button"
            onClick={() => navigate('/admin/appearance/overlays')}
            className="underline font-extrabold text-[#171517]"
          >
            مدیریت
          </button>
        </div>
      )}

      {/* Welcome Popup Modal */}
      {popupPresence.shouldRender && (
        <div
          className={`fixed inset-0 z-50 flex items-center justify-center p-4 ${
            popupPresence.isExiting ? 'pointer-events-none' : ''
          }`}
        >
          <div
            className={`fixed inset-0 bg-black/55 backdrop-blur-[2px] ${
              popupPresence.isExiting ? 'animate-fadeOut' : 'animate-fadeIn'
            }`}
            onClick={dismissPopup}
            aria-hidden="true"
          />
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="popup-campaign-title"
            className={`relative z-10 w-full max-w-md bg-white rounded-[20px] border border-[#EAE2E6] shadow-2xl overflow-hidden text-right ${
              popupPresence.isExiting ? 'animate-modalOut' : 'animate-modalIn'
            }`}
          >
            {popup.imageUrl && (
              <div className="relative h-40 bg-[#FFF0F7] overflow-hidden">
                <img
                  src={popup.imageUrl}
                  alt={popup.title}
                  className="w-full h-full object-cover"
                />
                <button
                  type="button"
                  onClick={dismissPopup}
                  aria-label="بستن پاپ‌آپ کمپین"
                  className="w-9 h-9 rounded-full bg-white/95 text-[#171517] hover:text-[#9E1E5D] flex items-center justify-center absolute top-3 left-3 shadow-sm"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            )}
            <div className="p-6 space-y-4">
              {!popup.imageUrl && (
                <div className="flex justify-end">
                  <button
                    type="button"
                    onClick={dismissPopup}
                    aria-label="بستن پاپ‌آپ"
                    className="w-9 h-9 rounded-lg border border-[#E5DDE1] text-[#171517] flex items-center justify-center"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              )}
              {popup.subtitle && (
                <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-[8px] bg-[#FFF0F7] border border-[#F7B9D8] text-[#9E1E5D] text-[11px] font-bold">
                  <Tag className="w-3 h-3" aria-hidden="true" />
                  <span>{popup.subtitle}</span>
                </span>
              )}
              <h2
                id="popup-campaign-title"
                className="text-base sm:text-lg font-black text-[#171517]"
              >
                {popup.title}
              </h2>
              <p className="text-xs text-[#595452] leading-[1.9]">{popup.body}</p>

              {popup.couponCode && (
                <button
                  type="button"
                  onClick={() => handleCopyCoupon(popup.couponCode)}
                  className="w-full min-h-[42px] px-4 rounded-[10px] border border-dashed border-[#9E1E5D] bg-[#FFF0F7] text-[#9E1E5D] font-mono text-sm font-black flex items-center justify-between"
                >
                  <span>{popup.couponCode}</span>
                  <span className="inline-flex items-center gap-1 font-sans text-xs font-bold">
                    <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>کپی کد</span>
                  </span>
                </button>
              )}

              <div className="flex items-center gap-2.5 pt-1">
                <SmartLink
                  to={popup.ctaLink || '/shop'}
                  openInNewTab={popup.ctaNewTab}
                  onClick={dismissPopup}
                  className="flex-1 min-h-[44px] rounded-[10px] bg-[#9E1E5D] hover:bg-[#83194F] text-white text-xs font-bold flex items-center justify-center"
                >
                  {popup.ctaText || 'مشاهده محصولات'}
                </SmartLink>
                <button
                  type="button"
                  onClick={dismissPopup}
                  className="min-h-[44px] px-4 rounded-[10px] border border-[#E5DDE1] text-xs font-bold text-[#595452]"
                >
                  بعداً
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Conditional Campaign Popup Modal */}
      {condPresence.shouldRender && activeCondPopup && (
        <div
          className={`fixed inset-0 z-50 flex items-center justify-center p-4 ${
            condPresence.isExiting ? 'pointer-events-none' : ''
          }`}
        >
          <div
            className={`fixed inset-0 bg-black/55 backdrop-blur-[2px] ${
              condPresence.isExiting ? 'animate-fadeOut' : 'animate-fadeIn'
            }`}
            onClick={dismissConditionalPopup}
            aria-hidden="true"
          />
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="cond-popup-title"
            className={`relative z-10 w-full max-w-md bg-white rounded-[20px] border border-[#EAE2E6] shadow-2xl overflow-hidden text-right ${
              condPresence.isExiting ? 'animate-modalOut' : 'animate-modalIn'
            }`}
          >
            {activeCondPopup.imageUrl && (
              <div className="relative h-40 bg-[#FFF0F7] overflow-hidden">
                <img
                  src={activeCondPopup.imageUrl}
                  alt={activeCondPopup.title}
                  className="w-full h-full object-cover"
                />
                <button
                  type="button"
                  onClick={dismissConditionalPopup}
                  aria-label="بستن پاپ‌آپ پیشنهادی"
                  className="w-9 h-9 rounded-full bg-white/95 text-[#171517] hover:text-[#9E1E5D] flex items-center justify-center absolute top-3 left-3 shadow-sm"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            )}
            <div className="p-6 space-y-4">
              <div className="flex items-center justify-between gap-2">
                {activeCondPopup.subtitle ? (
                  <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-[8px] bg-[#FFF0F7] border border-[#F7B9D8] text-[#9E1E5D] text-[11px] font-bold">
                    <Sparkles className="w-3 h-3" aria-hidden="true" />
                    <span>{activeCondPopup.subtitle}</span>
                  </span>
                ) : (
                  <span />
                )}
                {!activeCondPopup.imageUrl && (
                  <button
                    type="button"
                    onClick={dismissConditionalPopup}
                    aria-label="بستن پاپ‌آپ"
                    className="w-8 h-8 rounded-lg border border-[#E5DDE1] text-[#171517] flex items-center justify-center"
                  >
                    <X className="w-4 h-4" />
                  </button>
                )}
              </div>

              <h2
                id="cond-popup-title"
                className="text-base sm:text-lg font-black text-[#171517]"
              >
                {activeCondPopup.title}
              </h2>
              {activeCondPopup.body && (
                <p className="text-xs text-[#595452] leading-[1.9]">{activeCondPopup.body}</p>
              )}

              {activeCondPopup.couponCode && (
                <button
                  type="button"
                  onClick={() => handleCopyCoupon(activeCondPopup.couponCode)}
                  className="w-full min-h-[42px] px-4 rounded-[10px] border border-dashed border-[#9E1E5D] bg-[#FFF0F7] text-[#9E1E5D] font-mono text-sm font-black flex items-center justify-between"
                >
                  <span>{activeCondPopup.couponCode}</span>
                  <span className="inline-flex items-center gap-1 font-sans text-xs font-bold">
                    <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>کپی کد</span>
                  </span>
                </button>
              )}

              <div className="flex items-center gap-2.5 pt-1">
                <SmartLink
                  to={activeCondPopup.ctaLink || '/shop'}
                  openInNewTab={activeCondPopup.ctaNewTab}
                  onClick={dismissConditionalPopup}
                  className="flex-1 min-h-[44px] rounded-[10px] bg-[#9E1E5D] hover:bg-[#83194F] text-white text-xs font-bold flex items-center justify-center"
                >
                  {activeCondPopup.ctaText || 'مشاهده پیشنهاد'}
                </SmartLink>
                <button
                  type="button"
                  onClick={dismissConditionalPopup}
                  className="min-h-[44px] px-4 rounded-[10px] border border-[#E5DDE1] text-xs font-bold text-[#595452]"
                >
                  بستن
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Floating Support / Contact Widget */}
      {showFloating && floatTarget && (
        <SmartLink
          to={floatTarget.href}
          openInNewTab={floatTarget.forceNewTab ?? floatingWidget?.openInNewTab}
          aria-label={floatingWidget?.label || 'پشتیبانی و مشاوره'}
          style={{ backgroundColor: floatingWidget?.accentColor || '#9E1E5D' }}
          className="fixed bottom-20 lg:bottom-6 left-4 sm:left-6 z-40 min-h-[44px] px-4 py-2.5 rounded-full text-white shadow-[0_10px_28px_rgba(23,21,23,0.18)] hover:scale-[1.03] active:scale-[0.98] transition-transform inline-flex items-center gap-2 text-xs font-extrabold"
        >
          {floatingWidget?.mode === 'phone' ? (
            <Phone className="w-4 h-4 flex-shrink-0" aria-hidden="true" />
          ) : floatingWidget?.mode === 'form' ? (
            <FileText className="w-4 h-4 flex-shrink-0" aria-hidden="true" />
          ) : (
            <MessageCircle className="w-4 h-4 flex-shrink-0" aria-hidden="true" />
          )}
          <span className="max-w-[160px] truncate">
            {floatingWidget?.label || 'مشاوره آنلاین'}
          </span>
        </SmartLink>
      )}
    </>
  );
};
