import {
  CmsConfig,
  CustomPage,
  PageTemplateKey,
} from '@/types';

export interface PageTemplateCatalogItem {
  id: PageTemplateKey;
  title: string;
  description: string;
  badge: string;
  defaultRouteMode: 'page' | 'routine';
}

export const PAGE_TEMPLATE_CATALOG: PageTemplateCatalogItem[] = [
  {
    id: 'routine',
    title: 'قالب صفحه روتین تخصصی (Routine)',
    description:
      'ساختار ۴ گام تعاملی، اتصال خودکار به محصولات دسته‌ها، برنامه استفاده مرحله‌به‌مرحله و سوالات متداول (مشابه /routine/skin)',
    badge: 'پیشنهادی فروشگاه',
    defaultRouteMode: 'routine',
  },
  {
    id: 'campaign',
    title: 'قالب لندینگ کمپین و فروش ویژه',
    description:
      'هدر کمپین، شمارش‌معکوس جشنواره، گرید محصولات دست‌چین‌شده و پرسش‌های متداول برای جشنواره‌های یلدا و تخفیفات',
    badge: 'تبدیل بالا',
    defaultRouteMode: 'page',
  },
  {
    id: 'original',
    title: 'قالب ویترین محصولات اورجینال',
    description:
      'هیروی معرفی اصالت، نوار ضمانت با مهر چرخشی و قفسه‌های دسته‌بندی‌شده با بنر کنار هر دسته (مشابه /original-products)',
    badge: 'برندینگ',
    defaultRouteMode: 'page',
  },
  {
    id: 'about',
    title: 'قالب معرفی برند و داستان ما',
    description:
      'بخش داستان و ماموریت دو ستونه همراه با تصویر، نوار آمار و اعتماد مشتریان و فراخوان تماس (مشابه /about)',
    badge: 'معرفی',
    defaultRouteMode: 'page',
  },
  {
    id: 'faq',
    title: 'قالب راهنما، قوانین و سوالات متداول',
    description:
      'ترکیب هدر، کادر تضمین و لیست پرسش‌های پرتکرار بازشو برای قوانین ارسال، مرجوعی و راهنمای خرید',
    badge: 'پشتیبانی',
    defaultRouteMode: 'page',
  },
  {
    id: 'blocks',
    title: 'برگه‌ساز آزاد (بلاک‌های ترکیبی)',
    description:
      'شروع با صفحه خالی و چیدن ۱۳ نوع بلاک مختلف شامل متن پیشرفته، مقایسه محصول، ویدیو، CTA و فرم',
    badge: 'آزاد',
    defaultRouteMode: 'page',
  },
];

export const RESERVED_CORE_SLUGS = new Set([
  'skin',
  'hair',
  'makeup',
  'about',
  'contact',
  'original-products',
  'shop',
  'brands',
  'blog',
  'cart',
  'checkout',
]);

export const ensureSafeCustomSlug = (
  rawSlug: string,
  existingPages: Pick<CustomPage, 'slug'>[]
): string => {
  const sanitized =
    rawSlug
      .toLowerCase()
      .replace(/[^a-z0-9-_]/g, '-')
      .replace(/-+/g, '-')
      .replace(/^-|-$/g, '') || 'custom-page';

  const taken = new Set(existingPages.map((p) => p.slug));
  let candidate = RESERVED_CORE_SLUGS.has(sanitized)
    ? `${sanitized}-copy`
    : sanitized;
  if (!taken.has(candidate) && !RESERVED_CORE_SLUGS.has(candidate)) {
    return candidate;
  }
  let idx = 2;
  while (taken.has(`${candidate}-${idx}`) || RESERVED_CORE_SLUGS.has(`${candidate}-${idx}`)) {
    idx += 1;
  }
  return `${candidate}-${idx}`;
};

export interface BuildTemplateOptions {
  title?: string;
  desiredSlug?: string;
  routeMode?: 'page' | 'routine';
  sourceRoutineSlug?: string;
}

