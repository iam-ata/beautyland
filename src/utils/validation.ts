const PERSIAN_DIGITS = ['۰', '۱', '۲', '۳', '۴', '۵', '۶', '۷', '۸', '۹'];
const ARABIC_DIGITS = ['٠', '١', '٢', '٣', '٤', '٥', '٦', '٧', '٨', '٩'];

export function toLatinDigits(value: string): string {
  return value.replace(/[۰-۹٠-٩]/g, (ch) => {
    const pIdx = PERSIAN_DIGITS.indexOf(ch);
    if (pIdx >= 0) return String(pIdx);
    const aIdx = ARABIC_DIGITS.indexOf(ch);
    return aIdx >= 0 ? String(aIdx) : ch;
  });
}

export function normalizeMobile(raw: string): string {
  let digits = toLatinDigits(raw).replace(/[\s\-().]+/g, '');
  if (digits.startsWith('+98')) {
    digits = '0' + digits.slice(3);
  } else if (digits.startsWith('0098')) {
    digits = '0' + digits.slice(4);
  } else if (digits.startsWith('98') && digits.length === 12) {
    digits = '0' + digits.slice(2);
  } else if (digits.startsWith('9') && digits.length === 10) {
    digits = '0' + digits;
  }
  return digits.replace(/\D/g, '').slice(0, 11);
}

export function isValidIranianMobile(raw: string): boolean {
  return /^09\d{9}$/.test(normalizeMobile(raw));
}

export function normalizePostalCode(raw: string): string {
  return toLatinDigits(raw).replace(/\D/g, '').slice(0, 10);
}

export function isValidIranianPostalCode(raw: string): boolean {
  const normalized = normalizePostalCode(raw);
  if (!/^\d{10}$/.test(normalized)) return false;
  if (/^(\d)\1{9}$/.test(normalized)) return false;
  if (normalized === '0000000000' || normalized === '1234567890') return false;
  return true;
}

export function isValidEmail(raw: string): boolean {
  const trimmed = raw.trim();
  if (!trimmed) return true;
  return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(trimmed);
}

export function isValidUrlOrPath(raw: string): boolean {
  const trimmed = raw.trim();
  if (!trimmed) return true;
  if (trimmed.startsWith('/')) return !trimmed.startsWith('//');
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

export interface CheckoutValidationInput {
  fullName: string;
  mobile: string;
  email?: string;
  province: string;
  city: string;
  address: string;
  postalCode: string;
  shipToDifferent?: boolean;
  receiverName?: string;
  receiverMobile?: string;
  receiverCity?: string;
  receiverAddress?: string;
  receiverPostalCode?: string;
}

export function validateCheckoutFields(input: CheckoutValidationInput): Record<string, string> {
  const errors: Record<string, string> = {};

  if (input.fullName.trim().length < 2) {
    errors.fullName = 'نام و نام خانوادگی معتبر (حداقل ۲ کاراکتر) وارد کنید.';
  }
  if (!isValidIranianMobile(input.mobile)) {
    errors.mobile = 'شماره موبایل باید ۱۱ رقم و با ۰۹ شروع شود.';
  }
  if (input.email && !isValidEmail(input.email)) {
    errors.email = 'فرمت ایمیل وارد شده صحیح نیست.';
  }

  if (input.shipToDifferent) {
    if ((input.receiverName || '').trim().length < 2) {
      errors.receiverName = 'نام گیرنده معتبر وارد کنید.';
    }
    if (!isValidIranianMobile(input.receiverMobile || '')) {
      errors.receiverMobile = 'شماره موبایل گیرنده باید ۱۱ رقم و با ۰۹ شروع شود.';
    }
    if ((input.receiverCity || '').trim().length < 2) {
      errors.receiverCity = 'شهر مقصد را وارد کنید.';
    }
    if ((input.receiverAddress || '').trim().length < 10) {
      errors.receiverAddress = 'آدرس دقیق گیرنده باید حداقل ۱۰ کاراکتر باشد.';
    }
    if (!isValidIranianPostalCode(input.receiverPostalCode || '')) {
      errors.receiverPostalCode = 'کد پستی باید ۱۰ رقم واقعی (غیرتکراری و غیرفرضی) باشد.';
    }
  } else {
    if (input.province.trim().length < 2) {
      errors.province = 'استان را انتخاب یا وارد کنید.';
    }
    if (input.city.trim().length < 2) {
      errors.city = 'نام شهر باید حداقل ۲ کاراکتر باشد.';
    }
    if (input.address.trim().length < 10) {
      errors.address = 'آدرس کامل پستی باید حداقل ۱۰ کاراکتر و شامل پلاک یا واحد باشد.';
    }
    if (!isValidIranianPostalCode(input.postalCode)) {
      errors.postalCode = 'کد پستی باید ۱۰ رقم معتبر (غیرتکراری و غیرفرضی) باشد.';
    }
  }

  return errors;
}

export interface AddressValidationInput {
  label: string;
  fullName: string;
  mobile: string;
  province: string;
  city: string;
  address: string;
  postalCode: string;
}

export function validateAddressFields(input: AddressValidationInput): Record<string, string> {
  const errors: Record<string, string> = {};
  if (!input.label.trim()) errors.label = 'عنوان آدرس را وارد کنید.';
  if (input.fullName.trim().length < 2) errors.fullName = 'نام تحویل‌گیرنده معتبر وارد کنید.';
  if (!isValidIranianMobile(input.mobile)) errors.mobile = 'شماره موبایل باید ۱۱ رقم و با ۰۹ شروع شود.';
  if (input.province.trim().length < 2) errors.province = 'استان معتبر وارد کنید.';
  if (input.city.trim().length < 2) errors.city = 'شهر معتبر وارد کنید.';
  if (input.address.trim().length < 10) errors.address = 'آدرس کامل باید حداقل ۱۰ کاراکتر باشد.';
  if (!isValidIranianPostalCode(input.postalCode)) errors.postalCode = 'کد پستی باید ۱۰ رقم معتبر باشد.';
  return errors;
}

export function validateProductFields(input: {
  title?: string;
  slug?: string;
  brand?: string;
  originalPrice?: number;
  salePrice?: number;
  stockCount?: number;
}): Record<string, string> {
  const errors: Record<string, string> = {};
  if ((input.title || '').trim().length < 2) errors.title = 'عنوان محصول الزامی است.';
  if (input.slug && !/^[a-z0-9-]+$/.test(input.slug.trim())) {
    errors.slug = 'اسلاگ فقط باید شامل حروف کوچک انگلیسی، عدد و خط تیره باشد.';
  }
  if ((input.brand || '').trim().length < 1) errors.brand = 'نام برند الزامی است.';
  if (Number(input.originalPrice ?? 0) < 0) errors.originalPrice = 'قیمت اصلی نمی‌تواند منفی باشد.';
  if (Number(input.salePrice ?? 0) <= 0) errors.salePrice = 'قیمت فروش باید بزرگ‌تر از صفر باشد.';
  if (Number(input.stockCount ?? 0) < 0) errors.stockCount = 'موجودی نمی‌تواند منفی باشد.';
  return errors;
}
