import { ConditionalPopupRule, FloatingWidgetConfig } from '@/types';
import { parseTehranIso } from './scheduler';

const ONE_DAY_MS = 24 * 60 * 60 * 1000;

export interface PopupEvaluationContext {
  path: string;
  cartTotal: number;
  nowMs?: number;
  sessionDismissedIds?: Set<string> | string[];
  dayDismissedMap?: Record<string, number>;
}

export const matchesPageScope = (
  scope: ConditionalPopupRule['pageScope'],
  rawPath: string,
  pathPrefix?: string
): boolean => {
  const cleanPath = (rawPath || '/').split('?')[0] || '/';
  if (cleanPath.startsWith('/admin')) return false;

  switch (scope) {
    case 'all':
      return true;
    case 'home':
      return cleanPath === '/';
    case 'shop':
      return cleanPath === '/shop' || cleanPath.startsWith('/shop/');
    case 'product':
      return cleanPath.startsWith('/product/');
    case 'cart':
      return cleanPath === '/cart' || cleanPath === '/checkout';
    case 'custom_prefix': {
      const pref = pathPrefix?.trim();
      return Boolean(pref && cleanPath.startsWith(pref));
    }
    default:
      return false;
  }
};

export const matchesFloatingWidgetScope = (
  scope: FloatingWidgetConfig['pageScope'],
  rawPath: string
): boolean => {
  const cleanPath = (rawPath || '/').split('?')[0] || '/';
  if (cleanPath.startsWith('/admin')) return false;
  if (scope === 'all') return true;
  if (scope === 'home') return cleanPath === '/';
  if (scope === 'shop') return cleanPath === '/shop' || cleanPath.startsWith('/shop/');
  if (scope === 'product') return cleanPath.startsWith('/product/');
  return false;
};

export const isPopupSuppressedByFrequency = (
  rule: Pick<ConditionalPopupRule, 'id' | 'frequency'>,
  ctx: Pick<PopupEvaluationContext, 'sessionDismissedIds' | 'dayDismissedMap' | 'nowMs'>
): boolean => {
  if (rule.frequency === 'always') return false;

  if (rule.frequency === 'once_session') {
    const sess = ctx.sessionDismissedIds;
    if (!sess) return false;
    return sess instanceof Set ? sess.has(rule.id) : sess.includes(rule.id);
  }

  if (rule.frequency === 'once_day') {
    const lastTs = ctx.dayDismissedMap?.[rule.id];
    if (!lastTs) return false;
    const nowMs = ctx.nowMs ?? Date.now();
    return nowMs - lastTs < ONE_DAY_MS;
  }

  return false;
};

export const doesPopupMatchContext = (
  rule: ConditionalPopupRule,
  ctx: PopupEvaluationContext
): boolean => {
  if (!rule.enabled) return false;
  if ((ctx.path || '').startsWith('/admin')) return false;

  const nowMs = ctx.nowMs ?? Date.now();
  const pubMs = parseTehranIso(rule.publishAt);
  if (pubMs !== null && nowMs < pubMs) return false;
  const unpubMs = parseTehranIso(rule.unpublishAt);
  if (unpubMs !== null && nowMs >= unpubMs) return false;

  if (!matchesPageScope(rule.pageScope, ctx.path, rule.pathPrefix)) {
    return false;
  }

  if ((rule.minCartTotal || 0) > 0 && ctx.cartTotal < (rule.minCartTotal || 0)) {
    return false;
  }

  if (isPopupSuppressedByFrequency(rule, ctx)) {
    return false;
  }

  return true;
};
