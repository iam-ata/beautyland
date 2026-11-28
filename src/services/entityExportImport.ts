import {
  AdminOrder,
  BlogPost,
  BrandItem,
  Category,
  CouponRule,
  Product,
} from '@/types';
import { getNowShamsiLabel, getTodayIso } from '@/utils/formatters';
import { normalizeMobileNumber } from '@/utils/storefrontHelpers';
import { parseCsvObjects, serializeCsvRows } from './csvCodec';

export type EntityExportKind =
  | 'products'
  | 'categories'
  | 'posts'
  | 'brands'
  | 'coupons'
  | 'orders'
  | 'customers'
  | 'form_submissions';

export type ImportConflictMode =
  | 'update_matching'
  | 'skip_duplicates'
  | 'insert_new';

export interface CustomerExportRow {
  id: string;
  name: string;
  mobile: string;
  email: string;
  skinType?: string;
  tags?: string[];
  note?: string;
  status?: 'active' | 'suspended';
  ordersCount?: number;
  totalSpent?: number;
}

export interface ImportRowError {
  rowIndex: number;
  message: string;
}

export interface ParsedImportRow {
  rowIndex: number;
  matchKey: string;
  existsInStore: boolean;
  rawRecord: Record<string, unknown>;
}

export interface ImportPreviewResult {
  kind: EntityExportKind;
  headers: string[];
  validRows: ParsedImportRow[];
  errors: ImportRowError[];
  matchedCount: number;
  newCount: number;
}

export const ENTITY_LABELS: Record<EntityExportKind, string> = {
  products: 'محصولات کاتالوگ',
  categories: 'دسته‌بندی‌ها',
  posts: 'مقالات وبلاگ',
  brands: 'برندها',
  coupons: 'کدهای تخفیف',
  orders: 'سفارش‌ها',
  customers: 'مشتریان (CRM)',
  form_submissions: 'پاسخ فرم‌ها',
};

const ENTITY_HEADERS: Record<EntityExportKind, string[]> = {
  products: [
    'id',
    'slug',
    'title',
    'titleEn',
    'brand',
    'brandEn',
    'categorySlug',
    'subCategorySlug',
    'originalPrice',
    'salePrice',
    'discountPercent',
    'stockCount',
    'inStock',
    'isFeatured',
    'isFlashDeal',
    'cogs',
    'expiryLabel',
    'thumbnail',
    'images',
    'shades',
    'volumes',
    'shortDescription',
    'description',
    'metaTitle',
    'metaDescription',
    'focusKeyword',
    'publishStatus',
  ],
  categories: [
    'id',
    'slug',
    'title',
    'titleEn',
    'productCount',
    'showInHomeCarousel',
    'color',
    'badgeText',
    'image',
    'iconImg',
    'shortDesc',
    'metaTitle',
    'metaDescription',
  ],
  posts: [
    'id',
    'slug',
    'title',
    'category',
    'author',
    'date',
    'readTime',
    'image',
    'excerpt',
    'tags',
    'content',
    'bodyHtml',
    'metaTitle',
    'metaDescription',
    'focusKeyword',
    'publishStatus',
  ],
  brands: ['id', 'slug', 'name', 'nameEn', 'country', 'logo', 'count', 'isLuxury', 'bio'],
  coupons: [
    'id',
    'code',
    'type',
    'value',
    'minOrderAmount',
    'maxUses',
    'usedCount',
    'active',
    'expiresAt',
    'description',
  ],
  orders: [
    'id',
    'orderNumber',
    'customerName',
    'mobile',
    'province',
    'city',
    'address',
    'postalCode',
    'subtotal',
    'discount',
    'shippingCost',
    'total',
    'status',
    'paymentMethod',
    'shippingMethod',
    'trackingCode',
    'createdAt',
    'source',
  ],
  customers: [
    'id',
    'name',
    'mobile',
    'email',
    'skinType',
    'tags',
    'note',
    'status',
    'ordersCount',
    'totalSpent',
  ],
  form_submissions: ['id', 'formSlug', 'formTitle', 'status', 'adminNote', 'createdAt', 'data'],
};

const toBool = (val: unknown, fallback: boolean): boolean => {
  if (typeof val === 'boolean') return val;
  if (val === undefined || val === null || String(val).trim() === '') return fallback;
  const s = String(val).trim().toLowerCase();
  if (['true', '1', 'yes', 'بله', 'فعال'].includes(s)) return true;
  if (['false', '0', 'no', 'خیر', 'غیرفعال'].includes(s)) return false;
  return fallback;
};

