import React, { useState } from 'react';
import { ApiError, apiRequest } from '@/services/apiClient';
import { useStorefrontStore } from '@/stores/useStorefrontStore';
import { downloadTextFile, getTodayIso } from '@/utils/formatters';
import { AdminModal, AdminPanel, ErrorNotice } from '../AdminPrimitives';

const restorable = ['cmsSettings', 'seoSettings', 'redirectRules', 'customPages'];

export const AdminServerBackup: React.FC = () => {
  const [snapshot, setSnapshot] = useState<Record<string, unknown>>();
  const [pending, setPending] = useState(false);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');

  const run = async (operation: () => Promise<void>) => {
    setPending(true);
    setError('');
    setMessage('');
    try { await operation(); }
    catch (cause) { setError(cause instanceof ApiError ? cause.detail : 'عملیات انجام نشد.'); }
    finally { setPending(false); }
  };

  return (
    <AdminPanel title="نسخه پشتیبان تنظیمات و محتوا" subtitle="نسخه کامل سفارش‌ها، کاربران، موجودی و گزارش‌های مالی باید از پایگاه داده تهیه شود.">
      <ErrorNotice message={error} onDismiss={() => setError('')} />
      {message && <p role="status" className="py-3 text-sm text-[#08794C]">{message}</p>}
      <div className="flex flex-wrap gap-3">
        <button type="button" disabled={pending} className="min-h-10 rounded-lg bg-[#9E1E5D] px-4 text-sm text-white disabled:opacity-50" onClick={() => void run(async () => {
          const result = await apiRequest<Record<string, unknown>>('/admin/backup/export');
          downloadTextFile(`beautyland-cms-${getTodayIso()}.json`, JSON.stringify(result, null, 2), 'application/json');
          setMessage('فایل تنظیمات و محتوا دریافت شد.');
        })}>دریافت فایل JSON از سرور</button>
        <label className="w-full max-w-sm text-sm">
          <span className="block pb-1">انتخاب فایل برای پیش‌نمایش بازیابی</span>
          <input type="file" accept=".json,application/json" disabled={pending} className="block w-full text-xs" onChange={async event => {
            const file = event.target.files?.[0];
            event.target.value = '';
            if (!file) return;
            try {
              if (file.size > 2 * 1024 * 1024) throw new Error();
              const parsed = JSON.parse(await file.text()) as Record<string, unknown>;
              const payload = Object.fromEntries(restorable.filter(key => parsed[key] && typeof parsed[key] === 'object').map(key => [key, parsed[key]]));
              if (parsed.version !== 'beautyland-laravel-v1' || !Object.keys(payload).length) throw new Error();
              setSnapshot(payload);
              setError('');
            } catch { setError('فایل JSON سازگار با نسخه سرور و حداکثر ۲ مگابایت انتخاب کنید.'); }
          }} />
        </label>
      </div>
      <AdminModal isOpen={Boolean(snapshot)} onClose={() => { if (!pending) setSnapshot(undefined); }} title="تایید بازیابی تنظیمات">
        <p className="text-sm">تنظیمات قابل بازیابی در این فایل</p>
        <p className="py-3 text-xs" dir="ltr">{Object.keys(snapshot || {}).join(', ')}</p>
        <ErrorNotice message={error} onDismiss={() => setError('')} />
        <button type="button" disabled={pending || !snapshot} className="min-h-10 rounded-lg bg-[#9E1E5D] px-4 text-sm text-white disabled:opacity-50" onClick={() => void run(async () => {
          const result = await apiRequest<{ restored_sections: string[] }>('/admin/backup/import', { method: 'POST', body: { snapshot } });
          setSnapshot(undefined);
          setMessage(`${result.restored_sections.length} بخش در سرور بازیابی شد.`);
          void useStorefrontStore.getState().hydrateFromApi();
        })}>تایید بازیابی در سرور</button>
      </AdminModal>
    </AdminPanel>
  );
};
