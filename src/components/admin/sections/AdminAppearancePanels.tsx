import React, { useState } from 'react';
import { ArrowDown, ArrowUp, History, Plus, Trash2 } from 'lucide-react';
import { useStorefrontStore } from '@/stores/useStorefrontStore';
import { useToastStore } from '@/stores/useToastStore';
import { CmsConfig, ConditionalPopupRule, FloatingWidgetConfig, NavLinkItem } from '@/types';
import { toFa } from '@/utils/formatters';
import { AdminPanel, FieldLabel, StatusBadge, ToggleSwitch } from '../AdminPrimitives';
import { PublishScheduleFields } from '../PublishScheduleFields';
import { RevisionsModal } from '../RevisionsModal';
import { MediaPickerField } from '../editors/MediaPickerField';
import { appearanceSections } from '@/services/cmsAppearance';
import { ApiError, apiRequest, isApiEnabled } from '@/services/apiClient';

export type AppearanceView =
  | 'home-sections'
  | 'hero'
  | 'banners'
  | 'menus'
  | 'footer'
  | 'overlays';

interface AdminAppearancePanelsProps {
  view: AppearanceView;
}

export const AdminAppearancePanels: React.FC<AdminAppearancePanelsProps> = ({
  view,
}) => {
  const [saving, setSaving] = useState(false);
  const { showToast } = useToastStore();
  const { isHydrated, isLoadingBootstrap, apiError, hydrateFromApi } = useStorefrontStore();
  const publish = async () => {
    const cms = useStorefrontStore.getState().cms;
    const payload = Object.fromEntries(appearanceSections[view].map(key => [key, cms[key]]));
    setSaving(true);
    try {
      await apiRequest(`/admin/cms/appearance-${view}`, { method: 'PUT', body: { payload } });
      showToast('تغییرات ویترین در سرور ذخیره شد.', 'success');
    } catch (error) {
      showToast(error instanceof ApiError ? error.detail : 'انتشار تغییرات انجام نشد.', 'error');
    } finally { setSaving(false); }
  };

  if (isApiEnabled() && (!isHydrated || isLoadingBootstrap || apiError)) {
    return <AdminPanel title="تنظیمات ویترین">
      <p role="status" className="text-sm">{apiError || 'در حال دریافت تنظیمات از سرور…'}</p>
      {apiError && <button type="button" className="mt-3 rounded-lg border px-3 py-2 text-sm" onClick={() => void hydrateFromApi()}>تلاش دوباره</button>}
    </AdminPanel>;
  }

  return (
    <div className="space-y-5">
      {isApiEnabled() && <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border bg-white p-3">
        <p className="text-xs text-[#595452]">برای اعمال تغییرات در ویترین، این بخش را منتشر کنید.</p>
        <button type="button" disabled={saving} onClick={() => void publish()} className="min-h-10 rounded-lg bg-[#9E1E5D] px-4 text-sm text-white disabled:opacity-50">
          {saving ? 'در حال انتشار…' : 'انتشار تغییرات ویترین'}
        </button>
      </div>}
      <AppearanceEditor key={view} view={view} />
    </div>
  );
};

