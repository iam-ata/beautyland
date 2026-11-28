import React from 'react';
import {
  Activity,
  Calculator,
  CreditCard,
  FileEdit,
  Globe,
  Image,
  Layers,
  MessageSquare,
  Package,
  SlidersHorizontal,
  Sparkles,
  Users,
} from 'lucide-react';

export type AdminTabKey =
  | 'overview'
  | 'posts'
  | 'posts-new'
  | 'posts-settings'
  | 'media'
  | 'pages'
  | 'content-about-contact'
  | 'content-original'
  | 'content-routines'
  | 'content-commerce'
  | 'shop-pages'
  | 'comments'
  | 'inbox'
  | 'forms'
  | 'products'
  | 'products-new'
  | 'categories'
  | 'brands'
  | 'attributes'
  | 'quiz'
  | 'orders'
  | 'coupons'
  | 'coupons-new'
  | 'appearance-home-sections'
  | 'appearance-hero'
  | 'appearance-banners'
  | 'appearance-menus'
  | 'appearance-footer'
  | 'appearance-overlays'
  | 'gateways'
  | 'shipping'
  | 'sms'
  | 'accounting'
  | 'customers'
  | 'seo-audit'
  | 'seo-meta'
  | 'seo-technical'
  | 'seo-scripts'
  | 'seo-404'
  | 'growth-schedule'
  | 'settings-general'
  | 'settings-rules'
  | 'tools-import-export'
  | 'tools-webhooks'
  | 'tools-audit'
  | 'tools-trash'
  | 'tools-backup'
  | 'users-list'
  | 'users-roles';

export interface AdminSubMenuItem {
  id: AdminTabKey;
  label: string;
  path: string;
  subtitle: string;
  badgeType?: 'orders' | 'lowStock' | 'reviews' | 'inbox';
}

export interface AdminMenuGroup {
  id: string;
  label: string;
  Icon: React.ElementType;
  path?: string;
  directKey?: AdminTabKey;
  subtitle?: string;
  badgeType?: 'orders' | 'lowStock' | 'feedback';
  children?: AdminSubMenuItem[];
}

