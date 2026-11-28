import test from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'vite';

let vite;
let isExternalHttpUrl;
let resolveLinkProps;

test.before(async () => {
  vite = await createServer({
    server: { middlewareMode: true, hmr: false },
    appType: 'custom',
    optimizeDeps: { noDiscovery: true },
    logLevel: 'silent',
  });
  const mod = await vite.ssrLoadModule('/src/utils/links.ts');
  isExternalHttpUrl = mod.isExternalHttpUrl;
  resolveLinkProps = mod.resolveLinkProps;
});

test.after(async () => {
  await vite?.close();
});

test('isExternalHttpUrl distinguishes internal paths vs http(s)/mailto/tel links', () => {
  assert.equal(isExternalHttpUrl('/shop'), false);
  assert.equal(isExternalHttpUrl('/page/faq?tab=1'), false);
  assert.equal(isExternalHttpUrl('#contact'), false);
  assert.equal(isExternalHttpUrl('https://instagram.com/beautyland'), true);
  assert.equal(isExternalHttpUrl('http://example.com'), true);
  assert.equal(isExternalHttpUrl('tel:+984131112244'), false);
});

test('resolveLinkProps sets target="_blank" and rel="noopener noreferrer" when openInNewTab is true or external http(s)', () => {
  const internal = resolveLinkProps('/shop', false);
  assert.equal(internal.href, '/shop');
  assert.equal(internal.target, undefined);
  assert.equal(internal.isExternal, false);

  const internalNewTab = resolveLinkProps('/shop?sort=newest', true);
  assert.equal(internalNewTab.href, '/shop?sort=newest');
  assert.equal(internalNewTab.target, '_blank');
  assert.equal(internalNewTab.rel, 'noopener noreferrer');

  const extAuto = resolveLinkProps('https://enamad.ir');
  assert.equal(extAuto.target, '_blank');
  assert.equal(extAuto.rel, 'noopener noreferrer');
  assert.equal(extAuto.isExternal, true);

  const empty = resolveLinkProps('');
  assert.equal(empty.href, '#');
});