const toNum = (val: unknown, fallback: number): number => {
  if (typeof val === 'number' && Number.isFinite(val)) return val;
  if (val === undefined || val === null || String(val).trim() === '') return fallback;
  const parsed = Number(String(val).replace(/,/g, '').trim());
  return Number.isFinite(parsed) ? parsed : fallback;
};

const hasOwnNonEmpty = (rec: Record<string, unknown>, key: string): boolean => {
  if (!(key in rec)) return false;
  const v = rec[key];
  if (v === undefined || v === null) return false;
  if (typeof v === 'string' && v.trim() === '') return false;
  return true;
};

const parseJsonOrArray = <T>(
  raw: unknown,
  splitCommaString = false
): T[] | undefined => {
  if (Array.isArray(raw)) return raw as T[];
  if (typeof raw !== 'string') return undefined;
  const trimmed = raw.trim();
  if (!trimmed) return undefined;
  if (trimmed.startsWith('[')) {
    try {
      const parsed = JSON.parse(trimmed);
      return Array.isArray(parsed) ? (parsed as T[]) : undefined;
    } catch {
      return undefined;
    }
  }
  if (splitCommaString) {
    return trimmed
      .split(/[،,]/)
      .map((s) => s.trim())
      .filter(Boolean) as unknown as T[];
  }
  return undefined;
};

const norm = (val: unknown): string => String(val ?? '').trim().toLowerCase();

const findMatch = (
  kind: EntityExportKind,
  raw: Record<string, unknown>,
  existing: Record<string, unknown>[]
): { matchKey: string; matchedIndex: number } => {
  const rawId = norm(raw.id);
  const rawSlug = norm(raw.slug);

  if (kind === 'brands') {
    const rawName = norm(raw.name);
    const rawNameEn = norm(raw.nameEn);
    const matchedIndex = existing.findIndex((ex) => {
      if (rawId && norm(ex.id) === rawId) return true;
      if (rawSlug && norm(ex.slug) === rawSlug) return true;
      if (rawName && norm(ex.name) === rawName) return true;
      if (rawNameEn && norm(ex.nameEn) === rawNameEn) return true;
      return false;
    });
    return {
      matchKey: rawSlug || rawNameEn || rawName || rawId || '',
      matchedIndex,
    };
  }

  if (kind === 'coupons') {
    const rawCode = String(raw.code || '').trim().toUpperCase();
    const matchedIndex = existing.findIndex(
      (ex) =>
        (rawId && norm(ex.id) === rawId) ||
        (rawCode && String(ex.code || '').trim().toUpperCase() === rawCode)
    );
    return { matchKey: rawCode || rawId, matchedIndex };
  }

  if (kind === 'orders') {
    const rawOrd = norm(raw.orderNumber);
    const matchedIndex = existing.findIndex(
      (ex) =>
        (rawId && norm(ex.id) === rawId) ||
        (rawOrd && norm(ex.orderNumber) === rawOrd)
    );
    return { matchKey: rawOrd || rawId, matchedIndex };
  }

  if (kind === 'customers') {
    const rawMobile =
      normalizeMobileNumber(String(raw.mobile || '')) ||
      String(raw.mobile || '').replace(/\D/g, '');
    const matchedIndex = existing.findIndex((ex) => {
      const exMobile =
        normalizeMobileNumber(String(ex.mobile || '')) ||
        String(ex.mobile || '').replace(/\D/g, '');
      return (rawMobile && exMobile === rawMobile) || (rawId && norm(ex.id) === rawId);
    });
    return { matchKey: rawMobile || rawId, matchedIndex };
  }

  const matchedIndex = existing.findIndex(
    (ex) =>
      (rawSlug && norm(ex.slug) === rawSlug) || (rawId && norm(ex.id) === rawId)
  );
  return { matchKey: rawSlug || rawId, matchedIndex };
};

export const exportEntityDataset = (
  kind: EntityExportKind,
  format: 'csv' | 'json',
  records: unknown[]
): string => {
  if (format === 'json') {
    return JSON.stringify(records, null, 2);
  }
  const headers = ENTITY_HEADERS[kind];
  const rows = (records as Record<string, unknown>[]).map((rec) =>
    headers.map((h) => rec?.[h] ?? '')
  );
  return serializeCsvRows(headers, rows);
};

