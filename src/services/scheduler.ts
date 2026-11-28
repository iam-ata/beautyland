import { CouponRule } from '@/types';

const TEHRAN_OFFSET_MS = 3.5 * 60 * 60 * 1000;

export interface SchedulableEntity {
  publishStatus?: 'published' | 'draft' | 'scheduled';
  status?: 'published' | 'draft' | 'scheduled';
  publishAt?: string;
  unpublishAt?: string;
}

export interface PublishBadgeInfo {
  state: 'published' | 'scheduled' | 'draft' | 'expired';
  label: string;
  tone: 'success' | 'info' | 'neutral' | 'warning';
}

const normalizeDigits = (raw: string): string =>
  raw
    .replace(/[۰-۹]/g, (d) => String(d.charCodeAt(0) - 1776))
    .replace(/[٠-٩]/g, (d) => String(d.charCodeAt(0) - 1632));

export const jalaliToGregorian = (
  jy: number,
  jm: number,
  jd: number
): [number, number, number] => {
  const gy0 = jy <= 979 ? 621 : 1600;
  const y = jy <= 979 ? jy : jy - 979;
  let days =
    365 * y +
    Math.floor(y / 33) * 8 +
    Math.floor(((y % 33) + 3) / 4) +
    78 +
    jd +
    (jm < 7 ? (jm - 1) * 31 : (jm - 7) * 30 + 186);
  let gy = gy0 + 400 * Math.floor(days / 146097);
  days %= 146097;
  if (days > 36524) {
    days -= 1;
    gy += 100 * Math.floor(days / 36524);
    days %= 36524;
    if (days >= 365) days += 1;
  }
  gy += 4 * Math.floor(days / 1461);
  days %= 1461;
  gy += Math.floor((days - 1) / 365);
  if (days > 365) days = (days - 1) % 365;
  let gd = days + 1;
  const isLeap = (gy % 4 === 0 && gy % 100 !== 0) || gy % 400 === 0;
  const monthDays = [0, 31, isLeap ? 29 : 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
  let gm = 1;
  while (gm <= 12 && gd > monthDays[gm]) {
    gd -= monthDays[gm];
    gm += 1;
  }
  return [gy, gm, gd];
};

const pad2 = (n: number) => String(n).padStart(2, '0');

export const parseTehranIso = (
  value?: string,
  options?: { dateOnlyEndOfDay?: boolean }
): number | null => {
  if (!value || !value.trim()) return null;
  const clean = normalizeDigits(value.trim());

  // Handle Jalali YYYY/MM/DD or YYYY-MM-DD (year 1300-1599)
  const jalaliMatch = clean.match(/^(1[3-5]\d{2})[/\-.](\d{1,2})[/\-.](\d{1,2})$/);
  if (jalaliMatch) {
    const jy = Number(jalaliMatch[1]);
    const jm = Number(jalaliMatch[2]);
    const jd = Number(jalaliMatch[3]);
    if (jm >= 1 && jm <= 12 && jd >= 1 && jd <= 31) {
      const [gy, gm, gd] = jalaliToGregorian(jy, jm, jd);
      const timeSuffix = options?.dateOnlyEndOfDay ? 'T23:59:59+03:30' : 'T00:00:00+03:30';
      const parsed = Date.parse(`${gy}-${pad2(gm)}-${pad2(gd)}${timeSuffix}`);
      return Number.isNaN(parsed) ? null : parsed;
    }
  }

  // Gregorian date-only YYYY-MM-DD
  if (/^\d{4}-\d{2}-\d{2}$/.test(clean)) {
    const timeSuffix = options?.dateOnlyEndOfDay ? 'T23:59:59+03:30' : 'T00:00:00+03:30';
    const parsed = Date.parse(`${clean}${timeSuffix}`);
    return Number.isNaN(parsed) ? null : parsed;
  }

  // Already has timezone info (Z or +/-HH:MM or +/-HHMM)
  if (/(?:Z|[+-]\d{2}:?\d{2})$/i.test(clean)) {
    const parsed = Date.parse(clean);
    return Number.isNaN(parsed) ? null : parsed;
  }

  // Naive datetime string without timezone -> interpret as Asia/Tehran (+03:30)
  const normalizedTime =
    /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(clean) ? `${clean}:00` : clean;
  const parsed = Date.parse(`${normalizedTime}+03:30`);
  return Number.isNaN(parsed) ? null : parsed;
};

export const toTehranInputString = (value?: string): string => {
  const ms = parseTehranIso(value);
  if (ms === null) return '';
  const shifted = new Date(ms + TEHRAN_OFFSET_MS);
  const y = shifted.getUTCFullYear();
  const m = pad2(shifted.getUTCMonth() + 1);
  const d = pad2(shifted.getUTCDate());
  const hh = pad2(shifted.getUTCHours());
  const mm = pad2(shifted.getUTCMinutes());
  return `${y}-${m}-${d}T${hh}:${mm}`;
};

export const fromTehranInputString = (localVal?: string): string | undefined => {
  if (!localVal || !localVal.trim()) return undefined;
  const ms = parseTehranIso(localVal);
  if (ms === null) return undefined;
  return `${toTehranInputString(localVal)}:00+03:30`;
};

export const isEntityPublished = (
  entity?: SchedulableEntity | null,
  nowMs = Date.now()
): boolean => {
  if (!entity) return false;
  const rawStatus = entity.publishStatus ?? entity.status;
  if (rawStatus === 'draft') return false;

  const unpubMs = parseTehranIso(entity.unpublishAt);
  if (unpubMs !== null && nowMs >= unpubMs) {
    return false;
  }

  if (rawStatus === 'scheduled') {
    const pubMs = parseTehranIso(entity.publishAt);
    if (pubMs === null && unpubMs === null) return false;
    if (pubMs !== null && nowMs < pubMs) return false;
  }

  return true;
};

export const getPublishBadgeState = (
  entity?: SchedulableEntity | null,
  nowMs = Date.now()
): PublishBadgeInfo => {
  const rawStatus = entity?.publishStatus ?? entity?.status;
  if (!entity || rawStatus === 'draft') {
    return { state: 'draft', label: 'پیش‌نویس', tone: 'neutral' };
  }

  const unpubMs = parseTehranIso(entity.unpublishAt);
  if (unpubMs !== null && nowMs >= unpubMs) {
    return { state: 'expired', label: 'منقضی‌شده', tone: 'warning' };
  }

  if (rawStatus === 'scheduled') {
    const pubMs = parseTehranIso(entity.publishAt);
    if (pubMs === null || nowMs < pubMs) {
      return { state: 'scheduled', label: 'زمان‌بندی‌شده', tone: 'info' };
    }
  }

  return { state: 'published', label: 'منتشرشده', tone: 'success' };
};

export const isCouponActiveAt = (
  coupon?: Pick<CouponRule, 'active' | 'expiresAt'> | null,
  nowMs = Date.now()
): boolean => {
  if (!coupon || !coupon.active) return false;
  const expMs = parseTehranIso(coupon.expiresAt, { dateOnlyEndOfDay: true });
  if (expMs !== null && nowMs > expMs) {
    return false;
  }
  return true;
};

export const formatTehranReadable = (value?: string): string => {
  const ms = parseTehranIso(value);
  if (ms === null) return '—';
  try {
    return new Intl.DateTimeFormat('fa-IR', {
      timeZone: 'Asia/Tehran',
      dateStyle: 'medium',
      timeStyle: 'short',
    }).format(new Date(ms));
  } catch {
    return toTehranInputString(value).replace('T', ' ');
  }
};
