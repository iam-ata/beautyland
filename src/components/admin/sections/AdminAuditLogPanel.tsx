import React, { useMemo, useState } from 'react';
import { Activity, Download, FileText, Search, Trash2 } from 'lucide-react';
import { AuditActionType } from '@/types';
import { useOpsActivityStore } from '@/stores/useOpsActivityStore';
import { useToastStore } from '@/stores/useToastStore';
import { serializeCsvRows } from '@/services/csvCodec';
import { downloadTextFile, getTodayIso, toFa } from '@/utils/formatters';
import {
  AdminModal,
  AdminPanel,
  EmptyState,
  StatusBadge,
} from '../AdminPrimitives';

const ACTION_META: Record<
  AuditActionType,
  { label: string; tone: 'brand' | 'success' | 'warning' | 'danger' | 'info' | 'neutral' }
> = {
  login: { label: 'ورود به حساب', tone: 'info' },
  create: { label: 'ایجاد', tone: 'success' },
  update: { label: 'ویرایش', tone: 'brand' },
  bulk_edit: { label: 'ویرایش گروهی', tone: 'warning' },
  delete: { label: 'حذف / زباله‌دان', tone: 'danger' },
  restore: { label: 'بازیابی', tone: 'success' },
  import: { label: 'ورود داده (Import)', tone: 'info' },
  export: { label: 'خروجی (Export)', tone: 'neutral' },
  status_change: { label: 'تغییر وضعیت', tone: 'warning' },
  role_change: { label: 'تغییر نقش / تست سریع', tone: 'brand' },
  webhook_test: { label: 'تست وب‌هوک', tone: 'info' },
};

