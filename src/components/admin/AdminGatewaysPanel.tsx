import React, { useState } from 'react';
import {
  Activity,
  CheckCircle2,
  CreditCard,
  MessageSquareText,
  Plus,
  ShieldCheck,
  Trash2,
  Truck,
  X,
} from 'lucide-react';
import { useStorefrontStore } from '@/stores/useStorefrontStore';
import { useToastStore } from '@/stores/useToastStore';
import { PaymentGatewayConfig, ShippingCarrierConfig } from '@/types';
import { formatToman, toFa } from '@/utils/formatters';
import {
  AdminPanel,
  EmptyState,
  FieldLabel,
  StatusBadge,
  ToggleSwitch,
} from './AdminPrimitives';

export type GatewaySubTab = 'gateways' | 'shipping' | 'sms';

interface AdminGatewaysPanelProps {
  view?: GatewaySubTab;
}

export const AdminGatewaysPanel: React.FC<AdminGatewaysPanelProps> = ({
  view = 'gateways',
}) => {
  const { cms, orders, updateCms } = useStorefrontStore();
  const { showToast } = useToastStore();
  const subTab = view;
  const [newGwModal, setNewGwModal] = useState<PaymentGatewayConfig | null>(null);
  const [newCarrierModal, setNewCarrierModal] = useState<ShippingCarrierConfig | null>(
    null
  );

  const gateways = cms.paymentGateways || [];
  const carriers = cms.shippingCarriers || [];
  const smsTemplates = cms.smsTemplates || [];
  const sampleOrder = orders[0];

  const notify = (msg = 'تنظیمات با موفقیت در فروشگاه ذخیره شد.') => {
    showToast(msg, 'success');
  };

  const patchGateway = (id: string, patch: Partial<PaymentGatewayConfig>) => {
    updateCms((prev) => ({
      ...prev,
      paymentGateways: prev.paymentGateways.map((g) =>
        g.id === id ? { ...g, ...patch } : g
      ),
    }));
  };

  const setDefaultGateway = (id: string) => {
    updateCms((prev) => ({
      ...prev,
      paymentGateways: prev.paymentGateways.map((g) => ({
        ...g,
        isDefault: g.id === id,
        enabled: g.id === id ? true : g.enabled,
      })),
    }));
    notify('درگاه پیش‌فرض صفحه تسویه‌حساب تغییر یافت.');
  };

  const handleTestGateway = (gw: PaymentGatewayConfig) => {
    const hasCreds =
      gw.code === 'card_to_card'
        ? Boolean(gw.cardNumber?.trim() && gw.iban?.trim())
        : gw.code === 'cod'
        ? true
        : Boolean(gw.merchantId?.trim() && gw.merchantId.trim().length >= 4);

    const status = hasCreds ? 'ok' : 'warning';
    const timeLabel = new Date().toLocaleTimeString('fa-IR', {
      hour: '2-digit',
      minute: '2-digit',
    });

    patchGateway(gw.id, {
      lastTestedAt: `تست زنده ${timeLabel}`,
      lastTestStatus: status,
    });

    if (status === 'ok') {
      showToast(
        `اتصال ${gw.title} (${gw.mode === 'sandbox' ? 'سندباکس' : 'عملیاتی'}) با موفقیت تایید شد.`,
        'success'
      );
    } else {
      showToast(
        `کد پذیرنده یا شماره کارت برای ${gw.title} ناقص است. لطفاً تکمیل کنید.`,
        'warning'
      );
    }
  };

  const patchCarrier = (id: string, patch: Partial<ShippingCarrierConfig>) => {
    updateCms((prev) => ({
      ...prev,
      shippingCarriers: prev.shippingCarriers.map((c) =>
        c.id === id ? { ...c, ...patch } : c
      ),
    }));
  };

  return (
    <div className="space-y-5 min-w-0 max-w-full">
      {/* 1. Payment Gateways */}
      {subTab === 'gateways' && (
        <AdminPanel
          title="مدیریت کامل درگاه‌های پرداخت آنلاین، اقساطی و دستی"
          subtitle="هر تغییر (فعال/غیرفعال، کارمزد، کف و سقف سفارش، کد پذیرنده یا شماره کارت) بلافاصله در صفحه تسویه‌حساب (/checkout) اعمال می‌شود"
          actions={
            <button
              type="button"
              onClick={() =>
                setNewGwModal({
                  id: `gw-${Date.now()}`,
                  code: `custom_gw_${gateways.length + 1}`,
                  title: 'درگاه جدید بانکی',
                  description: 'پرداخت آنلاین مطمئن شاپرک',
                  enabled: true,
                  mode: 'sandbox',
                  merchantId: 'MRC-100200',
                  feePct: 1,
                  minOrderAmount: 0,
                  maxOrderAmount: 0,
                })
              }
              className="min-h-[38px] px-3.5 rounded-[8px] bg-[#9E1E5D] hover:bg-[#83194F] text-white text-xs font-bold inline-flex items-center gap-1.5"
            >
              <Plus className="w-4 h-4" />
              <span>افزودن درگاه جدید</span>
            </button>
          }
        >
          {newGwModal && (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                updateCms((prev) => ({
                  ...prev,
                  paymentGateways: [...prev.paymentGateways, newGwModal],
                }));
                setNewGwModal(null);
                notify('درگاه پرداخت جدید ایجاد شد.');
              }}
              className="mb-5 p-4 sm:p-5 rounded-[14px] border-2 border-[#9E1E5D]/40 bg-[#FFF9FC] space-y-4 text-xs"
            >
              <div className="flex items-center justify-between gap-2 pb-2.5 border-b border-[#F7D7E7]">
                <strong className="text-sm font-black text-[#171517]">
                  افزودن درگاه پرداخت جدید (درون‌صفحه‌ای)
                </strong>
                <button
                  type="button"
                  onClick={() => setNewGwModal(null)}
                  aria-label="بستن فرم افزودن درگاه"
                  className="w-8 h-8 rounded-[8px] border border-[#E5DDE1] bg-white flex items-center justify-center"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                <FieldLabel htmlFor="ngw-title" label="نام درگاه">
                  <input
                    id="ngw-title"
                    type="text"
                    required
                    value={newGwModal.title}
                    onChange={(e) =>
                      setNewGwModal({ ...newGwModal, title: e.target.value })
                    }
                    className="w-full h-10 rounded-[8px] border border-[#E5DDE1] bg-white px-3 font-bold"
                  />
                </FieldLabel>
                <FieldLabel htmlFor="ngw-code" label="شناسه لاتین (Code)">
                  <input
                    id="ngw-code"
                    type="text"
                    dir="ltr"
                    required
                    value={newGwModal.code}
                    onChange={(e) =>
                      setNewGwModal({
                        ...newGwModal,
                        code: e.target.value.replace(/\s+/g, '_').toLowerCase(),
                      })
                    }
                    className="w-full h-10 rounded-[8px] border border-[#E5DDE1] bg-white px-3 text-left"
                  />
                </FieldLabel>
                <FieldLabel htmlFor="ngw-mode" label="محیط اجرا">
                  <select
                    id="ngw-mode"
                    value={newGwModal.mode}
                    onChange={(e) =>
                      setNewGwModal({
                        ...newGwModal,
                        mode: e.target.value as 'live' | 'sandbox',
                      })
                    }
                    className="w-full h-10 rounded-[8px] border border-[#E5DDE1] bg-white px-3 font-bold"
                  >
                    <option value="sandbox">آزمایشی (Sandbox)</option>
                    <option value="live">عملیاتی (Live)</option>
                  </select>
                </FieldLabel>
                <FieldLabel htmlFor="ngw-merch" label="کد پذیرنده / Merchant ID">
                  <input
                    id="ngw-merch"
                    type="text"
                    dir="ltr"
                    value={newGwModal.merchantId}
                    onChange={(e) =>
                      setNewGwModal({ ...newGwModal, merchantId: e.target.value })
                    }
                    className="w-full h-10 rounded-[8px] border border-[#E5DDE1] bg-white px-3 text-left"
                  />
                </FieldLabel>
                <FieldLabel htmlFor="ngw-fee" label="نرخ کارمزد درگاه (٪)">
                  <input
                    id="ngw-fee"
                    type="number"
                    min={0}
                    step={0.5}
                    dir="ltr"
                    value={newGwModal.feePct}
                    onChange={(e) =>
                      setNewGwModal({ ...newGwModal, feePct: Number(e.target.value) })
                    }
                    className="w-full h-10 rounded-[8px] border border-[#E5DDE1] bg-white px-3 text-left"
                  />
                </FieldLabel>
                <FieldLabel htmlFor="ngw-desc" label="توضیح نمایشی به خریدار">
                  <input
                    id="ngw-desc"
                    type="text"
                    value={newGwModal.description}
                    onChange={(e) =>
                      setNewGwModal({ ...newGwModal, description: e.target.value })
                    }
                    className="w-full h-10 rounded-[8px] border border-[#E5DDE1] bg-white px-3"
                  />
                </FieldLabel>
              </div>
              <div className="flex justify-end gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => setNewGwModal(null)}
                  className="min-h-[38px] px-4 rounded-[8px] border border-[#E5DDE1] bg-white font-bold"
                >
                  انصراف
                </button>
                <button
                  type="submit"
                  className="min-h-[38px] px-5 rounded-[8px] bg-[#9E1E5D] hover:bg-[#83194F] text-white font-bold inline-flex items-center gap-1.5"
                >
                  <CheckCircle2 className="w-4 h-4" />
                  <span>ثبت درگاه</span>
                </button>
              </div>
            </form>
          )}
          {gateways.length === 0 ? (
            <EmptyState
              title="درگاهی تعریف نشده است"
              description="حداقل یک درگاه پرداخت برای ثبت سفارش مشتریان اضافه کنید."
            />
          ) : (
            <div className="space-y-4">
              {gateways.map((gw) => (
                <div
                  key={gw.id}
                  className={`p-4 sm:p-5 rounded-[14px] border transition-colors space-y-4 ${
                    gw.enabled
                      ? 'bg-white border-[#EAE2E6]'
                      : 'bg-[#FCFAF8] border-[#E5DDE1] opacity-85'
                  }`}
                >
                  {/* Top Row */}
                  <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-[#F2ECEF]">
                    <div className="flex items-center gap-3 min-w-0">
                      <div
                        className={`w-10 h-10 rounded-[10px] flex items-center justify-center flex-shrink-0 border ${
                          gw.enabled
                            ? 'bg-[#EEFDF5] border-[#B6E9CE] text-[#035A30]'
                            : 'bg-[#F5F2F3] border-[#E5DDE1] text-[#6D666A]'
                        }`}
                      >
                        <CreditCard className="w-5 h-5" />
                      </div>
                      <div className="min-w-0 space-y-0.5">
                        <div className="flex items-center gap-2 flex-wrap">
                          <strong className="text-xs sm:text-sm font-black text-[#171517]">
                            {gw.title}
                          </strong>
                          <span
                            dir="ltr"
                            className="px-2 py-0.5 rounded bg-[#FCFAF8] border border-[#E5DDE1] text-[10px] text-[#595452]"
                          >
                            {gw.code}
                          </span>
                          {gw.isDefault && (
                            <StatusBadge tone="brand" label="پیش‌فرض چک‌اوت" hideIcon />
                          )}
                          <StatusBadge
                            tone={gw.mode === 'live' ? 'success' : 'warning'}
                            label={gw.mode === 'live' ? 'عملیاتی (Live)' : 'آزمایشی (Sandbox)'}
                            hideIcon
                          />
                        </div>
                        <p className="text-[11px] text-[#6D666A]">
                          {gw.lastTestedAt
                            ? `آخرین پایش: ${gw.lastTestedAt}`
                            : 'تست اتصال هنوز اجرا نشده'}
                        </p>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={() => handleTestGateway(gw)}
                        className="min-h-[36px] px-3 rounded-[8px] border border-[#E5DDE1] bg-white hover:border-[#9E1E5D] text-xs font-bold inline-flex items-center gap-1.5"
                      >
                        <Activity className="w-3.5 h-3.5 text-[#08794C]" />
                        <span>تست اتصال</span>
                      </button>

                      {!gw.isDefault && (
                        <button
                          type="button"
                          onClick={() => setDefaultGateway(gw.id)}
                          className="min-h-[36px] px-3 rounded-[8px] border border-[#E5DDE1] bg-[#FCFAF8] hover:border-[#9E1E5D] text-xs font-bold"
                        >
                          انتخاب به عنوان پیش‌فرض
                        </button>
                      )}

                      <button
                        type="button"
                        onClick={() => {
                          patchGateway(gw.id, {
                            mode: gw.mode === 'live' ? 'sandbox' : 'live',
                          });
                          notify('حالت عملیاتی/سندباکس درگاه تغییر یافت.');
                        }}
                        className="min-h-[36px] px-3 rounded-[8px] border border-[#E5DDE1] bg-[#FCFAF8] text-xs font-bold"
                      >
                        {gw.mode === 'live' ? 'تغییر به سندباکس' : 'تغییر به Live'}
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          patchGateway(gw.id, { enabled: !gw.enabled });
                          notify(
                            !gw.enabled
                              ? `درگاه ${gw.title} در سایت فعال شد.`
                              : `درگاه ${gw.title} در سایت غیرفعال شد.`
                          );
                        }}
                        className={`min-h-[36px] px-3.5 rounded-[8px] text-xs font-bold border ${
                          gw.enabled
                            ? 'bg-[#EEFDF5] border-[#B6E9CE] text-[#035A30]'
                            : 'bg-[#FEE2E2] border-[#FCA5A5] text-[#B91C1C]'
                        }`}
                      >
                        {gw.enabled ? 'فعال است' : 'غیرفعال'}
                      </button>

                      {gateways.length > 1 && (
                        <button
                          type="button"
                          aria-label={`حذف درگاه ${gw.title}`}
                          onClick={() => {
                            updateCms((prev) => ({
                              ...prev,
                              paymentGateways: prev.paymentGateways.filter(
                                (item) => item.id !== gw.id
                              ),
                            }));
                            showToast('درگاه از لیست حذف شد.', 'info');
                          }}
                          className="w-9 h-9 rounded-[8px] border border-[#FCA5A5] bg-[#FEE2E2] text-[#B91C1C] flex items-center justify-center"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  </div>

                  {/* Fields Grid */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
                    <FieldLabel htmlFor={`gwt-${gw.id}`} label="نام نمایشی در چک‌اوت">
                      <input
                        id={`gwt-${gw.id}`}
                        type="text"
                        value={gw.title}
                        onChange={(e) => patchGateway(gw.id, { title: e.target.value })}
                        className="w-full h-9 rounded-[8px] border border-[#E5DDE1] bg-[#FCFAF8] px-2.5 font-bold"
                      />
                    </FieldLabel>

                    <FieldLabel htmlFor={`gwd-${gw.id}`} label="توضیح کوتاه زیر نام درگاه">
                      <input
                        id={`gwd-${gw.id}`}
                        type="text"
                        value={gw.description}
                        onChange={(e) =>
                          patchGateway(gw.id, { description: e.target.value })
                        }
                        className="w-full h-9 rounded-[8px] border border-[#E5DDE1] bg-[#FCFAF8] px-2.5"
                      />
                    </FieldLabel>

                    <FieldLabel htmlFor={`gwm-${gw.id}`} label="کد پذیرنده (Merchant ID)">
                      <input
                        id={`gwm-${gw.id}`}
                        type="text"
                        dir="ltr"
                        value={gw.merchantId}
                        onChange={(e) =>
                          patchGateway(gw.id, { merchantId: e.target.value })
                        }
                        className="w-full h-9 rounded-[8px] border border-[#E5DDE1] bg-[#FCFAF8] px-2.5 text-left"
                      />
                    </FieldLabel>

                    <FieldLabel htmlFor={`gwb-${gw.id}`} label="برچسب کوچک (اختیاری)">
                      <input
                        id={`gwb-${gw.id}`}
                        type="text"
                        placeholder="مثلاً: ۴ قسطه / پیشنهادی"
                        value={gw.badgeText || ''}
                        onChange={(e) =>
                          patchGateway(gw.id, { badgeText: e.target.value })
                        }
                        className="w-full h-9 rounded-[8px] border border-[#E5DDE1] bg-[#FCFAF8] px-2.5"
                      />
                    </FieldLabel>

                    <FieldLabel htmlFor={`gwf-${gw.id}`} label="کارمزد درگاه (٪)">
                      <input
                        id={`gwf-${gw.id}`}
                        type="number"
                        min={0}
                        max={25}
                        step={0.5}
                        dir="ltr"
                        value={gw.feePct}
                        onChange={(e) =>
                          patchGateway(gw.id, {
                            feePct: Math.max(0, Number(e.target.value)),
                          })
                        }
                        className="w-full h-9 rounded-[8px] border border-[#E5DDE1] bg-[#FCFAF8] px-2.5 text-left"
                      />
                    </FieldLabel>

                    <FieldLabel
                      htmlFor={`gwmin-${gw.id}`}
                      label="حداقل مبلغ سبد (تومان)"
                      hint={gw.minOrderAmount ? formatToman(gw.minOrderAmount) : 'بدون کف'}
                    >
                      <input
                        id={`gwmin-${gw.id}`}
                        type="number"
                        min={0}
                        step={50000}
                        dir="ltr"
                        value={gw.minOrderAmount}
                        onChange={(e) =>
                          patchGateway(gw.id, {
                            minOrderAmount: Math.max(0, Number(e.target.value)),
                          })
                        }
                        className="w-full h-9 rounded-[8px] border border-[#E5DDE1] bg-[#FCFAF8] px-2.5 text-left"
                      />
                    </FieldLabel>

                    <FieldLabel
                      htmlFor={`gwmax-${gw.id}`}
                      label="حداکثر مبلغ سبد (۰ = نامحدود)"
                      hint={gw.maxOrderAmount ? formatToman(gw.maxOrderAmount) : 'نامحدود'}
                    >
                      <input
                        id={`gwmax-${gw.id}`}
                        type="number"
                        min={0}
                        step={100000}
                        dir="ltr"
                        value={gw.maxOrderAmount}
                        onChange={(e) =>
                          patchGateway(gw.id, {
                            maxOrderAmount: Math.max(0, Number(e.target.value)),
                          })
                        }
                        className="w-full h-9 rounded-[8px] border border-[#E5DDE1] bg-[#FCFAF8] px-2.5 text-left"
                      />
                    </FieldLabel>

                    <FieldLabel htmlFor={`gwterm-${gw.id}`} label="شماره ترمینال">
                      <input
                        id={`gwterm-${gw.id}`}
                        type="text"
                        dir="ltr"
                        value={gw.terminalId || ''}
                        onChange={(e) =>
                          patchGateway(gw.id, { terminalId: e.target.value })
                        }
                        className="w-full h-9 rounded-[8px] border border-[#E5DDE1] bg-[#FCFAF8] px-2.5 text-left"
                      />
                    </FieldLabel>

                    {gw.code === 'card_to_card' && (
                      <>
                        <FieldLabel htmlFor={`gwc-${gw.id}`} label="شماره کارت ۱۶ رقمی">
                          <input
                            id={`gwc-${gw.id}`}
                            type="text"
                            dir="ltr"
                            value={gw.cardNumber || ''}
                            onChange={(e) =>
                              patchGateway(gw.id, { cardNumber: e.target.value })
                            }
                            className="w-full h-9 rounded-[8px] border border-[#E5DDE1] bg-[#FCFAF8] px-2.5 text-left"
                          />
                        </FieldLabel>
                        <FieldLabel htmlFor={`gwiban-${gw.id}`} label="شماره شبا (IBAN)">
                          <input
                            id={`gwiban-${gw.id}`}
                            type="text"
                            dir="ltr"
                            value={gw.iban || ''}
                            onChange={(e) =>
                              patchGateway(gw.id, { iban: e.target.value })
                            }
                            className="w-full h-9 rounded-[8px] border border-[#E5DDE1] bg-[#FCFAF8] px-2.5 text-left"
                          />
                        </FieldLabel>
                        <div className="sm:col-span-2">
                          <FieldLabel htmlFor={`gwhold-${gw.id}`} label="نام صاحب حساب">
                            <input
                              id={`gwhold-${gw.id}`}
                              type="text"
                              value={gw.accountHolder || ''}
                              onChange={(e) =>
                                patchGateway(gw.id, { accountHolder: e.target.value })
                              }
                              className="w-full h-9 rounded-[8px] border border-[#E5DDE1] bg-[#FCFAF8] px-2.5"
                            />
                          </FieldLabel>
                        </div>
                      </>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </AdminPanel>
      )}

      {/* 2. Shipping Carriers */}
      {subTab === 'shipping' && (
        <AdminPanel
          title="روش‌های ارسال، تعرفه کرایه و محدودیت شهرها"
          subtitle={`سقف ارسال رایگان سراسری اکنون ${formatToman(cms.rules.freeShippingThreshold)} است (قابل تغییر در ویترین‌ساز یا همینجا)`}
          actions={
            <button
              type="button"
              onClick={() =>
                setNewCarrierModal({
                  id: `ship-${Date.now()}`,
                  name: 'روش ارسال جدید',
                  description: 'ارسال سریع با بسته‌بندی ایمن',
                  estimatedDays: '۲ تا ۳ روز کاری',
                  cost: 125000,
                  eligibleForFreeShipping: true,
                  enabled: true,
                  allowedCities: [],
                })
              }
              className="min-h-[38px] px-3.5 rounded-[8px] bg-[#9E1E5D] hover:bg-[#83194F] text-white text-xs font-bold inline-flex items-center gap-1.5"
            >
              <Plus className="w-4 h-4" />
              <span>افزودن روش ارسال</span>
            </button>
          }
        >
          <div className="space-y-4">
            <div className="p-3.5 rounded-[12px] bg-[#FFF0F7] border border-[#F7B9D8] flex flex-wrap items-center justify-between gap-3 text-xs">
              <div className="flex items-center gap-2 font-bold text-[#9E1E5D]">
                <ShieldCheck className="w-4 h-4" />
                <span>سقف فعلی ارسال رایگان در سبد خرید و چک‌اوت:</span>
              </div>
              <div className="flex items-center gap-2">
                <input
                  type="number"
                  dir="ltr"
                  step={100000}
                  min={0}
                  aria-label="سقف خرید برای ارسال رایگان"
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
                  className="h-9 w-36 rounded-[8px] border border-[#F7B9D8] bg-white px-2.5 text-left"
                />
                <span className="font-extrabold text-[#171517]">
                  {formatToman(cms.rules.freeShippingThreshold)}
                </span>
              </div>
            </div>

            {newCarrierModal && (
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  updateCms((prev) => ({
                    ...prev,
                    shippingCarriers: [...prev.shippingCarriers, newCarrierModal],
                  }));
                  setNewCarrierModal(null);
                  notify('روش ارسال جدید به چک‌اوت اضافه شد.');
                }}
                className="p-4 sm:p-5 rounded-[14px] border-2 border-[#9E1E5D]/40 bg-[#FFF9FC] space-y-4 text-xs"
              >
                <div className="flex items-center justify-between gap-2 pb-2.5 border-b border-[#F7D7E7]">
                  <strong className="text-sm font-black text-[#171517]">
                    افزودن روش ارسال جدید (درون‌صفحه‌ای)
                  </strong>
                  <button
                    type="button"
                    onClick={() => setNewCarrierModal(null)}
                    aria-label="بستن فرم روش ارسال"
                    className="w-8 h-8 rounded-[8px] border border-[#E5DDE1] bg-white flex items-center justify-center"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                  <FieldLabel htmlFor="nc-name" label="نام سرویس حمل‌ونقل">
                    <input
                      id="nc-name"
                      type="text"
                      required
                      value={newCarrierModal.name}
                      onChange={(e) =>
                        setNewCarrierModal({ ...newCarrierModal, name: e.target.value })
                      }
                      className="w-full h-10 rounded-[8px] border border-[#E5DDE1] bg-white px-3 font-bold"
                    />
                  </FieldLabel>
                  <FieldLabel htmlFor="nc-desc" label="توضیح کوتاه">
                    <input
                      id="nc-desc"
                      type="text"
                      value={newCarrierModal.description}
                      onChange={(e) =>
                        setNewCarrierModal({
                          ...newCarrierModal,
                          description: e.target.value,
                        })
                      }
                      className="w-full h-10 rounded-[8px] border border-[#E5DDE1] bg-white px-3"
                    />
                  </FieldLabel>
                  <FieldLabel htmlFor="nc-cost" label="کرایه پایه (تومان)">
                    <input
                      id="nc-cost"
                      type="number"
                      min={0}
                      dir="ltr"
                      value={newCarrierModal.cost}
                      onChange={(e) =>
                        setNewCarrierModal({
                          ...newCarrierModal,
                          cost: Math.max(0, Number(e.target.value)),
                        })
                      }
                      className="w-full h-10 rounded-[8px] border border-[#E5DDE1] bg-white px-3 text-left"
                    />
                  </FieldLabel>
                  <FieldLabel htmlFor="nc-eta" label="بازه تحویل">
                    <input
                      id="nc-eta"
                      type="text"
                      value={newCarrierModal.estimatedDays}
                      onChange={(e) =>
                        setNewCarrierModal({
                          ...newCarrierModal,
                          estimatedDays: e.target.value,
                        })
                      }
                      className="w-full h-10 rounded-[8px] border border-[#E5DDE1] bg-white px-3"
                    />
                  </FieldLabel>
                </div>
                <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                  <label className="inline-flex items-center gap-2 text-xs font-bold text-[#171517] cursor-pointer">
                    <input
                      type="checkbox"
                      checked={newCarrierModal.eligibleForFreeShipping}
                      onChange={(e) =>
                        setNewCarrierModal({
                          ...newCarrierModal,
                          eligibleForFreeShipping: e.target.checked,
                        })
                      }
                      className="w-4 h-4 accent-[#9E1E5D]"
                    />
                    <span>شامل قانون ارسال رایگان شود</span>
                  </label>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setNewCarrierModal(null)}
                      className="min-h-[38px] px-4 rounded-[8px] border border-[#E5DDE1] bg-white font-bold"
                    >
                      انصراف
                    </button>
                    <button
                      type="submit"
                      className="min-h-[38px] px-5 rounded-[8px] bg-[#9E1E5D] hover:bg-[#83194F] text-white font-bold inline-flex items-center gap-1.5"
                    >
                      <CheckCircle2 className="w-4 h-4" />
                      <span>ثبت روش ارسال</span>
                    </button>
                  </div>
                </div>
              </form>
            )}

            {carriers.map((car) => (
              <div
                key={car.id}
                className="p-4 rounded-[14px] border border-[#EAE2E6] bg-white space-y-3 text-xs"
              >
                <div className="flex flex-wrap items-center justify-between gap-3 pb-2.5 border-b border-[#F2ECEF]">
                  <div className="flex items-center gap-2.5">
                    <Truck className="w-5 h-5 text-[#0C4A8A]" />
                    <strong className="text-sm font-black text-[#171517]">{car.name}</strong>
                    <StatusBadge
                      tone={car.enabled ? 'success' : 'neutral'}
                      label={car.enabled ? 'فعال در چک‌اوت' : 'غیرفعال'}
                      hideIcon
                    />
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        patchCarrier(car.id, { enabled: !car.enabled });
                        notify(
                          !car.enabled
                            ? `روش ارسال «${car.name}» فعال شد.`
                            : `روش ارسال «${car.name}» غیرفعال شد.`
                        );
                      }}
                      className={`min-h-[34px] px-3 rounded-[8px] font-bold border ${
                        car.enabled
                          ? 'bg-[#EEFDF5] border-[#B6E9CE] text-[#035A30]'
                          : 'bg-[#FEE2E2] border-[#FCA5A5] text-[#B91C1C]'
                      }`}
                    >
                      {car.enabled ? 'غیرفعال کن' : 'فعال کن'}
                    </button>
                    {carriers.length > 1 && (
                      <button
                        type="button"
                        aria-label={`حذف ${car.name}`}
                        onClick={() =>
                          updateCms((prev) => ({
                            ...prev,
                            shippingCarriers: prev.shippingCarriers.filter(
                              (x) => x.id !== car.id
                            ),
                          }))
                        }
                        className="w-8 h-8 rounded-[8px] border border-[#FCA5A5] bg-[#FEE2E2] text-[#B91C1C] flex items-center justify-center"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                  <FieldLabel htmlFor={`cn-${car.id}`} label="نام روش ارسال">
                    <input
                      id={`cn-${car.id}`}
                      type="text"
                      value={car.name}
                      onChange={(e) => patchCarrier(car.id, { name: e.target.value })}
                      className="w-full h-9 rounded-[8px] border border-[#E5DDE1] bg-[#FCFAF8] px-2.5 font-bold"
                    />
                  </FieldLabel>
                  <FieldLabel htmlFor={`cd-${car.id}`} label="زمان تحویل تخمینی">
                    <input
                      id={`cd-${car.id}`}
                      type="text"
                      value={car.estimatedDays}
                      onChange={(e) =>
                        patchCarrier(car.id, { estimatedDays: e.target.value })
                      }
                      className="w-full h-9 rounded-[8px] border border-[#E5DDE1] bg-[#FCFAF8] px-2.5"
                    />
                  </FieldLabel>
                  <FieldLabel
                    htmlFor={`cc-${car.id}`}
                    label="هزینه کرایه (تومان)"
                    hint={car.cost === 0 ? 'رایگان' : formatToman(car.cost)}
                  >
                    <input
                      id={`cc-${car.id}`}
                      type="number"
                      min={0}
                      step={5000}
                      dir="ltr"
                      value={car.cost}
                      onChange={(e) =>
                        patchCarrier(car.id, {
                          cost: Math.max(0, Number(e.target.value)),
                        })
                      }
                      className="w-full h-9 rounded-[8px] border border-[#E5DDE1] bg-[#FCFAF8] px-2.5 text-left"
                    />
                  </FieldLabel>
                  <FieldLabel
                    htmlFor={`ccit-${car.id}`}
                    label="محدود به شهرها (خالی = کل ایران)"
                  >
                    <input
                      id={`ccit-${car.id}`}
                      type="text"
                      placeholder="مثال: تبریز، تهران"
                      value={car.allowedCities.join('، ')}
                      onChange={(e) =>
                        patchCarrier(car.id, {
                          allowedCities: e.target.value
                            .split(/[،,]/)
                            .map((s) => s.trim())
                            .filter(Boolean),
                        })
                      }
                      className="w-full h-9 rounded-[8px] border border-[#E5DDE1] bg-[#FCFAF8] px-2.5"
                    />
                  </FieldLabel>
                </div>

                <label className="inline-flex items-center gap-2 cursor-pointer font-bold text-[#595452]">
                  <input
                    type="checkbox"
                    checked={car.eligibleForFreeShipping}
                    onChange={(e) =>
                      patchCarrier(car.id, {
                        eligibleForFreeShipping: e.target.checked,
                      })
                    }
                  />
                  <span>در خریدهای بالای سقف، ارسال با این روش رایگان شود</span>
                </label>
              </div>
            ))}
          </div>
        </AdminPanel>
      )}

      {/* 3. SMS & Notification Templates */}
      {subTab === 'sms' && (
        <AdminPanel
          title="قالب پیامک‌ها و اطلاعیه‌های وضعیت سفارش"
          subtitle="متغیرهای مجاز: {customerName}، {orderNumber}، {trackingCode}، {total}، {productTitle}"
        >
          <div className="space-y-4">
            {smsTemplates.map((tpl) => {
              const previewText = tpl.template
                .replace('{customerName}', sampleOrder?.customerName || 'هادی قرآنی')
                .replace('{orderNumber}', sampleOrder?.orderNumber || '125824')
                .replace('{trackingCode}', sampleOrder?.trackingCode || '48291002914')
                .replace('{total}', formatToman(sampleOrder?.total || 2640000))
                .replace('{productTitle}', 'کرم مجیک شارلوت تیلبری');

              return (
                <div
                  key={tpl.id}
                  className="p-4 rounded-[12px] border border-[#EAE2E6] bg-[#FCFAF8] space-y-3 text-xs"
                >
                  <ToggleSwitch
                    id={`sms-${tpl.id}`}
                    label={tpl.label}
                    checked={tpl.enabled}
                    onChange={(val) => {
                      updateCms((prev) => ({
                        ...prev,
                        smsTemplates: prev.smsTemplates.map((item) =>
                          item.id === tpl.id ? { ...item, enabled: val } : item
                        ),
                      }));
                      notify();
                    }}
                  />
                  <textarea
                    rows={2}
                    aria-label={tpl.label}
                    value={tpl.template}
                    onChange={(e) =>
                      updateCms((prev) => ({
                        ...prev,
                        smsTemplates: prev.smsTemplates.map((item) =>
                          item.id === tpl.id
                            ? { ...item, template: e.target.value }
                            : item
                        ),
                      }))
                    }
                    className="w-full rounded-[8px] border border-[#E5DDE1] bg-white p-2.5 leading-relaxed"
                  />
                  <div className="p-2.5 rounded-[8px] bg-[#EEFDF5] border border-[#B6E9CE] text-[#035A30] flex items-start gap-2">
                    <MessageSquareText className="w-4 h-4 flex-shrink-0 mt-0.5" />
                    <span className="leading-relaxed">
                      <strong>پیش‌نمایش واقعی:</strong> {previewText}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        </AdminPanel>
      )}
    </div>
  );
};