export const getEntitySampleTemplate = (kind: EntityExportKind): string => {
  const headers = ENTITY_HEADERS[kind];
  const sampleMap: Record<EntityExportKind, Record<string, unknown>> = {
    products: {
      id: '',
      slug: 'sample-niacinamide-serum',
      title: 'سرم نمونه نیاسینامید ۱۰٪',
      titleEn: 'Sample Niacinamide 10% Serum',
      brand: 'اوردینری',
      brandEn: 'The Ordinary',
      categorySlug: 'skincare',
      subCategorySlug: 'serum',
      originalPrice: 950000,
      salePrice: 790000,
      discountPercent: 17,
      stockCount: 25,
      inStock: true,
      isFeatured: true,
      isFlashDeal: false,
      cogs: 490000,
      expiryLabel: '۱۴۰۷/۰۲',
      thumbnail: '/dow-assets/product-hero.webp',
      shortDescription: 'تنظیم چربی و کاهش منافذ باز',
      description: 'توضیح کامل سرم نیاسینامید...',
      publishStatus: 'published',
    },
    categories: {
      slug: 'sample-category',
      title: 'مراقبت تخصصی ناخن',
      titleEn: 'Nail Care',
      productCount: 0,
      showInHomeCarousel: true,
      color: '#9E1E5D',
    },
    posts: {
      slug: 'sample-routine-article',
      title: 'راهنمای کامل انتخاب سرم آبرسان',
      category: 'مراقبت پوست',
      author: 'تحریریه بیوتی لند',
      date: '۲۲ آبان ۱۴۰۵',
      readTime: '۴ دقیقه',
      excerpt: 'چکیده کوتاه مقاله...',
      tags: 'سرم, آبرسان, پوست خشک',
      content: '["پاراگراف اول مقاله..."]',
      publishStatus: 'published',
    },
    brands: {
      slug: 'sample-brand',
      name: 'لاروش پوزای',
      nameEn: 'La Roche-Posay',
      country: 'فرانسه',
      logo: '/dow-assets/brand-1.png',
      count: 14,
      isLuxury: false,
    },
    coupons: {
      code: 'BEAUTY20',
      type: 'percent',
      value: 20,
      minOrderAmount: 1000000,
      maxUses: 100,
      usedCount: 0,
      active: true,
      expiresAt: '۱۴۰۵/۱۲/۲۹',
      description: 'تخفیف نمونه جشنواره',
    },
    orders: {
      orderNumber: '889901',
      customerName: 'مریم رضایی',
      mobile: '09123456789',
      province: 'تهران',
      city: 'تهران',
      address: 'خیابان ولیعصر، پلاک ۱۲',
      postalCode: '1234567890',
      subtotal: 1200000,
      discount: 100000,
      shippingCost: 0,
      total: 1100000,
      status: 'delivered',
      paymentMethod: 'online',
      shippingMethod: 'pishtaz',
    },
    customers: {
      name: 'سارا احمدی',
      mobile: '09121112233',
      email: 'sara@example.com',
      skinType: 'مختلط',
      tags: 'VIP, مراقبت پوست',
      note: 'ترجیح برند فرانسوی',
      status: 'active',
    },
    form_submissions: {
      formSlug: 'contact',
      formTitle: 'تماس با ما',
      status: 'unread',
    },
  };
  const sample = sampleMap[kind];
  return serializeCsvRows(
    headers,
    [headers.map((h) => sample[h] ?? '')]
  );
};

