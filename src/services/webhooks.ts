import {
  WebhookDeliveryLog,
  WebhookEndpoint,
  WebhookEventType,
} from '@/types';
import { getNowShamsiLabel } from '@/utils/formatters';

export const WEBHOOK_EVENT_LABELS: Record<WebhookEventType, string> = {
  'order.created': 'ثبت سفارش جدید',
  'order.status_changed': 'تغییر وضعیت سفارش',
  'product.created': 'ایجاد محصول جدید',
  'product.updated': 'ویرایش قیمت/موجودی محصول',
  'product.low_stock': 'هشدار کاهش موجودی (۵ و کمتر)',
  'stock_alert.requested': 'درخواست جدید «موجود شد خبرم کن»',
  'stock_alert.ready': 'شارژ مجدد کالای منتظر خبرم کن',
  'category.updated': 'ایجاد یا ویرایش دسته‌بندی',
  'post.published': 'انتشار نوشته/مقاله جدید',
  'form.submitted': 'ارسال فرم اختصاصی یا تماس',
  'review.submitted': 'ثبت دیدگاه جدید مشتری',
  'question.submitted': 'ثبت پرسش جدید محصول (Q&A)',
  'user.created': 'ثبت کاربر یا همکار جدید',
  'test.ping': 'پینگ آزمایشی اتصال (Test Ping)',
};

export const WEBHOOK_SAMPLE_PAYLOADS: Record<
  WebhookEventType,
  Record<string, unknown>
> = {
  'order.created': {
    customer: { name: 'هادی قرآنی', mobile: '09334216687', city: 'تبریز' },
    items: [{ productId: 'prod-1', title: 'ماسک لب لانیژ', qty: 1, price: 2640000 }],
    totals: { subtotal: 2640000, shippingCost: 0, discount: 0, total: 2640000 },
    meta: { orderNumber: '130070', gateway: 'sep', shippingMethod: 'pishtaz' },
    utm: { source: 'direct', medium: 'web' },
  },
  'order.status_changed': {
    customer: { name: 'هادی قرآنی', mobile: '09334216687' },
    meta: { orderNumber: '113313', status: 'shipped', trackingCode: '698451234001' },
  },
  'product.created': {
    meta: { productId: 'prod-new', slug: 'new-serum', title: 'سرم نیاسینامید' },
    totals: { salePrice: 950000, stockCount: 25 },
  },
  'product.updated': {
    meta: { productId: 'prod-1', slug: 'serum-1', title: 'ماسک لب لانیژ' },
    totals: { salePrice: 2640000, stockCount: 45 },
  },
  'product.low_stock': {
    meta: { productId: 'prod-5', title: 'ضدآفتاب لاروش پوزای', stockCount: 3 },
  },
  'stock_alert.requested': {
    customer: { contact: '09123456789', channel: 'sms' },
    meta: { productId: 'prod-3', productTitle: 'سرم آرگان اورل' },
  },
  'stock_alert.ready': {
    customer: { contact: '09123456789', channel: 'sms' },
    meta: { productId: 'prod-3', productTitle: 'سرم آرگان اورل', status: 'ready' },
  },
  'category.updated': {
    meta: { categoryId: 'cat-skin', slug: 'skincare', title: 'مراقبت پوست' },
  },
  'post.published': {
    meta: { postId: 'post-1', slug: 'skin-routine', title: 'اصول روتین صبح و شب' },
  },
  'form.submitted': {
    customer: { name: 'سارا احمدی', mobile: '09121112233' },
    meta: { formSlug: 'consultation', submissionId: 'fsub-101' },
  },
  'review.submitted': {
    customer: { author: 'مریم رضایی' },
    meta: { productId: 'prod-1', rating: 5 },
  },
  'question.submitted': {
    customer: { author: 'نیلوفر شریفی' },
    meta: { productId: 'prod-1', question: 'آیا برای پوست حساس مناسب است؟' },
  },
  'user.created': {
    customer: { name: 'کاربر جدید', mobile: '09120009988' },
    meta: { kind: 'customer', userId: 'usr-99' },
  },
  'test.ping': {
    meta: { ping: true, message: 'Beauty Land Webhook Test Ping' },
    totals: { total: 0 },
  },
};

