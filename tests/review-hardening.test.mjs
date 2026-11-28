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

test('isUnsafeUrl & resolveLinkProps block javascript/data/vbscript protocols cleanly', async () => {
  const { isUnsafeUrl, resolveLinkProps } = await vite.ssrLoadModule('/src/utils/links.ts');

  assert.equal(isUnsafeUrl('javascript:alert(1)'), true);
  assert.equal(isUnsafeUrl('  JaVaScRiPt:alert(1)'), true);
  assert.equal(isUnsafeUrl('data:text/html,<script>'), true);
  assert.equal(isUnsafeUrl('vbscript:msgbox(1)'), true);
  assert.equal(isUnsafeUrl('/shop?category=skincare'), false);
  assert.equal(isUnsafeUrl('https://beautyland.ir/page/about'), false);

  assert.equal(resolveLinkProps('javascript:alert(1)', false).href, '#');
  assert.equal(resolveLinkProps('/page/guide', true).opensNewTab, true);
});

test('useCartStore blocks draft items and reconciles unavailable products & expired/maxed coupons', async () => {
  const { useStorefrontStore } = await vite.ssrLoadModule('/src/stores/useStorefrontStore.ts');
  const { useCartStore } = await vite.ssrLoadModule('/src/stores/useCartStore.ts');

  useStorefrontStore.getState().resetToDefaults();
  useCartStore.getState().clearCart();
  useCartStore.getState().clearCoupon();

  const firstPub = useStorefrontStore
    .getState()
    .products.find((p) => !p.isVariable && p.inStock && p.stockCount > 0 && p.publishStatus !== 'draft');
  assert.ok(firstPub);

  // Adding draft product fails cleanly
  useStorefrontStore.getState().upsertProduct({ ...firstPub, publishStatus: 'draft' });
  useCartStore.getState().addItem(firstPub, 1);
  assert.equal(useCartStore.getState().items.length, 0);

  // Restore product, add to cart + apply active coupon
  useStorefrontStore.getState().upsertProduct({ ...firstPub, publishStatus: 'published' });
  useCartStore.getState().addItem(firstPub, 2);
  assert.equal(useCartStore.getState().items.length, 1);

  useStorefrontStore.getState().upsertCoupon({
    id: 'cp-hardening-test',
    code: 'HARDEN15',
    type: 'percent',
    value: 15,
    minOrderAmount: 0,
    maxUses: 5,
    usedCount: 0,
    active: true,
    expiresAt: '۱۴۰۷/۱۲/۲۹',
    description: 'تست',
  });
  const okCoupon = useCartStore.getState().applyCoupon('HARDEN15');
  assert.equal(okCoupon, true);
  assert.equal(useCartStore.getState().couponCode, 'HARDEN15');

  // Now expire the coupon and unpublish the product -> reconcile strips both
  useStorefrontStore.getState().upsertCoupon({
    id: 'cp-hardening-test',
    code: 'HARDEN15',
    type: 'percent',
    value: 15,
    minOrderAmount: 0,
    maxUses: 5,
    usedCount: 5,
    active: true,
    expiresAt: '۱۴۰۷/۱۲/۲۹',
    description: 'تست مصرف شده',
  });
  useStorefrontStore.getState().upsertProduct({ ...firstPub, publishStatus: 'draft' });

  const reconciled = useCartStore.getState().reconcileWithStorefront();
  assert.equal(reconciled.removedTitles.length, 1);
  assert.equal(reconciled.couponInvalidated, true);
  assert.equal(useCartStore.getState().items.length, 0);
  assert.equal(useCartStore.getState().couponCode, '');
});

test('addReview honors autoApproveReviews and submitCustomForm targets only form.webhookIds when configured', async () => {
  const { useStorefrontStore } = await vite.ssrLoadModule('/src/stores/useStorefrontStore.ts');

  useStorefrontStore.getState().resetToDefaults();

  // Check autoApproveReviews=false -> default pending
  useStorefrontStore.getState().updateCms((prev) => ({
    ...prev,
    siteSettings: { ...prev.siteSettings, autoApproveReviews: false },
  }));
  useStorefrontStore.getState().addReview({
    id: 'rev-test-pending',
    productId: useStorefrontStore.getState().products[0].id,
    author: 'کاربر آزمایشی ۱',
    rating: 5,
    date: 'الان',
    comment: 'بسیار عالی',
    isBuyerVerified: false,
  });
  assert.equal(
    useStorefrontStore.getState().reviews.find((r) => r.id === 'rev-test-pending')?.status,
    'pending'
  );

  // Check autoApproveReviews=true -> default approved
  useStorefrontStore.getState().updateCms((prev) => ({
    ...prev,
    siteSettings: { ...prev.siteSettings, autoApproveReviews: true },
  }));
  useStorefrontStore.getState().addReview({
    id: 'rev-test-approved',
    productId: useStorefrontStore.getState().products[0].id,
    author: 'کاربر آزمایشی ۲',
    rating: 5,
    date: 'الان',
    comment: 'عالی بود',
    isBuyerVerified: false,
  });
  assert.equal(
    useStorefrontStore.getState().reviews.find((r) => r.id === 'rev-test-approved')?.status,
    'approved'
  );

  // Test form.webhookIds scoping
  const fetchedUrls = [];
  const origFetch = globalThis.fetch;
  globalThis.fetch = async (url) => {
    fetchedUrls.push(String(url));
    return new Response('ok', { status: 200 });
  };

  try {
    useStorefrontStore.getState().upsertWebhook({
      id: 'wh-only-1',
      name: 'Hook 1',
      url: 'https://hooks.example.com/only-1',
      active: true,
      events: ['form.submitted'],
      format: 'standard_json',
      includedSections: { customer: true, items: true, totals: true, meta: true, utm: true },
      customHeaders: [],
      retryCount: 0,
      createdAt: 'الان',
    });
    useStorefrontStore.getState().upsertWebhook({
      id: 'wh-only-2',
      name: 'Hook 2',
      url: 'https://hooks.example.com/only-2',
      active: true,
      events: ['form.submitted'],
      format: 'standard_json',
      includedSections: { customer: true, items: true, totals: true, meta: true, utm: true },
      customHeaders: [],
      retryCount: 0,
      createdAt: 'الان',
    });

    useStorefrontStore.getState().upsertCustomForm({
      id: 'frm-scoped',
      slug: 'scoped-form',
      title: 'فرم هدفمند',
      subtitle: '',
      status: 'active',
      submitLabel: 'ارسال',
      successMessage: 'ثبت شد',
      updatedAt: 'الان',
      fields: [{ id: 'f1', key: 'name', label: 'نام', type: 'text', required: true }],
      webhookIds: ['wh-only-2'],
    });

    const sub = useStorefrontStore
      .getState()
      .submitCustomForm('scoped-form', { name: 'سارا' });
    assert.ok(sub);
    await new Promise((r) => setTimeout(r, 30));

    assert.equal(fetchedUrls.includes('https://hooks.example.com/only-2'), true);
    assert.equal(fetchedUrls.includes('https://hooks.example.com/only-1'), false);
  } finally {
    globalThis.fetch = origFetch;
  }
});
