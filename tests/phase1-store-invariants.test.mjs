import test from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'vite';

const makeStorage = () => {
  const map = new Map();
  return {
    getItem: (k) => (map.has(k) ? map.get(k) : null),
    setItem: (k, v) => map.set(k, String(v)),
    removeItem: (k) => map.delete(k),
    clear: () => map.clear(),
  };
};

globalThis.localStorage = makeStorage();
globalThis.sessionStorage = makeStorage();

let vite;
let useStorefrontStore;
let useOpsActivityStore;
let useCompareStore;
let useRecentlyViewedStore;
let mergeCmsWithDefaults;

test.before(async () => {
  vite = await createServer({
    server: { middlewareMode: true, hmr: false },
    appType: 'custom',
    optimizeDeps: { noDiscovery: true },
    logLevel: 'silent',
  });
  const sfMod = await vite.ssrLoadModule('/src/stores/useStorefrontStore.ts');
  useStorefrontStore = sfMod.useStorefrontStore;
  mergeCmsWithDefaults = sfMod.mergeCmsWithDefaults;
  const actMod = await vite.ssrLoadModule('/src/stores/useOpsActivityStore.ts');
  useOpsActivityStore = actMod.useOpsActivityStore;
  const cmpMod = await vite.ssrLoadModule('/src/stores/useCompareStore.ts');
  useCompareStore = cmpMod.useCompareStore;
  const rvMod = await vite.ssrLoadModule('/src/stores/useRecentlyViewedStore.ts');
  useRecentlyViewedStore = rvMod.useRecentlyViewedStore;
});

test.after(async () => {
  await vite?.close();
});

test('mergeCmsWithDefaults hydrates missing siteSettings and openInNewTab defaults safely', () => {
  assert.equal(typeof mergeCmsWithDefaults, 'function');
  const merged = mergeCmsWithDefaults({ siteName: 'تست بیوتی' });
  assert.equal(merged.siteName, 'تست بیوتی');
  assert.equal(merged.siteSettings.currencyLabel, 'تومان');
  assert.equal(merged.siteSettings.enableProductCompare, true);
  assert.equal(merged.announcement.openInNewTab, false);
});

test('checkout decrements volume stock and cancel restores product/shade/volume stock + coupon usedCount once', () => {
  useStorefrontStore.getState().resetToDefaults();
  const state = useStorefrontStore.getState();

  const perfProd = state.products.find((p) => p.volumes && p.volumes.length > 0);
  assert.ok(perfProd, 'Expected a seeded product with volume options');
  const chosenVol = perfProd.volumes[0];
  const initialProdStock = perfProd.stockCount;
  const initialVolStock = chosenVol.stock;

  const coupon = state.coupons[0];
  const initialCouponUses = coupon.usedCount;

  const order = state.createOrderFromCheckout({
    items: [
      {
        id: `${perfProd.id}-none-${chosenVol.id}`,
        product: perfProd,
        quantity: 2,
        selectedVolume: chosenVol,
        unitPrice: chosenVol.price,
      },
    ],
    subtotal: chosenVol.price * 2,
    discount: 0,
    couponCode: coupon.code,
    shippingCost: 0,
    total: chosenVol.price * 2,
    customerInfo: {
      fullName: 'نگین رضایی',
      mobile: '09121112233',
      province: 'تهران',
      city: 'تهران',
      address: 'ونک',
      postalCode: '1111111111',
    },
    shippingMethod: 'pishtaz',
    paymentMethod: 'online',
    gateway: 'sep',
  });

  const afterOrderProd = useStorefrontStore
    .getState()
    .products.find((p) => p.id === perfProd.id);
  const afterOrderVol = afterOrderProd.volumes.find((v) => v.id === chosenVol.id);
  assert.equal(afterOrderProd.stockCount, Math.max(0, initialProdStock - 2));
  assert.equal(afterOrderVol.stock, Math.max(0, initialVolStock - 2));

  // Cancel once -> restores stock and coupon usage
  useStorefrontStore.getState().updateOrderStatus(order.id, 'cancelled');
  const restoredProd = useStorefrontStore
    .getState()
    .products.find((p) => p.id === perfProd.id);
  const restoredVol = restoredProd.volumes.find((v) => v.id === chosenVol.id);
  const restoredCoupon = useStorefrontStore
    .getState()
    .coupons.find((c) => c.id === coupon.id);
  assert.equal(restoredProd.stockCount, initialProdStock);
  assert.equal(restoredVol.stock, initialVolStock);
  assert.equal(restoredCoupon.usedCount, initialCouponUses);

  // Transition cancelled -> returned must NOT double restore!
  useStorefrontStore.getState().updateOrderStatus(order.id, 'returned');
  const secondPassProd = useStorefrontStore
    .getState()
    .products.find((p) => p.id === perfProd.id);
  assert.equal(secondPassProd.stockCount, initialProdStock);
});

test('deleteProduct moves item to Trash and restoreTrashItem brings it back cleanly', () => {
  useStorefrontStore.getState().resetToDefaults();
  useOpsActivityStore.getState().emptyTrash();

  const target = useStorefrontStore.getState().products[0];
  useStorefrontStore.getState().deleteProduct(target.id);

  assert.equal(
    useStorefrontStore.getState().products.some((p) => p.id === target.id),
    false
  );
  const trash = useOpsActivityStore.getState().trashItems;
  assert.equal(trash.length, 1);
  assert.equal(trash[0].originalId, target.id);

  useStorefrontStore.getState().restoreFromTrash(trash[0].id);
  assert.equal(
    useStorefrontStore.getState().products.some((p) => p.id === target.id),
    true
  );
  assert.equal(useOpsActivityStore.getState().trashItems.length, 0);
});

test('duplicateProduct generates unique -copy slug and upsertProduct slug change adds 301 redirect', () => {
  useStorefrontStore.getState().resetToDefaults();
  const orig = useStorefrontStore.getState().products[0];
  const copy = useStorefrontStore.getState().duplicateProduct(orig.id);
  assert.ok(copy);
  assert.notEqual(copy.id, orig.id);
  assert.match(copy.slug, /-copy/);

  const oldSlug = copy.slug;
  const renamedSlug = `${oldSlug}-v2`;
  useStorefrontStore.getState().upsertProduct({ ...copy, slug: renamedSlug });

  const red = useStorefrontStore
    .getState()
    .seo.redirects.find(
      (r) => r.from === `/product/${oldSlug}` && r.to === `/product/${renamedSlug}`
    );
  assert.ok(red && red.active, 'Expected auto 301 redirect on product slug change');
});

test('useCompareStore caps at 4 items and useRecentlyViewedStore maintains unique MRU list', () => {
  useCompareStore.getState().clearCompare();
  ['p1', 'p2', 'p3', 'p4', 'p5'].forEach((id) =>
    useCompareStore.getState().toggleCompare(id)
  );
  assert.equal(useCompareStore.getState().compareIds.length, 4);
  assert.deepEqual(useCompareStore.getState().compareIds, ['p1', 'p2', 'p3', 'p4']);

  useRecentlyViewedStore.getState().clearRecentlyViewed();
  useRecentlyViewedStore.getState().recordViewedProduct('a');
  useRecentlyViewedStore.getState().recordViewedProduct('b');
  useRecentlyViewedStore.getState().recordViewedProduct('a');
  assert.deepEqual(useRecentlyViewedStore.getState().recentIds, ['a', 'b']);
});