export const ADMIN_MENU_GROUPS: AdminMenuGroup[] = [
  {
    id: 'overview',
    label: 'پیشخوان',
    Icon: Activity,
    path: '/admin',
    directKey: 'overview',
    subtitle: 'وضعیت لحظه‌ای سفارش‌ها، هشدارهای انبار، سود واقعی و سلامت همگام‌سازی ویترین',
  },
  {
    id: 'posts',
    label: 'نوشته‌ها (مجله)',
    Icon: FileEdit,
    children: [
      {
        id: 'posts',
        label: 'همه نوشته‌ها',
        path: '/admin/posts',
        subtitle: 'مدیریت کامل مقالات و پست‌های مجله تخصصی زیبایی بیوتی لند',
      },
      {
        id: 'posts-new',
        label: 'افزودن نوشته جدید',
        path: '/admin/catalog/post/new',
        subtitle: 'نگارش و انتشار مقاله جدید همراه با پاراگراف‌ها، تگ‌ها و متای سئو',
      },
      {
        id: 'posts-settings',
        label: 'تنظیمات و دسته‌های مجله',
        path: '/admin/posts/settings',
        subtitle: 'کنترل تیتر صفحه وبلاگ، دسته‌بندی‌های مجله، مقاله منتخب و راهنمای انتخاب آگاهانه',
      },
    ],
  },
  {
    id: 'media',
    label: 'رسانه',
    Icon: Image,
    path: '/admin/media',
    directKey: 'media',
    subtitle: 'مدیریت فایل‌ها، آپلود تصاویر، ویرایش Alt Text و کپی نشانی عکس‌ها برای کل سایت',
  },
  {
    id: 'pages',
    label: 'برگه‌ها',
    Icon: Layers,
    children: [
      {
        id: 'pages',
        label: 'همه برگه‌ها (اصلی و سفارشی)',
        path: '/admin/pages',
        subtitle: 'مدیریت یکپارچه همه صفحات واقعی فروشگاه و برگه‌ساز سفارشی (/page/*)',
      },
      {
        id: 'content-about-contact',
        label: 'درباره ما و تماس با ما',
        path: '/admin/content/about-contact',
        subtitle: 'ویرایش تصاویر، متن معرفی، داستان برند، ماموریت، نوار آمار و سربرگ تماس با ما',
      },
      {
        id: 'content-original',
        label: 'صفحه محصولات اورجینال',
        path: '/admin/content/original',
        subtitle: 'ویرایش هیرو، قفسه‌های ۴گانه برندینگ، تصویر ضمانت و مهر چرخشی اصالت',
      },
      {
        id: 'content-routines',
        label: 'روتین‌ها و چرا بیوتی لند',
        path: '/admin/content/routines',
        subtitle: 'تنظیم روتین‌های صفحه اول، بخش چرا بیوتی لند و ۴ صفحه اختصاصی /routine',
      },
    ],
  },
  {
    id: 'feedback',
    label: 'دیدگاه‌ها و پیام‌ها',
    Icon: MessageSquare,
    badgeType: 'feedback',
    children: [
      {
        id: 'comments',
        label: 'دیدگاه‌های کاربران',
        path: '/admin/comments',
        subtitle: 'تایید، فیلتر، پاسخ گروهی و مدیریت دیدگاه‌های صفحات محصول',
        badgeType: 'reviews',
      },
      {
        id: 'inbox',
        label: 'صندوق تماس با ما',
        path: '/admin/inbox',
        subtitle: 'پیام‌ها و درخواست‌های مشاوره ارسالی از فرم تماس و درباره ما',
        badgeType: 'inbox',
      },
      {
        id: 'forms',
        label: 'فرم‌ساز و صندوق فرم‌ها',
        path: '/admin/forms',
        subtitle: 'ساخت فرم‌های اختصاصی، دریافت شورت‌کد [form:slug] و خروجی اکسل/JSON پاسخ‌ها',
      },
    ],
  },
  {
    id: 'shop',
    label: 'فروشگاه (ووکامرس)',
    Icon: Package,
    badgeType: 'lowStock',
    children: [
      {
        id: 'orders',
        label: 'سفارش‌ها و ارسال',
        path: '/admin/orders',
        subtitle: 'پردازش سفارش‌ها، یادداشت مدیر، کد رهگیری و چاپ فاکتور رسمی یا برچسب پستی',
        badgeType: 'orders',
      },
      {
        id: 'products',
        label: 'همه محصولات و موجودی',
        path: '/admin/products',
        subtitle: 'مدیریت لیست کالاها، قیمت فروش، COGS و انبار شیدهای رنگی',
        badgeType: 'lowStock',
      },
      {
        id: 'products-new',
        label: 'افزودن محصول',
        path: '/admin/catalog/product/new',
        subtitle: 'ساخت کالای جدید همراه با گالری، شیدهای رنگی، حجم عطر و فرمولاسیون INCI',
      },
      {
        id: 'categories',
        label: 'دسته‌بندی‌ها و مگامنو',
        path: '/admin/categories',
        subtitle: 'مدیریت دسته‌های اصلی، آیکون دایره‌ای، زیردسته‌های مگامنو و تصاویر کاور',
      },
      {
        id: 'brands',
        label: 'برندها',
        path: '/admin/brands',
        subtitle: 'مدیریت لوگو، وضعیت برند لوکس و بیوگرافی صفحه اختصاصی برندها',
      },
      {
        id: 'attributes',
        label: 'ویژگی‌ها، شید و حجم‌ها',
        path: '/admin/attributes',
        subtitle: 'مرور یکپارچه شیدهای رنگی، حجم عطرها، نوع پوست و هشدار اتمام موجودی واریانت‌ها',
      },
      {
        id: 'coupons',
        label: 'کدهای تخفیف (کوپن)',
        path: '/admin/coupons',
        subtitle: 'مشاهده، فعال‌سازی و مدیریت کدهای تخفیف درصدی و ثابت فروشگاه',
      },
      {
        id: 'coupons-new',
        label: 'ساخت کد تخفیف',
        path: '/admin/sales/coupon/new',
        subtitle: 'ایجاد کمپین تخفیف جدید برای اعمال آنی در سبد خرید',
      },
      {
        id: 'quiz',
        label: 'آزمون هوشمند روتین',
        path: '/admin/quiz',
        subtitle: 'پیکربندی سوالات ۳مرحله‌ای، بنر صفحه اول، تخفیف باندل و محصولات پیشنهادی',
      },
      {
        id: 'customers',
        label: 'مشتریان (CRM)',
        path: '/admin/customers',
        subtitle: 'فهرست خریداران، تیپ پوستی ثبت‌شده، یادداشت‌های مشاوره و خروجی CSV',
      },
    ],
  },
  {
    id: 'appearance',
    label: 'نمایش و سفارشی‌ساز',
    Icon: Sparkles,
    children: [
      {
        id: 'appearance-home-sections',
        label: 'چیدمان و متون صفحه اصلی',
        path: '/admin/appearance/home-sections',
        subtitle: 'جابه‌جایی ترتیب، نمایش/مخفی‌سازی، تیتر، زیرعنوان، دکمه و تعداد نمایش ۱۲ بخش صفحه اصلی',
      },
      {
        id: 'appearance-hero',
        label: 'اعلان و اسلایدر Hero',
        path: '/admin/appearance/hero',
        subtitle: 'تنظیم نوار اطلاع‌رسانی بالای هدر، ویدیوی پس‌زمینه و اسلایدهای اول سایت',
      },
      {
        id: 'appearance-banners',
        label: 'بنرها و ویترین عطر',
        path: '/admin/appearance/banners',
        subtitle: 'بنرهای سه‌تایی (رنگ و دکمه)، کارت‌های عطر زنانه/مردانه و ۴ مشخصه محصول شاخص',
      },
      {
        id: 'appearance-menus',
        label: 'هدر، مگامنو و جستجو',
        path: '/admin/appearance/menus',
        subtitle: 'منوی اصلی هدر، ستون‌های فوتر، برچسب دکمه‌های هدر، تگ‌های جستجو و منوی موبایل',
      },
      {
        id: 'shop-pages',
        label: 'صفحات فروشگاه، محصول و حساب',
        path: '/admin/shop-pages',
        subtitle: 'شخصی‌سازی فروشگاه، برندها، صفحه محصول، سبد خرید، تسویه حساب، ورود و پنل کاربری',
      },
      {
        id: 'appearance-footer',
        label: 'فوتر و نمادهای اعتماد',
        path: '/admin/appearance/footer',
        subtitle: 'تیتر ستون‌های فوتر، اطلاعات تماس، آدرس دفتر مرکزی و تصاویر و لینک اینماد/ساماندهی',
      },
      {
        id: 'appearance-overlays',
        label: 'پاپ‌آپ و حالت تعمیر',
        path: '/admin/appearance/overlays',
        subtitle: 'پاپ‌آپ خوش‌آمدگویی تخفیف و صفحه قفل سایت هنگام به‌روزرسانی',
      },
    ],
  },
  {
    id: 'payments',
    label: 'پرداخت، ارسال و مالی',
    Icon: CreditCard,
    children: [
      {
        id: 'gateways',
        label: 'درگاه‌های پرداخت',
        path: '/admin/gateways',
        subtitle: 'مدیریت شاپرک (سپ/ملت)، اسنپ‌پی اقساطی، کارت به کارت و تست اتصال زنده',
      },
      {
        id: 'shipping',
        label: 'روش‌های ارسال',
        path: '/admin/shipping',
        subtitle: 'تعریف پیک‌های ارسال، زمان تحویل، هزینه و مناطق تحت پوشش',
      },
      {
        id: 'sms',
        label: 'قالب‌های پیامک',
        path: '/admin/sms',
        subtitle: 'تنظیم متن پیامک خودکار ثبت سفارش، ارسال کد رهگیری و هشدار موجودی',
      },
      {
        id: 'accounting',
        label: 'حسابداری و تراز مالی',
        path: '/admin/accounting',
        subtitle: 'سود و زیان واقعی، بهای تمام‌شده (COGS)، کارمزد درگاه‌ها و دفتر کل',
      },
    ],
  },
  {
    id: 'seo',
    label: 'سئو و بهینه‌سازی',
    Icon: Globe,
    children: [
      {
        id: 'seo-audit',
        label: 'ممیزی سلامت سئو',
        path: '/admin/seo/audit',
        subtitle: 'پایش خط به خط تمام URLهای فروشگاه، محصولات، برگه‌ها و بلاگ با کشف خطاها',
      },
      {
        id: 'seo-meta',
        label: 'ویرایشگر متا و SERP',
        path: '/admin/seo/meta',
        subtitle: 'ویرایشگر عنوان گوگل، توضیحات متا، کلمه کلیدی کانونی و پیش‌نمایش زنده',
      },
      {
        id: 'seo-technical',
        label: 'ساختار فنی و ریدایرکت',
        path: '/admin/seo/technical',
        subtitle: 'تنظیم اسکیمای JSON-LD، فایل robots.txt، نقشه سایت XML و ریدایرکت ۳۰۱',
      },
      {
        id: 'seo-scripts',
        label: 'اسکریپت‌ها، پیکسل و چت آنلاین',
        path: '/admin/seo/scripts',
        subtitle: 'اتصال GTM، GA4، Clarity، رایچت/گفتینو، تایید دامنه و تزریق کد سفارشی',
      },
      {
        id: 'seo-404',
        label: 'پایش لینک‌های ۴۰۴',
        path: '/admin/seo/404',
        subtitle: 'ردیابی نشانی‌های خطای ۴۰۴ ویترین و ساخت ریدایرکت ۳۰۱ یک‌کلیکه',
      },
      {
        id: 'growth-schedule',
        label: 'تقویم و صف زمان‌بندی انتشار',
        path: '/admin/growth/schedule',
        subtitle: 'کنترل یکپارچه زمان شروع و پایان نمایش محصولات، مقالات، برگه‌ها، بنرها و کوپن‌ها',
      },
    ],
  },
  {
    id: 'users',
    label: 'کاربران و دسترسی‌ها',
    Icon: Users,
    children: [
      {
        id: 'users-list',
        label: 'همه کاربران و کارمندان',
        path: '/admin/users',
        subtitle: 'مدیریت مدیران، کارمندان و مشتریان ثبت‌نام‌شده، تغییر نقش، رمز ورود و تست سریع دسترسی',
      },
      {
        id: 'users-roles',
        label: 'مدیریت نقش‌ها (RBAC)',
        path: '/admin/roles',
        subtitle: 'تعریف نقش‌های اختصاصی و ماتریس سطح دسترسی به هر ماژول پنل مدیریت',
      },
    ],
  },
  {
    id: 'settings',
    label: 'تنظیمات و ابزارها',
    Icon: SlidersHorizontal,
    children: [
      {
        id: 'settings-general',
        label: 'تنظیمات عمومی سایت و لوگو',
        path: '/admin/settings/general',
        subtitle: 'نام فروشگاه، شعار، توضیحات پایه، لوگوی هدر و فوتر، فایکون و تنظیمات خواندن',
      },
      {
        id: 'settings-rules',
        label: 'قوانین و تنظیمات فروشگاه',
        path: '/admin/settings/rules',
        subtitle: 'قوانین رفتار ویترین، مخفی‌سازی دسته‌های ناموجود، ارسال رایگان، مالیات و اسنپ‌پی',
      },
      {
        id: 'tools-import-export',
        label: 'ایمپورت و اکسپورت (CSV / JSON)',
        path: '/admin/tools/import-export',
        subtitle: 'خروجی اکسل فارسی و درون‌ریزی محصولات، دسته‌ها، مقالات، برندها، تخفیف‌ها و سفارش‌ها',
      },
      {
        id: 'tools-webhooks',
        label: 'وب‌هوک‌ها و اتصالات',
        path: '/admin/tools/webhooks',
        subtitle: 'ارسال رویدادهای لحظه‌ای سفارش، موجودی و فرم‌ها با امضای HMAC و خروجی استاندارد/WooCommerce',
      },
      {
        id: 'tools-audit',
        label: 'گزارش فعالیت‌ها (Audit Log)',
        path: '/admin/tools/audit',
        subtitle: 'تاریخچه دقیق عملیات ادمین‌ها، ورودها، تغییرات قیمت و دانلود CSV/JSON',
      },
      {
        id: 'tools-trash',
        label: 'زباله‌دان و بازیابی',
        path: '/admin/tools/trash',
        subtitle: 'مشاهده، بازیابی یا حذف دائمی محصولات، نوشته‌ها، برگه‌ها، دسته‌ها و دیدگاه‌های حذف‌شده',
      },
      {
        id: 'tools-backup',
        label: 'بکاپ JSON و بازنشانی',
        path: '/admin/tools/backup',
        subtitle: 'دانلود نسخه پشتیبان کامل اطلاعات فروشگاه، بازیابی فایل و بازنشانی کارخانه',
      },
    ],
  },
];

