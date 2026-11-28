import React, { useMemo, useRef, useState } from 'react';
import {
  Download,
  RotateCcw,
  Sparkles,
  Upload,
  Users,
} from 'lucide-react';
import { useStorefrontStore } from '@/stores/useStorefrontStore';
import { useToastStore } from '@/stores/useToastStore';
import {
  downloadTextFile,
  escapeCsvCell,
  formatToman,
  getNowShamsiLabel,
  getTodayIso,
  toFa,
} from '@/utils/formatters';
import { normalizeMobileNumber } from '@/utils/storefrontHelpers';
import {
  AdminModal,
  AdminPanel,
  EmptyState,
  ErrorNotice,
  FieldLabel,
  StatusBadge,
} from './AdminPrimitives';

export type CustomerSubTab = 'crm' | 'quiz' | 'backup';

interface AdminCustomersPanelProps {
  view?: CustomerSubTab;
}

export const AdminCustomersPanel: React.FC<AdminCustomersPanelProps> = ({
  view = 'crm',
}) => {
  const {
    orders,
    products,
    cms,
    customerNotes,
    managedUsers,
    upsertManagedUser,
    upsertCustomerNote,
    updateCms,
    exportSnapshotJson,
    importSnapshotJson,
    resetToDefaults,
  } = useStorefrontStore();
  const { showToast } = useToastStore();

  const subTab = view;
  const [importError, setImportError] = useState('');
  const [confirmResetOpen, setConfirmResetOpen] = useState(false);
  const [includeUsersAndRoles, setIncludeUsersAndRoles] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const buyers = useMemo(() => {
    const map = new Map<
      string,
      {
        mobile: string;
        name: string;
        city: string;
        ordersCount: number;
        totalSpent: number;
        lastOrderDate: string;
        status: 'active' | 'suspended';
        userId?: string;
      }
    >();

    for (const u of managedUsers) {
      if (u.kind !== 'customer') continue;
      const norm = normalizeMobileNumber(u.mobile) || u.mobile;
      if (!norm) continue;
      map.set(norm, {
        mobile: u.mobile,
        name: u.name,
        city: 'ثبت نشده',
        ordersCount: 0,
        totalSpent: 0,
        lastOrderDate: u.lastLoginAt || u.createdAt || 'ثبت‌نام‌شده',
        status: u.status,
        userId: u.id,
      });
    }

    for (const o of orders) {
      if (o.status === 'cancelled') continue;
      const norm = normalizeMobileNumber(o.mobile) || o.mobile;
      const existing = map.get(norm);
      if (existing) {
        existing.ordersCount += 1;
        existing.totalSpent += o.total;
        if (existing.city === 'ثبت نشده' && o.city) existing.city = o.city;
        if (existing.ordersCount === 1) existing.lastOrderDate = o.createdAt;
      } else {
        map.set(norm, {
          mobile: o.mobile,
          name: o.customerName,
          city: o.city,
          ordersCount: 1,
          totalSpent: o.total,
          lastOrderDate: o.createdAt,
          status: 'active',
        });
      }
    }
    return Array.from(map.values()).sort((a, b) => b.totalSpent - a.totalSpent);
  }, [orders, managedUsers]);

  const handleExportBuyersCsv = () => {
    const header = ['نام مشتری', 'شماره تماس', 'شهر', 'تعداد سفارش', 'جمع خرید (تومان)', 'تیپ پوستی'].join(
      ','
    );
    const rows = buyers.map((b) => {
      const bNorm = normalizeMobileNumber(b.mobile) || b.mobile;
      const crm = customerNotes.find(
        (n) => (normalizeMobileNumber(n.mobile) || n.mobile) === bNorm
      );
      return [
        escapeCsvCell(b.name),
        escapeCsvCell(b.mobile),
        escapeCsvCell(b.city),
        b.ordersCount,
        b.totalSpent,
        escapeCsvCell(crm?.skinType || 'ثبت نشده'),
      ].join(',');
    });
    downloadTextFile(
      `beautyland-customers-${getTodayIso()}.csv`,
      [header, ...rows].join('\n'),
      'text/csv;charset=utf-8'
    );
    showToast('فایل لیست مشتریان CSV دانلود شد.', 'success');
  };

  const handleToggleCustomerSuspend = (buyer: (typeof buyers)[number]) => {
    const norm = normalizeMobileNumber(buyer.mobile);
    const existing = managedUsers.find(
      (u) => u.kind === 'customer' && normalizeMobileNumber(u.mobile) === norm
    );
    const nextStatus = buyer.status === 'active' ? 'suspended' : 'active';
    upsertManagedUser({
      id: existing?.id || buyer.userId || `usr-${Date.now()}`,
      name: existing?.name || buyer.name,
      mobile: existing?.mobile || buyer.mobile,
      email: existing?.email || '',
      username: existing?.username || buyer.mobile,
      passcode: existing?.passcode || '',
      roleId: '',
      kind: 'customer',
      status: nextStatus,
      createdAt: existing?.createdAt || getNowShamsiLabel(),
      lastLoginAt: existing?.lastLoginAt,
      notes: existing?.notes,
    });
    showToast(
      nextStatus === 'suspended'
        ? `حساب مشتری «${buyer.name}» معلق شد.`
        : `حساب مشتری «${buyer.name}» فعال شد.`,
      nextStatus === 'suspended' ? 'warning' : 'success'
    );
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const res = importSnapshotJson(String(reader.result || ''), {
        includeUsersAndRoles,
      });
      if (!res.ok) {
        setImportError(res.error || 'فایل بکاپ نامعتبر است.');
      } else {
        setImportError('');
        showToast('اطلاعات فروشگاه با موفقیت از فایل بکاپ بازیابی شد.', 'success');
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  return (
    <div className="space-y-5">
      {/* 1. Customers CRM */}
      {subTab === 'crm' && (
        <AdminPanel
          title="پروفایل مشتریان فعال و پرونده مشاوره پوست"
          subtitle="مشتریان به‌صورت خودکار از سفارش‌های فروشگاه تجمیع می‌شوند و قابل یادداشت‌گذاری مشاوران هستند"
          actions={
            <button
              type="button"
              onClick={handleExportBuyersCsv}
              className="min-h-[38px] px-3.5 rounded-[8px] border border-[#E5DDE1] bg-white hover:border-[#9E1E5D] text-xs font-bold inline-flex items-center gap-1.5"
            >
              <Download className="w-4 h-4 text-[#08794C]" />
              <span>خروجی CSV مشتریان</span>
            </button>
          }
        >
          {buyers.length === 0 ? (
            <EmptyState
              title="خریدی ثبت نشده است"
              description="با ثبت سفارش در فروشگاه، پروفایل خریداران اینجا شکل می‌گیرد."
            />
          ) : (
            <div className="space-y-4">
              {buyers.map((buyer) => {
                const bNorm = normalizeMobileNumber(buyer.mobile) || buyer.mobile;
                const crm = customerNotes.find(
                  (n) => (normalizeMobileNumber(n.mobile) || n.mobile) === bNorm
                );
                return (
                  <div
                    key={buyer.mobile}
                    className="p-4 rounded-[12px] border border-[#EAE2E6] bg-[#FCFAF8] space-y-3"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-full bg-[#FFF0F7] border border-[#F7B9D8] text-[#9E1E5D] flex items-center justify-center">
                          <Users className="w-4 h-4" aria-hidden="true" />
                        </div>
                        <div>
                          <div className="flex items-center gap-2 flex-wrap">
                            <strong className="text-xs sm:text-sm font-black text-[#171517]">
                              {buyer.name}
                            </strong>
                            <StatusBadge
                              tone={buyer.ordersCount > 1 ? 'brand' : 'info'}
                              label={`${toFa(buyer.ordersCount)} سفارش`}
                            />
                            <StatusBadge
                              tone={buyer.status === 'active' ? 'success' : 'danger'}
                              label={buyer.status === 'active' ? 'فعال' : 'معلق / مسدود'}
                            />
                            <button
                              type="button"
                              onClick={() => handleToggleCustomerSuspend(buyer)}
                              className={`px-2 py-0.5 rounded-[6px] text-[11px] font-bold border ${
                                buyer.status === 'active'
                                  ? 'border-[#FCA5A5] text-[#B91C1C] bg-white hover:bg-[#FEE2E2]'
                                  : 'border-[#B6E9CE] text-[#08794C] bg-[#EEFDF5]'
                              }`}
                            >
                              {buyer.status === 'active' ? 'تعلیق ورود' : 'رفع تعلیق'}
                            </button>
                          </div>
                          <p className="text-[11px] text-[#6D666A]">
                            <span dir="ltr" className="">
                              {buyer.mobile}
                            </span>{' '}
                            · {buyer.city} · آخرین خرید: {buyer.lastOrderDate}
                          </p>
                        </div>
                      </div>

                      <div className="text-left">
                        <span className="block text-[11px] text-[#6D666A]">جمع خرید کل</span>
                        <strong className="text-sm font-black text-[#08794C]">
                          {formatToman(buyer.totalSpent)}
                        </strong>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 border-t border-[#EAE2E6]">
                      <FieldLabel
                        htmlFor={`sk-${buyer.mobile}`}
                        label="تیپ پوستی / علاقه‌مندی رایحه"
                      >
                        <input
                          id={`sk-${buyer.mobile}`}
                          type="text"
                          placeholder="مثلاً مختلط و مستعد لک"
                          value={crm?.skinType || ''}
                          onChange={(e) =>
                            upsertCustomerNote({
                              mobile: buyer.mobile,
                              skinType: e.target.value,
                              note: crm?.note,
                              tags: crm?.tags,
                            })
                          }
                          className="w-full h-9 rounded-[8px] border border-[#E5DDE1] bg-white px-3 text-xs"
                        />
                      </FieldLabel>

                      <FieldLabel htmlFor={`nt-${buyer.mobile}`} label="یادداشت تیم مشاوره">
                        <input
                          id={`nt-${buyer.mobile}`}
                          type="text"
                          placeholder="یادداشت اختصاصی برای بسته‌بندی یا پیگیری بعدی..."
                          value={crm?.note || ''}
                          onChange={(e) =>
                            upsertCustomerNote({
                              mobile: buyer.mobile,
                              skinType: crm?.skinType,
                              note: e.target.value,
                              tags: crm?.tags,
                            })
                          }
                          className="w-full h-9 rounded-[8px] border border-[#E5DDE1] bg-white px-3 text-xs"
                        />
                      </FieldLabel>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </AdminPanel>
      )}

      {/* 2. Interactive Skincare Quiz & Bundle Builder */}
      {subTab === 'quiz' && (
        <div className="space-y-5">
          <AdminPanel
            title="پیکربندی آزمون ۳مرحله‌ای روتین پوستی و بنر دعوت به آزمون"
            subtitle="عنوان‌ها، بنر صفحه اول، گزینه‌های هر مرحله، درصد تخفیف و ۳ محصول پکیج پیشنهادی"
          >
            <div className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <FieldLabel htmlFor="qz-title" label="عنوان آزمون (بخش/مودال)">
                  <input
                    id="qz-title"
                    type="text"
                    value={cms.quizConfig.modalTitle || cms.quizConfig.title}
                    onChange={(e) =>
                      updateCms((prev) => ({
                        ...prev,
                        quizConfig: {
                          ...prev.quizConfig,
                          title: e.target.value,
                          modalTitle: e.target.value,
                        },
                      }))
                    }
                    className="w-full h-10 rounded-[8px] border border-[#E5DDE1] bg-[#FCFAF8] px-3 text-xs"
                  />
                </FieldLabel>

                <FieldLabel htmlFor="qz-intro" label="توضیح کوتاه معرفی آزمون">
                  <input
                    id="qz-intro"
                    type="text"
                    value={cms.quizConfig.intro}
                    onChange={(e) =>
                      updateCms((prev) => ({
                        ...prev,
                        quizConfig: { ...prev.quizConfig, intro: e.target.value },
                      }))
                    }
                    className="w-full h-10 rounded-[8px] border border-[#E5DDE1] bg-[#FCFAF8] px-3 text-xs"
                  />
                </FieldLabel>

                <FieldLabel htmlFor="qz-disc" label="درصد تخفیف ویژه پکیج پیشنهادی (٪)">
                  <input
                    id="qz-disc"
                    type="number"
                    min={0}
                    max={50}
                    dir="ltr"
                    value={cms.quizConfig.bundleDiscountPct}
                    onChange={(e) => {
                      updateCms((prev) => ({
                        ...prev,
                        quizConfig: {
                          ...prev.quizConfig,
                          bundleDiscountPct: Math.min(50, Math.max(0, Number(e.target.value))),
                        },
                      }));
                      showToast('تخفیف پکیج آزمون روتین ذخیره شد.', 'success');
                    }}
                    className="w-full h-10 rounded-[8px] border border-[#E5DDE1] bg-[#FCFAF8] px-3 text-xs text-left"
                  />
                </FieldLabel>
              </div>

              <div className="pt-3 border-t border-[#F2ECEF] space-y-3">
                <div className="flex items-center gap-2 text-xs font-extrabold text-[#171517]">
                  <Sparkles className="w-4 h-4 text-[#9E1E5D]" aria-hidden="true" />
                  <span>۳ محصول پکیج پیشنهادی در پایان آزمون (افزودن یک‌کلیکه به سبد)</span>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                  {[0, 1, 2].map((slotIdx) => {
                    const selectedId =
                      cms.quizConfig.recommendedProductIds[slotIdx] ||
                      products[slotIdx]?.id ||
                      '';
                    return (
                      <FieldLabel
                        key={slotIdx}
                        htmlFor={`qz-prod-${slotIdx}`}
                        label={`محصول گام ${toFa(slotIdx + 1)}`}
                      >
                        <select
                          id={`qz-prod-${slotIdx}`}
                          value={selectedId}
                          onChange={(e) => {
                            const nextIds = [...cms.quizConfig.recommendedProductIds];
                            nextIds[slotIdx] = e.target.value;
                            updateCms((prev) => ({
                              ...prev,
                              quizConfig: { ...prev.quizConfig, recommendedProductIds: nextIds },
                            }));
                            showToast('پکیج پیشنهادی آزمون به‌روزرسانی شد.', 'success');
                          }}
                          className="w-full h-10 rounded-[8px] border border-[#E5DDE1] bg-[#FCFAF8] px-2.5 text-xs"
                        >
                          {products.map((p) => (
                            <option key={p.id} value={p.id}>
                              {p.title}
                            </option>
                          ))}
                        </select>
                      </FieldLabel>
                    );
                  })}
                </div>
              </div>
            </div>
          </AdminPanel>

          <AdminPanel
            title="متون ۳ مرحله سوالات آزمون پوستی (Steps & Options)"
            subtitle="سوالات و گزینه‌های قابل انتخاب توسط کاربر در مراحل ۱ تا ۳ مودال آزمون"
          >
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
              <div className="p-3.5 rounded-[12px] border border-[#EAE2E6] bg-[#FCFAF8] space-y-2.5">
                <strong className="text-[#9E1E5D] block">مرحله ۱: نوع پوست</strong>
                <FieldLabel htmlFor="qz-s1t" label="پرسش مرحله ۱">
                  <input
                    id="qz-s1t"
                    type="text"
                    value={cms.quizConfig.step1Title || ''}
                    onChange={(e) =>
                      updateCms((prev) => ({
                        ...prev,
                        quizConfig: { ...prev.quizConfig, step1Title: e.target.value },
                      }))
                    }
                    className="w-full h-9 rounded-[8px] border border-[#E5DDE1] bg-white px-2.5"
                  />
                </FieldLabel>
                <FieldLabel htmlFor="qz-s1o" label="گزینه‌های نوع پوست (هر خط یک مورد)">
                  <textarea
                    id="qz-s1o"
                    rows={4}
                    value={(cms.quizConfig.options?.skinTypes || []).join('\n')}
                    onChange={(e) =>
                      updateCms((prev) => ({
                        ...prev,
                        quizConfig: {
                          ...prev.quizConfig,
                          options: {
                            skinTypes: e.target.value.split('\n').map((s) => s.trim()).filter(Boolean),
                            concerns: prev.quizConfig.options?.concerns || [],
                            finishes: prev.quizConfig.options?.finishes || [],
                          },
                        },
                      }))
                    }
                    className="w-full rounded-[8px] border border-[#E5DDE1] bg-white p-2.5"
                  />
                </FieldLabel>
              </div>

              <div className="p-3.5 rounded-[12px] border border-[#EAE2E6] bg-[#FCFAF8] space-y-2.5">
                <strong className="text-[#9E1E5D] block">مرحله ۲: دغدغه اصلی</strong>
                <FieldLabel htmlFor="qz-s2t" label="پرسش مرحله ۲">
                  <input
                    id="qz-s2t"
                    type="text"
                    value={cms.quizConfig.step2Title || ''}
                    onChange={(e) =>
                      updateCms((prev) => ({
                        ...prev,
                        quizConfig: { ...prev.quizConfig, step2Title: e.target.value },
                      }))
                    }
                    className="w-full h-9 rounded-[8px] border border-[#E5DDE1] bg-white px-2.5"
                  />
                </FieldLabel>
                <FieldLabel htmlFor="qz-s2o" label="گزینه‌های دغدغه (هر خط یک مورد)">
                  <textarea
                    id="qz-s2o"
                    rows={4}
                    value={(cms.quizConfig.options?.concerns || []).join('\n')}
                    onChange={(e) =>
                      updateCms((prev) => ({
                        ...prev,
                        quizConfig: {
                          ...prev.quizConfig,
                          options: {
                            skinTypes: prev.quizConfig.options?.skinTypes || [],
                            concerns: e.target.value.split('\n').map((s) => s.trim()).filter(Boolean),
                            finishes: prev.quizConfig.options?.finishes || [],
                          },
                        },
                      }))
                    }
                    className="w-full rounded-[8px] border border-[#E5DDE1] bg-white p-2.5"
                  />
                </FieldLabel>
              </div>

              <div className="p-3.5 rounded-[12px] border border-[#EAE2E6] bg-[#FCFAF8] space-y-2.5">
                <strong className="text-[#9E1E5D] block">مرحله ۳: نوع پوشش</strong>
                <FieldLabel htmlFor="qz-s3t" label="پرسش مرحله ۳">
                  <input
                    id="qz-s3t"
                    type="text"
                    value={cms.quizConfig.step3Title || ''}
                    onChange={(e) =>
                      updateCms((prev) => ({
                        ...prev,
                        quizConfig: { ...prev.quizConfig, step3Title: e.target.value },
                      }))
                    }
                    className="w-full h-9 rounded-[8px] border border-[#E5DDE1] bg-white px-2.5"
                  />
                </FieldLabel>
                <FieldLabel htmlFor="qz-s3o" label="گزینه‌های پوشش (هر خط یک مورد)">
                  <textarea
                    id="qz-s3o"
                    rows={4}
                    value={(cms.quizConfig.options?.finishes || []).join('\n')}
                    onChange={(e) =>
                      updateCms((prev) => ({
                        ...prev,
                        quizConfig: {
                          ...prev.quizConfig,
                          options: {
                            skinTypes: prev.quizConfig.options?.skinTypes || [],
                            concerns: prev.quizConfig.options?.concerns || [],
                            finishes: e.target.value.split('\n').map((s) => s.trim()).filter(Boolean),
                          },
                        },
                      }))
                    }
                    className="w-full rounded-[8px] border border-[#E5DDE1] bg-white p-2.5"
                  />
                </FieldLabel>
              </div>
            </div>
          </AdminPanel>

          <AdminPanel
            title="بنر تبلیغاتی آنالیز پوست (Routine Quiz Banner)"
            subtitle="نوار بنفش تیره دعوت به آزمون هوش مصنوعی زیبایی در سایت"
          >
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
              <FieldLabel htmlFor="qzb-badge" label="نشان بالای تیتر">
                <input
                  id="qzb-badge"
                  type="text"
                  value={cms.quizConfig.bannerBadge || ''}
                  onChange={(e) =>
                    updateCms((prev) => ({
                      ...prev,
                      quizConfig: { ...prev.quizConfig, bannerBadge: e.target.value },
                    }))
                  }
                  className="w-full h-9 rounded-[8px] border border-[#E5DDE1] bg-[#FCFAF8] px-3"
                />
              </FieldLabel>
              <FieldLabel htmlFor="qzb-cta" label="متن دکمه شروع آنالیز">
                <input
                  id="qzb-cta"
                  type="text"
                  value={cms.quizConfig.bannerCta || ''}
                  onChange={(e) =>
                    updateCms((prev) => ({
                      ...prev,
                      quizConfig: { ...prev.quizConfig, bannerCta: e.target.value },
                    }))
                  }
                  className="w-full h-9 rounded-[8px] border border-[#E5DDE1] bg-[#FCFAF8] px-3"
                />
              </FieldLabel>
              <FieldLabel htmlFor="qzb-title" label="تیتر اصلی بنر">
                <input
                  id="qzb-title"
                  type="text"
                  value={cms.quizConfig.bannerTitle || ''}
                  onChange={(e) =>
                    updateCms((prev) => ({
                      ...prev,
                      quizConfig: { ...prev.quizConfig, bannerTitle: e.target.value },
                    }))
                  }
                  className="w-full h-9 rounded-[8px] border border-[#E5DDE1] bg-[#FCFAF8] px-3 font-bold"
                />
              </FieldLabel>
              <FieldLabel htmlFor="qzb-sub" label="متن توضیح بنر">
                <input
                  id="qzb-sub"
                  type="text"
                  value={cms.quizConfig.bannerSubtitle || ''}
                  onChange={(e) =>
                    updateCms((prev) => ({
                      ...prev,
                      quizConfig: { ...prev.quizConfig, bannerSubtitle: e.target.value },
                    }))
                  }
                  className="w-full h-9 rounded-[8px] border border-[#E5DDE1] bg-[#FCFAF8] px-3"
                />
              </FieldLabel>
            </div>
          </AdminPanel>
        </div>
      )}

      {/* 3. System Backup / Restore / Factory Reset */}
      {subTab === 'backup' && (
        <AdminPanel
          title="پشتیبان‌گیری، بازیابی اطلاعات و بازنشانی"
          subtitle="ذخیره‌سازی کل وضعیت فروشگاه (کاتالوگ، سفارش‌ها، اسناد حسابداری، سئو و CMS) در یک فایل JSON"
        >
          <div className="space-y-4">
            <ErrorNotice message={importError} onDismiss={() => setImportError('')} />

            <label className="flex items-center gap-2.5 p-3 rounded-[10px] border border-[#EAE2E6] bg-[#FCFAF8] text-xs font-bold text-[#171517] cursor-pointer">
              <input
                type="checkbox"
                checked={includeUsersAndRoles}
                onChange={(e) => setIncludeUsersAndRoles(e.target.checked)}
                className="w-4 h-4 accent-[#9E1E5D]"
              />
              <span>
                شامل لیست کاربران، همکاران و ماتریس نقش‌ها (RBAC) در بازیابی و بازنشانی شود (تیک نخورده = حفاظت از حساب‌های فعلی)
              </span>
            </label>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="p-4 rounded-[12px] border border-[#EAE2E6] bg-[#FCFAF8] flex flex-col justify-between gap-3">
                <div>
                  <h3 className="text-xs sm:text-sm font-extrabold text-[#171517]">
                    ۱. دریافت فایل پشتیبان (Export)
                  </h3>
                  <p className="text-[11px] text-[#595452] mt-1 leading-relaxed">
                    تمام اطلاعات تغییر داده شده در مرورگر فعلی را به‌صورت فایل استاندارد JSON ذخیره کنید.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    downloadTextFile(
                      `beautyland-backup-${getTodayIso()}.json`,
                      exportSnapshotJson(),
                      'application/json;charset=utf-8'
                    );
                    showToast('بکاپ کامل دانلود شد.', 'success');
                  }}
                  className="min-h-[42px] rounded-[8px] bg-[#9E1E5D] hover:bg-[#83194F] text-white text-xs font-bold flex items-center justify-center gap-2"
                >
                  <Download className="w-4 h-4" />
                  <span>دانلود نسخه پشتیبان</span>
                </button>
              </div>

              <div className="p-4 rounded-[12px] border border-[#EAE2E6] bg-[#FCFAF8] flex flex-col justify-between gap-3">
                <div>
                  <h3 className="text-xs sm:text-sm font-extrabold text-[#171517]">
                    ۲. بازیابی از فایل (Import)
                  </h3>
                  <p className="text-[11px] text-[#595452] mt-1 leading-relaxed">
                    فایل بکاپ JSON قبلی را بارگذاری کنید تا تمام تنظیمات و سفارش‌ها جایگزین شوند.
                  </p>
                </div>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="application/json,.json"
                  onChange={handleFileUpload}
                  className="hidden"
                />
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="min-h-[42px] rounded-[8px] border border-[#08794C] bg-[#EEFDF5] text-[#08794C] text-xs font-bold flex items-center justify-center gap-2"
                >
                  <Upload className="w-4 h-4" />
                  <span>انتخاب فایل بکاپ JSON</span>
                </button>
              </div>

              <div className="p-4 rounded-[12px] border border-[#FCA5A5] bg-[#FEE2E2]/40 flex flex-col justify-between gap-3">
                <div>
                  <h3 className="text-xs sm:text-sm font-extrabold text-[#B91C1C]">
                    ۳. بازگشت به تنظیمات اولیه
                  </h3>
                  <p className="text-[11px] text-[#595452] mt-1 leading-relaxed">
                    بازگردانی کاتالوگ، تنظیمات CMS، کدهای تخفیف و دفتر مالی به حالت پیش‌فرض کارخانه.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setConfirmResetOpen(true)}
                  className="min-h-[42px] rounded-[8px] bg-[#B91C1C] hover:bg-[#991B1B] text-white text-xs font-bold flex items-center justify-center gap-2"
                >
                  <RotateCcw className="w-4 h-4" />
                  <span>بازنشانی کامل</span>
                </button>
              </div>
            </div>
          </div>
        </AdminPanel>
      )}

      {/* Confirmation Modal */}
      <AdminModal
        isOpen={confirmResetOpen}
        onClose={() => setConfirmResetOpen(false)}
        title="تایید بازنشانی اطلاعات فروشگاه"
        maxWidthClass="max-w-md"
      >
        <div className="space-y-4 text-xs">
          <p className="text-[#595452] leading-relaxed">
            آیا مطمئن هستید که می‌خواهید تمام تغییرات ذخیره شده در داشبورد (محصولات جدید، سفارش‌های تست و تنظیمات سئو) به حالت اولیه برگردند؟ پیش از این کار می‌توانید یک بکاپ JSON بگیرید.
          </p>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setConfirmResetOpen(false)}
              className="min-h-[40px] px-4 rounded-[8px] border border-[#E5DDE1] font-bold"
            >
              انصراف
            </button>
            <button
              type="button"
              onClick={() => {
                resetToDefaults({ includeUsersAndRoles });
                setConfirmResetOpen(false);
                showToast('فروشگاه به حالت اولیه بازگردانی شد.', 'info');
              }}
              className="min-h-[40px] px-4 rounded-[8px] bg-[#B91C1C] text-white font-bold"
            >
              بله، بازنشانی انجام شود
            </button>
          </div>
        </div>
      </AdminModal>
    </div>
  );
};
