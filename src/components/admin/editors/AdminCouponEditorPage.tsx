import React, { useEffect, useState } from 'react';
import { ArrowRight, Save, Sparkles, TicketPercent, Trash2 } from 'lucide-react';
import { useStorefrontStore } from '@/stores/useStorefrontStore';
import { useToastStore } from '@/stores/useToastStore';
import { useRouter } from '@/context/RouterContext';
import { CouponRule } from '@/types';
import { formatToman, toFa } from '@/utils/formatters';
import { AdminPanel, ErrorNotice, FieldLabel, StatusBadge, ToggleSwitch } from '../AdminPrimitives';

const createBlankCoupon = (): CouponRule => ({
  id: `cpn-${Date.now()}`,
  code: '',
  type: 'percent',
  value: 15,
  minOrderAmount: 500000,
  maxUses: 100,
  usedCount: 0,
  active: true,
  expiresAt: '1405/12/29',
  description: '',
});

export const AdminCouponEditorPage: React.FC<{ couponId: string }> = ({
  couponId,
}) => {
  const { coupons, upsertCoupon, deleteCoupon } = useStorefrontStore();
  const { showToast } = useToastStore();
  const { navigate } = useRouter();

  const isNew = couponId === 'new';
  const existing = isNew ? undefined : coupons.find((c) => c.id === couponId);

  const [draft, setDraft] = useState<CouponRule>(() =>
    existing ? { ...existing } : createBlankCoupon()
  );
  const [error, setError] = useState('');

  useEffect(() => {
    if (!isNew && existing) {
      setDraft({ ...existing });
    }
  }, [couponId, isNew, existing]);

  if (!isNew && !existing) {
    return (
      <AdminPanel title="کد تخفیف یافت نشد">
        <button
          type="button"
          onClick={() => navigate('/admin/coupons')}
          className="min-h-[40px] px-4 rounded-[8px] bg-[#9E1E5D] text-white text-xs font-bold inline-flex items-center gap-1.5"
        >
          <ArrowRight className="w-4 h-4" />
          <span>بازگشت به مدیریت فروش</span>
        </button>
      </AdminPanel>
    );
  }

  const generateCode = () => {
    const suffix = Math.floor(100 + Math.random() * 900);
    setDraft({ ...draft, code: `BEAUTY${suffix}` });
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!draft.code.trim()) {
      setError('کد تخفیف لاتین الزامی است.');
      return;
    }
    if (draft.value <= 0) {
      setError('مقدار تخفیف باید بیشتر از صفر باشد.');
      return;
    }
    setError('');
    upsertCoupon(draft);
    showToast(`کد تخفیف ${draft.code.toUpperCase()} با موفقیت ذخیره و فعال شد.`, 'success');
    navigate('/admin/coupons');
  };

  return (
    <form onSubmit={handleSave} className="space-y-5 min-w-0 max-w-full">
      <div className="bg-white rounded-[16px] border border-[#EAE2E6] p-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <button
            type="button"
            onClick={() => navigate('/admin/coupons')}
            className="min-h-[40px] px-3.5 rounded-[8px] border border-[#E5DDE1] bg-[#FCFAF8] hover:border-[#9E1E5D] text-xs font-bold inline-flex items-center gap-1.5"
          >
            <ArrowRight className="w-4 h-4" />
            <span>بازگشت به فروش و کدهای تخفیف</span>
          </button>
          <h2 className="text-sm sm:text-base font-black text-[#171517] truncate">
            {isNew ? 'ساخت کد تخفیف جدید' : `ویرایش کد تخفیف: ${draft.code}`}
          </h2>
        </div>

        <button
          type="submit"
          className="min-h-[40px] px-5 rounded-[8px] bg-[#9E1E5D] hover:bg-[#83194F] text-white text-xs font-bold inline-flex items-center gap-1.5"
        >
          <Save className="w-4 h-4" />
          <span>ذخیره و اعمال در سبد خرید</span>
        </button>
      </div>

      <ErrorNotice message={error} onDismiss={() => setError('')} />

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        <div className="lg:col-span-8 space-y-5">
          <AdminPanel
            title="پیکربندی کد تخفیف و محدودیت‌های اعمال در سبد خرید"
            subtitle="مشتری بلافاصله می‌تواند این کد را در صفحه سبد خرید یا تسویه‌حساب وارد کند"
          >
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
              <FieldLabel htmlFor="cpe-code" label="کد تخفیف (حروف انگلیسی بزرگ) *">
                <div className="flex gap-2">
                  <input
                    id="cpe-code"
                    type="text"
                    dir="ltr"
                    required
                    placeholder="AUTUMN20"
                    value={draft.code}
                    onChange={(e) =>
                      setDraft({ ...draft, code: e.target.value.toUpperCase() })
                    }
                    className="flex-1 h-10 rounded-[8px] border border-[#E5DDE1] bg-[#FCFAF8] px-3 text-left uppercase font-bold"
                  />
                  <button
                    type="button"
                    onClick={generateCode}
                    className="h-10 px-3 rounded-[8px] border border-[#E5DDE1] bg-white hover:border-[#9E1E5D] font-bold"
                  >
                    ساخت خودکار
                  </button>
                </div>
              </FieldLabel>

              <FieldLabel htmlFor="cpe-type" label="نوع محاسبه تخفیف">
                <select
                  id="cpe-type"
                  value={draft.type}
                  onChange={(e) =>
                    setDraft({ ...draft, type: e.target.value as 'percent' | 'fixed' })
                  }
                  className="w-full h-10 rounded-[8px] border border-[#E5DDE1] bg-[#FCFAF8] px-3 font-bold"
                >
                  <option value="percent">درصدی (% روی مبلغ کالاها)</option>
                  <option value="fixed">مبلغ ثابت (کسر مستقیم تومان)</option>
                </select>
              </FieldLabel>

              <FieldLabel
                htmlFor="cpe-val"
                label={
                  draft.type === 'percent' ? 'درصد تخفیف (٪)' : 'مبلغ تخفیف ثابت (تومان)'
                }
                hint={
                  draft.type === 'percent'
                    ? `${toFa(draft.value)} درصد`
                    : formatToman(draft.value)
                }
              >
                <input
                  id="cpe-val"
                  type="number"
                  min={1}
                  dir="ltr"
                  value={draft.value}
                  onChange={(e) =>
                    setDraft({ ...draft, value: Math.max(0, Number(e.target.value)) })
                  }
                  className="w-full h-10 rounded-[8px] border border-[#E5DDE1] bg-[#FCFAF8] px-3 text-left"
                />
              </FieldLabel>

              <FieldLabel
                htmlFor="cpe-min"
                label="حداقل مبلغ سبد جهت اعتبار (تومان)"
                hint={draft.minOrderAmount ? formatToman(draft.minOrderAmount) : 'بدون محدودیت کف'}
              >
                <input
                  id="cpe-min"
                  type="number"
                  min={0}
                  step={50000}
                  dir="ltr"
                  value={draft.minOrderAmount}
                  onChange={(e) =>
                    setDraft({
                      ...draft,
                      minOrderAmount: Math.max(0, Number(e.target.value)),
                    })
                  }
                  className="w-full h-10 rounded-[8px] border border-[#E5DDE1] bg-[#FCFAF8] px-3 text-left"
                />
              </FieldLabel>

              <FieldLabel htmlFor="cpe-max" label="سقف تعداد کل استفاده مجاز">
                <input
                  id="cpe-max"
                  type="number"
                  min={1}
                  dir="ltr"
                  value={draft.maxUses}
                  onChange={(e) =>
                    setDraft({ ...draft, maxUses: Math.max(1, Number(e.target.value)) })
                  }
                  className="w-full h-10 rounded-[8px] border border-[#E5DDE1] bg-[#FCFAF8] px-3 text-left"
                />
              </FieldLabel>

              <FieldLabel htmlFor="cpe-exp" label="تاریخ انقضا">
                <input
                  id="cpe-exp"
                  type="text"
                  dir="ltr"
                  value={draft.expiresAt}
                  onChange={(e) => setDraft({ ...draft, expiresAt: e.target.value })}
                  className="w-full h-10 rounded-[8px] border border-[#E5DDE1] bg-[#FCFAF8] px-3 text-left"
                />
              </FieldLabel>

              <div className="sm:col-span-2">
                <FieldLabel htmlFor="cpe-desc" label="شرح کمپین (یادداشت داخلی مدیر)">
                  <textarea
                    id="cpe-desc"
                    rows={3}
                    value={draft.description}
                    onChange={(e) => setDraft({ ...draft, description: e.target.value })}
                    className="w-full rounded-[8px] border border-[#E5DDE1] bg-[#FCFAF8] p-3"
                  />
                </FieldLabel>
              </div>
            </div>
          </AdminPanel>
        </div>

        <aside className="lg:col-span-4 space-y-5">
          <AdminPanel title="وضعیت انتشار و پیش‌نمایش بنر">
            <div className="space-y-4 text-xs">
              <div className="p-4 rounded-[12px] bg-[#FFF0F7] border border-[#F7B9D8] space-y-2 text-center">
                <TicketPercent className="w-6 h-6 text-[#9E1E5D] mx-auto" />
                <p dir="ltr" className="text-base font-black text-[#171517]">
                  {draft.code || 'CODE'}
                </p>
                <p className="text-[#9E1E5D] font-bold inline-flex items-center gap-1 justify-center">
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>
                    {draft.type === 'percent'
                      ? `${toFa(draft.value)}٪ تخفیف`
                      : formatToman(draft.value)}
                  </span>
                </p>
                <p className="text-[11px] text-[#595452]">
                  مصرف‌شده: {toFa(draft.usedCount)} از {toFa(draft.maxUses)}
                </p>
              </div>

              <ToggleSwitch
                id="cpe-act"
                label="کد تخفیف فعال و قابل استفاده باشد"
                checked={draft.active}
                onChange={(val) => setDraft({ ...draft, active: val })}
              />

              <div className="flex items-center justify-between pt-2 border-t border-[#F2ECEF]">
                <span className="text-[#595452]">وضعیت:</span>
                <StatusBadge
                  tone={draft.active ? 'success' : 'neutral'}
                  label={draft.active ? 'فعال' : 'متوقف'}
                />
              </div>

              <button
                type="submit"
                className="w-full min-h-[42px] rounded-[8px] bg-[#9E1E5D] hover:bg-[#83194F] text-white font-bold flex items-center justify-center gap-1.5"
              >
                <Save className="w-4 h-4" />
                <span>ذخیره کد تخفیف</span>
              </button>

              {!isNew && (
                <button
                  type="button"
                  onClick={() => {
                    deleteCoupon(draft.id);
                    showToast('کد تخفیف حذف شد.', 'info');
                    navigate('/admin/coupons');
                  }}
                  className="w-full min-h-[38px] rounded-[8px] bg-[#FEE2E2] text-[#B91C1C] font-bold inline-flex items-center justify-center gap-1.5"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>حذف کد تخفیف</span>
                </button>
              )}
            </div>
          </AdminPanel>
        </aside>
      </div>
    </form>
  );
};