export const previewEntityImport = (
  kind: EntityExportKind,
  format: 'csv' | 'json',
  raw: string,
  options: {
    conflictMode: ImportConflictMode;
    existingRecords: unknown[];
  }
): ImportPreviewResult => {
  const existing = (options.existingRecords || []) as Record<string, unknown>[];
  let headers: string[] = [];
  let records: Record<string, unknown>[] = [];
  const errors: ImportRowError[] = [];

  if (format === 'json') {
    try {
      const parsed = JSON.parse(raw);
      if (!Array.isArray(parsed)) {
        return {
          kind,
          headers: [],
          validRows: [],
          errors: [{ rowIndex: 1, message: 'فایل JSON باید یک آرایه از رکوردها باشد.' }],
          matchedCount: 0,
          newCount: 0,
        };
      }
      records = parsed.filter((r) => r && typeof r === 'object') as Record<string, unknown>[];
      headers = records[0] ? Object.keys(records[0]) : [];
    } catch {
      return {
        kind,
        headers: [],
        validRows: [],
        errors: [{ rowIndex: 1, message: 'خطا در تجزیه فایل JSON (فرمت نامعتبر است).' }],
        matchedCount: 0,
        newCount: 0,
      };
    }
  } else {
    const parsed = parseCsvObjects(raw);
    headers = parsed.headers;
    records = parsed.records;
  }

  const validRows: ParsedImportRow[] = [];
  let matchedCount = 0;
  let newCount = 0;

  records.forEach((rawRec, idx) => {
    const rowIndex = idx + 1;
    const { matchKey, matchedIndex } = findMatch(kind, rawRec, existing);
    const existsInStore = matchedIndex >= 0;

    if (kind === 'products' && !existsInStore && !hasOwnNonEmpty(rawRec, 'title')) {
      errors.push({ rowIndex, message: 'برای افزودن محصول جدید، ستون عنوان (title) الزامی است.' });
      return;
    }
    if (kind === 'categories' && !existsInStore && !hasOwnNonEmpty(rawRec, 'title')) {
      errors.push({ rowIndex, message: 'برای دسته جدید، عنوان (title) الزامی است.' });
      return;
    }
    if (kind === 'posts' && !existsInStore && !hasOwnNonEmpty(rawRec, 'title')) {
      errors.push({ rowIndex, message: 'برای مقاله جدید، عنوان (title) الزامی است.' });
      return;
    }
    if (kind === 'brands' && !existsInStore && !hasOwnNonEmpty(rawRec, 'name')) {
      errors.push({ rowIndex, message: 'برای برند جدید، نام برند (name) الزامی است.' });
      return;
    }
    if (kind === 'coupons' && !existsInStore && !hasOwnNonEmpty(rawRec, 'code')) {
      errors.push({ rowIndex, message: 'کد تخفیف (code) نمی‌تواند خالی باشد.' });
      return;
    }
    if (
      kind === 'orders' &&
      !existsInStore &&
      !hasOwnNonEmpty(rawRec, 'customerName') &&
      !hasOwnNonEmpty(rawRec, 'mobile')
    ) {
      errors.push({ rowIndex, message: 'برای سفارش جدید نام خریدار یا موبایل الزامی است.' });
      return;
    }
    if (kind === 'customers' && !hasOwnNonEmpty(rawRec, 'mobile')) {
      errors.push({ rowIndex, message: 'شماره موبایل مشتری (mobile) الزامی است.' });
      return;
    }

    if (existsInStore && options.conflictMode !== 'insert_new') {
      matchedCount += 1;
    } else {
      newCount += 1;
    }

    validRows.push({
      rowIndex,
      matchKey,
      existsInStore,
      rawRecord: rawRec,
    });
  });

  return { kind, headers, validRows, errors, matchedCount, newCount };
};

export const applyEntityImport = <T>(
  kind: EntityExportKind,
  existingRecords: T[],
  preview: ImportPreviewResult,
  conflictMode: ImportConflictMode
): T[] => {
  const nextList = [...existingRecords] as Record<string, unknown>[];

  for (const row of preview.validRows) {
    const raw = row.rawRecord;
    const { matchedIndex } = findMatch(kind, raw, nextList);

    if (matchedIndex >= 0 && conflictMode === 'skip_duplicates') {
      continue;
    }

    if (matchedIndex >= 0 && conflictMode === 'update_matching') {
      nextList[matchedIndex] = mergeExistingEntity(kind, nextList[matchedIndex], raw);
    } else {
      const created = buildNewEntity(kind, raw, nextList.length);
      nextList.unshift(created);
    }
  }

  return nextList as unknown as T[];
};