export interface ResolvedAdminRoute {
  key: AdminTabKey;
  groupId: string;
  groupLabel: string;
  label: string;
  subtitle: string;
}

const ROUTE_PATH_MAP: Record<string, AdminTabKey> = {
  '': 'overview',
  overview: 'overview',
  posts: 'posts',
  'posts/settings': 'posts-settings',
  media: 'media',
  pages: 'pages',
  'content/about-contact': 'content-about-contact',
  'content/original': 'content-original',
  'content/routines': 'content-routines',
  'content/commerce': 'shop-pages',
  'shop-pages': 'shop-pages',
  comments: 'comments',
  inbox: 'inbox',
  forms: 'forms',
  products: 'products',
  categories: 'categories',
  brands: 'brands',
  attributes: 'attributes',
  quiz: 'quiz',
  orders: 'orders',
  coupons: 'coupons',
  'appearance/home-sections': 'appearance-home-sections',
  'appearance/hero': 'appearance-hero',
  'appearance/banners': 'appearance-banners',
  'appearance/menus': 'appearance-menus',
  'appearance/footer': 'appearance-footer',
  'appearance/overlays': 'appearance-overlays',
  gateways: 'gateways',
  shipping: 'shipping',
  sms: 'sms',
  accounting: 'accounting',
  customers: 'customers',
  'seo/audit': 'seo-audit',
  'seo/meta': 'seo-meta',
  'seo/technical': 'seo-technical',
  'seo/scripts': 'seo-scripts',
  'seo/404': 'seo-404',
  'growth/schedule': 'growth-schedule',
  'settings/general': 'settings-general',
  'settings/rules': 'settings-rules',
  'tools/import-export': 'tools-import-export',
  'tools/webhooks': 'tools-webhooks',
  'tools/audit': 'tools-audit',
  'tools/trash': 'tools-trash',
  'tools/backup': 'tools-backup',
  users: 'users-list',
  roles: 'users-roles',
  // Backwards-compatible aliases
  catalog: 'products',
  sales: 'orders',
  cms: 'appearance-home-sections',
  builder: 'pages',
  seo: 'seo-audit',
};

