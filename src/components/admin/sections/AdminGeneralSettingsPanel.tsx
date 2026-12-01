import React, { useState } from 'react';
import { Globe, Image as ImageIcon, ShieldCheck, Sliders } from 'lucide-react';
import { useStorefrontStore } from '@/stores/useStorefrontStore';
import { useToastStore } from '@/stores/useToastStore';
import { SiteGeneralSettings } from '@/types';
import { ApiError, apiRequest, isApiEnabled } from '@/services/apiClient';
import { AdminPanel, FieldLabel, ToggleSwitch } from '../AdminPrimitives';
import { MediaPickerField } from '../editors/MediaPickerField';

export const AdminGeneralSettingsPanel: React.FC = () => {
  const { cms, seo, updateCms, updateSeo, isHydrated, isLoadingBootstrap, apiError, hydrateFromApi } = useStorefrontStore();
  const { showToast } = useToastStore();
  const [saving, setSaving] = useState(false);

  const settings: SiteGeneralSettings = cms.siteSettings || {
    siteTagline: 'خرید تخصصی لوازم آرایشی، مراقبت پوست و عطر اصل',
    siteDescription: cms.footer.aboutText,
    footerLogoUrl: cms.logoUrl,
    faviconUrl: cms.logoUrl,
    currencyLabel: 'تومان',
    dateFormat: 'shamsi',
    timezoneLabel: 'Asia/Tehran',
    defaultMetaTitleSuffix: seo.siteTitleSuffix || cms.siteName,
    defaultExcerptWords: 28,
    postsPerPage: 12,
    autoApproveReviews: false,
    autoApproveQna: false,
    enableProductCompare: true,
    enableRecentlyViewed: true,
    enableGuestTracking: true,
    enableBackInStockAlerts: true,
  };

  const patchSettings = (patch: Partial<SiteGeneralSettings>) => {
    updateCms((prev) => ({
      ...prev,
      siteSettings: {
        ...settings,
        ...patch,
      },
    }));
  };

  const notifySaved = async (msg = 'تنظیمات عمومی سایت ذخیره شد.') => {
    if (!isApiEnabled()) {
      showToast('تغییرات فقط در پیش‌نمایش اعمال شدند.', 'info');
      return;
    }
    const current = useStorefrontStore.getState().cms;
    setSaving(true);
    try {
      await apiRequest('/admin/cms/siteIdentity', {
        method: 'PUT',
        body: { payload: { siteName: current.siteName, logoUrl: current.logoUrl, siteSettings: current.siteSettings || settings } },
      });
      showToast(msg, 'success');
    } catch (error) {
      showToast(error instanceof ApiError ? error.detail : 'ذخیره تنظیمات انجام نشد.', 'error');
    } finally {
      setSaving(false);
    }
  };

  if (isApiEnabled() && (!isHydrated || isLoadingBootstrap || apiError)) {
    return <AdminPanel title="تنظیمات عمومی فروشگاه">
      <p role="status" className="text-sm">{apiError || 'در حال دریافت تنظیمات از سرور…'}</p>
      {apiError && <button type="button" className="mt-3 rounded-lg border px-3 py-2 text-sm" onClick={() => void hydrateFromApi()}>تلاش دوباره</button>}
    </AdminPanel>;
  }

  return (
    <div className="space-y-5">
      {/* 1. Site Identity & Logos */}
      <AdminPanel
        title="هویت سایت، نام فروشگاه، شعار و لوگوها"
        subtitle="کنترل سراسری نام برند، توضیحات پایه، لوگوی هدر و فوتر و آیکون تب مرورگر (Favicon) در کل سایت"
        actions={
          <button
            type="button"
            onClick={() => notifySaved()}
            disabled={saving}
            className="min-h-[38px] px-4 rounded-[8px] bg-[#9E1E5D] hover:bg-[#83194F] text-white text-xs font-bold inline-flex items-center gap-1.5"
          >
            <Globe className="w-4 h-4" aria-hidden="true" />
            <span>ذخیره و اعمال آنی</span>
          </button>
        }
      >
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
          <FieldLabel htmlFor="gs-name" label="نام رسمی سایت / فروشگاه">
            <input
              id="gs-name"
              type="text"
              value={cms.siteName}
              onChange={(e) =>
                updateCms((prev) => ({ ...prev, siteName: e.target.value }))
              }
              className="w-full h-10 rounded-[8px] border border-[#E5DDE1] bg-[#FCFAF8] px-3 font-bold text-[#171517]"
            />
          </FieldLabel>

          <FieldLabel htmlFor="gs-tagline" label="شعار کوتاه سایت (Tagline)">
            <input
              id="gs-tagline"
              type="text"
              value={settings.siteTagline}
              onChange={(e) => patchSettings({ siteTagline: e.target.value })}
              className="w-full h-10 rounded-[8px] border border-[#E5DDE1] bg-[#FCFAF8] px-3 text-[#171517]"
            />
          </FieldLabel>

          <div className="md:col-span-2">
            <FieldLabel
              htmlFor="gs-desc"
              label="توضیحات کلی سایت (Meta Fallback و معرفی پیش‌فرض)"
            >
              <textarea
                id="gs-desc"
                rows={3}
                value={settings.siteDescription}
                onChange={(e) => patchSettings({ siteDescription: e.target.value })}
                className="w-full rounded-[8px] border border-[#E5DDE1] bg-[#FCFAF8] p-3 leading-relaxed text-[#171517]"
              />
            </FieldLabel>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-5 mt-5 border-t border-[#F2ECEF]">
          <MediaPickerField
            id="gs-logo-main"
            label="لوگوی اصلی هدر و پنل مدیریت"
            value={cms.logoUrl || '/dow-assets/logo.png'}
            onChange={(url) =>
              updateCms((prev) => ({
                ...prev,
                logoUrl: url,
              }))
            }
          />

          <MediaPickerField
            id="gs-logo-footer"
            label="لوگوی فوتر (نسخه روشن/جایگزین)"
            value={settings.footerLogoUrl || cms.logoUrl || '/dow-assets/logo.png'}
            onChange={(url) => patchSettings({ footerLogoUrl: url })}
          />

          <MediaPickerField
            id="gs-favicon"
            label="فایکون مرورگر (Favicon 32x32 / PNG)"
            value={settings.faviconUrl || '/dow-assets/logo.png'}
            onChange={(url) => patchSettings({ faviconUrl: url })}
          />
        </div>
      </AdminPanel>

      {/* 2. Reading, Localization & SEO Defaults */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        <AdminPanel
          className="lg:col-span-6"
          title="فرمت نمایش، خواندن و پیش‌فرض‌های سئو"
          subtitle="مشابه بخش General و Reading در وردپرس برای یکدستی تاریخ، عنوان صفحات و آرشیو"
          actions={<Sliders className="w-4 h-4 text-[#9E1E5D]" aria-hidden="true" />}
        >
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
            <FieldLabel htmlFor="gs-suffix" label="پسوند پیش‌فرض عنوان صفحات (Title Suffix)">
              <input
                id="gs-suffix"
                type="text"
                value={settings.defaultMetaTitleSuffix}
                onChange={(e) => {
                  const val = e.target.value;
                  patchSettings({ defaultMetaTitleSuffix: val });
                  updateSeo((prev) => ({ ...prev, siteTitleSuffix: val }));
                }}
                className="w-full h-10 rounded-[8px] border border-[#E5DDE1] bg-[#FCFAF8] px-3"
              />
            </FieldLabel>

            <FieldLabel htmlFor="gs-curr" label="برچسب واحد پول">
              <input
                id="gs-curr"
                type="text"
                value={settings.currencyLabel}
                onChange={(e) => patchSettings({ currencyLabel: e.target.value })}
                className="w-full h-10 rounded-[8px] border border-[#E5DDE1] bg-[#FCFAF8] px-3"
              />
            </FieldLabel>

            <FieldLabel htmlFor="gs-datefmt" label="فرمت پیش‌فرض تاریخ">
              <select
                id="gs-datefmt"
                value={settings.dateFormat}
                onChange={(e) =>
                  patchSettings({
                    dateFormat: e.target.value as SiteGeneralSettings['dateFormat'],
                  })
                }
                className="w-full h-10 rounded-[8px] border border-[#E5DDE1] bg-[#FCFAF8] px-2.5"
              >
                <option value="shamsi">تقویم شمسی (ایران)</option>
                <option value="iso">تقویم میلادی استاندارد (ISO)</option>
              </select>
            </FieldLabel>

            <FieldLabel htmlFor="gs-tz" label="منطقه زمانی زمان‌بندی کمپین‌ها">
              <input
                id="gs-tz"
                type="text"
                dir="ltr"
                value={settings.timezoneLabel}
                onChange={(e) => patchSettings({ timezoneLabel: e.target.value })}
                className="w-full h-10 rounded-[8px] border border-[#E5DDE1] bg-[#FCFAF8] px-3 text-left"
              />
            </FieldLabel>

            <FieldLabel htmlFor="gs-ppp" label="تعداد مقاله در هر صفحه مجله">
              <input
                id="gs-ppp"
                type="number"
                min={4}
                max={48}
                dir="ltr"
                value={settings.postsPerPage}
                onChange={(e) =>
                  patchSettings({ postsPerPage: Math.max(4, Number(e.target.value)) })
                }
                className="w-full h-10 rounded-[8px] border border-[#E5DDE1] bg-[#FCFAF8] px-3 text-left"
              />
            </FieldLabel>

            <FieldLabel htmlFor="gs-exw" label="تعداد کلمات پیش‌فرض خلاصه مقاله">
              <input
                id="gs-exw"
                type="number"
                min={10}
                max={100}
                dir="ltr"
                value={settings.defaultExcerptWords}
                onChange={(e) =>
                  patchSettings({
                    defaultExcerptWords: Math.max(10, Number(e.target.value)),
                  })
                }
                className="w-full h-10 rounded-[8px] border border-[#E5DDE1] bg-[#FCFAF8] px-3 text-left"
              />
            </FieldLabel>
          </div>
        </AdminPanel>

        <AdminPanel
          className="lg:col-span-6"
          title="امکانات تعاملی و بررسی دیدگاه/مشتری در ویترین"
          subtitle="کنترل آنی قابلیت‌های پایه فروشگاه و تایید خودکار نظرات و پرسش‌ها"
          actions={<ShieldCheck className="w-4 h-4 text-[#08794C]" aria-hidden="true" />}
        >
          <div>
            <ToggleSwitch
              id="gs-cmp"
              label="فعال‌سازی سیستم مقایسه محصولات (/compare)"
              description="دکمه مقایسه کنار محصولات نمایش داده شود و خریدار تا ۴ کالا را مقایسه کند."
              checked={settings.enableProductCompare}
              onChange={(val) => {
                patchSettings({ enableProductCompare: val });
                notifySaved();
              }}
            />
            <ToggleSwitch
              id="gs-rv"
              label="نمایش لیست «بازدیدهای اخیر» برای کاربر"
              description="محصولات اخیر دیده‌شده در صفحه محصول و پنل مشتری ذخیره و نمایش یابند."
              checked={settings.enableRecentlyViewed}
              onChange={(val) => {
                patchSettings({ enableRecentlyViewed: val });
                notifySaved();
              }}
            />
            <ToggleSwitch
              id="gs-trk"
              label="پیگیری سفارش مهمان با کد سفارش (/track-order)"
              description="اجازه پیگیری وضعیت سفارش بدون نیاز به ورود با شماره سفارش و موبایل."
              checked={settings.enableGuestTracking}
              onChange={(val) => {
                patchSettings({ enableGuestTracking: val });
                notifySaved();
              }}
            />
            <ToggleSwitch
              id="gs-bis"
              label="فرم «خبرم کن وقتی موجود شد» برای کالاهای ناموجود"
              description="ثبت شماره یا ایمیل مشتریان هنگام ناموجود بودن کالا یا شید خاص."
              checked={settings.enableBackInStockAlerts}
              onChange={(val) => {
                patchSettings({ enableBackInStockAlerts: val });
                notifySaved();
              }}
            />
            <ToggleSwitch
              id="gs-auto-rev"
              label="تایید خودکار دیدگاه‌های جدید محصول (بدون صف انتظار)"
              checked={settings.autoApproveReviews}
              onChange={(val) => {
                patchSettings({ autoApproveReviews: val });
                notifySaved();
              }}
            />
            <ToggleSwitch
              id="gs-auto-qna"
              label="تایید خودکار پرسش‌های جدید کاربران (Q&A)"
              checked={settings.autoApproveQna}
              onChange={(val) => {
                patchSettings({ autoApproveQna: val });
                notifySaved();
              }}
            />
          </div>
        </AdminPanel>
      </div>
    </div>
  );
};
