import React from 'react';
import { RotateCcw } from 'lucide-react';
import { useStorefrontStore } from '@/stores/useStorefrontStore';
import { useToastStore } from '@/stores/useToastStore';
import { formatToman } from '@/utils/formatters';
import { AdminPanel, FieldLabel, ToggleSwitch } from '../AdminPrimitives';

export const AdminRulesPanel: React.FC = () => {
  const { cms, updateCms } = useStorefrontStore();
  const { showToast } = useToastStore();

  const notifySaved = (msg = 'تنظیمات در فروشگاه اعمال شد.') => {
    showToast(msg, 'success');
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
      <AdminPanel
        className="lg:col-span-7"
        title="کنترل زنده قوانین رفتار ویترین"
        subtitle="تغییر آنی منطق UI، فیلترهای شیشه‌ای و قوانین تعامل با محصول"
      >
        <div>
          <ToggleSwitch
            id="r-zero-cat"
            label="مخفی‌سازی خودکار دسته‌های بدون موجودی"
            description="دسته‌بندی‌هایی که تعداد کالای موجودشان صفر است در مگامنو، نوار جستجو، منوی موبایل و آرشیو فروشگاه مخفی می‌شوند."
            checked={cms.rules.hideZeroStockCategories}
            onChange={(val) => {
              updateCms((prev) => ({
                ...prev,
                rules: { ...prev.rules, hideZeroStockCategories: val },
              }));
              notifySaved();
            }}
          />
          <ToggleSwitch
            id="r-cat-count"
            label="نمایش شمارنده تعداد کالا کنار هر دسته"
            description="در منوهای دسته‌بندی دسکتاپ و دراور موبایل تعداد اقلام هر دسته نمایش داده شود."
            checked={cms.rules.showCategoryCounts}
            onChange={(val) => {
              updateCms((prev) => ({
                ...prev,
                rules: { ...prev.rules, showCategoryCounts: val },
              }));
              notifySaved();
            }}
          />
          <ToggleSwitch
            id="r-sticky-header"
            label="افکت شفاف‌سازی (Blur) هدر چسبان پس از اسکرول"
            description="هدر فشرده بالای صفحه هنگام اسکرول به پایین دارای پس‌زمینه شیشه‌ای نیمه‌شفاف باشد."
            checked={cms.rules.stickyHeaderBlur}
            onChange={(val) => {
              updateCms((prev) => ({
                ...prev,
                rules: { ...prev.rules, stickyHeaderBlur: val },
              }));
              notifySaved();
            }}
          />
          <ToggleSwitch
            id="r-glass-head"
            label="نوار عنوان و مرتب‌سازی شیشه‌ای فروشگاه"
            description="فعال‌سازی افکت شیشه‌ای روی نوار چسبان فیلتر و مرتب‌سازی بالای لیست محصولات فروشگاه."
            checked={cms.rules.stickyFilterBlur}
            onChange={(val) => {
              updateCms((prev) => ({
                ...prev,
                rules: { ...prev.rules, stickyFilterBlur: val },
              }));
              notifySaved();
            }}
          />
          <ToggleSwitch
            id="r-lock-var"
            label="قفل دکمه خرید محصولات متغیر تا انتخاب شید/حجم"
            description="پیش از انتخاب شید یا حجم، دکمه خرید با رنگ تیره و متن انتخاب گزینه‌ها غیرفعال بماند."
            checked={cms.rules.lockVariablePurchaseUntilSelected}
            onChange={(val) => {
              updateCms((prev) => ({
                ...prev,
                rules: { ...prev.rules, lockVariablePurchaseUntilSelected: val },
              }));
              notifySaved();
            }}
          />
          <ToggleSwitch
            id="r-snapp"
            label="پرداخت اقساطی ۴ ماهه اسنپ‌پی (SnappPay BNPL)"
            description="نمایش ویجت محاسبه اقساط در صفحه محصول، سبد خرید و درگاه تسویه‌حساب."
            checked={cms.rules.enableSnappPay}
            onChange={(val) => {
              updateCms((prev) => ({
                ...prev,
                rules: { ...prev.rules, enableSnappPay: val },
              }));
              notifySaved();
            }}
          />
        </div>
      </AdminPanel>

      <AdminPanel
        className="lg:col-span-5"
        title="تعرفه‌های ارسال، کارمزد درگاه و مالیات"
        subtitle="این ارقام هم در چک‌اوت مشتری و هم در محاسبه سود حسابداری استفاده می‌شوند"
        actions={
          <button
            type="button"
            onClick={() => notifySaved('تعرفه‌های مالی و ارسال به‌روزرسانی شد.')}
            className="min-h-[34px] px-3 rounded-[8px] border border-[#E5DDE1] text-xs font-bold hover:border-[#9E1E5D] inline-flex items-center gap-1"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>اعمال آنی</span>
          </button>
        }
      >
        <div className="space-y-4">
          <FieldLabel
            htmlFor="rule-free-ship"
            label="سقف خرید برای ارسال رایگان (تومان)"
            hint={formatToman(cms.rules.freeShippingThreshold)}
          >
            <input
              id="rule-free-ship"
              type="number"
              min={0}
              step={100000}
              dir="ltr"
              value={cms.rules.freeShippingThreshold}
              onChange={(e) =>
                updateCms((prev) => ({
                  ...prev,
                  rules: {
                    ...prev.rules,
                    freeShippingThreshold: Math.max(0, Number(e.target.value)),
                  },
                }))
              }
              className="w-full h-10 rounded-[8px] border border-[#E5DDE1] bg-[#FCFAF8] px-3 text-xs text-left"
            />
          </FieldLabel>

          <div className="grid grid-cols-2 gap-3">
            <FieldLabel htmlFor="rule-pishtaz" label="هزینه پست پیشتاز">
              <input
                id="rule-pishtaz"
                type="number"
                min={0}
                dir="ltr"
                value={cms.rules.pishtazCost}
                onChange={(e) =>
                  updateCms((prev) => ({
                    ...prev,
                    rules: {
                      ...prev.rules,
                      pishtazCost: Math.max(0, Number(e.target.value)),
                    },
                  }))
                }
                className="w-full h-10 rounded-[8px] border border-[#E5DDE1] bg-[#FCFAF8] px-3 text-xs text-left"
              />
            </FieldLabel>

            <FieldLabel htmlFor="rule-tipax" label="هزینه تیپاکس">
              <input
                id="rule-tipax"
                type="number"
                min={0}
                dir="ltr"
                value={cms.rules.tipaxCost}
                onChange={(e) =>
                  updateCms((prev) => ({
                    ...prev,
                    rules: {
                      ...prev.rules,
                      tipaxCost: Math.max(0, Number(e.target.value)),
                    },
                  }))
                }
                className="w-full h-10 rounded-[8px] border border-[#E5DDE1] bg-[#FCFAF8] px-3 text-xs text-left"
              />
            </FieldLabel>
          </div>

          <div className="grid grid-cols-3 gap-3">
            <FieldLabel htmlFor="rule-gw-fee" label="کارمزد درگاه (٪)">
              <input
                id="rule-gw-fee"
                type="number"
                min={0}
                max={25}
                step={0.5}
                dir="ltr"
                value={cms.rules.gatewayFeePct}
                onChange={(e) =>
                  updateCms((prev) => ({
                    ...prev,
                    rules: {
                      ...prev.rules,
                      gatewayFeePct: Math.max(0, Number(e.target.value)),
                    },
                  }))
                }
                className="w-full h-10 rounded-[8px] border border-[#E5DDE1] bg-[#FCFAF8] px-3 text-xs text-left"
              />
            </FieldLabel>

            <FieldLabel htmlFor="rule-snapp-fee" label="کارمزد اسنپ‌پی (٪)">
              <input
                id="rule-snapp-fee"
                type="number"
                min={0}
                max={25}
                step={0.5}
                dir="ltr"
                value={cms.rules.snappPayFeePct}
                onChange={(e) =>
                  updateCms((prev) => ({
                    ...prev,
                    rules: {
                      ...prev.rules,
                      snappPayFeePct: Math.max(0, Number(e.target.value)),
                    },
                  }))
                }
                className="w-full h-10 rounded-[8px] border border-[#E5DDE1] bg-[#FCFAF8] px-3 text-xs text-left"
              />
            </FieldLabel>

            <FieldLabel htmlFor="rule-vat" label="نرخ مالیات (٪)">
              <input
                id="rule-vat"
                type="number"
                min={0}
                max={25}
                dir="ltr"
                value={cms.rules.vatPct}
                onChange={(e) =>
                  updateCms((prev) => ({
                    ...prev,
                    rules: {
                      ...prev.rules,
                      vatPct: Math.max(0, Number(e.target.value)),
                    },
                  }))
                }
                className="w-full h-10 rounded-[8px] border border-[#E5DDE1] bg-[#FCFAF8] px-3 text-xs text-left"
              />
            </FieldLabel>
          </div>
        </div>
      </AdminPanel>
    </div>
  );
};
