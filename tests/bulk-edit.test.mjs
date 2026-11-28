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

test('applyProductBulkPatch cascades % price updates and variant stock totals accurately', async () => {
  const { applyProductBulkPatch } = await vite.ssrLoadModule('/src/services/bulkEdit.ts');

  const products = [
    {
      id: 'p-var',
      slug: 'serum-var',
      title: 'سرم متغیر',
      categorySlug: 'skincare',
      originalPrice: 1000000,
      salePrice: 1000000,
      discountPercent: 0,
      stockCount: 10,
      inStock: true,
      isVariable: true,
      shades: [
        { id: 's1', code: '1', name: 'A', hex: '#000', undertone: 'طبیعی', stock: 3 },
        { id: 's2', code: '2', name: 'B', hex: '#111', undertone: 'سرد', stock: 7 },
      ],
      volumes: [
        { id: 'v1', size: '30ml', price: 1000000, stock: 4 },
        { id: 'v2', size: '50ml', price: 1500000, stock: 6 },
      ],
    },
    {
      id: 'p-untouched',
      slug: 'other',
      title: 'دیگر',
      categorySlug: 'haircare',
      originalPrice: 500000,
      salePrice: 500000,
      stockCount: 5,
      inStock: true,
      isVariable: false,
    },
  ];

  // +10% price increase + set per-variant stock to 12 each
  const updated = applyProductBulkPatch(products, ['p-var'], {
    priceMode: 'percent',
    priceDelta: 10,
    stockMode: 'set',
    stockValue: 12,
    categorySlug: 'makeup',
  });

  const edited = updated.find((p) => p.id === 'p-var');
  const untouched = updated.find((p) => p.id === 'p-untouched');

  assert.equal(edited.salePrice, 1100000);
  assert.equal(edited.volumes[0].price, 1100000);
  assert.equal(edited.volumes[1].price, 1650000);
  assert.equal(edited.shades[0].stock, 12);
  assert.equal(edited.volumes[0].stock, 12);
  assert.equal(edited.stockCount, 24);
  assert.equal(edited.categorySlug, 'makeup');
  assert.equal(untouched.salePrice, 500000);
});

test('category, post, brand, coupon, and order bulk helpers mutate only selected items cleanly', async () => {
  const {
    applyCategoryBulkPatch,
    applyPostBulkPatch,
    applyBrandBulkPatch,
    applyCouponBulkPatch,
    applyOrderStatusBulk,
  } = await vite.ssrLoadModule('/src/services/bulkEdit.ts');

  const cats = applyCategoryBulkPatch(
    [{ id: 'c1', showInHomeCarousel: true }, { id: 'c2', showInHomeCarousel: true }],
    ['c1'],
    { showInHomeCarousel: false }
  );
  assert.equal(cats[0].showInHomeCarousel, false);
  assert.equal(cats[1].showInHomeCarousel, true);

  const posts = applyPostBulkPatch(
    [{ id: 'b1', category: 'پوست', publishStatus: 'draft' }],
    ['b1'],
    { publishStatus: 'published', category: 'مو' }
  );
  assert.equal(posts[0].publishStatus, 'published');
  assert.equal(posts[0].category, 'مو');

  const brands = applyBrandBulkPatch([{ name: 'A', isLuxury: false }], ['A'], { isLuxury: true });
  assert.equal(brands[0].isLuxury, true);

  const coupons = applyCouponBulkPatch(
    [{ id: 'cp1', active: true, expiresAt: '1405/01/01' }],
    ['cp1'],
    { active: false, expiresAt: '1406/01/01' }
  );
  assert.equal(coupons[0].active, false);
  assert.equal(coupons[0].expiresAt, '1406/01/01');

  const orders = applyOrderStatusBulk(
    [{ id: 'o1', status: 'pending' }, { id: 'o2', status: 'pending' }],
    ['o2'],
    'shipped'
  );
  assert.equal(orders[0].status, 'pending');
  assert.equal(orders[1].status, 'shipped');
});

test('applyProductBulkPatch set_discount_pct scales both salePrice and volumes[].price', async () => {
  const { applyProductBulkPatch } = await vite.ssrLoadModule('/src/services/bulkEdit.ts');

  const initial = [
    {
      id: 'p-vol',
      slug: 'perfume-vol',
      title: 'عطر حجمی',
      categorySlug: 'perfumes',
      originalPrice: 2000000,
      salePrice: 2000000,
      discountPercent: 0,
      stockCount: 5,
      inStock: true,
      isVariable: true,
      volumes: [
        { id: 'v1', size: '50ml', price: 2000000, stock: 3 },
        { id: 'v2', size: '100ml', price: 3000000, stock: 2 },
      ],
    },
  ];

  const after20 = applyProductBulkPatch(initial, ['p-vol'], {
    priceMode: 'set_discount_pct',
    priceDelta: 20,
  });
  assert.equal(after20[0].discountPercent, 20);
  assert.equal(after20[0].salePrice, 1600000);
  assert.equal(after20[0].volumes[0].price, 1600000);
  assert.equal(after20[0].volumes[1].price, 2400000);

  // Subsequent change from 20% -> 50% scales cleanly against un-discounted baseline
  const after50 = applyProductBulkPatch(after20, ['p-vol'], {
    priceMode: 'set_discount_pct',
    priceDelta: 50,
  });
  assert.equal(after50[0].salePrice, 1000000);
  assert.equal(after50[0].volumes[0].price, 1000000);
  assert.equal(after50[0].volumes[1].price, 1500000);
});
