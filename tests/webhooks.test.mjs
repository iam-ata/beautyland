import test from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'vite';

const vite = await createServer({
  server: { middlewareMode: true, hmr: false },
  appType: 'custom',
  optimizeDeps: { noDiscovery: true },
  logLevel: 'silent',
});

test.after(async () => {
  await vite.close();
});

test('buildWebhookPayload honors format presets and includedSections filters cleanly', async () => {
  const { buildWebhookPayload, computeSignatureHex } = await vite.ssrLoadModule(
    '/src/services/webhooks.ts'
  );

  const sampleRaw = {
    customer: { name: 'سارا', mobile: '09121112233' },
    items: [{ productId: 'p1', qty: 2 }],
    totals: { total: 1500000 },
    meta: { source: 'checkout' },
    utm: { source: 'instagram' },
  };

  const standardHook = {
    id: 'wh-1',
    name: 'CRM',
    url: 'https://hooks.example.com/crm',
    active: true,
    events: ['order.created'],
    format: 'standard_json',
    includedSections: { customer: true, items: false, totals: true, meta: false, utm: false },
    customHeaders: [],
    secretToken: 'my-secret-key',
    retryCount: 1,
    createdAt: '۱۴۰۵/۰۸/۰۱',
  };

  const std = buildWebhookPayload(standardHook, 'order.created', sampleRaw);
  assert.equal(std.event, 'order.created');
  assert.ok(std.data.customer);
  assert.equal(std.data.items, undefined);
  assert.ok(std.data.totals);
  assert.equal(std.data.utm, undefined);

  const flatHook = { ...standardHook, format: 'flat_json' };
  const flat = buildWebhookPayload(flatHook, 'order.created', sampleRaw);
  assert.equal(flat['customer.name'], 'سارا');
  assert.equal(flat['totals.total'], 1500000);

  const customHook = { ...standardHook, format: 'custom_fields' };
  const custom = buildWebhookPayload(customHook, 'order.created', sampleRaw);
  assert.equal(custom.eventType, 'order.created');
  assert.equal(custom.order_total, 1500000);

  const sig = await computeSignatureHex('my-secret-key', JSON.stringify(std));
  assert.equal(typeof sig, 'string');
  assert.equal(sig.length, 64);
});

test('dispatchWebhookToEndpoint logs simulated_cors on TypeError and failed on AbortError', async () => {
  const { dispatchWebhookToEndpoint } = await vite.ssrLoadModule('/src/services/webhooks.ts');

  const hook = {
    id: 'wh-cors',
    name: 'CORS Test',
    url: 'https://blocked.invalid/webhook',
    active: true,
    events: ['test.ping'],
    format: 'standard_json',
    includedSections: { customer: true, items: true, totals: true, meta: true, utm: true },
    customHeaders: [{ key: 'X-Custom', value: '1' }],
    retryCount: 0,
    createdAt: 'امروز',
  };

  const failingFetch = async () => {
    throw new TypeError('Failed to fetch (CORS blocked)');
  };

  const log = await dispatchWebhookToEndpoint(
    hook,
    'test.ping',
    { totals: { total: 5000 } },
    failingFetch
  );
  assert.equal(log.status, 'simulated_cors');
  assert.ok(log.requestPayloadJson.includes('test.ping'));
  assert.ok(log.responseSnippet.includes('CORS'));

  const abortFetch = async () => {
    const err = new Error('The operation was aborted.');
    err.name = 'AbortError';
    throw err;
  };
  const abortLog = await dispatchWebhookToEndpoint(
    hook,
    'test.ping',
    { totals: { total: 5000 } },
    abortFetch
  );
  assert.equal(abortLog.status, 'failed');
  assert.ok(abortLog.responseSnippet.includes('مهلت'));
});
