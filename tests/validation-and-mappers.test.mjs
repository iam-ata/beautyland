import test from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'vite';

const vite = await createServer({
  server: { middlewareMode: true },
  appType: 'custom',
});

const validation = await vite.ssrLoadModule('/src/utils/validation.ts');
const mappers = await vite.ssrLoadModule('/src/services/apiMappers.ts');
const { INITIAL_CMS } = await vite.ssrLoadModule('/src/data/adminDefaults.ts');
const { useCartStore } = await vite.ssrLoadModule('/src/stores/useCartStore.ts');
const { useWishlistStore } = await vite.ssrLoadModule('/src/stores/useWishlistStore.ts');

test.after(async () => {
  await vite.close();
});

test('normalizes Persian & Arabic digits and validates real Iranian mobile and postal codes', () => {
  assert.equal(validation.toLatinDigits('۰۹۱۲-۳۴۵۶۷۸۹٠١٢'), '0912-3456789012');
  assert.equal(validation.normalizeMobile('+98 912 345 6789'), '09123456789');
  assert.equal(validation.isValidIranianMobile('۰۹۱۲۳۴۵۶۷۸۹'), true);
  assert.equal(validation.isValidIranianMobile('08123456789'), false);

  assert.equal(validation.isValidIranianPostalCode('۱۹۱۷۷۱۲۳۴۵'), true);
  assert.equal(validation.isValidIranianPostalCode('1234567890'), false);
  assert.equal(validation.isValidIranianPostalCode('0000000000'), false);
  assert.equal(validation.isValidIranianPostalCode('1111111111'), false);
  assert.equal(validation.isValidIranianPostalCode('12345'), false);
});

test('validateCheckoutFields enforces real required address, postal code, and mobile rules', () => {
  const invalid = validation.validateCheckoutFields({
    fullName: 'ا',
    mobile: '12345',
    province: '',
    city: '',
    address: 'کوتاه',
    postalCode: '1234567890',
  });
  assert.ok(invalid.fullName);
  assert.ok(invalid.mobile);
  assert.ok(invalid.province);
  assert.ok(invalid.city);
  assert.ok(invalid.address);
  assert.ok(invalid.postalCode);

  const valid = validation.validateCheckoutFields({
    fullName: 'پریسا راد',
    mobile: '۰۹۱۲۹۸۷۶۵۴۳',
    email: 'parisa@example.com',
    province: 'تهران',
    city: 'تهران',
    address: 'تهران، خیابان ولیعصر، کوچه ششم، پلاک ۱۴، واحد ۲',
    postalCode: '۱۹۱۷۷۱۲۳۴۵',
  });
  assert.deepEqual(valid, {});
});

test('cart and wishlist initialize cleanly empty without demo fixtures', () => {
  assert.deepEqual(useCartStore.getState().items, []);
  assert.deepEqual(useWishlistStore.getState().wishlistIds, []);
});

test('apiMappers bridge backend permissions and preserve CMS section visibility defaults', () => {
  const perms = mappers.mapBackendPermissionsToFrontend('store_manager', [
    'overview',
    'catalog.read',
    'catalog.write',
    'categories.write',
  ]);
  assert.ok(perms.includes('overview'));
  assert.ok(perms.includes('catalog.write'));
  assert.equal(perms.includes('users_roles.manage'), false);

  const merged = mappers.mergeBootstrapCms(
    INITIAL_CMS,
    { homeSections: [{ id: 'hero', enabled: false }] },
    { vatPct: 12 },
    [],
    []
  );
  const hero = merged.homeSections.find((s) => s.id === 'hero');
  const categories = merged.homeSections.find((s) => s.id === 'categories');
  assert.equal(hero?.visible, false);
  assert.equal(categories?.visible, true);
  assert.equal(merged.rules.vatPct, 12);
});