export const AdminAuditLogPanel: React.FC = () => {
  const { auditLogs, clearAuditLogs } = useOpsActivityStore();
  const { showToast } = useToastStore();

  const [query, setQuery] = useState('');
  const [actionFilter, setActionFilter] = useState<string>('all');
  const [targetTypeFilter, setTargetTypeFilter] = useState<string>('all');
  const [confirmClearOpen, setConfirmClearOpen] = useState(false);

  const targetTypes = useMemo(() => {
    const set = new Set<string>();
    auditLogs.forEach((l) => {
      if (l.targetType) set.add(l.targetType);
    });
    return Array.from(set);
  }, [auditLogs]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return auditLogs.filter((l) => {
      if (actionFilter !== 'all' && l.action !== actionFilter) return false;
      if (targetTypeFilter !== 'all' && l.targetType !== targetTypeFilter) return false;
      if (!q) return true;
      return (
        l.actorName.toLowerCase().includes(q) ||
        l.targetId.toLowerCase().includes(q) ||
        l.summary.toLowerCase().includes(q)
      );
    });
  }, [auditLogs, query, actionFilter, targetTypeFilter]);

  const handleExportCsv = () => {
    const headers = ['شناسه', 'زمان', 'انجام‌دهنده', 'نقش', 'عملیات', 'نوع بخش', 'شناسه هدف', 'شرح'];
    const rows = filtered.map((l) => [
      l.id,
      l.createdAt,
      l.actorName,
      l.actorRole,
      ACTION_META[l.action]?.label || l.action,
      l.targetType,
      l.targetId,
      l.summary,
    ]);
    const csv = serializeCsvRows(headers, rows);
    downloadTextFile(
      `beautyland-audit-log-${getTodayIso()}.csv`,
      csv,
      'text/csv;charset=utf-8'
    );
    showToast('فایل اکسل گزارش فعالیت‌ها دانلود شد.', 'success');
  };

  const handleExportJson = () => {
    downloadTextFile(
      `beautyland-audit-log-${getTodayIso()}.json`,
      JSON.stringify(filtered, null, 2),
      'application/json;charset=utf-8'
    );
    showToast('فایل JSON گزارش فعالیت‌ها دانلود شد.', 'success');
  };

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <div className="p-4 rounded-[14px] bg-white border border-[#EAE2E6]">
          <p className="text-[11px] text-[#6D666A]">کل رویدادهای ثبت‌شده</p>
          <p className="text-lg font-black text-[#171517] mt-1">{toFa(auditLogs.length)}</p>
        </div>
        <div className="p-4 rounded-[14px] bg-white border border-[#EAE2E6]">
          <p className="text-[11px] text-[#6D666A]">ورود به پنل و سایت</p>
          <p className="text-lg font-black text-[#08794C] mt-1">
            {toFa(auditLogs.filter((l) => l.action === 'login').length)}
          </p>
        </div>
        <div className="p-4 rounded-[14px] bg-white border border-[#EAE2E6]">
          <p className="text-[11px] text-[#6D666A]">ویرایش و تغییرات گروهی</p>
          <p className="text-lg font-black text-[#9E1E5D] mt-1">
            {toFa(
              auditLogs.filter(
                (l) =>
                  l.action === 'update' ||
                  l.action === 'create' ||
                  l.action === 'bulk_edit' ||
                  l.action === 'role_change'
              ).length
            )}
          </p>
        </div>
        <div className="p-4 rounded-[14px] bg-white border border-[#EAE2E6]">
          <p className="text-[11px] text-[#6D666A]">حذف، تعلیق یا بازیابی</p>
          <p className="text-lg font-black text-[#B91C1C] mt-1">
            {toFa(
              auditLogs.filter(
                (l) =>
                  l.action === 'delete' ||
                  l.action === 'restore' ||
                  l.action === 'status_change'
              ).length
            )}
          </p>
        </div>
      </div>

      <AdminPanel
        title="تاریخچه رویدادها و گزارش ممیزی (Audit Log)"
        subtitle="ثبت خودکار ورود همکاران، تغییرات نقش، ویرایش گروهی محصولات، عملیات زباله‌دان و خروجی‌ها (سقف ۳۰۰ رویداد اخیر)"
        actions={
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={handleExportCsv}
              className="min-h-[38px] px-3 rounded-[8px] border border-[#E5DDE1] bg-white hover:border-[#08794C] text-xs font-bold inline-flex items-center gap-1.5"
            >
              <Download className="w-3.5 h-3.5 text-[#08794C]" />
              <span>خروجی CSV</span>
            </button>
            <button
              type="button"
              onClick={handleExportJson}
              className="min-h-[38px] px-3 rounded-[8px] border border-[#E5DDE1] bg-white hover:border-[#9E1E5D] text-xs font-bold inline-flex items-center gap-1.5"
            >
              <FileText className="w-3.5 h-3.5 text-[#9E1E5D]" />
              <span>خروجی JSON</span>
            </button>
            {auditLogs.length > 0 && (
              <button
                type="button"
                onClick={() => setConfirmClearOpen(true)}
                className="min-h-[38px] px-3 rounded-[8px] border border-[#FCA5A5] bg-[#FEF2F2] text-[#B91C1C] text-xs font-bold inline-flex items-center gap-1.5"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>پاکسازی لاگ</span>
              </button>
            )}
          </div>
        }
      >
        <div className="space-y-4">
          <div className="flex flex-wrap items-center gap-2.5">
            <div className="relative flex-1 min-w-[210px]">
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="جستجو در نام همکار، شناسه یا شرح رویداد..."
                className="w-full h-9 rounded-[8px] border border-[#E5DDE1] bg-[#FCFAF8] pr-8 pl-3 text-xs"
              />
              <Search className="w-3.5 h-3.5 text-[#6D666A] absolute right-2.5 top-1/2 -translate-y-1/2" />
            </div>

            <select
              value={actionFilter}
              onChange={(e) => setActionFilter(e.target.value)}
              aria-label="فیلتر نوع عملیات"
              className="h-9 rounded-[8px] border border-[#E5DDE1] bg-[#FCFAF8] px-2.5 text-xs"
            >
              <option value="all">همه عملیات‌ها</option>
              {(Object.keys(ACTION_META) as AuditActionType[]).map((a) => (
                <option key={a} value={a}>
                  {ACTION_META[a].label}
                </option>
              ))}
            </select>

            <select
              value={targetTypeFilter}
              onChange={(e) => setTargetTypeFilter(e.target.value)}
              aria-label="فیلتر بخش"
              className="h-9 rounded-[8px] border border-[#E5DDE1] bg-[#FCFAF8] px-2.5 text-xs"
            >
              <option value="all">همه بخش‌ها</option>
              {targetTypes.map((et) => (
                <option key={et} value={et}>
                  {et}
                </option>
              ))}
            </select>
          </div>

          {filtered.length === 0 ? (
            <EmptyState
              title="رویدادی یافت نشد"
              description="هنوز گزارشی با این فیلترها در سیستم ثبت نشده است."
            />
          ) : (
            <div className="space-y-2.5">
              {filtered.map((log) => {
                const meta = ACTION_META[log.action] || {
                  label: log.action,
                  tone: 'neutral' as const,
                };
                return (
                  <div
                    key={log.id}
                    className="p-3.5 rounded-[10px] border border-[#EAE2E6] bg-[#FCFAF8] flex flex-wrap items-center justify-between gap-3"
                  >
                    <div className="space-y-1 min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <Activity className="w-3.5 h-3.5 text-[#9E1E5D] flex-shrink-0" />
                        <strong className="text-xs font-extrabold text-[#171517]">
                          {log.actorName}
                        </strong>
                        <span className="text-[11px] text-[#6D666A]">({log.actorRole})</span>
                        <StatusBadge tone={meta.tone} label={meta.label} />
                        <span dir="ltr" className="text-[11px] font-bold text-[#595452] truncate">
                          #{log.targetId}
                        </span>
                      </div>
                      <p className="text-[11px] text-[#595452]">{log.summary}</p>
                    </div>
                    <div className="text-left text-[11px] text-[#6D666A] flex-shrink-0">
                      <span className="block">{log.createdAt}</span>
                      <span>بخش: {log.targetType}</span>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </AdminPanel>

      <AdminModal
        isOpen={confirmClearOpen}
        onClose={() => setConfirmClearOpen(false)}
        title="پاکسازی تاریخچه رویدادها"
        maxWidthClass="max-w-md"
      >
        <div className="space-y-4 text-xs">
          <p className="text-[#595452] leading-relaxed">
            آیا از پاک کردن تمام رکوردهای Audit Log مطمئن هستید؟ این عملیات قابل بازگشت نیست.
          </p>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setConfirmClearOpen(false)}
              className="min-h-[38px] px-4 rounded-[8px] border border-[#E5DDE1] font-bold"
            >
              انصراف
            </button>
            <button
              type="button"
              onClick={() => {
                clearAuditLogs();
                setConfirmClearOpen(false);
                showToast('تاریخچه رویدادها پاک شد.', 'info');
              }}
              className="min-h-[38px] px-4 rounded-[8px] bg-[#B91C1C] text-white font-bold"
            >
              تایید و پاکسازی
            </button>
          </div>
        </div>
      </AdminModal>
    </div>
  );
};
