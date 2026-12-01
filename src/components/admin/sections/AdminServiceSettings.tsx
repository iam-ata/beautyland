import React, { useEffect, useState } from 'react';
import { ApiError, apiRequest } from '@/services/apiClient';
import { useStorefrontStore } from '@/stores/useStorefrontStore';
import { useToastStore } from '@/stores/useToastStore';
import { AdminPanel, ErrorNotice, FieldLabel, ToggleSwitch } from '../AdminPrimitives';

type SettingsRow = Record<string, unknown>;
type SettingsView = 'gateways' | 'shipping' | 'sms' | 'rules';
type Field = { key: string; label: string; type?: 'number' | 'boolean' | 'textarea' };

const panels: Record<SettingsView, { path: string; title: string; fields: Field[] }> = {
  gateways: {
    path: 'gateways', title: 'درگاه‌های پرداخت', fields: [
      { key: 'title', label: 'نام نمایشی' },
      { key: 'description', label: 'توضیحات' },
      { key: 'merchant_id', label: 'شناسه پذیرنده' },
      { key: 'terminal_id', label: 'شناسه پایانه' },
      { key: 'fee_pct', label: 'کارمزد (درصد)', type: 'number' },
      { key: 'min_order_amount', label: 'حداقل مبلغ (تومان)', type: 'number' },
      { key: 'max_order_amount', label: 'حداکثر مبلغ (تومان)', type: 'number' },
      { key: 'enabled', label: 'فعال', type: 'boolean' },
      { key: 'is_default', label: 'درگاه پیش‌فرض', type: 'boolean' },
    ],
  },
  shipping: {
    path: 'carriers', title: 'روش‌های ارسال', fields: [
      { key: 'name', label: 'نام روش ارسال' },
      { key: 'description', label: 'توضیحات' },
      { key: 'estimated_days', label: 'زمان تحویل' },
      { key: 'cost', label: 'هزینه ارسال (تومان)', type: 'number' },
      { key: 'allowed_cities', label: 'شهرهای مجاز (با ویرگول جدا کنید)' },
      { key: 'eligible_for_free_shipping', label: 'مشمول ارسال رایگان', type: 'boolean' },
      { key: 'enabled', label: 'فعال', type: 'boolean' },
    ],
  },
  sms: {
    path: 'sms-templates', title: 'قالب‌های پیامک', fields: [
      { key: 'template', label: 'متن پیامک', type: 'textarea' },
      { key: 'enabled', label: 'فعال', type: 'boolean' },
    ],
  },
  rules: {
    path: 'rules', title: 'قوانین فروشگاه', fields: [
      { key: 'vatPct', label: 'مالیات (درصد)', type: 'number' },
      { key: 'freeShippingThreshold', label: 'حد خرید برای ارسال رایگان (تومان)', type: 'number' },
      { key: 'minOrderAmount', label: 'حداقل مبلغ سفارش (تومان)', type: 'number' },
      { key: 'maxOrderQtyPerItem', label: 'سقف تعداد هر کالا', type: 'number' },
      { key: 'codMaxAmount', label: 'سقف پرداخت در محل (تومان)', type: 'number' },
      { key: 'returnWindowDays', label: 'مهلت مرجوعی (روز)', type: 'number' },
      { key: 'taxInvoicePrefix', label: 'پیشوند فاکتور' },
      { key: 'maintenanceMode', label: 'توقف موقت ویترین', type: 'boolean' },
    ],
  },
};

const inputClass = 'w-full rounded-lg border border-[#E5DDE1] bg-[#FCFAF8] px-3 py-2 text-sm';