const mergeExistingEntity = (
  kind: EntityExportKind,
  prev: Record<string, unknown>,
  raw: Record<string, unknown>
): Record<string, unknown> => {
  if (kind === 'products') {
    const p = prev as unknown as Product;
    const salePrice = hasOwnNonEmpty(raw, 'salePrice') ? toNum(raw.salePrice, p.salePrice) : p.salePrice;
    const originalPrice = hasOwnNonEmpty(raw, 'originalPrice')
      ? toNum(raw.originalPrice, p.originalPrice)
      : p.originalPrice;
    const stockCount = hasOwnNonEmpty(raw, 'stockCount')
      ? Math.max(0, toNum(raw.stockCount, p.stockCount))
      : p.stockCount;
    const inStock = hasOwnNonEmpty(raw, 'inStock') ? toBool(raw.inStock, p.inStock) : stockCount > 0;

    return {
      ...p,
      title: hasOwnNonEmpty(raw, 'title') ? String(raw.title) : p.title,
      titleEn: hasOwnNonEmpty(raw, 'titleEn') ? String(raw.titleEn) : p.titleEn,
      brand: hasOwnNonEmpty(raw, 'brand') ? String(raw.brand) : p.brand,
      brandEn: hasOwnNonEmpty(raw, 'brandEn') ? String(raw.brandEn) : p.brandEn,
      categorySlug: hasOwnNonEmpty(raw, 'categorySlug') ? String(raw.categorySlug) : p.categorySlug,
      subCategorySlug: hasOwnNonEmpty(raw, 'subCategorySlug')
        ? String(raw.subCategorySlug)
        : p.subCategorySlug,
      originalPrice,
      salePrice,
      discountPercent: hasOwnNonEmpty(raw, 'discountPercent')
        ? toNum(raw.discountPercent, p.discountPercent || 0)
        : originalPrice > salePrice
        ? Math.round(((originalPrice - salePrice) / originalPrice) * 100)
        : p.discountPercent,
      stockCount,
      inStock,
      isFeatured: hasOwnNonEmpty(raw, 'isFeatured') ? toBool(raw.isFeatured, Boolean(p.isFeatured)) : p.isFeatured,
      isFlashDeal: hasOwnNonEmpty(raw, 'isFlashDeal') ? toBool(raw.isFlashDeal, Boolean(p.isFlashDeal)) : p.isFlashDeal,
      cogs: hasOwnNonEmpty(raw, 'cogs') ? toNum(raw.cogs, p.cogs || 0) : p.cogs,
      expiryLabel: hasOwnNonEmpty(raw, 'expiryLabel') ? String(raw.expiryLabel) : p.expiryLabel,
      thumbnail: hasOwnNonEmpty(raw, 'thumbnail') ? String(raw.thumbnail) : p.thumbnail,
      shortDescription: hasOwnNonEmpty(raw, 'shortDescription')
        ? String(raw.shortDescription)
        : p.shortDescription,
      description: hasOwnNonEmpty(raw, 'description') ? String(raw.description) : p.description,
      metaTitle: hasOwnNonEmpty(raw, 'metaTitle') ? String(raw.metaTitle) : p.metaTitle,
      metaDescription: hasOwnNonEmpty(raw, 'metaDescription') ? String(raw.metaDescription) : p.metaDescription,
      focusKeyword: hasOwnNonEmpty(raw, 'focusKeyword') ? String(raw.focusKeyword) : p.focusKeyword,
      publishStatus: hasOwnNonEmpty(raw, 'publishStatus')
        ? (String(raw.publishStatus) as Product['publishStatus'])
        : p.publishStatus,
      // Explicitly preserve nested arrays whenever omitted or empty!
      images: hasOwnNonEmpty(raw, 'images')
        ? parseJsonOrArray<string>(raw.images) || p.images
        : p.images,
      shades: hasOwnNonEmpty(raw, 'shades')
        ? parseJsonOrArray(raw.shades) || p.shades
        : p.shades,
      volumes: hasOwnNonEmpty(raw, 'volumes')
        ? parseJsonOrArray(raw.volumes) || p.volumes
        : p.volumes,
    };
  }

  if (kind === 'brands') {
    const b = prev as unknown as BrandItem;
    return {
      ...b,
      id: b.id || (hasOwnNonEmpty(raw, 'id') ? String(raw.id) : `brd-${Date.now()}`),
      slug: b.slug || (hasOwnNonEmpty(raw, 'slug') ? String(raw.slug) : String(b.nameEn || b.name).toLowerCase().replace(/\s+/g, '-')),
      name: hasOwnNonEmpty(raw, 'name') ? String(raw.name) : b.name,
      nameEn: hasOwnNonEmpty(raw, 'nameEn') ? String(raw.nameEn) : b.nameEn,
      country: hasOwnNonEmpty(raw, 'country') ? String(raw.country) : b.country,
      logo: hasOwnNonEmpty(raw, 'logo') ? String(raw.logo) : b.logo,
      count: hasOwnNonEmpty(raw, 'count') ? toNum(raw.count, b.count) : b.count,
      isLuxury: hasOwnNonEmpty(raw, 'isLuxury') ? toBool(raw.isLuxury, Boolean(b.isLuxury)) : b.isLuxury,
      bio: hasOwnNonEmpty(raw, 'bio') ? String(raw.bio) : b.bio,
    };
  }

  if (kind === 'categories') {
    const c = prev as unknown as Category;
    return {
      ...c,
      title: hasOwnNonEmpty(raw, 'title') ? String(raw.title) : c.title,
      titleEn: hasOwnNonEmpty(raw, 'titleEn') ? String(raw.titleEn) : c.titleEn,
      productCount: hasOwnNonEmpty(raw, 'productCount') ? toNum(raw.productCount, c.productCount) : c.productCount,
      showInHomeCarousel: hasOwnNonEmpty(raw, 'showInHomeCarousel')
        ? toBool(raw.showInHomeCarousel, Boolean(c.showInHomeCarousel))
        : c.showInHomeCarousel,
      color: hasOwnNonEmpty(raw, 'color') ? String(raw.color) : c.color,
      badgeText: hasOwnNonEmpty(raw, 'badgeText') ? String(raw.badgeText) : c.badgeText,
      image: hasOwnNonEmpty(raw, 'image') ? String(raw.image) : c.image,
      iconImg: hasOwnNonEmpty(raw, 'iconImg') ? String(raw.iconImg) : c.iconImg,
      shortDesc: hasOwnNonEmpty(raw, 'shortDesc') ? String(raw.shortDesc) : c.shortDesc,
      metaTitle: hasOwnNonEmpty(raw, 'metaTitle') ? String(raw.metaTitle) : c.metaTitle,
      metaDescription: hasOwnNonEmpty(raw, 'metaDescription') ? String(raw.metaDescription) : c.metaDescription,
    };
  }

  if (kind === 'posts') {
    const bp = prev as unknown as BlogPost;
    return {
      ...bp,
      title: hasOwnNonEmpty(raw, 'title') ? String(raw.title) : bp.title,
      category: hasOwnNonEmpty(raw, 'category') ? String(raw.category) : bp.category,
      author: hasOwnNonEmpty(raw, 'author') ? String(raw.author) : bp.author,
      date: hasOwnNonEmpty(raw, 'date') ? String(raw.date) : bp.date,
      readTime: hasOwnNonEmpty(raw, 'readTime') ? String(raw.readTime) : bp.readTime,
      image: hasOwnNonEmpty(raw, 'image') ? String(raw.image) : bp.image,
      excerpt: hasOwnNonEmpty(raw, 'excerpt') ? String(raw.excerpt) : bp.excerpt,
      bodyHtml: hasOwnNonEmpty(raw, 'bodyHtml') ? String(raw.bodyHtml) : bp.bodyHtml,
      metaTitle: hasOwnNonEmpty(raw, 'metaTitle') ? String(raw.metaTitle) : bp.metaTitle,
      metaDescription: hasOwnNonEmpty(raw, 'metaDescription') ? String(raw.metaDescription) : bp.metaDescription,
      focusKeyword: hasOwnNonEmpty(raw, 'focusKeyword') ? String(raw.focusKeyword) : bp.focusKeyword,
      publishStatus: hasOwnNonEmpty(raw, 'publishStatus')
        ? (String(raw.publishStatus) as BlogPost['publishStatus'])
        : bp.publishStatus,
      tags: hasOwnNonEmpty(raw, 'tags')
        ? parseJsonOrArray<string>(raw.tags, true) || bp.tags
        : bp.tags,
      content: hasOwnNonEmpty(raw, 'content')
        ? parseJsonOrArray<string>(raw.content) || bp.content
        : bp.content,
    };
  }

  if (kind === 'coupons') {
    const cp = prev as unknown as CouponRule;
    return {
      ...cp,
      code: hasOwnNonEmpty(raw, 'code') ? String(raw.code).trim().toUpperCase() : cp.code,
      type: hasOwnNonEmpty(raw, 'type') ? (String(raw.type) as 'percent' | 'fixed') : cp.type,
      value: hasOwnNonEmpty(raw, 'value') ? toNum(raw.value, cp.value) : cp.value,
      minOrderAmount: hasOwnNonEmpty(raw, 'minOrderAmount')
        ? toNum(raw.minOrderAmount, cp.minOrderAmount)
        : cp.minOrderAmount,
      maxUses: hasOwnNonEmpty(raw, 'maxUses') ? toNum(raw.maxUses, cp.maxUses) : cp.maxUses,
      active: hasOwnNonEmpty(raw, 'active') ? toBool(raw.active, cp.active) : cp.active,
      expiresAt: hasOwnNonEmpty(raw, 'expiresAt') ? String(raw.expiresAt) : cp.expiresAt,
      description: hasOwnNonEmpty(raw, 'description') ? String(raw.description) : cp.description,
    };
  }

  if (kind === 'customers') {
    const prevTags = Array.isArray(prev.tags) ? (prev.tags as string[]) : [];
    const normalizedMobile = hasOwnNonEmpty(raw, 'mobile')
      ? normalizeMobileNumber(String(raw.mobile)) || String(raw.mobile).trim()
      : normalizeMobileNumber(String(prev.mobile || '')) || String(prev.mobile || '');
    return {
      ...prev,
      id: prev.id || (hasOwnNonEmpty(raw, 'id') ? String(raw.id) : `cust-${normalizedMobile}`),
      name: hasOwnNonEmpty(raw, 'name') ? String(raw.name) : prev.name,
      mobile: normalizedMobile,
      email: hasOwnNonEmpty(raw, 'email') ? String(raw.email) : prev.email,
      skinType: hasOwnNonEmpty(raw, 'skinType') ? String(raw.skinType) : prev.skinType,
      tags: hasOwnNonEmpty(raw, 'tags')
        ? parseJsonOrArray<string>(raw.tags, true) || prevTags
        : prevTags,
      note: hasOwnNonEmpty(raw, 'note') ? String(raw.note) : prev.note,
      status: hasOwnNonEmpty(raw, 'status')
        ? raw.status === 'suspended'
          ? 'suspended'
          : 'active'
        : prev.status === 'suspended'
        ? 'suspended'
        : 'active',
    };
  }

  return {
    ...prev,
    ...Object.fromEntries(Object.entries(raw).filter(([, v]) => v !== '' && v !== undefined)),
  };
};

