import React, { useEffect, useState } from 'react';
import {
  CreditCard,
  Package,
  Plus,
  ShoppingCart,
  Store,
  Trash2,
  UserCheck,
} from 'lucide-react';
import { useStorefrontStore } from '@/stores/useStorefrontStore';
import { useToastStore } from '@/stores/useToastStore';
import { useRouter } from '@/context/RouterContext';
import { AdminPanel, FieldLabel } from '../AdminPrimitives';
import { MediaPickerField } from '../editors/MediaPickerField';

type ShopPagesTab = 'shop' | 'product' | 'cart' | 'checkout' | 'account';

export const AdminShopPagesPanel: React.FC = () => {
  const { cms, updateCms } = useStorefrontStore();
  const { showToast } = useToastStore();
  const { queryParams } = useRouter();

  const tabFromUrl = queryParams.get('tab') as ShopPagesTab | null;
  const [activeTab, setActiveTab] = useState<ShopPagesTab>(
    tabFromUrl && ['shop', 'product', 'cart', 'checkout', 'account'].includes(tabFromUrl)
      ? tabFromUrl
      : 'product'
  );

  useEffect(() => {
    if (
      tabFromUrl &&
      ['shop', 'product', 'cart', 'checkout', 'account'].includes(tabFromUrl) &&
      tabFromUrl !== activeTab
    ) {
      setActiveTab(tabFromUrl);
    }
  }, [tabFromUrl]);

  const sp = cms.shopPages;
  const cp = cms.commercePages;
  const pdp = cms.pdpUi;

  const patchShopPages = (patch: Partial<typeof sp>) => {
    updateCms((prev) => ({
      ...prev,
      shopPages: { ...prev.shopPages, ...patch },
    }));
  };

  const patchPdpUi = (patch: Partial<typeof pdp>) => {
    updateCms((prev) => ({
      ...prev,
      pdpUi: { ...prev.pdpUi, ...patch },
    }));
  };

  const notifySaved = (msg = 'تغییرات صفحه ذخیره و اعمال شد.') => {
    showToast(msg, 'success');
  };

  return (
    <div className="space-y-5">
      {/* Unified Sub-Tabs Navigation */}
      <AdminPanel
        title="سفارشی‌ساز صفحات فروشگاه، محصول، سبد خرید و حساب کاربری"
        subtitle="تمام متون، تصاویر وضعیت خالی، دکمه‌ها، تب‌های صفحه محصول و برچسب‌های ورود/پروفایل به‌صورت ۱:۱ از اینجا کنترل می‌شوند"
      >
        <div className="flex flex-wrap gap-2">
          {(
            [
              { id: 'shop', label: 'فروشگاه و برندها (/shop, /brands)', Icon: Store },
              { id: 'product', label: 'صفحه محصول و تب‌ها (/product)', Icon: Package },
              { id: 'cart', label: 'سبد خرید و کشو (/cart)', Icon: ShoppingCart },
              { id: 'checkout', label: 'تسویه حساب و تشکر (/checkout)', Icon: CreditCard },
              { id: 'account', label: 'ورود و پنل کاربری (/login, /profile)', Icon: UserCheck },
            ] as const
          ).map(({ id, label, Icon }) => (
            <button
              key={id}
              type="button"
              onClick={() => setActiveTab(id)}
              className={`min-h-[38px] px-3.5 rounded-[8px] border text-xs font-bold inline-flex items-center gap-1.5 transition-colors ${
                activeTab === id
                  ? 'bg-[#9E1E5D] border-[#9E1E5D] text-white'
                  : 'bg-white border-[#E5DDE1] text-[#595452] hover:border-[#9E1E5D]'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              <span>{label}</span>
            </button>
          ))}
        </div>
      </AdminPanel>

      {/* TAB 1: Shop & Brands */}
      {activeTab === 'shop' && (
        <div className="space-y-5">
          <AdminPanel
            title="تنظیمات صفحه فروشگاه (/shop)"
            subtitle="عنوان پیش‌فرض آرشیو، پیام خالی بودن فیلتر، تعداد محصول در هر صفحه و متن باکس سئو پایین آرشیو"
          >
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
              <FieldLabel htmlFor="sp-sdef" label="عنوان پیش‌فرض هدر فروشگاه">
                <input
                  id="sp-sdef"
                  type="text"
                  value={sp.shopDefaultTitle}
                  onChange={(e) => patchShopPages({ shopDefaultTitle: e.target.value })}
                  className="w-full h-9 rounded-[8px] border border-[#E5DDE1] bg-[#FCFAF8] px-3"
                />
              </FieldLabel>
              <FieldLabel htmlFor="sp-spp" label="تعداد محصول در هر صفحه (صفحه‌بندی)">
                <input
                  id="sp-spp"
                  type="number"
                  min={6}
                  max={36}
                  dir="ltr"
                  value={sp.shopItemsPerPage}
                  onChange={(e) =>
                    patchShopPages({ shopItemsPerPage: Math.max(6, Number(e.target.value)) })
                  }
                  className="w-full h-9 rounded-[8px] border border-[#E5DDE1] bg-[#FCFAF8] px-3 text-left"
                />
              </FieldLabel>
              <FieldLabel htmlFor="sp-semp" label="پیام عدم یافتن محصول با فیلتر">
                <input
                  id="sp-semp"
                  type="text"
                  value={sp.shopEmptyMessage}
                  onChange={(e) => patchShopPages({ shopEmptyMessage: e.target.value })}
                  className="w-full h-9 rounded-[8px] border border-[#E5DDE1] bg-[#FCFAF8] px-3"
                />
              </FieldLabel>
              <FieldLabel htmlFor="sp-srst" label="متن دکمه حذف فیلترها">
                <input
                  id="sp-srst"
                  type="text"
                  value={sp.shopResetLabel}
                  onChange={(e) => patchShopPages({ shopResetLabel: e.target.value })}
                  className="w-full h-9 rounded-[8px] border border-[#E5DDE1] bg-[#FCFAF8] px-3"
                />
              </FieldLabel>
              <div className="md:col-span-2 space-y-3">
                <FieldLabel htmlFor="sp-sat" label="تیتر باکس معرفی پایین صفحه فروشگاه">
                  <input
                    id="sp-sat"
                    type="text"
                    value={sp.shopAboutTitle}
                    onChange={(e) => patchShopPages({ shopAboutTitle: e.target.value })}
                    className="w-full h-9 rounded-[8px] border border-[#E5DDE1] bg-[#FCFAF8] px-3"
                  />
                </FieldLabel>
                <FieldLabel htmlFor="sp-sah" label="متن پیش‌فرض درباره فروشگاه (زمانی که فیلتر دسته‌بندی انتخاب نشده)">
                  <textarea
                    id="sp-sah"
                    rows={3}
                    value={sp.shopAboutFallbackHtml}
                    onChange={(e) => patchShopPages({ shopAboutFallbackHtml: e.target.value })}
                    className="w-full rounded-[8px] border border-[#E5DDE1] bg-[#FCFAF8] p-3 leading-relaxed"
                  />
                </FieldLabel>
              </div>
            </div>
          </AdminPanel>

          <AdminPanel
            title="تنظیمات صفحه برندها (/brands)"
            subtitle="عنوان پیش‌فرض و پیام خالی بودن فیلتر در آرشیو برند"
          >
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
              <FieldLabel htmlFor="sp-bt" label="عنوان صفحه برندها">
                <input
                  id="sp-bt"
                  type="text"
                  value={sp.brandsDefaultTitle}
                  onChange={(e) => patchShopPages({ brandsDefaultTitle: e.target.value })}
                  className="w-full h-9 rounded-[8px] border border-[#E5DDE1] bg-[#FCFAF8] px-3"
                />
              </FieldLabel>
              <FieldLabel htmlFor="sp-bemp" label="پیام خالی بودن آرشیو برند">
                <input
                  id="sp-bemp"
                  type="text"
                  value={sp.brandsEmptyMessage}
                  onChange={(e) => patchShopPages({ brandsEmptyMessage: e.target.value })}
                  className="w-full h-9 rounded-[8px] border border-[#E5DDE1] bg-[#FCFAF8] px-3"
                />
              </FieldLabel>
            </div>
          </AdminPanel>
        </div>
      )}

      {/* TAB 2: Product Detail Page */}
      {activeTab === 'product' && (
        <div className="space-y-5">
          <AdminPanel
            title="متون پیش‌فرض جدول مشخصات، خرید متغیر و اسنپ‌پی در صفحه محصول (/product/...)"
            subtitle="این مقادیر در باکس خرید، دکمه سبد، بنر قسطی اسنپ‌پی و جدول مشخصات نمایش داده می‌شوند"
          >
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
              <FieldLabel htmlFor="cm-exp" label="تاریخ انقضا پیش‌فرض">
                <input
                  id="cm-exp"
                  type="text"
                  value={cp.defaultExpiryLabel}
                  onChange={(e) =>
                    updateCms((prev) => ({
                      ...prev,
                      commercePages: { ...prev.commercePages, defaultExpiryLabel: e.target.value },
                    }))
                  }
                  className="w-full h-9 rounded-[8px] border border-[#E5DDE1] bg-[#FCFAF8] px-3"
                />
              </FieldLabel>
              <FieldLabel htmlFor="cm-ori" label="برچسب اصالت کالا">
                <input
                  id="cm-ori"
                  type="text"
                  value={cp.originGuaranteeLabel}
                  onChange={(e) =>
                    updateCms((prev) => ({
                      ...prev,
                      commercePages: {
                        ...prev.commercePages,
                        originGuaranteeLabel: e.target.value,
                      },
                    }))
                  }
                  className="w-full h-9 rounded-[8px] border border-[#E5DDE1] bg-[#FCFAF8] px-3"
                />
              </FieldLabel>
              <FieldLabel htmlFor="cm-view" label="متن بینندگان زنده محصول">
                <input
                  id="cm-view"
                  type="text"
                  value={cp.liveViewersText}
                  onChange={(e) =>
                    updateCms((prev) => ({
                      ...prev,
                      commercePages: { ...prev.commercePages, liveViewersText: e.target.value },
                    }))
                  }
                  className="w-full h-9 rounded-[8px] border border-[#E5DDE1] bg-[#FCFAF8] px-3"
                />
              </FieldLabel>

              <FieldLabel htmlFor="pdp-add" label="متن دکمه افزودن به سبد">
                <input
                  id="pdp-add"
                  type="text"
                  value={pdp.addToCartCta}
                  onChange={(e) => patchPdpUi({ addToCartCta: e.target.value })}
                  className="w-full h-9 rounded-[8px] border border-[#E5DDE1] bg-[#FCFAF8] px-3"
                />
              </FieldLabel>
              <FieldLabel htmlFor="pdp-lock" label="متن دکمه پیش از انتخاب شید/حجم">
                <input
                  id="pdp-lock"
                  type="text"
                  value={pdp.variableLockedCta}
                  onChange={(e) => patchPdpUi({ variableLockedCta: e.target.value })}
                  className="w-full h-9 rounded-[8px] border border-[#E5DDE1] bg-[#FCFAF8] px-3"
                />
              </FieldLabel>
              <FieldLabel htmlFor="pdp-snapp" label="تیتر ویجت اقساط اسنپ‌پی">
                <input
                  id="pdp-snapp"
                  type="text"
                  value={pdp.snappPayTitle}
                  onChange={(e) => patchPdpUi({ snappPayTitle: e.target.value })}
                  className="w-full h-9 rounded-[8px] border border-[#E5DDE1] bg-[#FCFAF8] px-3"
                />
              </FieldLabel>

              <div className="md:col-span-2">
                <FieldLabel
                  htmlFor="pdp-snapp-sub"
                  label="متن توضیح اسنپ‌پی ({amount} جایگزین مبلغ قسط می‌شود)"
                >
                  <input
                    id="pdp-snapp-sub"
                    type="text"
                    value={pdp.snappPaySubtitleTemplate}
                    onChange={(e) => patchPdpUi({ snappPaySubtitleTemplate: e.target.value })}
                    className="w-full h-9 rounded-[8px] border border-[#E5DDE1] bg-[#FCFAF8] px-3"
                  />
                </FieldLabel>
              </div>
              <FieldLabel htmlFor="pdp-also" label="تیتر بخش «خریداران این محصول»">
                <input
                  id="pdp-also"
                  type="text"
                  value={pdp.alsoBoughtTitle}
                  onChange={(e) => patchPdpUi({ alsoBoughtTitle: e.target.value })}
                  className="w-full h-9 rounded-[8px] border border-[#E5DDE1] bg-[#FCFAF8] px-3"
                />
              </FieldLabel>
            </div>
          </AdminPanel>

          <AdminPanel
            title="تب‌های صفحه محصول، تصاویر توضیحات و بولت‌های کلیدی"
            subtitle="نام ۴ تب صفحه محصول، دو تصویر بخش معرفی فنی و بولت‌های مزایای محصول"
          >
            <div className="space-y-4 text-xs">
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
                <FieldLabel htmlFor="tb-sp" label="عنوان تب ۱ (مشخصات)">
                  <input
                    id="tb-sp"
                    type="text"
                    value={pdp.tabsLabels.specs}
                    onChange={(e) =>
                      patchPdpUi({
                        tabsLabels: { ...pdp.tabsLabels, specs: e.target.value },
                      })
                    }
                    className="w-full h-9 rounded-[8px] border border-[#E5DDE1] bg-[#FCFAF8] px-3"
                  />
                </FieldLabel>
                <FieldLabel htmlFor="tb-dc" label="عنوان تب ۲ (توضیحات)">
                  <input
                    id="tb-dc"
                    type="text"
                    value={pdp.tabsLabels.desc}
                    onChange={(e) =>
                      patchPdpUi({
                        tabsLabels: { ...pdp.tabsLabels, desc: e.target.value },
                      })
                    }
                    className="w-full h-9 rounded-[8px] border border-[#E5DDE1] bg-[#FCFAF8] px-3"
                  />
                </FieldLabel>
                <FieldLabel htmlFor="tb-rv" label="عنوان تب ۳ (نظرات)">
                  <input
                    id="tb-rv"
                    type="text"
                    value={pdp.tabsLabels.reviews}
                    onChange={(e) =>
                      patchPdpUi({
                        tabsLabels: { ...pdp.tabsLabels, reviews: e.target.value },
                      })
                    }
                    className="w-full h-9 rounded-[8px] border border-[#E5DDE1] bg-[#FCFAF8] px-3"
                  />
                </FieldLabel>
                <FieldLabel htmlFor="tb-fq" label="عنوان تب ۴ (سوالات)">
                  <input
                    id="tb-fq"
                    type="text"
                    value={pdp.tabsLabels.faq}
                    onChange={(e) =>
                      patchPdpUi({
                        tabsLabels: { ...pdp.tabsLabels, faq: e.target.value },
                      })
                    }
                    className="w-full h-9 rounded-[8px] border border-[#E5DDE1] bg-[#FCFAF8] px-3"
                  />
                </FieldLabel>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <MediaPickerField
                  id="pdp-img1"
                  label="تصویر اول بخش توضیحات کلینیکی محصول"
                  previewAspect="wide"
                  value={pdp.descDetailImage1}
                  onChange={(url) => patchPdpUi({ descDetailImage1: url })}
                />
                <MediaPickerField
                  id="pdp-img2"
                  label="تصویر دوم (جدول ترکیبات / پشت بسته)"
                  previewAspect="wide"
                  value={pdp.descDetailImage2}
                  onChange={(url) => patchPdpUi({ descDetailImage2: url })}
                />
              </div>

              <FieldLabel
                htmlFor="pdp-bull"
                label="لیست مزایای کلیدی پیش‌فرض در تب توضیحات (هر خط یک مورد)"
              >
                <textarea
                  id="pdp-bull"
                  rows={3}
                  value={pdp.descHighlights.join('\n')}
                  onChange={(e) =>
                    patchPdpUi({
                      descHighlights: e.target.value
                        .split('\n')
                        .map((s) => s.trim())
                        .filter(Boolean),
                    })
                  }
                  className="w-full rounded-[8px] border border-[#E5DDE1] bg-[#FCFAF8] p-3"
                />
              </FieldLabel>
            </div>
          </AdminPanel>

          <AdminPanel
            title="پیل‌های راهنمای آموزشی و سوالات متداول ثابت صفحه محصول"
            subtitle="مودال‌های راهنمای آندرتون و تثبیت میکاپ، برچسب‌های ۴گانه اعتماد و FAQ عمومی"
          >
            <div className="space-y-4 text-xs">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {pdp.educationPills.map((pill) => (
                  <div
                    key={pill.id}
                    className="p-3 rounded-[10px] border border-[#EAE2E6] bg-[#FCFAF8] space-y-2"
                  >
                    <input
                      type="text"
                      aria-label={`عنوان دکمه راهنما ${pill.id}`}
                      value={pill.title}
                      onChange={(e) =>
                        patchPdpUi({
                          educationPills: pdp.educationPills.map((p) =>
                            p.id === pill.id ? { ...p, title: e.target.value } : p
                          ),
                        })
                      }
                      className="w-full h-9 rounded border border-[#E5DDE1] bg-white px-2.5 font-bold"
                    />
                    <input
                      type="text"
                      aria-label={`تیتر مودال ${pill.id}`}
                      value={pill.modalTitle}
                      onChange={(e) =>
                        patchPdpUi({
                          educationPills: pdp.educationPills.map((p) =>
                            p.id === pill.id ? { ...p, modalTitle: e.target.value } : p
                          ),
                        })
                      }
                      className="w-full h-8 rounded border border-[#E5DDE1] bg-white px-2.5"
                    />
                    <textarea
                      rows={2}
                      aria-label={`متن راهنما ${pill.id}`}
                      value={pill.modalBody}
                      onChange={(e) =>
                        patchPdpUi({
                          educationPills: pdp.educationPills.map((p) =>
                            p.id === pill.id ? { ...p, modalBody: e.target.value } : p
                          ),
                        })
                      }
                      className="w-full rounded border border-[#E5DDE1] bg-white p-2"
                    />
                  </div>
                ))}
              </div>

              <div className="pt-3 border-t border-[#F2ECEF] space-y-2">
                <strong className="block text-[#171517]">نوار ۴ آیکون اعتماد (Trust Strip)</strong>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
                  {cms.pdpTrustBadges.map((tb) => (
                    <input
                      key={tb.id}
                      type="text"
                      aria-label={`متن نشان اعتماد ${tb.id}`}
                      value={tb.text}
                      onChange={(e) =>
                        updateCms((prev) => ({
                          ...prev,
                          pdpTrustBadges: prev.pdpTrustBadges.map((x) =>
                            x.id === tb.id ? { ...x, text: e.target.value } : x
                          ),
                        }))
                      }
                      className="h-9 rounded-[8px] border border-[#E5DDE1] bg-[#FCFAF8] px-3 font-bold"
                    />
                  ))}
                </div>
              </div>

              <div className="pt-3 border-t border-[#F2ECEF] space-y-2">
                <div className="flex items-center justify-between">
                  <strong className="text-[#171517]">پرسش‌های متداول عمومی صفحات محصول</strong>
                  <button
                    type="button"
                    onClick={() => {
                      updateCms((prev) => ({
                        ...prev,
                        commercePages: {
                          ...prev.commercePages,
                          pdpFaqs: [
                            ...prev.commercePages.pdpFaqs,
                            {
                              id: `pfaq-${Date.now()}`,
                              question: 'پرسش جدید مشتریان؟',
                              answer: 'پاسخ کامل فروشگاه...',
                            },
                          ],
                        },
                      }));
                      notifySaved('پرسش جدید اضافه شد.');
                    }}
                    className="min-h-[34px] px-3 rounded-[8px] bg-[#9E1E5D] text-white font-bold inline-flex items-center gap-1"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>افزودن سوال</span>
                  </button>
                </div>
                {cp.pdpFaqs.map((fq) => (
                  <div
                    key={fq.id}
                    className="p-3 rounded-[10px] border border-[#EAE2E6] bg-[#FCFAF8] space-y-2"
                  >
                    <div className="flex items-center gap-2">
                      <input
                        type="text"
                        aria-label="متن پرسش"
                        value={fq.question}
                        onChange={(e) =>
                          updateCms((prev) => ({
                            ...prev,
                            commercePages: {
                              ...prev.commercePages,
                              pdpFaqs: prev.commercePages.pdpFaqs.map((x) =>
                                x.id === fq.id ? { ...x, question: e.target.value } : x
                              ),
                            },
                          }))
                        }
                        className="flex-1 h-8 rounded border border-[#E5DDE1] bg-white px-2.5 font-bold"
                      />
                      <button
                        type="button"
                        aria-label="حذف پرسش"
                        onClick={() =>
                          updateCms((prev) => ({
                            ...prev,
                            commercePages: {
                              ...prev.commercePages,
                              pdpFaqs: prev.commercePages.pdpFaqs.filter(
                                (x) => x.id !== fq.id
                              ),
                            },
                          }))
                        }
                        className="w-8 h-8 rounded bg-[#FEE2E2] text-[#B91C1C] flex items-center justify-center"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                    <textarea
                      rows={2}
                      aria-label="پاسخ پرسش"
                      value={fq.answer}
                      onChange={(e) =>
                        updateCms((prev) => ({
                          ...prev,
                          commercePages: {
                            ...prev.commercePages,
                            pdpFaqs: prev.commercePages.pdpFaqs.map((x) =>
                              x.id === fq.id ? { ...x, answer: e.target.value } : x
                            ),
                          },
                        }))
                      }
                      className="w-full rounded border border-[#E5DDE1] bg-white p-2"
                    />
                  </div>
                ))}
              </div>
            </div>
          </AdminPanel>
        </div>
      )}

      {/* TAB 3: Cart Page & Cart Drawer */}
      {activeTab === 'cart' && (
        <AdminPanel
          title="تنظیمات صفحه سبد خرید (/cart) و کشوی سبد خرید"
          subtitle="عناوین، دکمه ادامه سفارش و تصویر و متون وضعیت خالی سبد خرید"
        >
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
            <FieldLabel htmlFor="ct-pt" label="تیتر بالای صفحه و کشو">
              <input
                id="ct-pt"
                type="text"
                value={sp.cartPageTitle}
                onChange={(e) => patchShopPages({ cartPageTitle: e.target.value })}
                className="w-full h-9 rounded-[8px] border border-[#E5DDE1] bg-[#FCFAF8] px-3"
              />
            </FieldLabel>
            <FieldLabel htmlFor="ct-st" label="تیتر باکس خلاصه سبد خرید">
              <input
                id="ct-st"
                type="text"
                value={sp.cartSummaryTitle}
                onChange={(e) => patchShopPages({ cartSummaryTitle: e.target.value })}
                className="w-full h-9 rounded-[8px] border border-[#E5DDE1] bg-[#FCFAF8] px-3"
              />
            </FieldLabel>
            <FieldLabel htmlFor="ct-et" label="تیتر زمانی که سبد خرید خالی است">
              <input
                id="ct-et"
                type="text"
                value={sp.cartEmptyTitle}
                onChange={(e) => patchShopPages({ cartEmptyTitle: e.target.value })}
                className="w-full h-9 rounded-[8px] border border-[#E5DDE1] bg-[#FCFAF8] px-3 font-bold"
              />
            </FieldLabel>
            <FieldLabel htmlFor="ct-eb" label="دکمه سبد خرید خالی">
              <input
                id="ct-eb"
                type="text"
                value={sp.cartEmptyButtonText}
                onChange={(e) => patchShopPages({ cartEmptyButtonText: e.target.value })}
                className="w-full h-9 rounded-[8px] border border-[#E5DDE1] bg-[#FCFAF8] px-3"
              />
            </FieldLabel>
            <FieldLabel htmlFor="ct-esub" label="توضیح سبد خرید خالی">
              <input
                id="ct-esub"
                type="text"
                value={sp.cartEmptySubtitle}
                onChange={(e) => patchShopPages({ cartEmptySubtitle: e.target.value })}
                className="w-full h-9 rounded-[8px] border border-[#E5DDE1] bg-[#FCFAF8] px-3"
              />
            </FieldLabel>
            <FieldLabel htmlFor="ct-cta" label="دکمه اصلی تکمیل سفارش در سبد">
              <input
                id="ct-cta"
                type="text"
                value={sp.cartCheckoutCta}
                onChange={(e) => patchShopPages({ cartCheckoutCta: e.target.value })}
                className="w-full h-9 rounded-[8px] border border-[#E5DDE1] bg-[#FCFAF8] px-3"
              />
            </FieldLabel>
            <div className="md:col-span-2">
              <MediaPickerField
                id="ct-eimg"
                label="تصویر حالت خالی سبد خرید"
                value={sp.cartEmptyImage}
                onChange={(url) => patchShopPages({ cartEmptyImage: url })}
              />
            </div>
          </div>
        </AdminPanel>
      )}

      {/* TAB 4: Checkout & Order Success */}
      {activeTab === 'checkout' && (
        <AdminPanel
          title="تنظیمات صفحه تسویه حساب (/checkout) و رسید سفارش (/order-success)"
          subtitle="دکمه نهایی پرداخت، متن قوانین زیر دکمه، عنوان پیش‌فرض پرداخت و متن تشکر بعد از خرید"
        >
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
            <FieldLabel htmlFor="chk-sub" label="متن دکمه نهایی ثبت و پرداخت">
              <input
                id="chk-sub"
                type="text"
                value={sp.checkoutSubmitLabel}
                onChange={(e) => patchShopPages({ checkoutSubmitLabel: e.target.value })}
                className="w-full h-9 rounded-[8px] border border-[#E5DDE1] bg-[#FCFAF8] px-3"
              />
            </FieldLabel>
            <FieldLabel htmlFor="chk-pay" label="عنوان پیش‌فرض روش پرداخت">
              <input
                id="chk-pay"
                type="text"
                value={cp.defaultPaymentLabel}
                onChange={(e) =>
                  updateCms((prev) => ({
                    ...prev,
                    commercePages: {
                      ...prev.commercePages,
                      defaultPaymentLabel: e.target.value,
                    },
                  }))
                }
                className="w-full h-9 rounded-[8px] border border-[#E5DDE1] bg-[#FCFAF8] px-3"
              />
            </FieldLabel>
            <div className="md:col-span-2">
              <FieldLabel htmlFor="chk-terms" label="متن اطلاعیه پذیرش قوانین در صفحه پرداخت">
                <input
                  id="chk-terms"
                  type="text"
                  value={sp.checkoutTermsNotice}
                  onChange={(e) => patchShopPages({ checkoutTermsNotice: e.target.value })}
                  className="w-full h-9 rounded-[8px] border border-[#E5DDE1] bg-[#FCFAF8] px-3"
                />
              </FieldLabel>
            </div>
            <FieldLabel htmlFor="os-hd" label="تیتر اصلی صفحه خرید موفق">
              <input
                id="os-hd"
                type="text"
                value={cp.orderSuccessHeading}
                onChange={(e) =>
                  updateCms((prev) => ({
                    ...prev,
                    commercePages: {
                      ...prev.commercePages,
                      orderSuccessHeading: e.target.value,
                    },
                  }))
                }
                className="w-full h-9 rounded-[8px] border border-[#E5DDE1] bg-[#FCFAF8] px-3 font-bold"
              />
            </FieldLabel>
            <div className="grid grid-cols-2 gap-2.5">
              <FieldLabel htmlFor="os-dcta" label="دکمه مشاهده جزئیات سفارش">
                <input
                  id="os-dcta"
                  type="text"
                  value={sp.orderSuccessDetailsCta}
                  onChange={(e) => patchShopPages({ orderSuccessDetailsCta: e.target.value })}
                  className="w-full h-9 rounded-[8px] border border-[#E5DDE1] bg-[#FCFAF8] px-2.5"
                />
              </FieldLabel>
              <FieldLabel htmlFor="os-bcta" label="دکمه بازگشت به خانه">
                <input
                  id="os-bcta"
                  type="text"
                  value={sp.orderSuccessBackCta}
                  onChange={(e) => patchShopPages({ orderSuccessBackCta: e.target.value })}
                  className="w-full h-9 rounded-[8px] border border-[#E5DDE1] bg-[#FCFAF8] px-2.5"
                />
              </FieldLabel>
            </div>
            <div className="md:col-span-2">
              <FieldLabel htmlFor="os-msg" label="متن پیام تشکر در صفحه رسید سفارش">
                <textarea
                  id="os-msg"
                  rows={2}
                  value={cp.orderSuccessMessage}
                  onChange={(e) =>
                    updateCms((prev) => ({
                      ...prev,
                      commercePages: {
                        ...prev.commercePages,
                        orderSuccessMessage: e.target.value,
                      },
                    }))
                  }
                  className="w-full rounded-[8px] border border-[#E5DDE1] bg-[#FCFAF8] p-3"
                />
              </FieldLabel>
            </div>
          </div>
        </AdminPanel>
      )}

      {/* TAB 5: Login & Profile */}
      {activeTab === 'account' && (
        <div className="space-y-5">
          <AdminPanel
            title="تنظیمات صفحه ورود و ثبت‌نام (/login)"
            subtitle="عنوان صفحه، برچسب ورودی شماره موبایل، تایمر کد تایید و لینک قوانین"
          >
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
              <FieldLabel htmlFor="lg-title" label="تیتر صفحه ورود">
                <input
                  id="lg-title"
                  type="text"
                  value={sp.loginTitle}
                  onChange={(e) => patchShopPages({ loginTitle: e.target.value })}
                  className="w-full h-9 rounded-[8px] border border-[#E5DDE1] bg-[#FCFAF8] px-3 font-bold"
                />
              </FieldLabel>
              <FieldLabel htmlFor="lg-phlbl" label="متن راهنمای شماره موبایل">
                <input
                  id="lg-phlbl"
                  type="text"
                  value={sp.loginPhoneLabel}
                  onChange={(e) => patchShopPages({ loginPhoneLabel: e.target.value })}
                  className="w-full h-9 rounded-[8px] border border-[#E5DDE1] bg-[#FCFAF8] px-3"
                />
              </FieldLabel>
              <FieldLabel htmlFor="lg-sub" label="متن دکمه ارسال کد">
                <input
                  id="lg-sub"
                  type="text"
                  value={sp.loginPhoneSubmit}
                  onChange={(e) => patchShopPages({ loginPhoneSubmit: e.target.value })}
                  className="w-full h-9 rounded-[8px] border border-[#E5DDE1] bg-[#FCFAF8] px-3"
                />
              </FieldLabel>
              <FieldLabel htmlFor="lg-sec" label="زمان اعتبار کد یکبارمصرف (ثانیه)">
                <input
                  id="lg-sec"
                  type="number"
                  min={30}
                  max={600}
                  dir="ltr"
                  value={sp.loginOtpSeconds}
                  onChange={(e) =>
                    patchShopPages({ loginOtpSeconds: Math.max(30, Number(e.target.value)) })
                  }
                  className="w-full h-9 rounded-[8px] border border-[#E5DDE1] bg-[#FCFAF8] px-3 text-left"
                />
              </FieldLabel>
              <FieldLabel htmlFor="lg-turl" label="مسیر صفحه قوانین در ورود">
                <input
                  id="lg-turl"
                  type="text"
                  dir="ltr"
                  value={sp.loginTermsUrl}
                  onChange={(e) => patchShopPages({ loginTermsUrl: e.target.value })}
                  className="w-full h-9 rounded-[8px] border border-[#E5DDE1] bg-[#FCFAF8] px-3 text-left"
                />
              </FieldLabel>
              <FieldLabel htmlFor="lg-tmsg" label="متن پذیرش قوانین">
                <input
                  id="lg-tmsg"
                  type="text"
                  value={sp.loginTermsNotice}
                  onChange={(e) => patchShopPages({ loginTermsNotice: e.target.value })}
                  className="w-full h-9 rounded-[8px] border border-[#E5DDE1] bg-[#FCFAF8] px-3"
                />
              </FieldLabel>
            </div>
          </AdminPanel>

          <AdminPanel
            title="تنظیمات بنر و متن‌های پنل حساب کاربری (/profile)"
            subtitle="بنر خوش‌آمدگویی بالای داشبورد کاربر و متون وضعیت خالی سفارش و علاقه‌مندی‌ها"
          >
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
              <FieldLabel htmlFor="pr-bt" label="تیتر بنر حساب کاربری">
                <input
                  id="pr-bt"
                  type="text"
                  value={sp.profileBannerTitle}
                  onChange={(e) => patchShopPages({ profileBannerTitle: e.target.value })}
                  className="w-full h-9 rounded-[8px] border border-[#E5DDE1] bg-[#FCFAF8] px-3 font-bold"
                />
              </FieldLabel>
              <FieldLabel htmlFor="pr-cta" label="دکمه بنر حساب کاربری">
                <input
                  id="pr-cta"
                  type="text"
                  value={sp.profileBannerCta}
                  onChange={(e) => patchShopPages({ profileBannerCta: e.target.value })}
                  className="w-full h-9 rounded-[8px] border border-[#E5DDE1] bg-[#FCFAF8] px-3"
                />
              </FieldLabel>
              <div className="md:col-span-2">
                <FieldLabel htmlFor="pr-bsub" label="زیرعنوان بنر حساب کاربری">
                  <input
                    id="pr-bsub"
                    type="text"
                    value={sp.profileBannerSubtitle}
                    onChange={(e) => patchShopPages({ profileBannerSubtitle: e.target.value })}
                    className="w-full h-9 rounded-[8px] border border-[#E5DDE1] bg-[#FCFAF8] px-3"
                  />
                </FieldLabel>
              </div>
              <FieldLabel htmlFor="pr-eo" label="متن خالی بودن لیست سفارش‌ها">
                <input
                  id="pr-eo"
                  type="text"
                  value={sp.profileEmptyOrdersText || ''}
                  onChange={(e) => patchShopPages({ profileEmptyOrdersText: e.target.value })}
                  className="w-full h-9 rounded-[8px] border border-[#E5DDE1] bg-[#FCFAF8] px-3"
                />
              </FieldLabel>
              <FieldLabel htmlFor="pr-eb" label="متن خالی بودن لیست علاقه‌مندی‌ها">
                <input
                  id="pr-eb"
                  type="text"
                  value={sp.profileEmptyBookmarksText || ''}
                  onChange={(e) =>
                    patchShopPages({ profileEmptyBookmarksText: e.target.value })
                  }
                  className="w-full h-9 rounded-[8px] border border-[#E5DDE1] bg-[#FCFAF8] px-3"
                />
              </FieldLabel>
              <div className="md:col-span-2">
                <MediaPickerField
                  id="pr-bimg"
                  label="تصویر دکوراتیو بنر حساب کاربری"
                  value={sp.profileBannerImage}
                  onChange={(url) => patchShopPages({ profileBannerImage: url })}
                />
              </div>
            </div>
          </AdminPanel>
        </div>
      )}
    </div>
  );
};
