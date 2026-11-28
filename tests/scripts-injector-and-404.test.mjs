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

test('buildInjectedDescriptors blocks all scripts on /admin paths or when disabled', async () => {
  const { buildInjectedDescriptors } = await vite.ssrLoadModule(
    '/src/services/scriptInjector.ts'
  );

  const cfg = {
    scriptsEnabled: true,
    gtmId: 'GTM-ABCD123',
    ga4Id: 'G-XYZ99999',
    chatProvider: 'crisp',
    chatWidgetId: 'crisp-1234',
    verificationMeta: { google: 'google-token-abc' },
    customCss: '.hero { color: red; }',
  };

  assert.deepEqual(buildInjectedDescriptors(cfg, '/admin'), []);
  assert.deepEqual(buildInjectedDescriptors(cfg, '/admin/seo/scripts'), []);
  assert.deepEqual(buildInjectedDescriptors({ ...cfg, scriptsEnabled: false }, '/shop'), []);

  const storefrontNodes = buildInjectedDescriptors(cfg, '/shop');
  assert.ok(storefrontNodes.some((n) => n.id === 'bl-gtm-script'));
  assert.ok(storefrontNodes.some((n) => n.id === 'bl-ga4-loader'));
  assert.ok(storefrontNodes.some((n) => n.id === 'bl-chat-crisp'));
  assert.ok(storefrontNodes.some((n) => n.tag === 'meta' && n.attrs?.name === 'google-site-verification'));
  assert.ok(storefrontNodes.some((n) => n.tag === 'style' && n.id === 'bl-custom-css'));
});

test('useOpsActivityStore recordNotFoundHit aggregates hits cleanly and excludes /admin routes', async () => {
  const { useOpsActivityStore } = await vite.ssrLoadModule(
    '/src/stores/useOpsActivityStore.ts'
  );

  useOpsActivityStore.setState({ notFoundLogs: [] });

  useOpsActivityStore.getState().recordNotFoundHit('/admin/missing-page', '/admin');
  assert.equal(useOpsActivityStore.getState().notFoundLogs.length, 0);

  useOpsActivityStore.getState().recordNotFoundHit('/old-serum?utm=1', '/shop');
  useOpsActivityStore.getState().recordNotFoundHit('/old-serum', '/');

  const logs = useOpsActivityStore.getState().notFoundLogs;
  assert.equal(logs.length, 1);
  assert.equal(logs[0].path, '/old-serum');
  assert.equal(logs[0].hits, 2);
});
