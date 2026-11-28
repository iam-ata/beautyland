import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  Download,
  ExternalLink,
  Plus,
  Search,
  Trash2,
} from 'lucide-react';
import { useOpsActivityStore } from '@/stores/useOpsActivityStore';
import { useStorefrontStore } from '@/stores/useStorefrontStore';
import { useToastStore } from '@/stores/useToastStore';
import { useRouter } from '@/context/RouterContext';
import { serializeCsvRows } from '@/services/csvCodec';
import { downloadTextFile, getTodayIso, toFa } from '@/utils/formatters';
import {
  AdminPanel,
  EmptyState,
  StatusBadge,
} from '../AdminPrimitives';

export const Admin404MonitorPanel: React.FC = () => {
  const { notFoundLogs, clearNotFoundPath, clearAllNotFoundLogs } =
    useOpsActivityStore();
  const { seo, upsertRedirect } = useStorefrontStore();
  const { showToast } = useToastStore();
  const { navigate } = useRouter();

  const [query, setQuery] = useState('');
  const [redirectTargets, setRedirectTargets] = useState<Record<string, string>>({});

  const totalHits = useMemo(
    () => notFoundLogs.reduce((sum, l) => sum + l.hits, 0),
    [notFoundLogs]
  );

  const activeRedirectsCount = useMemo(
    () => seo.redirects.filter((r) => r.active).length,
    [seo.redirects]
  );

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return notFoundLogs;
    return notFoundLogs.filter(
      (l) =>
        l.path.toLowerCase().includes(q) ||
        (l.lastReferrer || '').toLowerCase().includes(q)
    );
  }, [notFoundLogs, query]);

  const handleCreateRedirect = (fromPath: string) => {
    const destination = (redirectTargets[fromPath] || '/shop').trim() || '/shop';
    upsertRedirect({
      id: `red-404-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
      from: fromPath,
      to: destination,
      active: true,
    });
    clearNotFoundPath(fromPath);
    showToast(`ریدایرکت ۳۰۱ از ${fromPath} به ${destination} فعال شد.`, 'success');
  };

  const handleExportCsv = () => {
    const headers = ['مسیر خطا (404)', 'تعداد برخورد', 'اولین ثبت', 'آخرین ثبت', 'ارجاع‌دهنده'];
    const rows = filtered.map((l) => [
      l.path,
      l.hits,
      l.firstHitAt,
      l.lastHitAt,
      l.lastReferrer || '-',
    ]);
    downloadTextFile(
      `beautyland-404-logs-${getTodayIso()}.csv`,
      serializeCsvRows(headers, rows),
      'text/csv;charset=utf-8'
    );
    showToast('فایل گزارش خطاهای ۴۰۴ دانلود شد.', 'success');
  };

  return (
    <div className="space-y-5 text-xs">
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div className="p-4 rounded-[14px] bg-white border border-[#EAE2E6]">
          <p className="text-[11px] text-[#6D666A]">نشانی‌های یکتای ۴۰۴</p>
          <p className="text-lg font-black text-[#B91C1C] mt-1">{toFa(notFoundLogs.length)}</p>
        </div>
        <div className="p-4 rounded-[14px] bg-white border border-[#EAE2E6]">
          <p className="text-[11px] text-[#6D666A]">مجموع بازدیدهای صفحه‌های ناموجود</p>
          <p className="text-lg font-black text-[#171517] mt-1">{toFa(totalHits)}</p>
        </div>
        <div className="p-4 rounded-[14px] bg-white border border-[#EAE2E6]">
          <p className="text-[11px] text-[#6D666A]">قوانین فعال ریدایرکت ۳۰۱</p>
          <p className="text-lg font-black text-[#08794C] mt-1">{toFa(activeRedirectsCount)}</p>
        </div>
      </div>

      <AdminPanel
        title="پایش زنده لینک‌های شکسته (Live 404 Monitor)"
        subtitle="هر نشانی اشتباه یا منقضی‌شده‌ای که کاربران باز کنند اینجا ثبت می‌شود و با یک کلیک قابل هدایت (Redirect 301) است"
        actions={
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => navigate('/admin/seo/technical')}
              className="min-h-[36px] px-3 rounded-[8px] border border-[#E5DDE1] bg-white hover:border-[#9E1E5D] text-xs font-bold inline-flex items-center gap-1"
            >
              <span>مدیریت همه ریدایرکت‌ها</span>
              <ExternalLink className="w-3.5 h-3.5 text-[#9E1E5D]" />
            </button>
            <button
              type="button"
              onClick={handleExportCsv}
              className="min-h-[36px] px-3 rounded-[8px] border border-[#E5DDE1] bg-white hover:border-[#08794C] text-xs font-bold inline-flex items-center gap-1"
            >
              <Download className="w-3.5 h-3.5 text-[#08794C]" />
              <span>خروجی CSV</span>
            </button>
            {notFoundLogs.length > 0 && (
              <button
                type="button"
                onClick={() => {
                  clearAllNotFoundLogs();
                  showToast('لیست خطاهای ۴۰۴ پاکسازی شد.', 'info');
                }}
                className="min-h-[36px] px-3 rounded-[8px] border border-[#FCA5A5] bg-[#FEF2F2] text-[#B91C1C] text-xs font-bold inline-flex items-center gap-1"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>پاکسازی همه</span>
              </button>
            )}
          </div>
        }
      >
        <div className="space-y-4">
          <div className="relative max-w-md">
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="جستجوی مسیر 404 یا منبع ارجاع..."
              className="w-full h-9 rounded-[8px] border border-[#E5DDE1] bg-[#FCFAF8] pr-8 pl-3 text-xs"
            />
            <Search className="w-3.5 h-3.5 text-[#6D666A] absolute right-2.5 top-1/2 -translate-y-1/2" />
          </div>

          {filtered.length === 0 ? (
            <EmptyState
              title="هیچ خطای ۴۰۴ ثبت نشده است"
              description="تمام لینک‌های بازدیدشده در ویترین سالم بوده‌اند یا ریدایرکت شده‌اند."
            />
          ) : (
            <div className="space-y-2.5">
              {filtered.map((item) => {
                const targetVal = redirectTargets[item.path] ?? '/shop';
                return (
                  <div
                    key={item.path}
                    className="p-3.5 rounded-[12px] border border-[#EAE2E6] bg-[#FCFAF8] space-y-2.5"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-2 min-w-0">
                        <AlertTriangle className="w-4 h-4 text-[#D97706] flex-shrink-0" />
                        <strong dir="ltr" className="text-xs font-black text-[#171517] truncate">
                          {item.path}
                        </strong>
                        <StatusBadge
                          tone={item.hits >= 5 ? 'danger' : 'warning'}
                          label={`${toFa(item.hits)} برخورد`}
                        />
                      </div>
                      <div className="text-[11px] text-[#6D666A] flex flex-wrap gap-3">
                        <span>اولین ثبت: {item.firstHitAt}</span>
                        <span>آخرین: {item.lastHitAt}</span>
                        {item.lastReferrer && (
                          <span dir="ltr">ref: {item.lastReferrer}</span>
                        )}
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-[#EAE2E6]/70">
                      <span className="text-[11px] font-bold text-[#595452]">
                        هدایت ۳۰۱ به:
                      </span>
                      <ArrowRight className="w-3.5 h-3.5 text-[#9E1E5D]" />
                      <input
                        type="text"
                        dir="ltr"
                        aria-label={`مسیر جایگزین برای ${item.path}`}
                        value={targetVal}
                        onChange={(e) =>
                          setRedirectTargets((prev) => ({
                            ...prev,
                            [item.path]: e.target.value,
                          }))
                        }
                        placeholder="/shop"
                        className="flex-1 min-w-[160px] h-9 rounded-[8px] border border-[#E5DDE1] bg-white px-2.5 text-left"
                      />
                      <button
                        type="button"
                        onClick={() => handleCreateRedirect(item.path)}
                        className="min-h-[36px] px-3.5 rounded-[8px] bg-[#9E1E5D] hover:bg-[#83194F] text-white font-bold inline-flex items-center gap-1"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        <span>+ ریدایرکت ۳۰۱</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => clearNotFoundPath(item.path)}
                        aria-label={`نادیده گرفتن ${item.path}`}
                        className="w-9 h-9 rounded-[8px] border border-[#E5DDE1] bg-white text-[#595452] hover:text-[#B91C1C] flex items-center justify-center"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </AdminPanel>
    </div>
  );
};
