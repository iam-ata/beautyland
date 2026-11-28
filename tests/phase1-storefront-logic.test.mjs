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

test('findOrderByTrackingLookup matches normalized mobile and strips ord- prefix', async () => {
  const { findOrderByTrackingLookup, scopeOrdersForUser } = await vite.ssrLoadModule(
    '/src/utils/storefrontHelpers.ts'
  );

  const orders = [
    { id: 'ord-BL-1042', orderNumber: 'BL-1042', mobile: '09334216687', total: 1000 },
    { id: 'ord-BL-1043', orderNumber: 'BL-1043', mobile: '09121112233', total: 2000 },
  ];

  const found = findOrderByTrackingLookup(orders, 'bl-1042', '۰۹۳۳-۴۲۱-۶۶۸۷');
  assert.equal(found?.id, 'ord-BL-1042');
  assert.equal(findOrderByTrackingLookup(orders, 'BL-1042', '09129998877'), undefined);

  const scoped = scopeOrdersForUser(orders, '۰۹۱۲۱۱۱۲۲۳۳');
  assert.deepEqual(
    scoped.map((o) => o.id),
    ['ord-BL-1043']
  );
  assert.deepEqual(scopeOrdersForUser(orders, ''), []);
});

test('getEffectiveStockCount and capCartQuantity never invent 5 stock when zero', async () => {
  const { getEffectiveStockCount, capCartQuantity } = await vite.ssrLoadModule(
    '/src/utils/storefrontHelpers.ts'
  );

  const prodOut = { id: 'p1', stockCount: 0, inStock: false };
  assert.equal(getEffectiveStockCount(prodOut), 0);

  const shadeZero = { id: 'sh1', name: 'A', hex: '#000', stock: 0 };
  const prodVar = { id: 'p2', stockCount: 10, inStock: true, shades: [shadeZero] };
  assert.equal(getEffectiveStockCount(prodVar, shadeZero, undefined), 0);

  const capped = capCartQuantity(6, 3);
  assert.equal(capped.allowedQty, 3);
  assert.equal(capped.clamped, true);
  assert.equal(capped.outOfStock, false);

  const blocked = capCartQuantity(1, 0);
  assert.equal(blocked.allowedQty, 0);
  assert.equal(blocked.outOfStock, true);
});
