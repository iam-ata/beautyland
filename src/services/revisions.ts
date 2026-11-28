import { RevisionEntityKind, RevisionSnapshot } from '@/types';
import { useOpsActivityStore } from '@/stores/useOpsActivityStore';

export const REVISION_FIELD_LABELS: Record<string, string> = {
  title: 'عنوان',
  titleEn: 'عنوان انگلیسی',
  slug: 'نامک URL',
  salePrice: 'قیمت فروش',
  originalPrice: 'قیمت خط‌خورده',
  cogs: 'قیمت تمام‌شده',
  stockCount: 'موجودی',
  shades: 'تنوع رنگ',
  volumes: 'حجم‌ها',
  description: 'توضیحات',
  shortDescription: 'توضیح کوتاه',
  bodyHtml: 'محتوای مقاله',
  content: 'متن مقاله',
  excerpt: 'خلاصه',
  tags: 'برچسب‌ها',
  blocks: 'بلوک‌های برگه',
  templateData: 'تنظیمات قالب',
  publishStatus: 'وضعیت انتشار',
  publishAt: 'زمان انتشار',
  unpublishAt: 'زمان انقضا',
  status: 'وضعیت',
  metaTitle: 'عنوان سئو',
  metaDescription: 'توضیحات متا',
  focusKeyword: 'کلمه کلیدی',
  images: 'گالری تصاویر',
  thumbnail: 'تصویر شاخص',
  homeSections: 'بخش‌های صفحه اصلی',
  heroSlides: 'اسلایدر هیرو',
  promoBanners: 'بنرهای تبلیغاتی',
  announcement: 'نوار اعلان',
  headerNav: 'منوی هدر',
  footer: 'فوتر',
  welcomePopup: 'پاپ‌آپ خوش‌آمد',
  conditionalPopups: 'پاپ‌آپ‌های شرطی',
  floatingWidget: 'ویجت شناور',
};

export interface RevisionDiffSummary {
  changedKeys: string[];
  summary: string;
}

export const summarizeRevisionDiff = (
  prevObj: unknown,
  nextObj: unknown
): RevisionDiffSummary => {
  if (
    !prevObj ||
    typeof prevObj !== 'object' ||
    !nextObj ||
    typeof nextObj !== 'object'
  ) {
    return {
      changedKeys: [],
      summary: 'ثبت نسخه کامل',
    };
  }

  const a = prevObj as Record<string, unknown>;
  const b = nextObj as Record<string, unknown>;
  const keys = Array.from(new Set([...Object.keys(a), ...Object.keys(b)]));
  const changedKeys = keys.filter(
    (k) => JSON.stringify(a[k]) !== JSON.stringify(b[k])
  );

  if (changedKeys.length === 0) {
    return { changedKeys: [], summary: 'بدون تغییر کلیدی نسبت به نسخه قبل' };
  }

  const labels = changedKeys.map((k) => REVISION_FIELD_LABELS[k] || k);
  const preview = labels.slice(0, 4).join('، ');
  const tail =
    labels.length > 4 ? ` و ${labels.length - 4} مورد دیگر` : '';

  return {
    changedKeys,
    summary: `تغییر در ${preview}${tail}`,
  };
};

export const cloneRevisionSnapshot = <T>(snapshot: unknown): T =>
  JSON.parse(JSON.stringify(snapshot)) as T;

export const captureEntityRevision = (params: {
  entityKind: RevisionEntityKind;
  entityId: string;
  title: string;
  snapshot: unknown;
  previousSnapshot?: unknown;
  savedBy?: string;
  customSummary?: string;
}): RevisionSnapshot | null => {
  const diff = params.previousSnapshot
    ? summarizeRevisionDiff(params.previousSnapshot, params.snapshot)
    : { changedKeys: [], summary: 'ثبت نسخه خودکار هنگام ذخیره' };

  return useOpsActivityStore.getState().saveRevision({
    entityKind: params.entityKind,
    entityId: params.entityId,
    title: params.title,
    summary: params.customSummary || diff.summary,
    savedBy: params.savedBy || 'مدیر سیستم',
    snapshot: cloneRevisionSnapshot(params.snapshot),
  });
};