const buildNewEntity = (
  kind: EntityExportKind,
  raw: Record<string, unknown>,
  seq: number
): Record<string, unknown> => {
  const uid = `${Date.now()}-${seq}`;
  if (kind === 'products') {
    const orig = toNum(raw.originalPrice, toNum(raw.salePrice, 500000));
    const sale = toNum(raw.salePrice, orig);
    const stock = Math.max(0, toNum(raw.stockCount, 10));
    const slug = String(raw.slug || `prod-${uid}`).trim().toLowerCase();
    return {
      id: String(raw.id || `prod-${uid}`),
      slug,
      title: String(raw.title || 'محصول وارداتی'),
      titleEn: String(raw.titleEn || slug),
      brand: String(raw.brand || 'بیوتی لند'),
      brandEn: String(raw.brandEn || 'Beauty Land'),
      categorySlug: String(raw.categorySlug || 'skincare'),
      subCategorySlug: String(raw.subCategorySlug || 'serum'),
      rating: 4.8,
      reviewCount: 0,
      stockCount: stock,
      inStock: hasOwnNonEmpty(raw, 'inStock') ? toBool(raw.inStock, stock > 0) : stock > 0,
      isFeatured: toBool(raw.isFeatured, false),
      isFlashDeal: toBool(raw.isFlashDeal, false),
      originalPrice: orig,
      salePrice: sale,
      discountPercent: orig > sale ? Math.round(((orig - sale) / orig) * 100) : 0,
      cogs: toNum(raw.cogs, Math.round(sale * 0.6)),
      expiryLabel: String(raw.expiryLabel || '۱۴۰۷/۰۱'),
      thumbnail: String(raw.thumbnail || '/dow-assets/product-hero.webp'),
      images: parseJsonOrArray<string>(raw.images) || [
        String(raw.thumbnail || '/dow-assets/product-hero.webp'),
      ],
      shades: parseJsonOrArray(raw.shades),
      volumes: parseJsonOrArray(raw.volumes),
      isVariable: Boolean(parseJsonOrArray(raw.shades)?.length || parseJsonOrArray(raw.volumes)?.length),
      shortDescription: String(raw.shortDescription || ''),
      description: String(raw.description || ''),
      metaTitle: hasOwnNonEmpty(raw, 'metaTitle') ? String(raw.metaTitle) : undefined,
      metaDescription: hasOwnNonEmpty(raw, 'metaDescription') ? String(raw.metaDescription) : undefined,
      focusKeyword: hasOwnNonEmpty(raw, 'focusKeyword') ? String(raw.focusKeyword) : undefined,
      publishStatus: (String(raw.publishStatus || 'published') as Product['publishStatus']),
    };
  }

  if (kind === 'categories') {
    const slug = String(raw.slug || `cat-${uid}`).trim().toLowerCase();
    return {
      id: String(raw.id || `cat-${uid}`),
      slug,
      title: String(raw.title || 'دسته جدید'),
      titleEn: String(raw.titleEn || slug),
      iconName: 'Sparkles',
      image: String(raw.image || '/dow-assets/category-cat-skin.jpg'),
      iconImg: String(raw.iconImg || '/dow-assets/category-icon-skin.png'),
      color: String(raw.color || '#9E1E5D'),
      productCount: toNum(raw.productCount, 0),
      showInHomeCarousel: toBool(raw.showInHomeCarousel, true),
      badgeText: String(raw.badgeText || ''),
      shortDesc: String(raw.shortDesc || ''),
      subCategories: [],
    };
  }

  if (kind === 'posts') {
    const slug = String(raw.slug || `post-${uid}`).trim().toLowerCase();
    return {
      id: String(raw.id || `post-${uid}`),
      slug,
      title: String(raw.title || 'مقاله جدید'),
      category: String(raw.category || 'مراقبت پوست'),
      author: String(raw.author || 'تحریریه بیوتی لند'),
      date: String(raw.date || getNowShamsiLabel().split('|')[0].trim()),
      readTime: String(raw.readTime || '۴ دقیقه'),
      image: String(raw.image || '/dow-assets/article-1.webp'),
      excerpt: String(raw.excerpt || ''),
      tags: parseJsonOrArray<string>(raw.tags, true) || ['مراقبت پوست'],
      content: parseJsonOrArray<string>(raw.content) || [String(raw.excerpt || 'متن مقاله...')],
      bodyHtml: hasOwnNonEmpty(raw, 'bodyHtml') ? String(raw.bodyHtml) : undefined,
      publishStatus: (String(raw.publishStatus || 'published') as BlogPost['publishStatus']),
    };
  }

  if (kind === 'brands') {
    const slug = String(raw.slug || raw.nameEn || `brand-${uid}`)
      .trim()
      .toLowerCase()
      .replace(/\s+/g, '-');
    return {
      id: String(raw.id || `brd-${uid}`),
      slug,
      name: String(raw.name || 'برند جدید'),
      nameEn: String(raw.nameEn || slug),
      country: String(raw.country || 'اروپا'),
      logo: String(raw.logo || '/dow-assets/brand-1.png'),
      count: toNum(raw.count, 0),
      isLuxury: toBool(raw.isLuxury, false),
      bio: String(raw.bio || ''),
    };
  }

  if (kind === 'coupons') {
    return {
      id: String(raw.id || `cpn-${uid}`),
      code: String(raw.code || `CODE${seq}`).trim().toUpperCase(),
      type: String(raw.type) === 'fixed' ? 'fixed' : 'percent',
      value: toNum(raw.value, 10),
      minOrderAmount: toNum(raw.minOrderAmount, 0),
      maxUses: toNum(raw.maxUses, 100),
      usedCount: toNum(raw.usedCount, 0),
      active: toBool(raw.active, true),
      expiresAt: String(raw.expiresAt || '۱۴۰۵/۱۲/۲۹'),
      description: String(raw.description || 'کد تخفیف وارداتی'),
    };
  }

  if (kind === 'orders') {
    const orderNumber = String(raw.orderNumber || Math.floor(200000 + Math.random() * 700000));
    const ord: AdminOrder = {
      id: String(raw.id || `ord-${orderNumber}-${seq}`),
      orderNumber,
      createdAt: String(raw.createdAt || getNowShamsiLabel()),
      createdAtIso: String(raw.createdAtIso || getTodayIso()),
      customerName: String(raw.customerName || 'مشتری وارداتی'),
      mobile: String(raw.mobile || '09120000000'),
      province: String(raw.province || 'تهران'),
      city: String(raw.city || 'تهران'),
      address: String(raw.address || '-'),
      postalCode: String(raw.postalCode || '0000000000'),
      items: parseJsonOrArray(raw.items) || [],
      subtotal: toNum(raw.subtotal, toNum(raw.total, 0)),
      discount: toNum(raw.discount, 0),
      shippingCost: toNum(raw.shippingCost, 0),
      vatAmount: toNum(raw.vatAmount, 0),
      gatewayFee: toNum(raw.gatewayFee, 0),
      total: toNum(raw.total, 0),
      paymentMethod: String(raw.paymentMethod || 'online'),
      gateway: String(raw.gateway || 'sep'),
      shippingMethod: String(raw.shippingMethod || 'pishtaz'),
      status: (String(raw.status || 'delivered') as AdminOrder['status']),
      trackingCode: String(raw.trackingCode || ''),
      settlementStatus: 'settled',
      source: 'import',
    };
    return ord as unknown as Record<string, unknown>;
  }

  const normalizedCustomerMobile =
    normalizeMobileNumber(String(raw.mobile || '')) || String(raw.mobile || '').trim();
  return {
    id: String(raw.id || `cust-${uid}`),
    name: String(raw.name || 'مشتری'),
    mobile: normalizedCustomerMobile,
    email: String(raw.email || ''),
    skinType: String(raw.skinType || ''),
    tags: parseJsonOrArray<string>(raw.tags, true) || [],
    note: String(raw.note || ''),
    status: raw.status === 'suspended' ? 'suspended' : 'active',
  };
};
