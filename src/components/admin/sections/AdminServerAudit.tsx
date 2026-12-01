import React, { useEffect, useState } from 'react';
import { ApiError, apiRequest } from '@/services/apiClient';
import { toFa } from '@/utils/formatters';
import { AdminPanel, ErrorNotice } from '../AdminPrimitives';

interface AuditEntry {
  id: number;
  actor_name: string;
  actor_role: string;
  action: string;
  target_type: string;
  target_id: string;
  summary: string;
  created_at: string;
}

interface AuditPage {
  data: AuditEntry[];
  current_page: number;
  last_page: number;
  total: number;
}

export const AdminServerAudit: React.FC = () => {
  const [text, setText] = useState('');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [result, setResult] = useState<AuditPage>();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    const request = new AbortController();
    const params = new URLSearchParams({ page: String(page), q: search });
    setLoading(true);
    setError('');
    apiRequest<AuditPage>(`/admin/audit-logs?${params}`, { signal: request.signal })
      .then(setResult)
      .catch(cause => {
        if (!request.signal.aborted) setError(cause instanceof ApiError ? cause.detail : 'گزارش دریافت نشد.');
      })
      .finally(() => { if (!request.signal.aborted) setLoading(false); });
    return () => request.abort();
  }, [page, search]);

  return (
    <AdminPanel title="گزارش فعالیت‌ها" subtitle="رویدادهای ثبت‌شده در سرور">
      <form className="flex flex-wrap gap-2" onSubmit={event => { event.preventDefault(); setSearch(text.trim()); setPage(1); }}>
        <input aria-label="جستجوی رویداد" className="min-w-0 flex-1 rounded-lg border px-3 py-2 text-sm" value={text} maxLength={120} onChange={event => setText(event.target.value)} />
        <button type="submit" className="rounded-lg bg-[#9E1E5D] px-4 py-2 text-sm text-white">جستجو</button>
      </form>
      <ErrorNotice message={error} onDismiss={() => setError('')} />
      {loading && <p role="status" className="py-4 text-sm">در حال دریافت رویدادها…</p>}
      {!loading && !error && result && (
        <div className="mt-4 space-y-3">
          {result.data.length === 0 && <p className="py-4 text-sm">رویدادی یافت نشد.</p>}
          {result.data.map(row => (
            <article key={row.id} className="min-w-0 break-words rounded-lg border bg-[#FCFAF8] p-3 text-sm">
              <p className="font-bold">{row.summary}</p>
              <p className="mt-1 text-xs text-[#595452]">{row.actor_name} · {new Date(row.created_at).toLocaleString('fa-IR', { timeZone: 'Asia/Tehran' })}</p>
              <p className="mt-1 text-xs text-[#595452]" dir="ltr">{row.action} · {row.target_type} #{row.target_id}</p>
            </article>
          ))}
          {result.last_page > 1 && (
            <nav aria-label="صفحات گزارش" className="flex flex-wrap items-center gap-3 text-sm">
              <button type="button" className="p-2 disabled:opacity-40" disabled={page <= 1} onClick={() => setPage(page - 1)}>قبلی</button>
              <span>{toFa(result.current_page)} از {toFa(result.last_page)}</span>
              <button type="button" className="p-2 disabled:opacity-40" disabled={page >= result.last_page} onClick={() => setPage(page + 1)}>بعدی</button>
            </nav>
          )}
        </div>
      )}
    </AdminPanel>
  );
};
