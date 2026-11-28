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

test('parseTehranIso resolves naive datetime strings in Asia/Tehran (+03:30) deterministically', async () => {
  const { parseTehranIso, toTehranInputString, fromTehranInputString } =
    await vite.ssrLoadModule('/src/services/scheduler.ts');

  const ms = parseTehranIso('2026-11-28T10:00');
  assert.equal(ms, Date.parse('2026-11-28T10:00:00+03:30'));

  const normalizedInput = toTehranInputString('2026-11-28T06:30:00Z');
  assert.equal(normalizedInput, '2026-11-28T10:00');

  assert.equal(fromTehranInputString('2026-11-28T10:00'), '2026-11-28T10:00:00+03:30');
  assert.equal(fromTehranInputString(''), undefined);
});

test('isEntityPublished and getPublishBadgeState handle draft, scheduled, published, and expired windows', async () => {
  const { isEntityPublished, getPublishBadgeState, isCouponActiveAt } =
    await vite.ssrLoadModule('/src/services/scheduler.ts');

  const now = Date.parse('2026-11-27T12:00:00+03:30');

  // Legacy entity without publishStatus defaults to published
  assert.equal(isEntityPublished({}, now), true);

  // Draft always hidden
  assert.equal(isEntityPublished({ publishStatus: 'draft' }, now), false);
  assert.equal(getPublishBadgeState({ publishStatus: 'draft' }, now).state, 'draft');

  // Scheduled in future -> hidden
  const futureItem = {
    publishStatus: 'scheduled',
    publishAt: '2026-11-28T09:00',
  };
  assert.equal(isEntityPublished(futureItem, now), false);
  assert.equal(getPublishBadgeState(futureItem, now).state, 'scheduled');

  // Scheduled in past, before unpublishAt -> visible
  const activeScheduled = {
    publishStatus: 'scheduled',
    publishAt: '2026-11-27T09:00',
    unpublishAt: '2026-11-29T09:00',
  };
  assert.equal(isEntityPublished(activeScheduled, now), true);
  assert.equal(getPublishBadgeState(activeScheduled, now).state, 'published');

  // Expired -> hidden
  const expired = {
    publishStatus: 'published',
    unpublishAt: '2026-11-27T11:30',
  };
  assert.equal(isEntityPublished(expired, now), false);
  assert.equal(getPublishBadgeState(expired, now).state, 'expired');

  // Coupon expiry check (ISO + Shamsi)
  assert.equal(isCouponActiveAt({ active: true, expiresAt: '2026-11-26' }, now), false);
  assert.equal(isCouponActiveAt({ active: true, expiresAt: '2026-12-10' }, now), true);
  assert.equal(isCouponActiveAt({ active: true, expiresAt: '۱۴۰۵/۱۲/۲۹' }, now), true);
  assert.equal(isCouponActiveAt({ active: true, expiresAt: '۱۴۰۴/۰۱/۰۱' }, now), false);
});