export const AdminServiceSettings: React.FC<{ view: SettingsView }> = ({ view }) => {
  const { path, title, fields } = panels[view];
  const { showToast } = useToastStore();
  const [rows, setRows] = useState<SettingsRow[]>([]);
  const [edits, setEdits] = useState<Record<string, SettingsRow>>({});
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState<string>();
  const [error, setError] = useState('');

  useEffect(() => {
    const request = new AbortController();
    setLoading(true);
    apiRequest<SettingsRow | SettingsRow[]>(`/admin/${path}`, { signal: request.signal })
      .then(result => setRows(Array.isArray(result) ? result : [result]))
      .catch(cause => {
        if (!request.signal.aborted) setError(cause instanceof ApiError ? cause.detail : 'بارگذاری تنظیمات انجام نشد.');
      })
      .finally(() => { if (!request.signal.aborted) setLoading(false); });
    return () => request.abort();
  }, [path]);

  const save = async (id: string, patch: SettingsRow) => {
    setSaving(id);
    setError('');
    try {
      const endpoint = `/admin/${path}${view === 'rules' ? '' : `/${encodeURIComponent(id)}`}`;
      const saved = await apiRequest<SettingsRow>(endpoint, { method: 'PUT', body: patch });
      setRows(previous => previous.map(row => String(row.id ?? 'rules') === id ? saved : (
        patch.is_default === true ? { ...row, is_default: false } : row
      )));
      setEdits(previous => { const next = { ...previous }; delete next[id]; return next; });
      void useStorefrontStore.getState().hydrateFromApi();
      showToast('تغییرات در سرور ذخیره شد.', 'success');
    } catch (cause) {
      setError(cause instanceof ApiError ? cause.detail : 'ذخیره تنظیمات انجام نشد.');
    } finally {
      setSaving(undefined);
    }
  };

  return (
    <AdminPanel title={title} subtitle={view === 'gateways' ? 'فعال‌سازی پرداخت زنده پس از تایید اتصال به ارائه‌دهنده انجام می‌شود.' : undefined}>
      <ErrorNotice message={error} onDismiss={() => setError('')} />
      {loading && <p role="status" className="py-4 text-sm">در حال بارگذاری…</p>}
      {!loading && rows.length === 0 && !error && <p className="py-4 text-sm">موردی برای نمایش وجود ندارد.</p>}
      <div className="space-y-4">
        {rows.map(row => {
          const id = String(row.id ?? 'rules');
          const patch = edits[id] || {};
          const values = { ...row, ...patch };
          const heading = row.title ?? row.name ?? row.label ?? row.event;
          const edit = (key: string, value: unknown) => setEdits(previous => ({ ...previous, [id]: { ...previous[id], [key]: value } }));

          return (
            <form key={id} onSubmit={event => { event.preventDefault(); void save(id, patch); }} className="min-w-0 space-y-4 rounded-xl border border-[#E5DDE1] p-4">
              {heading != null && <h3 className="break-words text-sm font-bold">{String(heading)}</h3>}
              {view === 'gateways' && <p className="text-xs text-[#595452]">وضعیت فعلی: {row.mode === 'sandbox' ? 'آزمایشی' : 'عملیاتی'}</p>}
              <div className="grid gap-4 sm:grid-cols-2">
                {fields.map(field => {
                  const controlId = `${view}-${id}-${field.key}`;
                  const value = values[field.key];
                  const text = Array.isArray(value) ? value.join('، ') : String(value ?? '');
                  if (field.type === 'boolean') {
                    return <ToggleSwitch key={controlId} id={controlId} label={field.label} checked={Boolean(value)} onChange={next => edit(field.key, next)} />;
                  }
                  return (
                    <FieldLabel key={controlId} htmlFor={controlId} label={field.label}>
                      {field.type === 'textarea' ? (
                        <textarea id={controlId} className={inputClass} value={text} rows={4} maxLength={500} onChange={event => edit(field.key, event.target.value)} />
                      ) : (
                        <input id={controlId} className={inputClass} type={field.type || 'text'} value={text} min={field.type === 'number' ? 0 : undefined} step={field.type === 'number' ? 'any' : undefined} onChange={event => {
                          const raw = event.target.value;
                          const next = field.type === 'number' ? (raw === '' ? '' : Number(raw)) : field.key === 'allowed_cities' ? raw.split(/[،,]/).map(city => city.trimStart()) : raw;
                          edit(field.key, next);
                        }} />
                      )}
                    </FieldLabel>
                  );
                })}
              </div>
              <button type="submit" disabled={saving !== undefined || !Object.keys(patch).length} className="min-h-10 rounded-lg bg-[#9E1E5D] px-4 text-sm font-bold text-white disabled:opacity-50">
                {saving === id ? 'در حال ذخیره…' : 'ذخیره تغییرات'}
              </button>
            </form>
          );
        })}
      </div>
    </AdminPanel>
  );
};