const AppearanceEditor: React.FC<AdminAppearancePanelsProps> = ({
  view,
}) => {
  const { cms, products, customPages, customForms, updateCms, reorderHomeSection } =
    useStorefrontStore();
  const { showToast } = useToastStore();
  const [revisionsOpen, setRevisionsOpen] = useState(false);

  const notifySaved = (msg = 'تنظیمات ویترین در فروشگاه اعمال شد.') => {
    showToast(isApiEnabled() ? 'تغییر در پیش‌نمایش ثبت شد. برای انتشار، بخش را ذخیره کنید.' : msg, 'info');
  };

  const addSlide = () => {
    updateCms((prev) => ({
      ...prev,
      heroSlides: [
        ...prev.heroSlides,
        {
          id: `slide-${Date.now()}`,
          kicker: 'پیشنهاد جدید',
          title: 'تیتر اسلاید جدید بیوتی لند',
          description: 'توضیح کوتاه معرفی کالا یا کمپین فصلی.',
          image: '/dow-assets/hero.webp',
          ctaText: 'مشاهده محصولات',
          link: '/shop',
          bgColor: '#F0E3DB',
        },
      ],
    }));
    notifySaved('اسلاید جدید به اسلایدر صفحه اول اضافه شد.');
  };

  const handleMenuListChange = (
    field: 'headerNav' | 'footerQuickLinks' | 'footerImportantLinks',
    nextList: NavLinkItem[]
  ) => {
    updateCms((prev) => ({ ...prev, [field]: nextList }));
  };

  const moveNavItem = (
    field: 'headerNav' | 'footerQuickLinks' | 'footerImportantLinks',
    idx: number,
    dir: 'up' | 'down'
  ) => {
    const list = [...cms[field]];
    const swap = dir === 'up' ? idx - 1 : idx + 1;
    if (swap < 0 || swap >= list.length) return;
    [list[idx], list[swap]] = [list[swap], list[idx]];
    handleMenuListChange(field, list);
  };

  const quickPageDestinations = [
    { label: 'صفحه اصلی (/)', url: '/' },
    { label: 'فروشگاه (/shop)', url: '/shop' },
    { label: 'برندها (/brands)', url: '/brands' },
    { label: 'مجله و بلاگ (/blog)', url: '/blog' },
    { label: 'درباره ما (/about)', url: '/about' },
    { label: 'تماس با ما (/contact)', url: '/contact' },
    { label: 'محصولات اورجینال (/original-products)', url: '/original-products' },
    { label: 'روتین پوستی (/routine/skin)', url: '/routine/skin' },
    ...customPages.map((p) => ({
      label: `برگه: ${p.title} (/page/${p.slug})`,
      url: `/page/${p.slug}`,
    })),
  ];

  const renderMenuEditor = (
    title: string,
    subtitle: string,
    field: 'headerNav' | 'footerQuickLinks' | 'footerImportantLinks'
  ) => {
    const items = cms[field];
    return (
      <AdminPanel
        title={title}
        subtitle={subtitle}
        actions={
          <button
            type="button"
            onClick={() => {
              handleMenuListChange(field, [
                ...items,
                {
                  id: `nav-${Date.now()}`,
                  label: 'آیتم جدید منو',
                  url: customPages[0] ? `/page/${customPages[0].slug}` : '/shop',
                  visible: true,
                },
              ]);
              notifySaved('لینک جدید به منو اضافه شد.');
            }}
            className="min-h-[36px] px-3 rounded-[8px] bg-[#9E1E5D] hover:bg-[#83194F] text-white text-xs font-bold inline-flex items-center gap-1"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>افزودن لینک</span>
          </button>
        }
      >
        <div className="space-y-3">
          {items.map((item, idx) => (
            <div
              key={item.id}
              className="p-3 rounded-[12px] border border-[#EAE2E6] bg-[#FCFAF8] grid grid-cols-1 md:grid-cols-12 gap-2.5 items-center text-xs"
            >
              <div className="md:col-span-3">
                <input
                  type="text"
                  aria-label="عنوان لینک منو"
                  value={item.label}
                  onChange={(e) =>
                    handleMenuListChange(
                      field,
                      items.map((it) =>
                        it.id === item.id ? { ...it, label: e.target.value } : it
                      )
                    )
                  }
                  className="w-full h-9 rounded-[8px] border border-[#E5DDE1] bg-white px-2.5 font-bold"
                />
              </div>

              <div className="md:col-span-4">
                <input
                  type="text"
                  dir="ltr"
                  aria-label="نشانی مسیر لینک"
                  value={item.url}
                  onChange={(e) =>
                    handleMenuListChange(
                      field,
                      items.map((it) =>
                        it.id === item.id ? { ...it, url: e.target.value } : it
                      )
                    )
                  }
                  className="w-full h-9 rounded-[8px] border border-[#E5DDE1] bg-white px-2.5 text-left"
                />
              </div>

              <div className="md:col-span-2">
                <select
                  aria-label="انتخاب مقصد آماده"
                  value=""
                  onChange={(e) => {
                    if (!e.target.value) return;
                    handleMenuListChange(
                      field,
                      items.map((it) =>
                        it.id === item.id ? { ...it, url: e.target.value } : it
                      )
                    );
                  }}
                  className="w-full h-9 rounded-[8px] border border-[#E5DDE1] bg-white px-2 text-[11px]"
                >
                  <option value="">انتخاب برگه...</option>
                  {quickPageDestinations.map((dest) => (
                    <option key={dest.url} value={dest.url}>
                      {dest.label}
                    </option>
                  ))}
                </select>
              </div>

              <div className="md:col-span-3 flex items-center justify-end gap-1.5 flex-wrap">
                <button
                  type="button"
                  onClick={() =>
                    handleMenuListChange(
                      field,
                      items.map((it) =>
                        it.id === item.id
                          ? { ...it, openInNewTab: !it.openInNewTab }
                          : it
                      )
                    )
                  }
                  title="باز شدن در تب جدید"
                  className={`h-8 px-2 rounded-[7px] text-[10px] font-bold border ${
                    item.openInNewTab
                      ? 'bg-[#FFF0F7] border-[#F7B9D8] text-[#9E1E5D]'
                      : 'bg-white border-[#E5DDE1] text-[#6D666A]'
                  }`}
                >
                  تب جدید
                </button>
                <button
                  type="button"
                  onClick={() =>
                    handleMenuListChange(
                      field,
                      items.map((it) =>
                        it.id === item.id ? { ...it, visible: !it.visible } : it
                      )
                    )
                  }
                  className={`h-8 px-2.5 rounded-[7px] text-[11px] font-bold border ${
                    item.visible
                      ? 'bg-[#EEFDF5] border-[#B6E9CE] text-[#035A30]'
                      : 'bg-white border-[#E5DDE1] text-[#6D666A]'
                  }`}
                >
                  {item.visible ? 'نمایش' : 'مخفی'}
                </button>
                <button
                  type="button"
                  disabled={idx === 0}
                  onClick={() => moveNavItem(field, idx, 'up')}
                  aria-label="بالا"
                  className="w-8 h-8 rounded-[7px] border border-[#E5DDE1] bg-white disabled:opacity-40 flex items-center justify-center"
                >
                  <ArrowUp className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  disabled={idx === items.length - 1}
                  onClick={() => moveNavItem(field, idx, 'down')}
                  aria-label="پایین"
                  className="w-8 h-8 rounded-[7px] border border-[#E5DDE1] bg-white disabled:opacity-40 flex items-center justify-center"
                >
                  <ArrowDown className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  aria-label={`حذف ${item.label}`}
                  onClick={() => {
                    handleMenuListChange(
                      field,
                      items.filter((it) => it.id !== item.id)
                    );
                    notifySaved('آیتم از منو حذف شد.');
                  }}
                  className="w-8 h-8 rounded-[7px] border border-[#FCA5A5] bg-[#FEE2E2] text-[#B91C1C] flex items-center justify-center"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          ))}
        </div>
      </AdminPanel>
    );
  };

  if (view === 'home-sections') {
    return (
      <div className="space-y-5">
        <AdminPanel
          title="کنترل چیدمان، عناوین، زیرتیتر و تعداد نمایش ۱۲ بخش صفحه اصلی"
          subtitle="هر بخش را جابجا یا مخفی کنید، تیتر، توضیح کوتاه، متن دکمه مشاهده همه و سقف تعداد کارت‌ها را مستقیماً تغییر دهید"
          actions={
            <button
              type="button"
              onClick={() => setRevisionsOpen(true)}
              className="min-h-[36px] px-3 rounded-[8px] border border-[#E5DDE1] bg-white hover:border-[#9E1E5D] text-xs font-bold inline-flex items-center gap-1.5"
            >
              <History className="w-3.5 h-3.5 text-[#9E1E5D]" />
              <span>تاریخچه نسخه‌های ظاهر (CMS)</span>
            </button>
          }
        >
          <div className="divide-y divide-[#F2ECEF]">
            {cms.homeSections.map((section, idx) => (
              <div
                key={section.id}
                className="py-4 space-y-3"
              >
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <span className="w-7 h-7 rounded-[8px] bg-[#FCFAF8] border border-[#E5DDE1] text-xs font-extrabold text-[#595452] flex items-center justify-center">
                      {toFa(idx + 1)}
                    </span>
                    <div className="min-w-0">
                      <p className="text-xs sm:text-sm font-extrabold text-[#171517]">
                        {section.label}
                      </p>
                      <p className="text-[11px] text-[#6D666A]" dir="ltr">
                        section:{section.id}
                      </p>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <StatusBadge
                      tone={section.visible ? 'success' : 'neutral'}
                      label={section.visible ? 'فعال در صفحه اول' : 'مخفی'}
                    />
                    <button
                      type="button"
                      disabled={idx === 0}
                      onClick={() => {
                        reorderHomeSection(idx, 'up');
                        notifySaved('چیدمان صفحه اصلی به‌روزرسانی شد.');
                      }}
                      aria-label={`انتقال ${section.label} به بالا`}
                      className="w-9 h-9 rounded-[8px] border border-[#E5DDE1] bg-white hover:border-[#9E1E5D] disabled:opacity-40 flex items-center justify-center"
                    >
                      <ArrowUp className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      disabled={idx === cms.homeSections.length - 1}
                      onClick={() => {
                        reorderHomeSection(idx, 'down');
                        notifySaved('چیدمان صفحه اصلی به‌روزرسانی شد.');
                      }}
                      aria-label={`انتقال ${section.label} به پایین`}
                      className="w-9 h-9 rounded-[8px] border border-[#E5DDE1] bg-white hover:border-[#9E1E5D] disabled:opacity-40 flex items-center justify-center"
                    >
                      <ArrowDown className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        updateCms((prev) => ({
                          ...prev,
                          homeSections: prev.homeSections.map((s) =>
                            s.id === section.id ? { ...s, visible: !s.visible } : s
                          ),
                        }));
                        notifySaved();
                      }}
                      className={`min-h-[36px] px-3 rounded-[8px] text-xs font-bold border transition-colors ${
                        section.visible
                          ? 'border-[#E5DDE1] text-[#595452] hover:bg-[#FEE2E2] hover:text-[#B91C1C]'
                          : 'border-[#08794C] bg-[#EEFDF5] text-[#08794C]'
                      }`}
                    >
                      {section.visible ? 'مخفی کن' : 'نمایش بده'}
                    </button>
                  </div>
                </div>

                {/* Full Section Controls Grid */}
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2.5 text-[11px] bg-[#FCFAF8] border border-[#EAE2E6] rounded-[12px] p-3">
                  <div className="space-y-1">
                    <span className="text-[#6D666A] font-bold block">تیتر بخش</span>
                    <input
                      type="text"
                      aria-label={`تیتر سفارشی ${section.label}`}
                      placeholder="تیتر پیش‌فرض"
                      value={section.titleOverride || ''}
                      onChange={(e) =>
                        updateCms((prev) => ({
                          ...prev,
                          homeSections: prev.homeSections.map((s) =>
                            s.id === section.id
                              ? { ...s, titleOverride: e.target.value }
                              : s
                          ),
                        }))
                      }
                      className="w-full h-9 rounded-[8px] border border-[#E5DDE1] bg-white px-2.5 text-[#171517]"
                    />
                  </div>
                  <div className="space-y-1">
                    <span className="text-[#6D666A] font-bold block">زیرعنوان / توضیح</span>
                    <input
                      type="text"
                      aria-label={`زیرعنوان ${section.label}`}
                      placeholder="توضیح زیر تیتر..."
                      value={section.subtitle || ''}
                      onChange={(e) =>
                        updateCms((prev) => ({
                          ...prev,
                          homeSections: prev.homeSections.map((s) =>
                            s.id === section.id
                              ? { ...s, subtitle: e.target.value }
                              : s
                          ),
                        }))
                      }
                      className="w-full h-9 rounded-[8px] border border-[#E5DDE1] bg-white px-2.5 text-[#171517]"
                    />
                  </div>
                  <div className="space-y-1">
                    <span className="text-[#6D666A] font-bold block">متن دکمه مشاهده همه</span>
                    <input
                      type="text"
                      aria-label={`متن دکمه ${section.label}`}
                      placeholder="مشاهده همه"
                      value={section.ctaText || ''}
                      onChange={(e) =>
                        updateCms((prev) => ({
                          ...prev,
                          homeSections: prev.homeSections.map((s) =>
                            s.id === section.id
                              ? { ...s, ctaText: e.target.value }
                              : s
                          ),
                        }))
                      }
                      className="w-full h-9 rounded-[8px] border border-[#E5DDE1] bg-white px-2.5 text-[#171517]"
                    />
                  </div>
                  <div className="space-y-1">
                    <span className="text-[#6D666A] font-bold block">لینک دکمه</span>
                    <input
                      type="text"
                      dir="ltr"
                      aria-label={`لینک دکمه ${section.label}`}
                      placeholder="/shop"
                      value={section.ctaLink || ''}
                      onChange={(e) =>
                        updateCms((prev) => ({
                          ...prev,
                          homeSections: prev.homeSections.map((s) =>
                            s.id === section.id
                              ? { ...s, ctaLink: e.target.value }
                              : s
                          ),
                        }))
                      }
                      className="w-full h-9 rounded-[8px] border border-[#E5DDE1] bg-white px-2.5 text-left text-[#171517]"
                    />
                    {section.ctaLink && (
                      <label className="inline-flex items-center gap-1 text-[10px] font-bold text-[#595452] cursor-pointer pt-0.5">
                        <input
                          type="checkbox"
                          checked={Boolean(section.ctaNewTab)}
                          onChange={(e) =>
                            updateCms((prev) => ({
                              ...prev,
                              homeSections: prev.homeSections.map((s) =>
                                s.id === section.id
                                  ? { ...s, ctaNewTab: e.target.checked }
                                  : s
                              ),
                            }))
                          }
                        />
                        <span>تب جدید</span>
                      </label>
                    )}
                  </div>
                  <div className="space-y-1">
                    <span className="text-[#6D666A] font-bold block">تعداد آیتم نمایشی</span>
                    <input
                      type="number"
                      min={1}
                      max={24}
                      dir="ltr"
                      aria-label={`تعداد آیتم ${section.label}`}
                      value={section.itemLimit ?? ''}
                      placeholder="پیش‌فرض"
                      onChange={(e) =>
                        updateCms((prev) => ({
                          ...prev,
                          homeSections: prev.homeSections.map((s) =>
                            s.id === section.id
                              ? {
                                  ...s,
                                  itemLimit: e.target.value
                                    ? Math.max(1, Number(e.target.value))
                                    : undefined,
                                }
                              : s
                          ),
                        }))
                      }
                      className="w-full h-9 rounded-[8px] border border-[#E5DDE1] bg-white px-2.5 text-left text-[#171517]"
                    />
                  </div>
                </div>
              </div>
            ))}
          </div>
        </AdminPanel>

        <AdminPanel
          title="تنظیمات بخش پیشنهادات شگفت‌انگیز (Flash Deals)"
          subtitle="برچسب کمپین، شمارش‌معکوس و نمایش تایمر روی اسلایدر شگفت‌انگیز"
        >
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs items-end">
            <FieldLabel htmlFor="fd-tag" label="برچسب کمپین (Tag Line)">
              <input
                id="fd-tag"
                type="text"
                value={cms.flashDeals?.tagLine || ''}
                onChange={(e) =>
                  updateCms((prev) => ({
                    ...prev,
                    flashDeals: {
                      tagLine: e.target.value,
                      countdownHours: prev.flashDeals?.countdownHours ?? 24,
                      showTimer: prev.flashDeals?.showTimer ?? false,
                    },
                  }))
                }
                className="w-full h-10 rounded-[8px] border border-[#E5DDE1] bg-[#FCFAF8] px-3"
              />
            </FieldLabel>
            <FieldLabel htmlFor="fd-hrs" label="مدت تایمر (ساعت)">
              <input
                id="fd-hrs"
                type="number"
                min={1}
                max={168}
                dir="ltr"
                value={cms.flashDeals?.countdownHours ?? 24}
                onChange={(e) =>
                  updateCms((prev) => ({
                    ...prev,
                    flashDeals: {
                      tagLine: prev.flashDeals?.tagLine || 'تخفیف ویژه زمان‌دار',
                      countdownHours: Math.max(1, Number(e.target.value)),
                      showTimer: prev.flashDeals?.showTimer ?? false,
                    },
                  }))
                }
                className="w-full h-10 rounded-[8px] border border-[#E5DDE1] bg-[#FCFAF8] px-3 text-left"
              />
            </FieldLabel>
            <ToggleSwitch
              id="fd-show-timer"
              label="نمایش شمارش‌معکوس روی بخش شگفت‌انگیز"
              checked={Boolean(cms.flashDeals?.showTimer)}
              onChange={(val) =>
                updateCms((prev) => ({
                  ...prev,
                  flashDeals: {
                    tagLine: prev.flashDeals?.tagLine || 'تخفیف ویژه زمان‌دار',
                    countdownHours: prev.flashDeals?.countdownHours ?? 24,
                    showTimer: val,
                  },
                }))
              }
            />
          </div>
        </AdminPanel>

        <RevisionsModal
          isOpen={revisionsOpen}
          onClose={() => setRevisionsOpen(false)}
          entityKind="cms"
          entityId="site-cms"
          entityTitle="سفارشی‌ساز ظاهر و صفحه اصلی"
          currentSnapshot={cms}
          onRestore={(restored) => updateCms(() => restored as CmsConfig)}
        />
      </div>
    );
  }

  if (view === 'hero') {
    return (
      <div className="space-y-5">
        <AdminPanel
          title="نوار اطلاع‌رسانی بالای هدر و ویدیوی پس‌زمینه هیرو"
          subtitle="این نوار رنگی در بالای صفحه برای تمام مشتریان نمایش داده می‌شود"
        >
          <div className="space-y-4">
            <ToggleSwitch
              id="cms-ann-enabled"
              label="نمایش نوار اطلاع‌رسانی بالای هدر"
              description="در صورت غیرفعال‌سازی، نوار تبلیغاتی بالای منوی اصلی برداشته می‌شود."
              checked={cms.announcement.enabled}
              onChange={(checked) => {
                updateCms((prev) => ({
                  ...prev,
                  announcement: { ...prev.announcement, enabled: checked },
                }));
                notifySaved();
              }}
            />

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <FieldLabel htmlFor="cms-ann-text" label="متن نوار اعلان">
                <input
                  id="cms-ann-text"
                  type="text"
                  value={cms.announcement.text}
                  onChange={(e) =>
                    updateCms((prev) => ({
                      ...prev,
                      announcement: { ...prev.announcement, text: e.target.value },
                    }))
                  }
                  className="w-full h-10 rounded-[8px] border border-[#E5DDE1] bg-[#FCFAF8] px-3 text-xs text-[#171517]"
                />
              </FieldLabel>

              <FieldLabel htmlFor="cms-ann-link" label="مسیر لینک هدف">
                <div className="space-y-1.5">
                  <input
                    id="cms-ann-link"
                    type="text"
                    dir="ltr"
                    value={cms.announcement.link}
                    onChange={(e) =>
                      updateCms((prev) => ({
                        ...prev,
                        announcement: { ...prev.announcement, link: e.target.value },
                      }))
                    }
                    className="w-full h-10 rounded-[8px] border border-[#E5DDE1] bg-[#FCFAF8] px-3 text-xs text-left text-[#171517]"
                  />
                  <label className="inline-flex items-center gap-1.5 text-[11px] font-bold text-[#595452] cursor-pointer">
                    <input
                      type="checkbox"
                      checked={Boolean(cms.announcement.openInNewTab)}
                      onChange={(e) =>
                        updateCms((prev) => ({
                          ...prev,
                          announcement: {
                            ...prev.announcement,
                            openInNewTab: e.target.checked,
                          },
                        }))
                      }
                    />
                    <span>باز شدن در تب جدید</span>
                  </label>
                </div>
              </FieldLabel>

              <FieldLabel htmlFor="cms-ann-color" label="رنگ پس‌زمینه نوار">
                <div className="flex items-center gap-2">
                  <input
                    id="cms-ann-color"
                    type="color"
                    value={cms.announcement.bgColor || '#C03479'}
                    onChange={(e) =>
                      updateCms((prev) => ({
                        ...prev,
                        announcement: { ...prev.announcement, bgColor: e.target.value },
                      }))
                    }
                    className="w-12 h-10 rounded-[8px] border border-[#E5DDE1] bg-white p-1 cursor-pointer"
                  />
                  <input
                    type="text"
                    dir="ltr"
                    aria-label="کد رنگ هگز نوار"
                    value={cms.announcement.bgColor}
                    onChange={(e) =>
                      updateCms((prev) => ({
                        ...prev,
                        announcement: { ...prev.announcement, bgColor: e.target.value },
                      }))
                    }
                    className="flex-1 h-10 rounded-[8px] border border-[#E5DDE1] bg-[#FCFAF8] px-3 text-xs text-left"
                  />
                </div>
              </FieldLabel>
            </div>

            <div className="pt-2 border-t border-[#F2ECEF]">
              <FieldLabel
                htmlFor="cms-hero-video"
                label="ویدیو پس‌زمینه لوپ هیرو (کامنت ۳۳ - اختیاری)"
                hint="مسیر فایل MP4/WebM برای پخش محیطی زیر اسلایدر"
              >
                <input
                  id="cms-hero-video"
                  type="text"
                  dir="ltr"
                  placeholder="/dow-assets/hero-ambient.mp4"
                  value={cms.heroVideoUrl}
                  onChange={(e) =>
                    updateCms((prev) => ({ ...prev, heroVideoUrl: e.target.value }))
                  }
                  className="w-full h-10 rounded-[8px] border border-[#E5DDE1] bg-[#FCFAF8] px-3 text-xs text-left"
                />
              </FieldLabel>
            </div>
          </div>
        </AdminPanel>

        <AdminPanel
          title={`اسلایدهای بخش اول (${toFa(cms.heroSlides.length)} اسلاید)`}
          subtitle="متن، تصویر، لینک دکمه و رنگ پس‌زمینه هر اسلاید بلافاصله روی صفحه اول اعمال می‌شود"
          actions={
            <button
              type="button"
              onClick={addSlide}
              className="min-h-[38px] px-3.5 rounded-[8px] bg-[#9E1E5D] hover:bg-[#83194F] text-white text-xs font-bold inline-flex items-center gap-1.5"
            >
              <Plus className="w-4 h-4" />
              <span>افزودن اسلاید</span>
            </button>
          }
        >
          <div className="space-y-4">
            {cms.heroSlides.map((slide, sIdx) => (
              <div
                key={slide.id}
                className="p-4 rounded-[14px] border border-[#EAE2E6] bg-[#FCFAF8] space-y-3"
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2.5">
                    <img
                      src={slide.image}
                      alt={slide.title}
                      className="w-12 h-9 rounded object-cover border border-[#EAE2E6]"
                    />
                    <strong className="text-xs font-black text-[#171517]">
                      اسلاید {toFa(sIdx + 1)}: {slide.kicker}
                    </strong>
                  </div>
                  {cms.heroSlides.length > 1 && (
                    <button
                      type="button"
                      onClick={() => {
                        updateCms((prev) => ({
                          ...prev,
                          heroSlides: prev.heroSlides.filter((s) => s.id !== slide.id),
                        }));
                        notifySaved('اسلاید حذف شد.');
                      }}
                      aria-label={`حذف اسلاید ${toFa(sIdx + 1)}`}
                      className="p-2 rounded-[8px] border border-[#FCA5A5] bg-[#FEE2E2] text-[#B91C1C] hover:bg-[#FCA5A5]/40"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  )}
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
                  <FieldLabel htmlFor={`sl-kick-${slide.id}`} label="روتیتر">
                    <input
                      id={`sl-kick-${slide.id}`}
                      type="text"
                      value={slide.kicker}
                      onChange={(e) =>
                        updateCms((prev) => ({
                          ...prev,
                          heroSlides: prev.heroSlides.map((s) =>
                            s.id === slide.id ? { ...s, kicker: e.target.value } : s
                          ),
                        }))
                      }
                      className="w-full h-9 rounded-[8px] border border-[#E5DDE1] bg-white px-3"
                    />
                  </FieldLabel>

                  <FieldLabel htmlFor={`sl-title-${slide.id}`} label="عنوان اصلی">
                    <input
                      id={`sl-title-${slide.id}`}
                      type="text"
                      value={slide.title}
                      onChange={(e) =>
                        updateCms((prev) => ({
                          ...prev,
                          heroSlides: prev.heroSlides.map((s) =>
                            s.id === slide.id ? { ...s, title: e.target.value } : s
                          ),
                        }))
                      }
                      className="w-full h-9 rounded-[8px] border border-[#E5DDE1] bg-white px-3"
                    />
                  </FieldLabel>

                  <FieldLabel htmlFor={`sl-cta-${slide.id}`} label="متن و لینک دکمه">
                    <div className="space-y-1.5">
                      <div className="flex gap-2">
                        <input
                          id={`sl-cta-${slide.id}`}
                          type="text"
                          value={slide.ctaText}
                          onChange={(e) =>
                            updateCms((prev) => ({
                              ...prev,
                              heroSlides: prev.heroSlides.map((s) =>
                                s.id === slide.id ? { ...s, ctaText: e.target.value } : s
                              ),
                            }))
                          }
                          className="w-1/2 h-9 rounded-[8px] border border-[#E5DDE1] bg-white px-2.5"
                        />
                        <input
                          type="text"
                          dir="ltr"
                          aria-label="لینک اسلاید"
                          value={slide.link}
                          onChange={(e) =>
                            updateCms((prev) => ({
                              ...prev,
                              heroSlides: prev.heroSlides.map((s) =>
                                s.id === slide.id ? { ...s, link: e.target.value } : s
                              ),
                            }))
                          }
                          className="w-1/2 h-9 rounded-[8px] border border-[#E5DDE1] bg-white px-2.5 text-left"
                        />
                      </div>
                      <label className="inline-flex items-center gap-1.5 text-[11px] font-bold text-[#595452] cursor-pointer">
                        <input
                          type="checkbox"
                          checked={Boolean(slide.openInNewTab)}
                          onChange={(e) =>
                            updateCms((prev) => ({
                              ...prev,
                              heroSlides: prev.heroSlides.map((s) =>
                                s.id === slide.id
                                  ? { ...s, openInNewTab: e.target.checked }
                                  : s
                              ),
                            }))
                          }
                        />
                        <span>باز شدن در تب جدید</span>
                      </label>
                    </div>
                  </FieldLabel>

                  <div className="md:col-span-2">
                    <FieldLabel htmlFor={`sl-desc-${slide.id}`} label="متن توضیح اسلاید">
                      <input
                        id={`sl-desc-${slide.id}`}
                        type="text"
                        value={slide.description}
                        onChange={(e) =>
                          updateCms((prev) => ({
                            ...prev,
                            heroSlides: prev.heroSlides.map((s) =>
                              s.id === slide.id
                                ? { ...s, description: e.target.value }
                                : s
                            ),
                          }))
                        }
                        className="w-full h-9 rounded-[8px] border border-[#E5DDE1] bg-white px-3"
                      />
                    </FieldLabel>
                  </div>

                  <FieldLabel htmlFor={`sl-bg-${slide.id}`} label="رنگ پس‌زمینه اسلاید">
                    <div className="flex gap-2">
                      <input
                        id={`sl-bg-${slide.id}`}
                        type="color"
                        value={slide.bgColor}
                        onChange={(e) =>
                          updateCms((prev) => ({
                            ...prev,
                            heroSlides: prev.heroSlides.map((s) =>
                              s.id === slide.id ? { ...s, bgColor: e.target.value } : s
                            ),
                          }))
                        }
                        className="w-11 h-9 rounded-[8px] border border-[#E5DDE1] bg-white p-0.5 cursor-pointer"
                      />
                      <input
                        type="text"
                        dir="ltr"
                        aria-label="کد هگز رنگ اسلاید"
                        value={slide.bgColor}
                        onChange={(e) =>
                          updateCms((prev) => ({
                            ...prev,
                            heroSlides: prev.heroSlides.map((s) =>
                              s.id === slide.id ? { ...s, bgColor: e.target.value } : s
                            ),
                          }))
                        }
                        className="flex-1 h-9 rounded-[8px] border border-[#E5DDE1] bg-white px-2.5 text-left"
                      />
                    </div>
                  </FieldLabel>

                  <div className="md:col-span-3">
                    <MediaPickerField
                      id={`sl-img-${slide.id}`}
                      label="تصویر اسلاید (از کتابخانه رسانه یا آپلود مستقیم)"
                      previewAspect="wide"
                      value={slide.image}
                      onChange={(url) =>
                        updateCms((prev) => ({
                          ...prev,
                          heroSlides: prev.heroSlides.map((s) =>
                            s.id === slide.id ? { ...s, image: url } : s
                          ),
                        }))
                      }
                    />
                  </div>
                  <div className="md:col-span-3">
                    <PublishScheduleFields
                      idPrefix={`sl-sched-${slide.id}`}
                      value={slide}
                      onChange={(patch) =>
                        updateCms((prev) => ({
                          ...prev,
                          heroSlides: prev.heroSlides.map((s) =>
                            s.id === slide.id ? { ...s, ...patch } : s
                          ),
                        }))
                      }
                    />
                  </div>
                </div>
              </div>
            ))}
          </div>
        </AdminPanel>
      </div>
    );
  }

  if (view === 'banners') {
    return (
      <div className="space-y-5">
        <AdminPanel
          title="بنرهای کمپین فصلی سه‌تایی"
          subtitle="عنوان، متن دکمه، رنگ پس‌زمینه، تصویر، زمان‌بندی و لینک مستقیم به دسته‌بندی تخفیف‌های فصلی"
        >
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {cms.promoBanners.map((banner, idx) => (
              <div
                key={banner.id}
                className="p-4 rounded-[12px] border border-[#EAE2E6] space-y-3"
                style={{ backgroundColor: banner.bg }}
              >
                <div className="flex items-center justify-between">
                  <strong className="text-xs font-black text-[#171517]">
                    بنر {toFa(idx + 1)}
                  </strong>
                  <img
                    src={banner.image}
                    alt={banner.title}
                    className="w-10 h-10 object-contain"
                  />
                </div>
                <FieldLabel htmlFor={`bn-t-${banner.id}`} label="تیتر بنر">
                  <input
                    id={`bn-t-${banner.id}`}
                    type="text"
                    value={banner.title}
                    onChange={(e) =>
                      updateCms((prev) => ({
                        ...prev,
                        promoBanners: prev.promoBanners.map((b) =>
                          b.id === banner.id ? { ...b, title: e.target.value } : b
                        ),
                      }))
                    }
                    className="w-full h-9 rounded-[8px] border border-[#E5DDE1] bg-white px-3 text-xs"
                  />
                </FieldLabel>
                <div className="grid grid-cols-2 gap-2">
                  <FieldLabel htmlFor={`bn-cta-${banner.id}`} label="متن دکمه">
                    <input
                      id={`bn-cta-${banner.id}`}
                      type="text"
                      value={banner.ctaText || 'مشاهده و خرید'}
                      onChange={(e) =>
                        updateCms((prev) => ({
                          ...prev,
                          promoBanners: prev.promoBanners.map((b) =>
                            b.id === banner.id ? { ...b, ctaText: e.target.value } : b
                          ),
                        }))
                      }
                      className="w-full h-9 rounded-[8px] border border-[#E5DDE1] bg-white px-2.5 text-xs"
                    />
                  </FieldLabel>
                  <FieldLabel htmlFor={`bn-bg-${banner.id}`} label="رنگ پس‌زمینه">
                    <div className="flex gap-1.5">
                      <input
                        id={`bn-bg-${banner.id}`}
                        type="color"
                        value={banner.bg}
                        onChange={(e) =>
                          updateCms((prev) => ({
                            ...prev,
                            promoBanners: prev.promoBanners.map((b) =>
                              b.id === banner.id ? { ...b, bg: e.target.value } : b
                            ),
                          }))
                        }
                        className="w-9 h-9 rounded-[8px] border border-[#E5DDE1] bg-white p-0.5 cursor-pointer"
                      />
                      <input
                        type="text"
                        dir="ltr"
                        aria-label="رنگ گرادینت"
                        value={banner.accentFrom}
                        onChange={(e) =>
                          updateCms((prev) => ({
                            ...prev,
                            promoBanners: prev.promoBanners.map((b) =>
                              b.id === banner.id ? { ...b, accentFrom: e.target.value } : b
                            ),
                          }))
                        }
                        className="flex-1 min-w-0 h-9 rounded-[8px] border border-[#E5DDE1] bg-white px-2 text-[11px] text-left"
                      />
                    </div>
                  </FieldLabel>
                </div>
                <FieldLabel htmlFor={`bn-l-${banner.id}`} label="لینک صفحه مقصد">
                  <div className="space-y-1.5">
                    <input
                      id={`bn-l-${banner.id}`}
                      type="text"
                      dir="ltr"
                      value={banner.link}
                      onChange={(e) =>
                        updateCms((prev) => ({
                          ...prev,
                          promoBanners: prev.promoBanners.map((b) =>
                            b.id === banner.id ? { ...b, link: e.target.value } : b
                          ),
                        }))
                      }
                      className="w-full h-9 rounded-[8px] border border-[#E5DDE1] bg-white px-3 text-xs text-left"
                    />
                    <label className="inline-flex items-center gap-1.5 text-[11px] font-bold text-[#595452] cursor-pointer">
                      <input
                        type="checkbox"
                        checked={Boolean(banner.openInNewTab)}
                        onChange={(e) =>
                          updateCms((prev) => ({
                            ...prev,
                            promoBanners: prev.promoBanners.map((b) =>
                              b.id === banner.id
                                ? { ...b, openInNewTab: e.target.checked }
                                : b
                            ),
                          }))
                        }
                      />
                      <span>باز شدن در تب جدید</span>
                    </label>
                  </div>
                </FieldLabel>
                <MediaPickerField
                  id={`bn-img-${banner.id}`}
                  label="تصویر بنر"
                  value={banner.image}
                  onChange={(url) =>
                    updateCms((prev) => ({
                      ...prev,
                      promoBanners: prev.promoBanners.map((b) =>
                        b.id === banner.id ? { ...b, image: url } : b
                      ),
                    }))
                  }
                />
                <PublishScheduleFields
                  idPrefix={`bn-sched-${banner.id}`}
                  value={banner}
                  onChange={(patch) =>
                    updateCms((prev) => ({
                      ...prev,
                      promoBanners: prev.promoBanners.map((b) =>
                        b.id === banner.id ? { ...b, ...patch } : b
                      ),
                    }))
                  }
                />
              </div>
            ))}
          </div>
        </AdminPanel>

        <AdminPanel
          title="ویترین عطر و محصول شاخص صفحه اصلی"
          subtitle="کنترل کامل عنوان، لینک، تصویر عطر زنانه و مردانه، محصول شاخص و جدول ۴ مشخصه رایحه"
        >
          <div className="space-y-4">
            <FieldLabel htmlFor="perf-featured" label="محصول شاخص بخش عطرها">
              <select
                id="perf-featured"
                value={cms.perfumePromos.featuredProductId}
                onChange={(e) => {
                  updateCms((prev) => ({
                    ...prev,
                    perfumePromos: {
                      ...prev.perfumePromos,
                      featuredProductId: e.target.value,
                    },
                  }));
                  notifySaved('محصول شاخص بخش عطرها تغییر یافت.');
                }}
                className="w-full md:w-1/2 h-10 rounded-[8px] border border-[#E5DDE1] bg-[#FCFAF8] px-3 text-xs text-[#171517]"
              >
                {products.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.title}
                  </option>
                ))}
              </select>
            </FieldLabel>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="p-4 rounded-[12px] border border-[#EAE2E6] bg-[#FCFAF8] space-y-3">
                <strong className="block text-xs font-black text-[#9E1E5D]">
                  کارت عطر زنانه
                </strong>
                <div className="grid grid-cols-2 gap-2.5">
                  <FieldLabel htmlFor="perf-women" label="عنوان فارسی">
                    <input
                      id="perf-women"
                      type="text"
                      value={cms.perfumePromos.womenTitle}
                      onChange={(e) =>
                        updateCms((prev) => ({
                          ...prev,
                          perfumePromos: {
                            ...prev.perfumePromos,
                            womenTitle: e.target.value,
                          },
                        }))
                      }
                      className="w-full h-9 rounded-[8px] border border-[#E5DDE1] bg-white px-2.5 text-xs"
                    />
                  </FieldLabel>
                  <FieldLabel htmlFor="perf-wcnt" label="برچسب تعداد">
                    <input
                      id="perf-wcnt"
                      type="text"
                      value={cms.perfumePromos.womenCountLabel}
                      onChange={(e) =>
                        updateCms((prev) => ({
                          ...prev,
                          perfumePromos: {
                            ...prev.perfumePromos,
                            womenCountLabel: e.target.value,
                          },
                        }))
                      }
                      className="w-full h-9 rounded-[8px] border border-[#E5DDE1] bg-white px-2.5 text-xs"
                    />
                  </FieldLabel>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <FieldLabel htmlFor="perf-wen" label="متن لاتین (Kicker)">
                    <input
                      id="perf-wen"
                      type="text"
                      dir="ltr"
                      value={cms.perfumePromos.womenKickerEn || 'Women’s Perfume'}
                      onChange={(e) =>
                        updateCms((prev) => ({
                          ...prev,
                          perfumePromos: {
                            ...prev.perfumePromos,
                            womenKickerEn: e.target.value,
                          },
                        }))
                      }
                      className="w-full h-9 rounded-[8px] border border-[#E5DDE1] bg-white px-2.5 text-xs text-left"
                    />
                  </FieldLabel>
                  <FieldLabel htmlFor="perf-wlnk" label="لینک مقصد عطر زنانه">
                    <input
                      id="perf-wlnk"
                      type="text"
                      dir="ltr"
                      value={cms.perfumePromos.womenLink}
                      onChange={(e) =>
                        updateCms((prev) => ({
                          ...prev,
                          perfumePromos: {
                            ...prev.perfumePromos,
                            womenLink: e.target.value,
                          },
                        }))
                      }
                      className="w-full h-9 rounded-[8px] border border-[#E5DDE1] bg-white px-2.5 text-xs text-left"
                    />
                  </FieldLabel>
                </div>
                <MediaPickerField
                  id="perf-wimg"
                  label="تصویر کارت عطر زنانه"
                  value={cms.perfumePromos.womenImage || '/dow-assets/perfume-women.webp'}
                  onChange={(url) =>
                    updateCms((prev) => ({
                      ...prev,
                      perfumePromos: { ...prev.perfumePromos, womenImage: url },
                    }))
                  }
                />
              </div>

              <div className="p-4 rounded-[12px] border border-[#EAE2E6] bg-[#FCFAF8] space-y-3">
                <strong className="block text-xs font-black text-[#171517]">
                  کارت عطر مردانه
                </strong>
                <div className="grid grid-cols-2 gap-2.5">
                  <FieldLabel htmlFor="perf-men" label="عنوان فارسی">
                    <input
                      id="perf-men"
                      type="text"
                      value={cms.perfumePromos.menTitle}
                      onChange={(e) =>
                        updateCms((prev) => ({
                          ...prev,
                          perfumePromos: {
                            ...prev.perfumePromos,
                            menTitle: e.target.value,
                          },
                        }))
                      }
                      className="w-full h-9 rounded-[8px] border border-[#E5DDE1] bg-white px-2.5 text-xs"
                    />
                  </FieldLabel>
                  <FieldLabel htmlFor="perf-mcnt" label="برچسب تعداد">
                    <input
                      id="perf-mcnt"
                      type="text"
                      value={cms.perfumePromos.menCountLabel}
                      onChange={(e) =>
                        updateCms((prev) => ({
                          ...prev,
                          perfumePromos: {
                            ...prev.perfumePromos,
                            menCountLabel: e.target.value,
                          },
                        }))
                      }
                      className="w-full h-9 rounded-[8px] border border-[#E5DDE1] bg-white px-2.5 text-xs"
                    />
                  </FieldLabel>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <FieldLabel htmlFor="perf-men-en" label="متن لاتین (Kicker)">
                    <input
                      id="perf-men-en"
                      type="text"
                      dir="ltr"
                      value={cms.perfumePromos.menKickerEn || 'Men’s Perfume'}
                      onChange={(e) =>
                        updateCms((prev) => ({
                          ...prev,
                          perfumePromos: {
                            ...prev.perfumePromos,
                            menKickerEn: e.target.value,
                          },
                        }))
                      }
                      className="w-full h-9 rounded-[8px] border border-[#E5DDE1] bg-white px-2.5 text-xs text-left"
                    />
                  </FieldLabel>
                  <FieldLabel htmlFor="perf-mlnk" label="لینک مقصد عطر مردانه">
                    <input
                      id="perf-mlnk"
                      type="text"
                      dir="ltr"
                      value={cms.perfumePromos.menLink}
                      onChange={(e) =>
                        updateCms((prev) => ({
                          ...prev,
                          perfumePromos: {
                            ...prev.perfumePromos,
                            menLink: e.target.value,
                          },
                        }))
                      }
                      className="w-full h-9 rounded-[8px] border border-[#E5DDE1] bg-white px-2.5 text-xs text-left"
                    />
                  </FieldLabel>
                </div>
                <MediaPickerField
                  id="perf-mimg"
                  label="تصویر کارت عطر مردانه"
                  value={cms.perfumePromos.menImage || '/dow-assets/perfume-men.webp'}
                  onChange={(url) =>
                    updateCms((prev) => ({
                      ...prev,
                      perfumePromos: { ...prev.perfumePromos, menImage: url },
                    }))
                  }
                />
              </div>
            </div>

            {/* Perfume Showcase Title & 4 Fragrance Specs */}
            <div className="p-4 rounded-[12px] border border-[#EAE2E6] bg-[#FCFAF8] space-y-4 text-xs">
              <strong className="block font-black text-[#171517]">
                سربرگ ویترین عطر و جدول ۴ مشخصه محصول شاخص
              </strong>
              <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
                <FieldLabel htmlFor="ps-t1" label="بخش اول تیتر">
                  <input
                    id="ps-t1"
                    type="text"
                    value={cms.perfumeShowcase.titlePrefix}
                    onChange={(e) =>
                      updateCms((prev) => ({
                        ...prev,
                        perfumeShowcase: {
                          ...prev.perfumeShowcase,
                          titlePrefix: e.target.value,
                        },
                      }))
                    }
                    className="w-full h-9 rounded-[8px] border border-[#E5DDE1] bg-white px-2.5"
                  />
                </FieldLabel>
                <FieldLabel htmlFor="ps-t2" label="کلمه رنگی تیتر">
                  <input
                    id="ps-t2"
                    type="text"
                    value={cms.perfumeShowcase.titleAccent}
                    onChange={(e) =>
                      updateCms((prev) => ({
                        ...prev,
                        perfumeShowcase: {
                          ...prev.perfumeShowcase,
                          titleAccent: e.target.value,
                        },
                      }))
                    }
                    className="w-full h-9 rounded-[8px] border border-[#E5DDE1] bg-white px-2.5"
                  />
                </FieldLabel>
                <FieldLabel htmlFor="ps-va" label="متن دکمه مشاهده همه">
                  <input
                    id="ps-va"
                    type="text"
                    value={cms.perfumeShowcase.viewAllText}
                    onChange={(e) =>
                      updateCms((prev) => ({
                        ...prev,
                        perfumeShowcase: {
                          ...prev.perfumeShowcase,
                          viewAllText: e.target.value,
                        },
                      }))
                    }
                    className="w-full h-9 rounded-[8px] border border-[#E5DDE1] bg-white px-2.5"
                  />
                </FieldLabel>
                <FieldLabel htmlFor="ps-vl" label="لینک مشاهده همه">
                  <input
                    id="ps-vl"
                    type="text"
                    dir="ltr"
                    value={cms.perfumeShowcase.viewAllLink}
                    onChange={(e) =>
                      updateCms((prev) => ({
                        ...prev,
                        perfumeShowcase: {
                          ...prev.perfumeShowcase,
                          viewAllLink: e.target.value,
                        },
                      }))
                    }
                    className="w-full h-9 rounded-[8px] border border-[#E5DDE1] bg-white px-2.5 text-left"
                  />
                </FieldLabel>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 pt-1">
                {(
                  [
                    ['temperLabel', 'temperValue', 'ویژگی ۱ (طبع)'],
                    ['longevityLabel', 'longevityValue', 'ویژگی ۲ (ماندگاری)'],
                    ['familyLabel', 'familyValue', 'ویژگی ۳ (گروه بویایی)'],
                    ['sillageLabel', 'sillageValue', 'ویژگی ۴ (پخش بو)'],
                  ] as const
                ).map(([lblKey, valKey, caption]) => (
                  <div key={lblKey} className="p-2.5 rounded-[8px] border border-[#E5DDE1] bg-white space-y-2">
                    <span className="text-[11px] font-bold text-[#9E1E5D] block">{caption}</span>
                    <input
                      type="text"
                      aria-label={`عنوان ${caption}`}
                      value={cms.perfumeShowcase.featuredSpecs[lblKey]}
                      onChange={(e) =>
                        updateCms((prev) => ({
                          ...prev,
                          perfumeShowcase: {
                            ...prev.perfumeShowcase,
                            featuredSpecs: {
                              ...prev.perfumeShowcase.featuredSpecs,
                              [lblKey]: e.target.value,
                            },
                          },
                        }))
                      }
                      className="w-full h-8 rounded border border-[#E5DDE1] bg-[#FCFAF8] px-2 text-xs font-bold"
                    />
                    <input
                      type="text"
                      aria-label={`مقدار ${caption}`}
                      value={cms.perfumeShowcase.featuredSpecs[valKey]}
                      onChange={(e) =>
                        updateCms((prev) => ({
                          ...prev,
                          perfumeShowcase: {
                            ...prev.perfumeShowcase,
                            featuredSpecs: {
                              ...prev.perfumeShowcase.featuredSpecs,
                              [valKey]: e.target.value,
                            },
                          },
                        }))
                      }
                      className="w-full h-8 rounded border border-[#E5DDE1] bg-[#FCFAF8] px-2 text-xs"
                    />
                  </div>
                ))}
              </div>
            </div>
          </div>
        </AdminPanel>
      </div>
    );
  }

  if (view === 'menus') {
    return (
      <div className="space-y-5">
        <AdminPanel
          title="تنظیمات متون هدر، مگامنو و پوشش جستجو (Header, Megamenu & Search)"
          subtitle="برچسب دکمه‌های هدر، لینک مشاهده همه مگامنو و تگ‌های محبوب باکس جستجوی زنده"
        >
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5 text-xs">
            <FieldLabel htmlFor="hd-mm" label="عنوان منوی دسته‌بندی (مگامنو)">
              <input
                id="hd-mm"
                type="text"
                value={cms.headerUi.megamenuLabel}
                onChange={(e) =>
                  updateCms((prev) => ({
                    ...prev,
                    headerUi: { ...prev.headerUi, megamenuLabel: e.target.value },
                  }))
                }
                className="w-full h-9 rounded-[8px] border border-[#E5DDE1] bg-[#FCFAF8] px-3"
              />
            </FieldLabel>
            <FieldLabel htmlFor="hd-br" label="عنوان منوی برندها">
              <input
                id="hd-br"
                type="text"
                value={cms.headerUi.brandsMenuLabel}
                onChange={(e) =>
                  updateCms((prev) => ({
                    ...prev,
                    headerUi: { ...prev.headerUi, brandsMenuLabel: e.target.value },
                  }))
                }
                className="w-full h-9 rounded-[8px] border border-[#E5DDE1] bg-[#FCFAF8] px-3"
              />
            </FieldLabel>
            <FieldLabel htmlFor="hd-cart" label="متن دکمه سبد خرید">
              <input
                id="hd-cart"
                type="text"
                value={cms.headerUi.cartLabel}
                onChange={(e) =>
                  updateCms((prev) => ({
                    ...prev,
                    headerUi: { ...prev.headerUi, cartLabel: e.target.value },
                  }))
                }
                className="w-full h-9 rounded-[8px] border border-[#E5DDE1] bg-[#FCFAF8] px-3"
              />
            </FieldLabel>
            <FieldLabel htmlFor="hd-login" label="متن دکمه ورود/ثبت‌نام">
              <input
                id="hd-login"
                type="text"
                value={cms.headerUi.loginLabel}
                onChange={(e) =>
                  updateCms((prev) => ({
                    ...prev,
                    headerUi: { ...prev.headerUi, loginLabel: e.target.value },
                  }))
                }
                className="w-full h-9 rounded-[8px] border border-[#E5DDE1] bg-[#FCFAF8] px-3"
              />
            </FieldLabel>
            <FieldLabel htmlFor="hd-prof" label="متن دکمه حساب من (لاگین‌شده)">
              <input
                id="hd-prof"
                type="text"
                value={cms.headerUi.profileLabel}
                onChange={(e) =>
                  updateCms((prev) => ({
                    ...prev,
                    headerUi: { ...prev.headerUi, profileLabel: e.target.value },
                  }))
                }
                className="w-full h-9 rounded-[8px] border border-[#E5DDE1] bg-[#FCFAF8] px-3"
              />
            </FieldLabel>
            <FieldLabel htmlFor="hd-mmcta" label="متن CTA مگامنو و منوی موبایل">
              <div className="space-y-1.5">
                <input
                  id="hd-mmcta"
                  type="text"
                  value={cms.headerUi.megamenuCtaText}
                  onChange={(e) =>
                    updateCms((prev) => ({
                      ...prev,
                      headerUi: { ...prev.headerUi, megamenuCtaText: e.target.value },
                    }))
                  }
                  className="w-full h-9 rounded-[8px] border border-[#E5DDE1] bg-[#FCFAF8] px-3"
                />
                <label className="inline-flex items-center gap-1.5 text-[11px] font-bold text-[#595452] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={Boolean(cms.headerUi.megamenuCtaNewTab)}
                    onChange={(e) =>
                      updateCms((prev) => ({
                        ...prev,
                        headerUi: {
                          ...prev.headerUi,
                          megamenuCtaNewTab: e.target.checked,
                        },
                      }))
                    }
                  />
                  <span>باز شدن دکمه مگامنو در تب جدید</span>
                </label>
              </div>
            </FieldLabel>

            <FieldLabel htmlFor="sr-ph" label="متن داخل کادر جستجو">
              <input
                id="sr-ph"
                type="text"
                value={cms.headerUi.searchPlaceholder}
                onChange={(e) =>
                  updateCms((prev) => ({
                    ...prev,
                    headerUi: { ...prev.headerUi, searchPlaceholder: e.target.value },
                  }))
                }
                className="w-full h-9 rounded-[8px] border border-[#E5DDE1] bg-[#FCFAF8] px-3"
              />
            </FieldLabel>
            <FieldLabel htmlFor="sr-pop" label="تیتر جستجوهای محبوب">
              <input
                id="sr-pop"
                type="text"
                value={cms.headerUi.searchPopularHeading}
                onChange={(e) =>
                  updateCms((prev) => ({
                    ...prev,
                    headerUi: { ...prev.headerUi, searchPopularHeading: e.target.value },
                  }))
                }
                className="w-full h-9 rounded-[8px] border border-[#E5DDE1] bg-[#FCFAF8] px-3"
              />
            </FieldLabel>
            <FieldLabel htmlFor="sr-emp" label="پیام عدم یافتن نتیجه">
              <input
                id="sr-emp"
                type="text"
                value={cms.headerUi.searchEmptyText}
                onChange={(e) =>
                  updateCms((prev) => ({
                    ...prev,
                    headerUi: { ...prev.headerUi, searchEmptyText: e.target.value },
                  }))
                }
                className="w-full h-9 rounded-[8px] border border-[#E5DDE1] bg-[#FCFAF8] px-3"
              />
            </FieldLabel>

            <div className="sm:col-span-2">
              <FieldLabel
                htmlFor="sr-tags"
                label="تگ‌های جستجوی سریع (با ویرگول جدا کنید)"
              >
                <input
                  id="sr-tags"
                  type="text"
                  value={cms.headerUi.searchPopularTags.join('، ')}
                  onChange={(e) =>
                    updateCms((prev) => ({
                      ...prev,
                      headerUi: {
                        ...prev.headerUi,
                        searchPopularTags: e.target.value
                          .split(/[،,]/)
                          .map((t) => t.trim())
                          .filter(Boolean),
                      },
                    }))
                  }
                  className="w-full h-9 rounded-[8px] border border-[#E5DDE1] bg-[#FCFAF8] px-3"
                />
              </FieldLabel>
            </div>
            <FieldLabel htmlFor="sr-lim" label="تعداد پیشنهاد محصول در جستجو">
              <input
                id="sr-lim"
                type="number"
                min={2}
                max={12}
                dir="ltr"
                value={cms.headerUi.searchResultsLimit}
                onChange={(e) =>
                  updateCms((prev) => ({
                    ...prev,
                    headerUi: {
                      ...prev.headerUi,
                      searchResultsLimit: Math.max(2, Number(e.target.value)),
                    },
                  }))
                }
                className="w-full h-9 rounded-[8px] border border-[#E5DDE1] bg-[#FCFAF8] px-3 text-left"
              />
            </FieldLabel>
          </div>
        </AdminPanel>

        {renderMenuEditor(
          'منوساز ناوبری اصلی هدر (Desktop & Sticky Nav)',
          'لینک‌ها را جابجا، مخفی یا به برگه‌های جدید متصل کنید (تغییر آنی در نوار بالای سایت)',
          'headerNav'
        )}
        {renderMenuEditor(
          'منوی «دسترسی سریع» فوتر',
          'ستون اول دسترسی سریع در پایین تمام صفحات',
          'footerQuickLinks'
        )}
        {renderMenuEditor(
          'منوی «لینک‌های مهم» فوتر',
          'لینک قوانین، سوالات متداول، برگه‌های جدید و درباره ما در فوتر',
          'footerImportantLinks'
        )}
      </div>
    );
  }

  if (view === 'footer') {
    return (
      <div className="space-y-5">
        <AdminPanel
          title="اطلاعات هویتی، تماس و معرفی فوتر سایت"
          subtitle="ویرایش مستقیم نام برند، آدرس دفتر مرکزی، تلفن پشتیبانی، ساعات پاسخگویی، شبکه‌های اجتماعی و کپی‌رایت"
        >
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
            <FieldLabel htmlFor="ft-name" label="نام رسمی فروشگاه">
              <input
                id="ft-name"
                type="text"
                value={cms.siteName}
                onChange={(e) =>
                  updateCms((prev) => ({ ...prev, siteName: e.target.value }))
                }
                className="w-full h-10 rounded-[8px] border border-[#E5DDE1] bg-[#FCFAF8] px-3"
              />
            </FieldLabel>

            <FieldLabel htmlFor="ft-phone" label="تلفن پشتیبانی">
              <input
                id="ft-phone"
                type="text"
                dir="ltr"
                value={cms.footer.phone}
                onChange={(e) =>
                  updateCms((prev) => ({
                    ...prev,
                    footer: { ...prev.footer, phone: e.target.value },
                  }))
                }
                className="w-full h-10 rounded-[8px] border border-[#E5DDE1] bg-[#FCFAF8] px-3 text-left"
              />
            </FieldLabel>

            <FieldLabel htmlFor="ft-addr" label="نشانی دفتر مرکزی">
              <input
                id="ft-addr"
                type="text"
                value={cms.footer.address}
                onChange={(e) =>
                  updateCms((prev) => ({
                    ...prev,
                    footer: { ...prev.footer, address: e.target.value },
                  }))
                }
                className="w-full h-10 rounded-[8px] border border-[#E5DDE1] bg-[#FCFAF8] px-3"
              />
            </FieldLabel>

            <FieldLabel htmlFor="ft-hours" label="ساعات پاسخگویی">
              <input
                id="ft-hours"
                type="text"
                value={cms.footer.supportHours}
                onChange={(e) =>
                  updateCms((prev) => ({
                    ...prev,
                    footer: { ...prev.footer, supportHours: e.target.value },
                  }))
                }
                className="w-full h-10 rounded-[8px] border border-[#E5DDE1] bg-[#FCFAF8] px-3"
              />
            </FieldLabel>

            <FieldLabel htmlFor="ft-ig" label="نشانی صفحه اینستاگرام">
              <input
                id="ft-ig"
                type="url"
                dir="ltr"
                value={cms.footer.instagramUrl}
                onChange={(e) =>
                  updateCms((prev) => ({
                    ...prev,
                    footer: { ...prev.footer, instagramUrl: e.target.value },
                  }))
                }
                className="w-full h-10 rounded-[8px] border border-[#E5DDE1] bg-[#FCFAF8] px-3 text-left"
              />
            </FieldLabel>

            <FieldLabel htmlFor="ft-sochd" label="تیتر بخش شبکه‌های اجتماعی">
              <input
                id="ft-sochd"
                type="text"
                value={cms.footer.socialHeading || ''}
                onChange={(e) =>
                  updateCms((prev) => ({
                    ...prev,
                    footer: { ...prev.footer, socialHeading: e.target.value },
                  }))
                }
                className="w-full h-10 rounded-[8px] border border-[#E5DDE1] bg-[#FCFAF8] px-3"
              />
            </FieldLabel>

            <FieldLabel htmlFor="ft-wa" label="لینک پشتیبانی واتساپ">
              <input
                id="ft-wa"
                type="url"
                dir="ltr"
                value={cms.footer.whatsappUrl}
                onChange={(e) =>
                  updateCms((prev) => ({
                    ...prev,
                    footer: { ...prev.footer, whatsappUrl: e.target.value },
                  }))
                }
                className="w-full h-10 rounded-[8px] border border-[#E5DDE1] bg-[#FCFAF8] px-3 text-left"
              />
            </FieldLabel>

            <FieldLabel htmlFor="ft-copy" label="متن کپی‌رایت انتهای فوتر">
              <input
                id="ft-copy"
                type="text"
                value={cms.footer.copyrightText}
                onChange={(e) =>
                  updateCms((prev) => ({
                    ...prev,
                    footer: { ...prev.footer, copyrightText: e.target.value },
                  }))
                }
                className="w-full h-10 rounded-[8px] border border-[#E5DDE1] bg-[#FCFAF8] px-3"
              />
            </FieldLabel>

            <div className="md:col-span-2">
              <FieldLabel htmlFor="ft-about" label="متن معرفی زیر لوگوی فوتر">
                <textarea
                  id="ft-about"
                  rows={3}
                  value={cms.footer.aboutText}
                  onChange={(e) =>
                    updateCms((prev) => ({
                      ...prev,
                      footer: { ...prev.footer, aboutText: e.target.value },
                    }))
                  }
                  className="w-full rounded-[8px] border border-[#E5DDE1] bg-[#FCFAF8] p-3 leading-relaxed"
                />
              </FieldLabel>
            </div>
          </div>
        </AdminPanel>

        <AdminPanel
          title="نمادهای اعتماد (اینماد و ساماندهی در فوتر)"
          subtitle="تصویر نشان و لینک استعلام هر نماد را مستقیماً تنظیم کنید"
        >
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            <div className="p-4 rounded-[12px] border border-[#EAE2E6] bg-[#FCFAF8] space-y-3 text-xs">
              <strong className="block font-black text-[#171517]">
                نشان نماد اعتماد الکترونیکی (Enamad)
              </strong>
              <MediaPickerField
                id="ft-enamad-img"
                label="تصویر اینماد"
                value={cms.footer.enamadImage || '/dow-assets/enamad.png'}
                onChange={(url) =>
                  updateCms((prev) => ({
                    ...prev,
                    footer: { ...prev.footer, enamadImage: url },
                  }))
                }
              />
              <FieldLabel htmlFor="ft-enamad-url" label="لینک استعلام اینماد">
                <input
                  id="ft-enamad-url"
                  type="text"
                  dir="ltr"
                  value={cms.footer.enamadUrl || 'https://enamad.ir'}
                  onChange={(e) =>
                    updateCms((prev) => ({
                      ...prev,
                      footer: { ...prev.footer, enamadUrl: e.target.value },
                    }))
                  }
                  className="w-full h-9 rounded-[8px] border border-[#E5DDE1] bg-white px-2.5 text-left"
                />
              </FieldLabel>
            </div>

            <div className="p-4 rounded-[12px] border border-[#EAE2E6] bg-[#FCFAF8] space-y-3 text-xs">
              <strong className="block font-black text-[#171517]">
                نشان ثبت ساماندهی (Samandehi)
              </strong>
              <MediaPickerField
                id="ft-samandehi-img"
                label="تصویر ساماندهی"
                value={cms.footer.samandehiImage || '/dow-assets/samandehi.png'}
                onChange={(url) =>
                  updateCms((prev) => ({
                    ...prev,
                    footer: { ...prev.footer, samandehiImage: url },
                  }))
                }
              />
              <FieldLabel htmlFor="ft-samandehi-url" label="لینک استعلام ساماندهی">
                <input
                  id="ft-samandehi-url"
                  type="text"
                  dir="ltr"
                  value={cms.footer.samandehiUrl || 'https://samandehi.ir'}
                  onChange={(e) =>
                    updateCms((prev) => ({
                      ...prev,
                      footer: { ...prev.footer, samandehiUrl: e.target.value },
                    }))
                  }
                  className="w-full h-9 rounded-[8px] border border-[#E5DDE1] bg-white px-2.5 text-left"
                />
              </FieldLabel>
            </div>
          </div>
        </AdminPanel>

        <AdminPanel
          title="عناوین ستون‌های فوتر و منوی نوار پایین موبایل"
          subtitle="نام ۴ ستون داخل کادر فوتر و برچسب‌های نوار ناوبری ثابت در موبایل"
        >
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
            <FieldLabel htmlFor="fu-q" label="تیتر ستون ۱ (دسترسی سریع)">
              <input
                id="fu-q"
                type="text"
                value={cms.footerUi.quickLinksHeading}
                onChange={(e) =>
                  updateCms((prev) => ({
                    ...prev,
                    footerUi: { ...prev.footerUi, quickLinksHeading: e.target.value },
                  }))
                }
                className="w-full h-9 rounded-[8px] border border-[#E5DDE1] bg-[#FCFAF8] px-3"
              />
            </FieldLabel>
            <FieldLabel htmlFor="fu-i" label="تیتر ستون ۲ (لینک‌های مهم)">
              <input
                id="fu-i"
                type="text"
                value={cms.footerUi.importantLinksHeading}
                onChange={(e) =>
                  updateCms((prev) => ({
                    ...prev,
                    footerUi: { ...prev.footerUi, importantLinksHeading: e.target.value },
                  }))
                }
                className="w-full h-9 rounded-[8px] border border-[#E5DDE1] bg-[#FCFAF8] px-3"
              />
            </FieldLabel>
            <FieldLabel htmlFor="fu-c" label="تیتر ستون ۳ (راه‌های ارتباطی)">
              <input
                id="fu-c"
                type="text"
                value={cms.footerUi.contactHeading}
                onChange={(e) =>
                  updateCms((prev) => ({
                    ...prev,
                    footerUi: { ...prev.footerUi, contactHeading: e.target.value },
                  }))
                }
                className="w-full h-9 rounded-[8px] border border-[#E5DDE1] bg-[#FCFAF8] px-3"
              />
            </FieldLabel>
            <FieldLabel htmlFor="fu-l" label="تیتر ستون ۴ (مجوزها)">
              <input
                id="fu-l"
                type="text"
                value={cms.footerUi.licensesHeading}
                onChange={(e) =>
                  updateCms((prev) => ({
                    ...prev,
                    footerUi: { ...prev.footerUi, licensesHeading: e.target.value },
                  }))
                }
                className="w-full h-9 rounded-[8px] border border-[#E5DDE1] bg-[#FCFAF8] px-3"
              />
            </FieldLabel>
          </div>
        </AdminPanel>
      </div>
    );
  }

  // view === 'overlays'
  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
      <AdminPanel
        className="lg:col-span-6"
        title="پاپ‌آپ کمپین و تخفیف خوش‌آمدگویی"
        subtitle="نمایش مودال تخفیف یا اطلاعیه کمپین به بازدیدکنندگان فروشگاه"
      >
        <div className="space-y-3 text-xs">
          <ToggleSwitch
            id="pop-en"
            label="فعال‌سازی پاپ‌آپ تبلیغاتی در ورود کاربر به سایت"
            description="برای جلوگیری از آزار کاربر، پس از بستن تا پایان نشست مرورگر دوباره باز نمی‌شود."
            checked={cms.welcomePopup.enabled}
            onChange={(val) => {
              sessionStorage.removeItem('beautyland-welcome-popup-dismissed');
              updateCms((prev) => ({
                ...prev,
                welcomePopup: { ...prev.welcomePopup, enabled: val },
              }));
              notifySaved(
                val ? 'پاپ‌آپ کمپین در سایت فعال شد.' : 'پاپ‌آپ غیرفعال شد.'
              );
            }}
          />
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
            <FieldLabel htmlFor="pop-sub" label="برچسب بالای پاپ‌آپ">
              <input
                id="pop-sub"
                type="text"
                value={cms.welcomePopup.subtitle}
                onChange={(e) =>
                  updateCms((prev) => ({
                    ...prev,
                    welcomePopup: { ...prev.welcomePopup, subtitle: e.target.value },
                  }))
                }
                className="w-full h-9 rounded-[8px] border border-[#E5DDE1] bg-[#FCFAF8] px-3"
              />
            </FieldLabel>
            <FieldLabel htmlFor="pop-code" label="کد تخفیف قابل کپی">
              <input
                id="pop-code"
                type="text"
                dir="ltr"
                value={cms.welcomePopup.couponCode}
                onChange={(e) =>
                  updateCms((prev) => ({
                    ...prev,
                    welcomePopup: {
                      ...prev.welcomePopup,
                      couponCode: e.target.value.toUpperCase(),
                    },
                  }))
                }
                className="w-full h-9 rounded-[8px] border border-[#E5DDE1] bg-[#FCFAF8] px-3 text-left uppercase"
              />
            </FieldLabel>
          </div>
          <FieldLabel htmlFor="pop-title" label="تیتر اصلی پاپ‌آپ">
            <input
              id="pop-title"
              type="text"
              value={cms.welcomePopup.title}
              onChange={(e) =>
                updateCms((prev) => ({
                  ...prev,
                  welcomePopup: { ...prev.welcomePopup, title: e.target.value },
                }))
              }
              className="w-full h-9 rounded-[8px] border border-[#E5DDE1] bg-[#FCFAF8] px-3 font-bold"
            />
          </FieldLabel>
          <FieldLabel htmlFor="pop-body" label="متن پیام کمپین">
            <textarea
              id="pop-body"
              rows={2}
              value={cms.welcomePopup.body}
              onChange={(e) =>
                updateCms((prev) => ({
                  ...prev,
                  welcomePopup: { ...prev.welcomePopup, body: e.target.value },
                }))
              }
              className="w-full rounded-[8px] border border-[#E5DDE1] bg-[#FCFAF8] p-2.5"
            />
          </FieldLabel>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <FieldLabel htmlFor="pop-cta" label="متن دکمه پاپ‌آپ">
              <input
                id="pop-cta"
                type="text"
                value={cms.welcomePopup.ctaText}
                onChange={(e) =>
                  updateCms((prev) => ({
                    ...prev,
                    welcomePopup: { ...prev.welcomePopup, ctaText: e.target.value },
                  }))
                }
                className="w-full h-9 rounded-[8px] border border-[#E5DDE1] bg-[#FCFAF8] px-3"
              />
            </FieldLabel>
            <FieldLabel htmlFor="pop-link" label="لینک مقصد پاپ‌آپ">
              <div className="space-y-1.5">
                <input
                  id="pop-link"
                  type="text"
                  dir="ltr"
                  value={cms.welcomePopup.ctaLink}
                  onChange={(e) =>
                    updateCms((prev) => ({
                      ...prev,
                      welcomePopup: { ...prev.welcomePopup, ctaLink: e.target.value },
                    }))
                  }
                  className="w-full h-9 rounded-[8px] border border-[#E5DDE1] bg-[#FCFAF8] px-3 text-left"
                />
                <label className="inline-flex items-center gap-1.5 text-[11px] font-bold text-[#595452] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={Boolean(cms.welcomePopup.ctaNewTab)}
                    onChange={(e) =>
                      updateCms((prev) => ({
                        ...prev,
                        welcomePopup: {
                          ...prev.welcomePopup,
                          ctaNewTab: e.target.checked,
                        },
                      }))
                    }
                  />
                  <span>باز شدن در تب جدید</span>
                </label>
              </div>
            </FieldLabel>
            <FieldLabel htmlFor="pop-delay" label="تاخیر نمایش (ثانیه)">
              <input
                id="pop-delay"
                type="number"
                min={0}
                max={60}
                dir="ltr"
                value={cms.welcomePopup.delaySeconds ?? 4}
                onChange={(e) =>
                  updateCms((prev) => ({
                    ...prev,
                    welcomePopup: {
                      ...prev.welcomePopup,
                      delaySeconds: Math.max(0, Number(e.target.value)),
                    },
                  }))
                }
                className="w-full h-9 rounded-[8px] border border-[#E5DDE1] bg-[#FCFAF8] px-3 text-left"
              />
            </FieldLabel>
          </div>
          <MediaPickerField
            id="pop-img"
            label="تصویر بنر پاپ‌آپ"
            previewAspect="wide"
            value={cms.welcomePopup.imageUrl}
            onChange={(url) =>
              updateCms((prev) => ({
                ...prev,
                welcomePopup: { ...prev.welcomePopup, imageUrl: url },
              }))
            }
          />
        </div>
      </AdminPanel>

      <AdminPanel
        className="lg:col-span-6"
        title="حالت تعمیر و به‌روزرسانی فروشگاه (Maintenance Mode)"
        subtitle="ویترین برای مشتریان قفل می‌شود اما مدیرکل بدون محدودیت وارد سایت و پنل می‌ماند"
      >
        <div className="space-y-3 text-xs">
          <ToggleSwitch
            id="mnt-en"
            label="فعال‌سازی صفحه «در حال به‌روزرسانی هستیم» برای عموم"
            checked={cms.maintenanceMode.enabled}
            onChange={(val) => {
              updateCms((prev) => ({
                ...prev,
                maintenanceMode: { ...prev.maintenanceMode, enabled: val },
              }));
              notifySaved(
                val ? 'حالت تعمیر سایت فعال شد.' : 'سایت از حالت تعمیر خارج شد.'
              );
            }}
          />
          <FieldLabel htmlFor="mnt-title" label="تیتر صفحه تعمیر">
            <input
              id="mnt-title"
              type="text"
              value={cms.maintenanceMode.title}
              onChange={(e) =>
                updateCms((prev) => ({
                  ...prev,
                  maintenanceMode: {
                    ...prev.maintenanceMode,
                    title: e.target.value,
                  },
                }))
              }
              className="w-full h-9 rounded-[8px] border border-[#E5DDE1] bg-[#FCFAF8] px-3 font-bold"
            />
          </FieldLabel>
          <FieldLabel htmlFor="mnt-msg" label="متن توضیح به بازدیدکنندگان">
            <textarea
              id="mnt-msg"
              rows={3}
              value={cms.maintenanceMode.message}
              onChange={(e) =>
                updateCms((prev) => ({
                  ...prev,
                  maintenanceMode: {
                    ...prev.maintenanceMode,
                    message: e.target.value,
                  },
                }))
              }
              className="w-full rounded-[8px] border border-[#E5DDE1] bg-[#FCFAF8] p-2.5 leading-relaxed"
            />
          </FieldLabel>
          <FieldLabel htmlFor="mnt-eta" label="زمان تخمینی بازگشت">
            <input
              id="mnt-eta"
              type="text"
              value={cms.maintenanceMode.estimatedReturn}
              onChange={(e) =>
                updateCms((prev) => ({
                  ...prev,
                  maintenanceMode: {
                    ...prev.maintenanceMode,
                    estimatedReturn: e.target.value,
                  },
                }))
              }
              className="w-full h-9 rounded-[8px] border border-[#E5DDE1] bg-[#FCFAF8] px-3"
            />
          </FieldLabel>
        </div>
      </AdminPanel>

      {/* Conditional Campaign Popups */}
      <AdminPanel
        className="lg:col-span-12"
        title="پاپ‌آپ‌های شرطی و هدفمند کمپین (Behavioral & Route Rules)"
        subtitle="پاپ‌آپ‌هایی که تنها در صفحات خاص، حداقل مبلغ سبد، اسکرول درصد مشخص، یا هنگام قصد خروج کاربر نمایش داده می‌شوند"
        actions={
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => {
                sessionStorage.removeItem('beautyland-welcome-popup-dismissed');
                sessionStorage.removeItem('beautyland-cond-popups-sess-v1');
                localStorage.removeItem('beautyland-cond-popups-day-v1');
                showToast('حافظه نمایش پاپ‌آپ‌ها برای تست مجدد پاک شد.', 'info');
              }}
              className="min-h-[34px] px-3 rounded-[8px] border border-[#E5DDE1] bg-white hover:border-[#9E1E5D] text-xs font-bold"
            >
              ریست حافظه تست پاپ‌آپ
            </button>
            <button
              type="button"
              onClick={() => {
                const newRule: ConditionalPopupRule = {
                  id: `cpop-${Date.now()}`,
                  title: 'پیشنهاد ویژه تکمیل سفارش',
                  subtitle: 'هدیه اختصاصی سبد خرید',
                  body: 'با تکمیل سفارش خود همین حالا، از تخفیف ویژه بهره‌مند شوید.',
                  couponCode: 'BEAUTY10',
                  ctaText: 'رفتن به سبد خرید',
                  ctaLink: '/cart',
                  enabled: true,
                  triggerType: 'delay',
                  triggerValue: 3,
                  pageScope: 'all',
                  minCartTotal: 0,
                  frequency: 'once_session',
                };
                updateCms((prev) => ({
                  ...prev,
                  conditionalPopups: [newRule, ...(prev.conditionalPopups || [])],
                }));
                notifySaved('قانون پاپ‌آپ شرطی جدید اضافه شد.');
              }}
              className="min-h-[34px] px-3 rounded-[8px] bg-[#9E1E5D] hover:bg-[#83194F] text-white text-xs font-bold inline-flex items-center gap-1"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>افزودن پاپ‌آپ شرطی</span>
            </button>
          </div>
        }
      >
        <div className="space-y-4 text-xs">
          {(cms.conditionalPopups || []).length === 0 ? (
            <p className="text-[#595452] bg-[#FCFAF8] border border-dashed border-[#E5DDE1] rounded-[12px] p-5 text-center">
              هنوز پاپ‌آپ شرطی تعریف نشده است. روی «افزودن پاپ‌آپ شرطی» کلیک کنید.
            </p>
          ) : (
            (cms.conditionalPopups || []).map((rule) => (
              <div
                key={rule.id}
                className="p-4 rounded-[14px] border border-[#EAE2E6] bg-[#FCFAF8] space-y-3.5"
              >
                <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-[#EAE2E6]">
                  <div className="flex items-center gap-2">
                    <StatusBadge
                      tone={rule.enabled ? 'success' : 'neutral'}
                      label={rule.enabled ? 'فعال' : 'متوقف'}
                    />
                    <strong className="font-black text-[#171517]">{rule.title}</strong>
                  </div>
                  <div className="flex items-center gap-2">
                    <label className="inline-flex items-center gap-1.5 font-bold cursor-pointer">
                      <input
                        type="checkbox"
                        checked={rule.enabled}
                        onChange={(e) =>
                          updateCms((prev) => ({
                            ...prev,
                            conditionalPopups: (prev.conditionalPopups || []).map((r) =>
                              r.id === rule.id ? { ...r, enabled: e.target.checked } : r
                            ),
                          }))
                        }
                      />
                      <span>فعال باشد</span>
                    </label>
                    <button
                      type="button"
                      onClick={() => {
                        updateCms((prev) => ({
                          ...prev,
                          conditionalPopups: (prev.conditionalPopups || []).filter(
                            (r) => r.id !== rule.id
                          ),
                        }));
                        notifySaved('پاپ‌آپ شرطی حذف شد.');
                      }}
                      aria-label={`حذف ${rule.title}`}
                      className="w-8 h-8 rounded-[8px] bg-[#FEE2E2] text-[#B91C1C] flex items-center justify-center"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                  <FieldLabel htmlFor={`cp-t-${rule.id}`} label="تیتر پاپ‌آپ">
                    <input
                      id={`cp-t-${rule.id}`}
                      type="text"
                      value={rule.title}
                      onChange={(e) =>
                        updateCms((prev) => ({
                          ...prev,
                          conditionalPopups: (prev.conditionalPopups || []).map((r) =>
                            r.id === rule.id ? { ...r, title: e.target.value } : r
                          ),
                        }))
                      }
                      className="w-full h-9 rounded-[8px] border border-[#E5DDE1] bg-white px-2.5 font-bold"
                    />
                  </FieldLabel>
                  <FieldLabel htmlFor={`cp-sub-${rule.id}`} label="برچسب کوچک">
                    <input
                      id={`cp-sub-${rule.id}`}
                      type="text"
                      value={rule.subtitle}
                      onChange={(e) =>
                        updateCms((prev) => ({
                          ...prev,
                          conditionalPopups: (prev.conditionalPopups || []).map((r) =>
                            r.id === rule.id ? { ...r, subtitle: e.target.value } : r
                          ),
                        }))
                      }
                      className="w-full h-9 rounded-[8px] border border-[#E5DDE1] bg-white px-2.5"
                    />
                  </FieldLabel>
                  <FieldLabel htmlFor={`cp-code-${rule.id}`} label="کد تخفیف (اختیاری)">
                    <input
                      id={`cp-code-${rule.id}`}
                      type="text"
                      dir="ltr"
                      value={rule.couponCode || ''}
                      onChange={(e) =>
                        updateCms((prev) => ({
                          ...prev,
                          conditionalPopups: (prev.conditionalPopups || []).map((r) =>
                            r.id === rule.id
                              ? { ...r, couponCode: e.target.value.toUpperCase() }
                              : r
                          ),
                        }))
                      }
                      className="w-full h-9 rounded-[8px] border border-[#E5DDE1] bg-white px-2.5 text-left uppercase"
                    />
                  </FieldLabel>
                  <FieldLabel htmlFor={`cp-freq-${rule.id}`} label="تکرار نمایش">
                    <select
                      id={`cp-freq-${rule.id}`}
                      value={rule.frequency}
                      onChange={(e) =>
                        updateCms((prev) => ({
                          ...prev,
                          conditionalPopups: (prev.conditionalPopups || []).map((r) =>
                            r.id === rule.id
                              ? {
                                  ...r,
                                  frequency: e.target.value as ConditionalPopupRule['frequency'],
                                }
                              : r
                          ),
                        }))
                      }
                      className="w-full h-9 rounded-[8px] border border-[#E5DDE1] bg-white px-2.5 font-bold"
                    >
                      <option value="once_session">یک‌بار در هر نشست</option>
                      <option value="once_day">یک‌بار در ۲۴ ساعت</option>
                      <option value="always">همیشه با تغییر صفحه</option>
                    </select>
                  </FieldLabel>

                  <FieldLabel htmlFor={`cp-trig-${rule.id}`} label="نوع شرط اجرا (Trigger)">
                    <select
                      id={`cp-trig-${rule.id}`}
                      value={rule.triggerType}
                      onChange={(e) =>
                        updateCms((prev) => ({
                          ...prev,
                          conditionalPopups: (prev.conditionalPopups || []).map((r) =>
                            r.id === rule.id
                              ? {
                                  ...r,
                                  triggerType: e.target.value as ConditionalPopupRule['triggerType'],
                                }
                              : r
                          ),
                        }))
                      }
                      className="w-full h-9 rounded-[8px] border border-[#E5DDE1] bg-white px-2.5"
                    >
                      <option value="delay">تاخیر زمانی (ثانیه)</option>
                      <option value="scroll_pct">اسکرول صفحه (درصد ٪)</option>
                      <option value="exit_intent">قصد خروج موس (Exit Intent)</option>
                    </select>
                  </FieldLabel>
                  <FieldLabel
                    htmlFor={`cp-val-${rule.id}`}
                    label={
                      rule.triggerType === 'scroll_pct'
                        ? 'آستانه اسکرول (٪)'
                        : rule.triggerType === 'delay'
                        ? 'تاخیر (ثانیه)'
                        : 'مقدار (در خروج غیرضروری)'
                    }
                  >
                    <input
                      id={`cp-val-${rule.id}`}
                      type="number"
                      min={0}
                      max={rule.triggerType === 'scroll_pct' ? 100 : 120}
                      dir="ltr"
                      disabled={rule.triggerType === 'exit_intent'}
                      value={rule.triggerValue}
                      onChange={(e) =>
                        updateCms((prev) => ({
                          ...prev,
                          conditionalPopups: (prev.conditionalPopups || []).map((r) =>
                            r.id === rule.id
                              ? { ...r, triggerValue: Math.max(0, Number(e.target.value)) }
                              : r
                          ),
                        }))
                      }
                      className="w-full h-9 rounded-[8px] border border-[#E5DDE1] bg-white px-2.5 text-left"
                    />
                  </FieldLabel>
                  <FieldLabel htmlFor={`cp-scope-${rule.id}`} label="محدوده صفحات هدف">
                    <select
                      id={`cp-scope-${rule.id}`}
                      value={rule.pageScope}
                      onChange={(e) =>
                        updateCms((prev) => ({
                          ...prev,
                          conditionalPopups: (prev.conditionalPopups || []).map((r) =>
                            r.id === rule.id
                              ? {
                                  ...r,
                                  pageScope: e.target.value as ConditionalPopupRule['pageScope'],
                                }
                              : r
                          ),
                        }))
                      }
                      className="w-full h-9 rounded-[8px] border border-[#E5DDE1] bg-white px-2.5"
                    >
                      <option value="all">همه صفحات فروشگاه</option>
                      <option value="home">فقط صفحه اصلی (/)</option>
                      <option value="shop">صفحه فروشگاه (/shop)</option>
                      <option value="product">صفحات محصول (/product/...)</option>
                      <option value="cart">سبد خرید و تسویه حساب</option>
                      <option value="custom_prefix">پیشوند مسیر دلخواه</option>
                    </select>
                  </FieldLabel>
                  <FieldLabel htmlFor={`cp-cart-${rule.id}`} label="حداقل مبلغ سبد (تومان)">
                    <input
                      id={`cp-cart-${rule.id}`}
                      type="number"
                      min={0}
                      step={50000}
                      dir="ltr"
                      value={rule.minCartTotal || 0}
                      onChange={(e) =>
                        updateCms((prev) => ({
                          ...prev,
                          conditionalPopups: (prev.conditionalPopups || []).map((r) =>
                            r.id === rule.id
                              ? { ...r, minCartTotal: Math.max(0, Number(e.target.value)) }
                              : r
                          ),
                        }))
                      }
                      className="w-full h-9 rounded-[8px] border border-[#E5DDE1] bg-white px-2.5 text-left"
                    />
                  </FieldLabel>
                </div>

                {rule.pageScope === 'custom_prefix' && (
                  <FieldLabel htmlFor={`cp-pref-${rule.id}`} label="پیشوند مسیر دلخواه (مثال: /routine/)">
                    <input
                      id={`cp-pref-${rule.id}`}
                      type="text"
                      dir="ltr"
                      value={rule.pathPrefix || ''}
                      onChange={(e) =>
                        updateCms((prev) => ({
                          ...prev,
                          conditionalPopups: (prev.conditionalPopups || []).map((r) =>
                            r.id === rule.id ? { ...r, pathPrefix: e.target.value } : r
                          ),
                        }))
                      }
                      className="w-full h-9 rounded-[8px] border border-[#E5DDE1] bg-white px-2.5 text-left"
                    />
                  </FieldLabel>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <FieldLabel htmlFor={`cp-ctat-${rule.id}`} label="متن دکمه CTA">
                    <input
                      id={`cp-ctat-${rule.id}`}
                      type="text"
                      value={rule.ctaText}
                      onChange={(e) =>
                        updateCms((prev) => ({
                          ...prev,
                          conditionalPopups: (prev.conditionalPopups || []).map((r) =>
                            r.id === rule.id ? { ...r, ctaText: e.target.value } : r
                          ),
                        }))
                      }
                      className="w-full h-9 rounded-[8px] border border-[#E5DDE1] bg-white px-2.5"
                    />
                  </FieldLabel>
                  <FieldLabel htmlFor={`cp-ctal-${rule.id}`} label="لینک مقصد">
                    <div className="space-y-1">
                      <input
                        id={`cp-ctal-${rule.id}`}
                        type="text"
                        dir="ltr"
                        value={rule.ctaLink}
                        onChange={(e) =>
                          updateCms((prev) => ({
                            ...prev,
                            conditionalPopups: (prev.conditionalPopups || []).map((r) =>
                              r.id === rule.id ? { ...r, ctaLink: e.target.value } : r
                            ),
                          }))
                        }
                        className="w-full h-9 rounded-[8px] border border-[#E5DDE1] bg-white px-2.5 text-left"
                      />
                      <label className="inline-flex items-center gap-1.5 text-[11px] font-bold text-[#595452] cursor-pointer">
                        <input
                          type="checkbox"
                          checked={Boolean(rule.ctaNewTab)}
                          onChange={(e) =>
                            updateCms((prev) => ({
                              ...prev,
                              conditionalPopups: (prev.conditionalPopups || []).map((r) =>
                                r.id === rule.id ? { ...r, ctaNewTab: e.target.checked } : r
                              ),
                            }))
                          }
                        />
                        <span>باز شدن در تب جدید</span>
                      </label>
                    </div>
                  </FieldLabel>
                  <MediaPickerField
                    id={`cp-img-${rule.id}`}
                    label="تصویر پاپ‌آپ (اختیاری)"
                    value={rule.imageUrl || ''}
                    onChange={(url) =>
                      updateCms((prev) => ({
                        ...prev,
                        conditionalPopups: (prev.conditionalPopups || []).map((r) =>
                          r.id === rule.id ? { ...r, imageUrl: url } : r
                        ),
                      }))
                    }
                  />
                </div>

                <FieldLabel htmlFor={`cp-body-${rule.id}`} label="متن توضیح پاپ‌آپ">
                  <input
                    id={`cp-body-${rule.id}`}
                    type="text"
                    value={rule.body || ''}
                    onChange={(e) =>
                      updateCms((prev) => ({
                        ...prev,
                        conditionalPopups: (prev.conditionalPopups || []).map((r) =>
                          r.id === rule.id ? { ...r, body: e.target.value } : r
                        ),
                      }))
                    }
                    className="w-full h-9 rounded-[8px] border border-[#E5DDE1] bg-white px-2.5"
                  />
                </FieldLabel>

                <PublishScheduleFields
                  idPrefix={`cp-rule-sched-${rule.id}`}
                  value={rule}
                  onChange={(patch) =>
                    updateCms((prev) => ({
                      ...prev,
                      conditionalPopups: (prev.conditionalPopups || []).map((r) =>
                        r.id === rule.id
                          ? { ...r, publishAt: patch.publishAt, unpublishAt: patch.unpublishAt }
                          : r
                      ),
                    }))
                  }
                />
              </div>
            ))
          )}
        </div>
      </AdminPanel>

      {/* Floating Support Widget Configurator */}
      <AdminPanel
        className="lg:col-span-12"
        title="دکمه شناور پشتیبانی، واتساپ یا فرم مشاوره (Floating Support Widget)"
        subtitle="دکمه ثابت پایین سمت چپ در صفحات فروشگاه برای دسترسی سریع مشتری به مشاور پوست، تماس تلفنی یا فرم اختصاصی"
      >
        {(() => {
          const fw: FloatingWidgetConfig = cms.floatingWidget || {
            enabled: false,
            mode: 'whatsapp',
            label: 'مشاوره آنلاین پوست',
            target: '09142225566',
            pageScope: 'all',
            accentColor: '#9E1E5D',
          };
          const updateFw = (patch: Partial<FloatingWidgetConfig>) =>
            updateCms((prev) => ({
              ...prev,
              floatingWidget: { ...(prev.floatingWidget || fw), ...patch },
            }));

          return (
            <div className="space-y-4 text-xs">
              <ToggleSwitch
                id="fw-enabled"
                label="نمایش دکمه شناور پشتیبانی در فروشگاه"
                checked={fw.enabled}
                onChange={(val) => {
                  updateFw({ enabled: val });
                  notifySaved(val ? 'دکمه شناور پشتیبانی فعال شد.' : 'دکمه شناور غیرفعال شد.');
                }}
              />

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
                <FieldLabel htmlFor="fw-mode" label="نوع عملکرد دکمه">
                    <select
                      id="fw-mode"
                      value={fw.mode}
                      onChange={(e) => {
                        const nextMode = e.target.value as FloatingWidgetConfig['mode'];
                        const fallbackFormTarget = `/form/${customForms[0]?.slug || 'contact'}`;
                        updateFw({
                          mode: nextMode,
                          ...(nextMode === 'form' && !fw.target.startsWith('/form/')
                            ? { target: fallbackFormTarget }
                            : {}),
                        });
                      }}
                      className="w-full h-9 rounded-[8px] border border-[#E5DDE1] bg-[#FCFAF8] px-2.5 font-bold"
                    >
                    <option value="whatsapp">گفتگو در واتساپ (WhatsApp)</option>
                    <option value="phone">تماس تلفنی مستقیم (tel:)</option>
                    <option value="form">باز کردن فرم اختصاصی سایت</option>
                    <option value="link">لینک سفارشی</option>
                  </select>
                </FieldLabel>

                <FieldLabel htmlFor="fw-label" label="متن روی دکمه">
                  <input
                    id="fw-label"
                    type="text"
                    value={fw.label}
                    onChange={(e) => updateFw({ label: e.target.value })}
                    className="w-full h-9 rounded-[8px] border border-[#E5DDE1] bg-[#FCFAF8] px-2.5 font-bold"
                  />
                </FieldLabel>

                <FieldLabel
                  htmlFor="fw-target"
                  label={
                    fw.mode === 'whatsapp'
                      ? 'شماره یا لینک واتساپ'
                      : fw.mode === 'phone'
                      ? 'شماره تماس مستقیم'
                      : fw.mode === 'form'
                      ? 'اسلاگ فرم (/form/slug)'
                      : 'مسیر لینک'
                  }
                >
                  {fw.mode === 'form' ? (
                    <select
                      id="fw-target"
                      value={
                        fw.target.startsWith('/form/')
                          ? fw.target
                          : `/form/${customForms[0]?.slug || 'contact'}`
                      }
                      onChange={(e) => updateFw({ target: e.target.value })}
                      className="w-full h-9 rounded-[8px] border border-[#E5DDE1] bg-[#FCFAF8] px-2.5"
                    >
                      {(customForms || []).map((fm) => (
                        <option key={fm.id} value={`/form/${fm.slug}`}>
                          {fm.title} (/form/{fm.slug})
                        </option>
                      ))}
                    </select>
                  ) : (
                    <input
                      id="fw-target"
                      type="text"
                      dir="ltr"
                      value={fw.target}
                      onChange={(e) => updateFw({ target: e.target.value })}
                      className="w-full h-9 rounded-[8px] border border-[#E5DDE1] bg-[#FCFAF8] px-2.5 text-left"
                    />
                  )}
                </FieldLabel>

                <FieldLabel htmlFor="fw-scope" label="محدوده نمایش">
                  <select
                    id="fw-scope"
                    value={fw.pageScope}
                    onChange={(e) =>
                      updateFw({
                        pageScope: e.target.value as FloatingWidgetConfig['pageScope'],
                      })
                    }
                    className="w-full h-9 rounded-[8px] border border-[#E5DDE1] bg-[#FCFAF8] px-2.5"
                  >
                    <option value="all">همه صفحات فروشگاه</option>
                    <option value="home">فقط صفحه اصلی</option>
                    <option value="shop">فروشگاه و دسته‌ها</option>
                    <option value="product">فقط صفحات محصول</option>
                  </select>
                </FieldLabel>

                <FieldLabel htmlFor="fw-color" label="رنگ دکمه شناور">
                  <div className="flex items-center gap-2">
                    <input
                      id="fw-color"
                      type="color"
                      value={fw.accentColor || '#9E1E5D'}
                      onChange={(e) => updateFw({ accentColor: e.target.value })}
                      className="w-10 h-9 rounded-[8px] border border-[#E5DDE1] bg-white p-0.5 cursor-pointer"
                    />
                    <label className="inline-flex items-center gap-1.5 text-[11px] font-bold text-[#595452] cursor-pointer">
                      <input
                        type="checkbox"
                        checked={Boolean(fw.openInNewTab)}
                        onChange={(e) => updateFw({ openInNewTab: e.target.checked })}
                      />
                      <span>تب جدید</span>
                    </label>
                  </div>
                </FieldLabel>
              </div>
            </div>
          );
        })()}
      </AdminPanel>
    </div>
  );
};