export function findMetaForKey(key: AdminTabKey): ResolvedAdminRoute {
  for (const grp of ADMIN_MENU_GROUPS) {
    if (grp.directKey === key) {
      return {
        key,
        groupId: grp.id,
        groupLabel: grp.label,
        label: grp.label,
        subtitle: grp.subtitle || '',
      };
    }
    const child = grp.children?.find((c) => c.id === key);
    if (child) {
      return {
        key,
        groupId: grp.id,
        groupLabel: grp.label,
        label: child.label,
        subtitle: child.subtitle,
      };
    }
  }
  const overview = ADMIN_MENU_GROUPS[0];
  return {
    key: 'overview',
    groupId: overview.id,
    groupLabel: overview.label,
    label: overview.label,
    subtitle: overview.subtitle || '',
  };
}

export function resolveAdminRoute(pathname: string): ResolvedAdminRoute {
  const clean = pathname.replace(/^\/admin\/?/, '').split('?')[0].replace(/\/+$/, '');
  const segments = clean.split('/').filter(Boolean);

  if (segments[0] === 'catalog' && segments[1] === 'product' && segments[2]) {
    return findMetaForKey(segments[2] === 'new' ? 'products-new' : 'products');
  }
  if (segments[0] === 'catalog' && segments[1] === 'category' && segments[2]) {
    return findMetaForKey('categories');
  }
  if (segments[0] === 'catalog' && segments[1] === 'brand' && segments[2]) {
    return findMetaForKey('brands');
  }
  if (segments[0] === 'catalog' && segments[1] === 'post' && segments[2]) {
    return findMetaForKey(segments[2] === 'new' ? 'posts-new' : 'posts');
  }
  if (segments[0] === 'sales' && segments[1] === 'coupon' && segments[2]) {
    return findMetaForKey(segments[2] === 'new' ? 'coupons-new' : 'coupons');
  }

  const key = ROUTE_PATH_MAP[clean] || 'overview';
  return findMetaForKey(key);
}