export const filterPayloadSections = (
  included: WebhookEndpoint['includedSections'],
  rawData: Record<string, unknown>
): Record<string, unknown> => {
  const knownSections = ['customer', 'items', 'totals', 'meta', 'utm'] as const;
  const out: Record<string, unknown> = {};

  knownSections.forEach((sec) => {
    if (included[sec] && rawData[sec] !== undefined) {
      out[sec] = rawData[sec];
    }
  });

  Object.keys(rawData).forEach((k) => {
    if (!(knownSections as readonly string[]).includes(k)) {
      out[k] = rawData[k];
    }
  });

  return out;
};

const flattenObject = (
  obj: unknown,
  prefix = '',
  out: Record<string, unknown> = {}
): Record<string, unknown> => {
  if (obj === null || obj === undefined) return out;
  if (Array.isArray(obj)) {
    out[prefix] = JSON.stringify(obj);
    return out;
  }
  if (typeof obj === 'object') {
    Object.entries(obj as Record<string, unknown>).forEach(([k, v]) => {
      const nextKey = prefix ? `${prefix}.${k}` : k;
      if (v !== null && typeof v === 'object' && !Array.isArray(v)) {
        flattenObject(v, nextKey, out);
      } else if (Array.isArray(v)) {
        out[nextKey] = JSON.stringify(v);
      } else {
        out[nextKey] = v;
      }
    });
    return out;
  }
  if (prefix) out[prefix] = obj;
  return out;
};

export const buildWebhookPayload = (
  endpoint: WebhookEndpoint,
  event: WebhookEventType,
  rawData: Record<string, unknown>
): Record<string, unknown> => {
  const timestamp = new Date().toISOString();
  const filtered = filterPayloadSections(endpoint.includedSections, rawData);

  if (endpoint.format === 'flat_json') {
    return {
      event,
      timestamp,
      ...flattenObject(filtered),
    };
  }

  if (endpoint.format === 'custom_fields') {
    const cust = (filtered.customer || {}) as Record<string, unknown>;
    const totals = (filtered.totals || {}) as Record<string, unknown>;
    const meta = (filtered.meta || {}) as Record<string, unknown>;
    const items = filtered.items;
    return {
      eventType: event,
      emittedAt: timestamp,
      customer_name: String(cust.name || cust.fullName || cust.author || ''),
      customer_mobile: String(cust.mobile || cust.phone || cust.contact || ''),
      order_number: String(meta.orderNumber || ''),
      order_total: Number(totals.total ?? totals.salePrice ?? 0),
      item_count: Array.isArray(items) ? items.length : 0,
      payload: filtered,
    };
  }

  return {
    event,
    timestamp,
    store: 'Beauty Land',
    data: filtered,
  };
};

export const computeSignatureHex = async (
  secret: string,
  bodyJson: string
): Promise<string> => {
  if (!secret) return '';
  try {
    const subtle = globalThis.crypto?.subtle;
    if (
      subtle &&
      typeof subtle.importKey === 'function' &&
      typeof subtle.sign === 'function'
    ) {
      const enc = new TextEncoder();
      const key = await subtle.importKey(
        'raw',
        enc.encode(secret),
        { name: 'HMAC', hash: 'SHA-256' },
        false,
        ['sign']
      );
      const sig = await subtle.sign('HMAC', key, enc.encode(bodyJson));
      return Array.from(new Uint8Array(sig))
        .map((b) => b.toString(16).padStart(2, '0'))
        .join('');
    }
  } catch {
    // Fall through to synchronous deterministic digest below
  }
  const input = `${secret}:${bodyJson}`;
  let h1 = 0x811c9dc5;
  let h2 = 0x01000193;
  for (let i = 0; i < input.length; i += 1) {
    const c = input.charCodeAt(i);
    h1 ^= c;
    h1 = Math.imul(h1, 0x01000193);
    h2 ^= c + i;
    h2 = Math.imul(h2, 0x01000193);
  }
  return `${(h1 >>> 0).toString(16).padStart(8, '0')}${(h2 >>> 0)
    .toString(16)
    .padStart(8, '0')}`;
};

