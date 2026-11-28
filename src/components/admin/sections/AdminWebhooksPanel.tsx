import React, { useMemo, useState } from 'react';
import {
  Activity,
  Download,
  Play,
  Plus,
  RefreshCw,
  Trash2,
} from 'lucide-react';
import { useStorefrontStore } from '@/stores/useStorefrontStore';
import { useOpsActivityStore } from '@/stores/useOpsActivityStore';
import { useToastStore } from '@/stores/useToastStore';
import {
  WebhookEndpoint,
  WebhookEventType,
  WebhookPayloadFormat,
} from '@/types';
import {
  WEBHOOK_EVENT_LABELS,
  WEBHOOK_SAMPLE_PAYLOADS,
  buildWebhookPayload,
  dispatchWebhookToEndpoint,
} from '@/services/webhooks';
import { serializeCsvRows } from '@/services/csvCodec';
import { toFa } from '@/utils/formatters';
import {
  AdminPanel,
  EmptyState,
  FieldLabel,
  StatusBadge,
} from '../AdminPrimitives';

const ALL_EVENTS = Object.keys(WEBHOOK_EVENT_LABELS) as WebhookEventType[];

export const AdminWebhooksPanel: React.FC = () => {
  const { webhooks, upsertWebhook, deleteWebhook } = useStorefrontStore();
  const { webhookLogs, appendWebhookLog, clearWebhookLogs } = useOpsActivityStore();
  const { showToast } = useToastStore();

  const [selectedId, setSelectedId] = useState<string>(webhooks[0]?.id || '');
  const [previewEvent, setPreviewEvent] = useState<WebhookEventType>('order.created');
  const [newHeaderKey, setNewHeaderKey] = useState('');
  const [newHeaderVal, setNewHeaderVal] = useState('');
  const [pinging, setPinging] = useState(false);

  const activeHook = webhooks.find((w) => w.id === selectedId) || webhooks[0];

  const previewJson = useMemo(() => {
    if (!activeHook) return '';
    return JSON.stringify(
      buildWebhookPayload(
        activeHook,
        previewEvent,
        WEBHOOK_SAMPLE_PAYLOADS[previewEvent] || {}
      ),
      null,
      2
    );
  }, [activeHook, previewEvent]);

  const handleCreateHook = () => {
    const created: WebhookEndpoint = {
      id: `wh-${Date.now()}`,
      name: `وب‌هوک جدید ${toFa(webhooks.length + 1)}`,
      url: 'https://hooks.example.com/beautyland',
      active: true,
      events: ['order.created', 'order.status_changed', 'form.submitted'],
      format: 'standard_json',
      includedSections: {
        customer: true,
        items: true,
        totals: true,
        meta: true,
        utm: false,
      },
      customHeaders: [],
      secretToken: '',
      retryCount: 1,
      createdAt: 'امروز',
    };
    upsertWebhook(created);
    setSelectedId(created.id);
    showToast('وب‌هوک جدید ایجاد شد.', 'success');
  };

  const handleTestPing = async () => {
    if (!activeHook || !activeHook.url.trim()) {
      showToast('ابتدا نشانی مقصد وب‌هوک را وارد کنید.', 'warning');
      return;
    }
    setPinging(true);
    const log = await dispatchWebhookToEndpoint(
      activeHook,
      'test.ping',
      WEBHOOK_SAMPLE_PAYLOADS['test.ping']
    );
    appendWebhookLog(log);
    setPinging(false);
    showToast(
      log.status === 'delivered'
        ? 'پینگ آزمایشی با موفقیت به سرور مقصد تحویل داده شد.'
        : log.status === 'simulated_cors'
        ? 'پیام آماده ارسال در لاگ ثبت شد (CORS مرورگر دسترسی به مقصد را مسدود کرد).'
        : 'ارسال پینگ با خطای سرور مقصد مواجه شد.',
      log.status === 'delivered' ? 'success' : 'info'
    );
  };

  const handleRetryLog = async (log: (typeof webhookLogs)[number]) => {
    const hook = webhooks.find((w) => w.id === log.webhookId);
    if (!hook) {
      showToast('وب‌هوک مبدا این لاگ دیگر موجود نیست.', 'warning');
      return;
    }
    const retried = await dispatchWebhookToEndpoint(
      hook,
      log.event,
      WEBHOOK_SAMPLE_PAYLOADS[log.event] || {}
    );
    appendWebhookLog(retried);
    showToast('تلاش مجدد ارسال وب‌هوک در لاگ ثبت شد.', 'info');
  };

  const exportLogs = (fmt: 'csv' | 'json') => {
    const content =
      fmt === 'json'
        ? JSON.stringify(webhookLogs, null, 2)
        : serializeCsvRows(
            ['id', 'webhookName', 'event', 'targetUrl', 'status', 'httpStatus', 'durationMs', 'createdAt', 'responseSnippet'],
            webhookLogs.map((l) => [
              l.id,
              l.webhookName,
              l.event,
              l.targetUrl,
              l.status,
              l.httpStatus ?? '',
              l.durationMs,
              l.createdAt,
              l.responseSnippet,
            ])
          );
    const blob = new Blob([content], {
      type: fmt === 'json' ? 'application/json;charset=utf-8' : 'text/csv;charset=utf-8',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `beautyland-webhook-logs.${fmt}`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        <AdminPanel
          className="lg:col-span-4"
          title="نقاط اتصال وب‌هوک"
          subtitle="اتصال آنی سفارش‌ها، فرم‌ها و موجودی به CRM، نوتیفیکیشن یا n8n"
          actions={
            <button
              type="button"
              onClick={handleCreateHook}
              className="min-h-[36px] px-3 rounded-[8px] bg-[#9E1E5D] hover:bg-[#83194F] text-white text-xs font-bold inline-flex items-center gap-1"
            >
              <Plus className="w-3.5 h-3.5" aria-hidden="true" />
              <span>وب‌هوک جدید</span>
            </button>
          }
        >
          {webhooks.length === 0 ? (
            <EmptyState
              title="وب‌هوکی ثبت نشده است"
              description="برای ارسال رویدادهای فروشگاه به سرویس‌های بیرونی یک وب‌هوک بسازید."
            />
          ) : (
            <div className="space-y-2.5 text-xs">
              {webhooks.map((wh) => {
                const selected = activeHook?.id === wh.id;
                return (
                  <div
                    key={wh.id}
                    className={`p-3 rounded-[12px] border ${
                      selected
                        ? 'bg-[#FFF0F7] border-[#9E1E5D]'
                        : 'bg-[#FCFAF8] border-[#EAE2E6]'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => setSelectedId(wh.id)}
                      className="w-full text-right space-y-1.5"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <strong className="font-extrabold text-[#171517]">{wh.name}</strong>
                        <StatusBadge
                          tone={wh.active ? 'success' : 'neutral'}
                          label={wh.active ? 'فعال' : 'متوقف'}
                        />
                      </div>
                      <p dir="ltr" className="text-[11px] text-[#6D666A] text-left truncate">
                        {wh.url}
                      </p>
                      <p className="text-[10px] text-[#9E1E5D] font-bold">
                        {toFa(wh.events.length)} رویداد فعال · ساختار {wh.format}
                      </p>
                    </button>
                  </div>
                );
              })}
            </div>
          )}
        </AdminPanel>

        <AdminPanel
          className="lg:col-span-8"
          title={activeHook ? `تنظیمات وب‌هوک: ${activeHook.name}` : 'ویرایشگر وب‌هوک'}
          subtitle="انتخاب رویدادها، بخش‌های خروجی JSON، امضای امنیتی SHA-256 و تست آنی ارسال"
          actions={
            activeHook && (
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={pinging}
                  onClick={handleTestPing}
                  className="min-h-[36px] px-3.5 rounded-[8px] bg-[#08794C] hover:bg-[#06603C] disabled:opacity-50 text-white text-xs font-bold inline-flex items-center gap-1.5"
                >
                  <Play className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>{pinging ? 'در حال ارسال...' : 'ارسال تست (Test Ping)'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    deleteWebhook(activeHook.id);
                    showToast('وب‌هوک حذف شد.', 'info');
                  }}
                  className="min-h-[36px] px-3 rounded-[8px] bg-[#FEE2E2] text-[#B91C1C] text-xs font-bold"
                >
                  <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                </button>
              </div>
            )
          }
        >
          {!activeHook ? (
            <EmptyState
              title="وب‌هوکی انتخاب نشده"
              description="از ستون راست وب‌هوک بسازید یا یکی را انتخاب کنید."
            />
          ) : (
            <div className="space-y-4 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 p-4 rounded-[12px] border border-[#EAE2E6] bg-[#FCFAF8]">
                <div className="sm:col-span-4">
                  <FieldLabel htmlFor="wh-name" label="نام وب‌هوک">
                    <input
                      id="wh-name"
                      type="text"
                      value={activeHook.name}
                      onChange={(e) =>
                        upsertWebhook({ ...activeHook, name: e.target.value })
                      }
                      className="w-full h-9 rounded-[8px] border border-[#E5DDE1] bg-white px-3 font-bold"
                    />
                  </FieldLabel>
                </div>
                <div className="sm:col-span-5">
                  <FieldLabel htmlFor="wh-url" label="نشانی Webhook URL">
                    <input
                      id="wh-url"
                      type="url"
                      dir="ltr"
                      value={activeHook.url}
                      onChange={(e) =>
                        upsertWebhook({ ...activeHook, url: e.target.value })
                      }
                      className="w-full h-9 rounded-[8px] border border-[#E5DDE1] bg-white px-3 text-left"
                    />
                  </FieldLabel>
                </div>
                <div className="sm:col-span-3">
                  <FieldLabel htmlFor="wh-stat" label="وضعیت">
                    <select
                      id="wh-stat"
                      value={activeHook.active ? '1' : '0'}
                      onChange={(e) =>
                        upsertWebhook({ ...activeHook, active: e.target.value === '1' })
                      }
                      className="w-full h-9 rounded-[8px] border border-[#E5DDE1] bg-white px-2.5 font-bold"
                    >
                      <option value="1">فعال</option>
                      <option value="0">متوقف</option>
                    </select>
                  </FieldLabel>
                </div>

                <div className="sm:col-span-4">
                  <FieldLabel htmlFor="wh-fmt" label="فرمت خروجی Payload">
                    <select
                      id="wh-fmt"
                      value={activeHook.format}
                      onChange={(e) =>
                        upsertWebhook({
                          ...activeHook,
                          format: e.target.value as WebhookPayloadFormat,
                        })
                      }
                      className="w-full h-9 rounded-[8px] border border-[#E5DDE1] bg-white px-2.5 font-bold"
                    >
                      <option value="standard_json">JSON استاندارد تو در تو</option>
                      <option value="flat_json">JSON مسطح (Flat Key.Sub)</option>
                      <option value="custom_fields">فیلدهای اختصاصی CRM</option>
                    </select>
                  </FieldLabel>
                </div>
                <div className="sm:col-span-5">
                  <FieldLabel htmlFor="wh-sec" label="کلید امضای امنیتی (SHA-256)">
                    <input
                      id="wh-sec"
                      type="text"
                      dir="ltr"
                      value={activeHook.secretToken || ''}
                      onChange={(e) =>
                        upsertWebhook({ ...activeHook, secretToken: e.target.value })
                      }
                      placeholder="اختیاری — برای X-BeautyLand-Signature"
                      className="w-full h-9 rounded-[8px] border border-[#E5DDE1] bg-white px-3 text-left"
                    />
                  </FieldLabel>
                </div>
                <div className="sm:col-span-3">
                  <FieldLabel htmlFor="wh-ret" label="تعداد تلاش مجدد (Retry)">
                    <input
                      id="wh-ret"
                      type="number"
                      min={0}
                      max={3}
                      dir="ltr"
                      value={activeHook.retryCount}
                      onChange={(e) =>
                        upsertWebhook({
                          ...activeHook,
                          retryCount: Math.min(3, Math.max(0, Number(e.target.value) || 0)),
                        })
                      }
                      className="w-full h-9 rounded-[8px] border border-[#E5DDE1] bg-white px-3 text-left"
                    />
                  </FieldLabel>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="p-3.5 rounded-[12px] border border-[#EAE2E6] bg-white space-y-2">
                  <strong className="block text-[#171517]">رویدادهای ماشه (Triggers):</strong>
                  <div className="max-h-48 overflow-y-auto space-y-1.5">
                    {ALL_EVENTS.map((ev) => (
                      <label
                        key={ev}
                        className="flex items-center gap-2 cursor-pointer text-[11px]"
                      >
                        <input
                          type="checkbox"
                          checked={activeHook.events.includes(ev)}
                          onChange={(e) => {
                            const next = e.target.checked
                              ? [...activeHook.events, ev]
                              : activeHook.events.filter((x) => x !== ev);
                            upsertWebhook({ ...activeHook, events: next });
                          }}
                        />
                        <span>{WEBHOOK_EVENT_LABELS[ev]}</span>
                      </label>
                    ))}
                  </div>
                </div>

                <div className="space-y-3">
                  <div className="p-3.5 rounded-[12px] border border-[#EAE2E6] bg-white space-y-2">
                    <strong className="block text-[#171517]">بخش‌های ارسالی در Payload:</strong>
                    <div className="grid grid-cols-2 gap-1.5 text-[11px]">
                      {(
                        [
                          { key: 'customer', label: 'مشخصات مشتری' },
                          { key: 'items', label: 'اقلام سبد/سفارش' },
                          { key: 'totals', label: 'مبالغ و تخفیف' },
                          { key: 'meta', label: 'شناسه و فراداده' },
                          { key: 'utm', label: 'پارامترهای کمپین UTM' },
                        ] as const
                      ).map((sec) => (
                        <label key={sec.key} className="inline-flex items-center gap-1.5 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={activeHook.includedSections[sec.key]}
                            onChange={(e) =>
                              upsertWebhook({
                                ...activeHook,
                                includedSections: {
                                  ...activeHook.includedSections,
                                  [sec.key]: e.target.checked,
                                },
                              })
                            }
                          />
                          <span>{sec.label}</span>
                        </label>
                      ))}
                    </div>
                  </div>

                  <div className="p-3.5 rounded-[12px] border border-[#EAE2E6] bg-white space-y-2 min-w-0">
                    <strong className="block text-[#171517]">هدرهای سفارشی HTTP:</strong>
                    <div className="flex flex-wrap sm:flex-nowrap gap-1.5">
                      <input
                        type="text"
                        dir="ltr"
                        value={newHeaderKey}
                        onChange={(e) => setNewHeaderKey(e.target.value)}
                        placeholder="Header Key"
                        className="flex-1 min-w-0 h-8 rounded border border-[#E5DDE1] px-2 text-left"
                      />
                      <input
                        type="text"
                        dir="ltr"
                        value={newHeaderVal}
                        onChange={(e) => setNewHeaderVal(e.target.value)}
                        placeholder="Value"
                        className="flex-1 min-w-0 h-8 rounded border border-[#E5DDE1] px-2 text-left"
                      />
                      <button
                        type="button"
                        onClick={() => {
                          if (!newHeaderKey.trim()) return;
                          upsertWebhook({
                            ...activeHook,
                            customHeaders: [
                              ...(activeHook.customHeaders || []),
                              { key: newHeaderKey.trim(), value: newHeaderVal.trim() },
                            ],
                          });
                          setNewHeaderKey('');
                          setNewHeaderVal('');
                        }}
                        className="px-2.5 h-8 rounded bg-[#9E1E5D] text-white font-bold flex-shrink-0"
                      >
                        افزودن
                      </button>
                    </div>
                    {(activeHook.customHeaders || []).map((h, i) => (
                      <div
                        key={i}
                        className="flex items-center justify-between text-[11px] bg-[#FCFAF8] px-2.5 py-1 rounded border border-[#EFEAEF]"
                      >
                        <span dir="ltr">
                          {h.key}: {h.value}
                        </span>
                        <button
                          type="button"
                          onClick={() =>
                            upsertWebhook({
                              ...activeHook,
                              customHeaders: activeHook.customHeaders.filter((_, idx) => idx !== i),
                            })
                          }
                          className="text-[#B91C1C] font-bold"
                        >
                          حذف
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              <div className="p-3.5 rounded-[12px] border border-[#EAE2E6] bg-[#FCFAF8] space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <strong className="text-[#171517]">پیش‌نمایش زنده خروجی Payload</strong>
                  <select
                    aria-label="نمونه رویداد پیش‌نمایش"
                    value={previewEvent}
                    onChange={(e) => setPreviewEvent(e.target.value as WebhookEventType)}
                    className="h-8 rounded-[8px] border border-[#E5DDE1] bg-white px-2.5 text-xs font-bold"
                  >
                    {ALL_EVENTS.map((ev) => (
                      <option key={ev} value={ev}>
                        {WEBHOOK_EVENT_LABELS[ev]}
                      </option>
                    ))}
                  </select>
                </div>
                <pre
                  dir="ltr"
                  className="p-3 rounded-[8px] bg-[#171517] text-[#F8FAFC] text-[11px] text-left overflow-x-auto max-h-56"
                >
                  {previewJson}
                </pre>
              </div>
            </div>
          )}
        </AdminPanel>
      </div>

      {/* Delivery Logs Inspector */}
      <AdminPanel
        title={`لاگ ارسال وب‌هوک‌ها (${toFa(webhookLogs.length)} رکورد)`}
        subtitle="ثبت زمان، کد پاسخ HTTP، متن بدنه و قابلیت تلاش مجدد برای هر درخواست"
        actions={
          webhookLogs.length > 0 && (
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => exportLogs('csv')}
                className="min-h-[34px] px-3 rounded-[8px] border border-[#E5DDE1] bg-white text-xs font-bold inline-flex items-center gap-1"
              >
                <Download className="w-3.5 h-3.5 text-[#08794C]" aria-hidden="true" />
                <span>خروجی CSV</span>
              </button>
              <button
                type="button"
                onClick={() => exportLogs('json')}
                className="min-h-[34px] px-3 rounded-[8px] border border-[#E5DDE1] bg-white text-xs font-bold"
              >
                JSON
              </button>
              <button
                type="button"
                onClick={clearWebhookLogs}
                className="min-h-[34px] px-3 rounded-[8px] bg-[#FEE2E2] text-[#B91C1C] text-xs font-bold"
              >
                پاک کردن لاگ‌ها
              </button>
            </div>
          )
        }
      >
        {webhookLogs.length === 0 ? (
          <EmptyState
            title="هنوز وب‌هوکی ارسال نشده است"
            description="با ثبت سفارش، ارسال فرم یا زدن دکمه تست پینگ، جزئیات ارسال در اینجا ثبت می‌شود."
          />
        ) : (
          <div className="space-y-2.5 text-xs">
            {webhookLogs.map((log) => (
              <div
                key={log.id}
                className="p-3.5 rounded-[12px] border border-[#EAE2E6] bg-[#FCFAF8] space-y-2"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2 flex-wrap">
                    <StatusBadge
                      tone={
                        log.status === 'delivered'
                          ? 'success'
                          : log.status === 'simulated_cors'
                          ? 'warning'
                          : 'danger'
                      }
                      label={
                        log.status === 'delivered'
                          ? `تحویل موفق (${log.httpStatus || 200})`
                          : log.status === 'simulated_cors'
                          ? 'آماده ارسال (محدودیت CORS مرورگر)'
                          : `خطا (${log.httpStatus || 'Network'})`
                      }
                    />
                    <strong className="text-[#171517]">{log.webhookName}</strong>
                    <span className="px-2 py-0.5 rounded bg-white border border-[#EAE2E6] text-[10px] font-bold text-[#9E1E5D]">
                      {log.event}
                    </span>
                  </div>
                  <div className="flex items-center gap-2 text-[11px] text-[#6D666A]">
                    <Activity className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>{toFa(log.durationMs)} میلی‌ثانیه</span>
                    <span>· {log.createdAt}</span>
                    <button
                      type="button"
                      onClick={() => handleRetryLog(log)}
                      className="px-2.5 py-1 rounded bg-white border border-[#E5DDE1] hover:border-[#9E1E5D] text-[#171517] font-bold inline-flex items-center gap-1"
                    >
                      <RefreshCw className="w-3 h-3" aria-hidden="true" />
                      <span>ارسال مجدد</span>
                    </button>
                  </div>
                </div>
                <p className="text-[11px] text-[#595452]">{log.responseSnippet}</p>
              </div>
            ))}
          </div>
        )}
      </AdminPanel>
    </div>
  );
};
