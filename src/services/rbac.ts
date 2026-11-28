import { AdminTabKey } from '@/components/admin/adminMenu';
import {
  AdminPermission,
  AdminRoleDefinition,
  ManagedUser,
} from '@/types';
import { normalizeMobileNumber } from '@/utils/storefrontHelpers';

export const PERMISSION_LABELS: Record<AdminPermission, string> = {
  overview: 'پیشخوان و آمار کل',
  'posts.manage': 'مدیریت نوشته‌ها و مجله',
  'pages.manage': 'مدیریت برگه‌ها و لندینگ‌ها',
  'media.manage': 'کتابخانه رسانه و فایل‌ها',
  'catalog.read': 'مشاهده محصولات، دسته‌ها و برندها',
  'catalog.write': 'افزودن و ویرایش تکی محصولات/دسته‌ها',
  'catalog.bulk': 'ویرایش گروهی و ایمپورت/اکسپورت',
  'orders.read': 'مشاهده سفارش‌ها و مشتریان',
  'orders.write': 'تغییر وضعیت، رهگیری و چاپ سفارش',
  'coupons.manage': 'مدیریت کدهای تخفیف',
  'feedback.manage': 'مدیریت دیدگاه‌ها، پرسش‌ها و صندوق تماس',
  'forms.manage': 'فرم‌ساز اختصاصی و صندوق پاسخ‌ها',
  'appearance.manage': 'سفارشی‌ساز ظاهر، هدر، فوتر و پاپ‌آپ',
  payments_accounting: 'درگاه پرداخت، ارسال، پیامک و حسابداری',
  seo_growth: 'سئو، زمان‌بندی انتشار، اسکریپت‌ها و پایش ۴۰۴',
  'webhooks.manage': 'مدیریت وب‌هوک‌ها و لاگ ارسال',
  'users_roles.manage': 'مدیریت همکاران، نقش‌ها و لاگ فعالیت',
  settings_danger: 'تنظیمات عمومی، قوانین، زباله‌دان و بکاپ/بازنشانی',
};

export const ALL_PERMISSIONS = Object.keys(PERMISSION_LABELS) as AdminPermission[];

export const resolveUserPermissions = (
  user?: Pick<ManagedUser, 'roleId' | 'kind' | 'status' | 'permissionOverrides'> | null,
  roles: Pick<AdminRoleDefinition, 'id' | 'permissions'>[] = []
): Set<AdminPermission> => {
  if (!user || user.kind !== 'staff' || user.status !== 'active') {
    return new Set();
  }
  const role = roles.find((r) => r.id === user.roleId);
  return new Set<AdminPermission>([
    ...(role?.permissions || []),
    ...(user.permissionOverrides || []),
  ]);
};

export const hasPermission = (
  perms: Set<AdminPermission>,
  required: AdminPermission | AdminPermission[]
): boolean => {
  if (Array.isArray(required)) {
    return required.some((p) => perms.has(p));
  }
  return perms.has(required);
};

export const ROUTE_REQUIRED_PERMISSION: Partial<Record<AdminTabKey, AdminPermission>> = {
  overview: 'overview',
  posts: 'posts.manage',
  'posts-new': 'posts.manage',
  'posts-settings': 'posts.manage',
  media: 'media.manage',
  pages: 'pages.manage',
  'content-about-contact': 'pages.manage',
  'content-original': 'pages.manage',
  'content-routines': 'pages.manage',
  'content-commerce': 'pages.manage',
  'shop-pages': 'pages.manage',
  comments: 'feedback.manage',
  inbox: 'feedback.manage',
  forms: 'forms.manage',
  products: 'catalog.read',
  'products-new': 'catalog.write',
  categories: 'catalog.read',
  brands: 'catalog.read',
  attributes: 'catalog.read',
  quiz: 'catalog.write',
  orders: 'orders.read',
  coupons: 'coupons.manage',
  'coupons-new': 'coupons.manage',
  'appearance-home-sections': 'appearance.manage',
  'appearance-hero': 'appearance.manage',
  'appearance-banners': 'appearance.manage',
  'appearance-menus': 'appearance.manage',
  'appearance-footer': 'appearance.manage',
  'appearance-overlays': 'appearance.manage',
  gateways: 'payments_accounting',
  shipping: 'payments_accounting',
  sms: 'payments_accounting',
  accounting: 'payments_accounting',
  customers: 'orders.read',
  'seo-audit': 'seo_growth',
  'seo-meta': 'seo_growth',
  'seo-technical': 'seo_growth',
  'seo-scripts': 'seo_growth',
  'seo-404': 'seo_growth',
  'growth-schedule': 'seo_growth',
  'settings-general': 'settings_danger',
  'settings-rules': 'settings_danger',
  'tools-import-export': 'catalog.bulk',
  'tools-webhooks': 'webhooks.manage',
  'tools-audit': 'users_roles.manage',
  'tools-trash': 'settings_danger',
  'tools-backup': 'settings_danger',
  'users-list': 'users_roles.manage',
  'users-roles': 'users_roles.manage',
};

export const canAccessAdminRoute = (
  perms: Set<AdminPermission>,
  tabKey: AdminTabKey
): boolean => {
  const req = ROUTE_REQUIRED_PERMISSION[tabKey];
  if (!req) return true;
  return perms.has(req);
};

export const authenticateStaffCredentials = (
  users: ManagedUser[],
  identifier: string,
  passcode: string
): { ok: boolean; user?: ManagedUser; error?: string } => {
  const cleanId = identifier.trim();
  const cleanMob = normalizeMobileNumber(cleanId);
  if (!cleanId || !passcode.trim()) {
    return { ok: false, error: 'لطفاً نام کاربری/موبایل و رمز عبور را وارد کنید.' };
  }

  const match = users.find((u) => {
    if (u.kind !== 'staff') return false;
    if (u.username && u.username.toLowerCase() === cleanId.toLowerCase()) return true;
    if (u.email && u.email.toLowerCase() === cleanId.toLowerCase()) return true;
    if (cleanMob.length >= 9 && normalizeMobileNumber(u.mobile) === cleanMob) return true;
    return false;
  });

  if (!match) {
    return { ok: false, error: 'نام کاربری یا رمز عبور مدیریت معتبر نیست.' };
  }
  if (match.status === 'suspended') {
    return { ok: false, error: 'حساب همکار شما معلق شده است و امکان ورود ندارد.' };
  }
  if (!match.passcode || passcode !== match.passcode) {
    return { ok: false, error: 'نام کاربری یا رمز عبور مدیریت معتبر نیست.' };
  }

  return { ok: true, user: match };
};