export const buildCustomPageFromTemplate = (
  template: PageTemplateKey,
  existingPages: Pick<CustomPage, 'slug'>[],
  cms: CmsConfig,
  options: BuildTemplateOptions = {}
): CustomPage => {
  const idSuffix = `${Date.now()}-${Math.floor(Math.random() * 1000)}`;
  const deepClone = <T,>(v: T): T => JSON.parse(JSON.stringify(v));

  if (template === 'routine') {
    const src =
      cms.routineDetailPages.find((r) => r.slug === options.sourceRoutineSlug) ||
      cms.routineDetailPages[0];
    const slug = ensureSafeCustomSlug(
      options.desiredSlug || (src ? `${src.slug}-custom` : 'routine-custom'),
      existingPages
    );
    return {
      id: `pg-${idSuffix}`,
      slug,
      title: options.title || (src ? `${src.title} (نسخه سفارشی)` : 'روتین تخصصی جدید'),
      subtitle: src?.subtitle || 'برنامه گام‌به‌گام مراقبت روزانه با محصولات تاییدشده',
      status: 'published',
      template: 'routine',
      routeMode: options.routeMode || 'routine',
      showInFooter: false,
      updatedAt: 'امروز',
      metaTitle: options.title || `${src?.title || 'روتین تخصصی'} | بیوتی لند`,
      metaDescription: src?.subtitle || 'راهنمای کامل مراحل روتین و محصولات پیشنهادی.',
      focusKeyword: options.title || 'روتین مراقبت',
      blocks: [],
      templateData: {
        routine: {
          steps: deepClone(src?.steps || []),
          usageSections: deepClone(src?.usageSections || []),
          faqs: deepClone(src?.faqs || []),
        },
      },
    };
  }

  if (template === 'original') {
    const src = cms.originalPage;
    const slug = ensureSafeCustomSlug(
      options.desiredSlug || 'original-collection',
      existingPages
    );
    return {
      id: `pg-${idSuffix}`,
      slug,
      title: options.title || src.heroTitle || 'ویترین کالکشن اورجینال',
      subtitle: src.heroSubtitle,
      status: 'published',
      template: 'original',
      routeMode: 'page',
      showInFooter: false,
      updatedAt: 'امروز',
      metaTitle: `${options.title || src.heroTitle} | بیوتی لند`,
      metaDescription: src.bannerBody,
      focusKeyword: 'محصولات اورجینال',
      blocks: [],
      templateData: {
        original: {
          heroTitle: src.heroTitle,
          heroSubtitle: src.heroSubtitle,
          heroCta: src.heroCta,
          heroImage: src.heroImage,
          bannerTitle: src.bannerTitle,
          bannerBody: src.bannerBody,
          rotatingBadgeText: src.rotatingBadgeText,
          shelves: deepClone(src.shelves || []),
        },
      },
    };
  }

  if (template === 'about') {
    const src = cms.aboutPage;
    const slug = ensureSafeCustomSlug(options.desiredSlug || 'brand-story', existingPages);
    return {
      id: `pg-${idSuffix}`,
      slug,
      title: options.title || src.title,
      subtitle: src.lead,
      status: 'published',
      template: 'about',
      routeMode: 'page',
      showInFooter: false,
      updatedAt: 'امروز',
      metaTitle: `${options.title || src.title} | بیوتی لند`,
      metaDescription: src.lead,
      focusKeyword: 'درباره بیوتی لند',
      blocks: [],
      templateData: {
        about: {
          kicker: src.kicker,
          subheadline: src.subheadline,
          storyTitle: src.storyTitle,
          storyBody: src.storyBody,
          missionTitle: src.missionTitle,
          missionBody: src.missionBody,
          portraitImage: src.portraitImage || '/dow-assets/about-portrait.webp',
          missionImage: src.missionImage || '/dow-assets/benefits-perfume.webp',
          stats: deepClone(src.stats || []),
        },
      },
    };
  }

  if (template === 'campaign') {
    const slug = ensureSafeCustomSlug(options.desiredSlug || 'special-campaign', existingPages);
    return {
      id: `pg-${idSuffix}`,
      slug,
      title: options.title || 'کمپین و جشنواره فروش ویژه',
      subtitle: 'تخفیف‌های محدود روی منتخبی از برندهای محبوب آرایشی و مراقبتی',
      status: 'published',
      template: 'campaign',
      routeMode: 'page',
      showInFooter: true,
      updatedAt: 'امروز',
      metaTitle: `${options.title || 'جشنواره فروش ویژه'} | بیوتی لند`,
      metaDescription: 'مشاهده محصولات منتخب با تخفیف استثنایی و ارسال سریع.',
      focusKeyword: options.title || 'جشنواره تخفیف',
      blocks: [],
      templateData: {
        campaign: {
          badge: 'فروش ویژه زمان‌دار',
          heroTitle: options.title || 'جشنواره زیبایی و تخفیف‌های منتخب',
          heroSubtitle: 'کالاهای پرطرفدار با ضمانت اصالت و امکان خرید قسطی اسنپ‌پی',
          heroImage: '/dow-assets/hero.webp',
          countdownTarget: new Date(Date.now() + 5 * 24 * 3600 * 1000).toISOString(),
          categorySlug: 'skincare',
          productIds: [],
          ctaText: 'مشاهده همه کالاهای تخفیف‌دار',
          ctaLink: '/shop',
          ctaNewTab: false,
          faqs: [
            {
              id: `cmp-faq-${idSuffix}`,
              question: 'آیا امکان ارسال رایگان در این جشنواره فعال است؟',
              answer: 'بله، سفارش‌های بالای سقف تعیین‌شده در فروشگاه با ارسال رایگان ارسال می‌شوند.',
            },
          ],
        },
      },
    };
  }

  if (template === 'faq') {
    const slug = ensureSafeCustomSlug(options.desiredSlug || 'help-guide', existingPages);
    return {
      id: `pg-${idSuffix}`,
      slug,
      title: options.title || 'راهنمای جامع خرید و پشتیبانی',
      subtitle: 'تمام نکات لازم درباره ثبت سفارش، ارسال و ضمانت اصالت',
      status: 'published',
      template: 'faq',
      routeMode: 'page',
      showInFooter: true,
      updatedAt: 'امروز',
      metaTitle: `${options.title || 'راهنمای خرید'} | بیوتی لند`,
      metaDescription: 'پاسخ شفاف سوالات رایج مشتریان و قوانین ارسال بیوتی لند.',
      focusKeyword: 'راهنمای خرید',
      blocks: [
        {
          id: `blk-h-${idSuffix}`,
          type: 'hero',
          title: options.title || 'راهنمای خرید و خدمات مشتریان',
          subtitle: 'پاسخگوی تمامی پرسش‌های شما قبل و بعد از ثبت سفارش هستیم.',
          ctaText: 'ارتباط با پشتیبانی',
          ctaLink: '/contact',
          tone: 'brand',
        },
        {
          id: `blk-c-${idSuffix}`,
          type: 'callout',
          title: 'تضمین ۷ روزه بازگشت و اصالت کالا',
          body: 'همه محصولات دارای تاریخ انقضای معتبر و هولوگرام قابل استعلام هستند.',
          tone: 'emerald',
        },
        {
          id: `blk-f-${idSuffix}`,
          type: 'faq',
          title: 'سوالات پرتکرار',
          faqs: [
            {
              id: `fq-${idSuffix}`,
              question: 'چطور می‌توانم سفارش خود را پیگیری کنم؟',
              answer: 'از بخش پیگیری سفارش (/track-order) شماره سفارش و موبایل خود را وارد کنید.',
            },
          ],
        },
      ],
    };
  }

  const slug = ensureSafeCustomSlug(options.desiredSlug || 'custom-page', existingPages);
  return {
    id: `pg-${idSuffix}`,
    slug,
    title: options.title || 'برگه سفارشی جدید',
    subtitle: 'توضیح کوتاه معرفی این برگه',
    status: 'published',
    template: 'blocks',
    routeMode: 'page',
    showInFooter: true,
    updatedAt: 'امروز',
    metaTitle: `${options.title || 'برگه جدید'} | بیوتی لند`,
    metaDescription: 'صفحه اختصاصی ساخته شده در برگه‌ساز بیوتی لند.',
    focusKeyword: 'بیوتی لند',
    blocks: [
      {
        id: `blk-rt-${idSuffix}`,
        type: 'richtext',
        title: 'معرفی بخش جدید',
        body: 'محتوای خود را اینجا بنویسید یا بلاک‌های جدید از پنل مدیریت اضافه کنید.',
      },
    ],
  };
};