export const dispatchWebhookToEndpoint = async (
  endpoint: WebhookEndpoint,
  event: WebhookEventType,
  rawData: Record<string, unknown>,
  fetchImpl: typeof fetch = fetch
): Promise<WebhookDeliveryLog> => {
  const startedAt = Date.now();
  const payloadObj = buildWebhookPayload(endpoint, event, rawData);
  const bodyJson = JSON.stringify(payloadObj, null, 2);
  const signature = endpoint.secretToken
    ? await computeSignatureHex(endpoint.secretToken, bodyJson)
    : '';

  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    'X-BeautyLand-Event': event,
    'X-BeautyLand-Timestamp': new Date().toISOString(),
  };
  if (signature) {
    headers['X-BeautyLand-Signature'] = signature;
  }
  (endpoint.customHeaders || []).forEach((h) => {
    if (h.key.trim()) headers[h.key.trim()] = h.value;
  });

  const maxAttempts = 1 + Math.min(3, Math.max(0, Number(endpoint.retryCount) || 0));
  let attemptCount = 0;
  let lastStatus: WebhookDeliveryLog['status'] = 'failed';
  let httpStatus: number | undefined;
  let responseSnippet = '';

  for (let i = 0; i < maxAttempts; i += 1) {
    attemptCount = i + 1;
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 5000);
    try {
      const res = await fetchImpl(endpoint.url, {
        method: 'POST',
        headers,
        body: bodyJson,
        signal: controller.signal,
      });
      httpStatus = res.status;
      responseSnippet = await res.text().catch(() => `HTTP ${res.status}`);
      if (res.ok) {
        lastStatus = 'delivered';
        break;
      }
      lastStatus = 'failed';
    } catch (err) {
      const isAbort =
        err instanceof Error &&
        (err.name === 'AbortError' || /\babort(ed)?\b|\btimeout\b/i.test(err.message));
      const msg = err instanceof Error ? err.message : String(err || 'Network error');
      if (!isAbort && /fetch|cors|network|typeerror/i.test(msg)) {
        lastStatus = 'simulated_cors';
        responseSnippet = `محدودیت CORS مرورگر یا عدم دسترسی به مقصد (${msg})`;
      } else {
        lastStatus = 'failed';
        responseSnippet = isAbort ? `اتمام مهلت پاسخ‌دهی سرور (${msg})` : msg;
      }
    } finally {
      clearTimeout(timeout);
    }
  }

  return {
    id: `wlog-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
    webhookId: endpoint.id,
    webhookName: endpoint.name,
    event,
    targetUrl: endpoint.url,
    format: endpoint.format,
    status: lastStatus,
    httpStatus,
    durationMs: Math.max(1, Date.now() - startedAt),
    requestPayloadJson: bodyJson,
    responseSnippet: responseSnippet.slice(0, 300),
    createdAt: getNowShamsiLabel(),
    attemptCount,
  };
};

export const emitStoreWebhookEvent = async (
  event: WebhookEventType,
  rawData: Record<string, unknown>
): Promise<void> => {
  try {
    const [{ useStorefrontStore }, { useOpsActivityStore }] = await Promise.all([
      import('@/stores/useStorefrontStore'),
      import('@/stores/useOpsActivityStore'),
    ]);
    const hooks = useStorefrontStore
      .getState()
      .webhooks.filter((w) => w.active && w.url.trim() && w.events.includes(event));
    if (hooks.length === 0) return;

    const append = useOpsActivityStore.getState().appendWebhookLog;
    await Promise.all(
      hooks.map(async (hook) => {
        const log = await dispatchWebhookToEndpoint(hook, event, rawData);
        append(log);
      })
    );
  } catch {
    // Non-blocking background dispatch
  }
};
