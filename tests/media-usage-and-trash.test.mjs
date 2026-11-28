import test from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'vite';

let vite;
let computeMediaUsageMap;

test.before(async () => {
  vite = await createServer({
    server: { middlewareMode: true, hmr: false },
    appType: 'custom',
    optimizeDeps: { noDiscovery: true },
    logLevel: 'silent',
  });
  const mod = await vite.ssrLoadModule('/src/utils/mediaUsage.ts');
  computeMediaUsageMap = mod.computeMediaUsageMap;
});

test.after(async () => {
  await vite?.close();
});

test('computeMediaUsageMap detects image references across products, categories, brands, posts, cms, and customPages', () => {
  const map = computeMediaUsageMap({
    products: [
      {
        id: 'p1',
        title: 'کرم پودر',
        thumbnail: '/dow-assets/hero.webp',
        images: ['/dow-assets/hero.webp', '/dow-assets/p2.webp'],
      },
    ],
    categories: [{ id: 'c1', title: 'پوست', image: '/dow-assets/cat.png', coverImage: '', iconImg: '' }],
    brands: [{ name: 'MAC', logo: '/dow-assets/mac.png' }],
    blogPosts: [{ id: 'b1', title: 'راهنما', image: '/dow-assets/blog.webp' }],
    cms: {
      logoUrl: '/dow-assets/logo.png',
      heroSlides: [{ id: 's1', image: '/dow-assets/hero.webp' }],
      promoBanners: [],
      footer: { enamadImage: '/dow-assets/enamad.png', samandehiImage: '' },
    },
    customPages: [
      {
        id: 'pg1',
        title: 'درباره',
        blocks: [{ id: 'blk1', type: 'split', imageUrl: '/dow-assets/split.webp' }],
      },
    ],
  });

  assert.ok(map['/dow-assets/hero.webp'].length >= 2);
  assert.equal(map['/dow-assets/logo.png'][0].kind, 'cms');
  assert.equal(map['/dow-assets/mac.png'][0].kind, 'brand');
  assert.equal(map['/dow-assets/split.webp'][0].kind, 'page');
  assert.equal(map['/dow-assets/unused.png'], undefined);
});
