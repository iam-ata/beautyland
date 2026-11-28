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

test('doesPopupMatchContext enforces route scope, minCartTotal, Tehran schedule window, and admin exclusion', async () => {
  const { doesPopupMatchContext } = await vite.ssrLoadModule('/src/services/popupRules.ts');
  const now = Date.parse('2026-11-27T12:00:00+03:30');

  const rule = {
    id: 'pop-cart-vip',
    title: 'تخفیف سبد بالا',
    subtitle: 'ویژه',
    ctaText: 'اعمال کد',
    ctaLink: '/cart',
    enabled: true,
    triggerType: 'delay',
    triggerValue: 2,
    pageScope: 'custom_prefix',
    pathPrefix: '/routine/',
    minCartTotal: 2000000,
    frequency: 'once_session',
    publishAt: '2026-11-27T10:00',
    unpublishAt: '2026-11-28T23:00',
  };

  assert.equal(doesPopupMatchContext(rule, { path: '/admin/pages', cartTotal: 5000000, nowMs: now }), false);
  assert.equal(doesPopupMatchContext(rule, { path: '/shop', cartTotal: 5000000, nowMs: now }), false);
  assert.equal(doesPopupMatchContext(rule, { path: '/routine/skin', cartTotal: 1500000, nowMs: now }), false);
  assert.equal(doesPopupMatchContext(rule, { path: '/routine/skin', cartTotal: 2500000, nowMs: Date.parse('2026-11-27T09:00:00+03:30') }), false);
  assert.equal(doesPopupMatchContext(rule, { path: '/routine/skin', cartTotal: 2500000, nowMs: now }), true);
});

test('doesPopupMatchContext enforces once_session, once_day (24h TTL), and always frequency caps per popup ID', async () => {
  const { doesPopupMatchContext } = await vite.ssrLoadModule('/src/services/popupRules.ts');
  const now = Date.parse('2026-11-27T12:00:00+03:30');

  const sessionRule = {
    id: 'p-sess',
    title: 'A',
    subtitle: 'S',
    ctaText: 'Go',
    ctaLink: '/shop',
    enabled: true,
    triggerType: 'scroll_pct',
    triggerValue: 50,
    pageScope: 'all',
    frequency: 'once_session',
  };
  assert.equal(doesPopupMatchContext(sessionRule, { path: '/', cartTotal: 0, nowMs: now, sessionDismissedIds: ['p-other'] }), true);
  assert.equal(doesPopupMatchContext(sessionRule, { path: '/', cartTotal: 0, nowMs: now, sessionDismissedIds: ['p-sess'] }), false);

  const dayRule = { ...sessionRule, id: 'p-day', frequency: 'once_day' };
  const twelveHoursAgo = now - 12 * 3600 * 1000;
  const twentyFiveHoursAgo = now - 25 * 3600 * 1000;

  assert.equal(doesPopupMatchContext(dayRule, { path: '/', cartTotal: 0, nowMs: now, dayDismissedMap: { 'p-day': twelveHoursAgo } }), false);
  assert.equal(doesPopupMatchContext(dayRule, { path: '/', cartTotal: 0, nowMs: now, dayDismissedMap: { 'p-day': twentyFiveHoursAgo } }), true);
});
