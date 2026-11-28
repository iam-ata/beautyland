import { AdminOrder, Product, Shade, VolumeOption } from '@/types';

const PERSIAN_DIGITS = '۰۱۲۳۴۵۶۷۸۹';
const ARABIC_DIGITS = '٠١٢٣٤٥٦٧٨٩';

export const toAsciiDigits = (input: string): string =>
  input
    .split('')
    .map((ch) => {
      const pIdx = PERSIAN_DIGITS.indexOf(ch);
      if (pIdx >= 0) return String(pIdx);
      const aIdx = ARABIC_DIGITS.indexOf(ch);
      if (aIdx >= 0) return String(aIdx);
      return ch;
    })
    .join('');

export const normalizeMobileNumber = (raw?: string): string =>
  toAsciiDigits(raw || '').replace(/\D/g, '');

export const normalizeOrderCode = (raw?: string): string =>
  toAsciiDigits(raw || '')
    .trim()
    .replace(/^ord-/i, '')
    .toUpperCase();

export const findOrderByTrackingLookup = <
  T extends Pick<AdminOrder, 'id' | 'orderNumber' | 'mobile'>
>(
  orders: T[],
  orderNumber: string,
  mobile: string
): T | undefined => {
  const cleanCode = normalizeOrderCode(orderNumber);
  const cleanMobile = normalizeMobileNumber(mobile);
  if (!cleanCode || cleanMobile.length < 9) return undefined;

  return orders.find(
    (ord) =>
      normalizeOrderCode(ord.orderNumber || ord.id) === cleanCode &&
      normalizeMobileNumber(ord.mobile) === cleanMobile
  );
};

export const scopeOrdersForUser = <T extends Pick<AdminOrder, 'mobile'>>(
  orders: T[],
  userMobile?: string
): T[] => {
  const cleanMobile = normalizeMobileNumber(userMobile);
  if (cleanMobile.length < 9) return [];
  return orders.filter((ord) => normalizeMobileNumber(ord.mobile) === cleanMobile);
};

export const getEffectiveStockCount = (
  product: Pick<Product, 'stockCount' | 'inStock'>,
  selectedShade?: Pick<Shade, 'stock'>,
  selectedVolume?: Pick<VolumeOption, 'stock'>
): number => {
  if (!product.inStock) return 0;
  if (selectedShade) return Math.max(0, Number(selectedShade.stock) || 0);
  if (selectedVolume) return Math.max(0, Number(selectedVolume.stock) || 0);
  return Math.max(0, Number(product.stockCount) || 0);
};

export const capCartQuantity = (
  requestedQty: number,
  effectiveStock: number
): { allowedQty: number; clamped: boolean; outOfStock: boolean } => {
  const safeStock = Math.max(0, Math.floor(effectiveStock));
  if (safeStock <= 0) {
    return { allowedQty: 0, clamped: true, outOfStock: true };
  }
  const normalizedReq = Math.max(1, Math.floor(requestedQty));
  if (normalizedReq > safeStock) {
    return { allowedQty: safeStock, clamped: true, outOfStock: false };
  }
  return { allowedQty: normalizedReq, clamped: false, outOfStock: false };
};
