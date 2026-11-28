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

test('serializeCsvRows adds UTF-8 BOM and parseCsvText preserves quoted Persian multiline & double-quotes', async () => {
  const { serializeCsvRows, parseCsvText } = await vite.ssrLoadModule('/src/services/csvCodec.ts');

  const headers = ['slug', 'title', 'description'];
  const rows = [
    ['serum-1', 'سرم "نیاسینامید" اصل', 'خط اول توضیح\nخط دوم با، کاما و "نقل‌قول"'],
  ];

  const csv = serializeCsvRows(headers, rows);
  assert.equal(csv.startsWith('\uFEFF'), true);

  const parsed = parseCsvText(csv);
  assert.deepEqual(parsed.headers, headers);
  assert.equal(parsed.rows.length, 1);
  assert.deepEqual(parsed.rows[0], rows[0]);
});

test('previewEntityImport preserves omitted product nested arrays, matches seeded brands lacking id, and tags imported orders cleanly', async () => {
  const {
    exportEntityDataset,
    previewEntityImport,
    applyEntityImport,
  } = await vite.ssrLoadModule('/src/services/entityExportImport.ts');

  const existingProducts = [
    {
      id: 'prod-1',
      slug: 'lip-mask',
      title: 'ماسک لب',
      titleEn: 'Lip Mask',
      brand: 'لانیژ',
      brandEn: 'Laneige',
      categorySlug: 'skincare',
      subCategorySlug: 'lip-care',
      rating: 5,
      reviewCount: 10,
      inStock: true,
      stockCount: 20,
      originalPrice: 300000,
      salePrice: 250000,
      images: ['/img/1.webp', '/img/2.webp'],
      thumbnail: '/img/1.webp',
      description: 'شرح کامل',
      shortDescription: 'شرح کوتاه',
      isVariable: true,
      shades: [{ id: 's1', code: '01', name: 'توت‌فرنگی', hex: '#d13', undertone: 'طبیعی', stock: 10 }],
      volumes: [{ id: 'v1', size: '20ml', price: 250000, stock: 10 }],
    },
  ];

  // Partial CSV update changing only salePrice and stockCount (omitting images/shades/volumes)
  const updateCsv = `\uFEFFslug,salePrice,stockCount\nlip-mask,280000,15`;
  const preview = previewEntityImport('products', 'csv', updateCsv, {
    conflictMode: 'update_matching',
    existingRecords: existingProducts,
  });
  assert.equal(preview.errors.length, 0);
  assert.equal(preview.validRows.length, 1);

  const mergedProducts = applyEntityImport('products', existingProducts, preview, 'update_matching');
  assert.equal(mergedProducts.length, 1);
  assert.equal(mergedProducts[0].salePrice, 280000);
  assert.equal(mergedProducts[0].stockCount, 15);
  assert.equal(mergedProducts[0].shades.length, 1);
  assert.equal(mergedProducts[0].volumes.length, 1);
  assert.equal(mergedProducts[0].images.length, 2);

  // Brand seeded without id/slug still matches cleanly by name
  const seededBrands = [
    { name: 'اوردینری', nameEn: 'The Ordinary', country: 'کانادا', logo: '/b1.png', count: 12 },
  ];
  const brandJson = exportEntityDataset('brands', 'json', seededBrands);
  assert.ok(brandJson.includes('The Ordinary'));
  const brandImportRaw = JSON.stringify([
    { name: 'اوردینری', nameEn: 'The Ordinary', country: 'کانادا', count: 44, isLuxury: true },
  ]);
  const brandPreview = previewEntityImport('brands', 'json', brandImportRaw, {
    conflictMode: 'update_matching',
    existingRecords: seededBrands,
  });
  const mergedBrands = applyEntityImport('brands', seededBrands, brandPreview, 'update_matching');
  assert.equal(mergedBrands.length, 1);
  assert.equal(mergedBrands[0].count, 44);
  assert.equal(mergedBrands[0].isLuxury, true);

  // Imported orders carry source: 'import' cleanly
  const orderCsv = `\uFEFForderNumber,customerName,mobile,city,total,status\n889900,سارا تست,09120001122,تهران,1450000,delivered`;
  const orderPreview = previewEntityImport('orders', 'csv', orderCsv, {
    conflictMode: 'insert_new',
    existingRecords: [],
  });
  const mergedOrders = applyEntityImport('orders', [], orderPreview, 'insert_new');
  assert.equal(mergedOrders.length, 1);
  assert.equal(mergedOrders[0].source, 'import');
  assert.equal(mergedOrders[0].orderNumber, '889900');

  // Customer update_matching normalizes mobile and parses tags array instead of keeping raw string
  const existingCustomers = [
    {
      id: 'cust-1',
      name: 'نگار قدیم',
      mobile: '09121112233',
      email: 'n@example.com',
      skinType: 'خشک',
      tags: ['عادی'],
      note: 'قبلی',
      status: 'active',
    },
  ];
  const custCsv = `\uFEFFmobile,name,tags,status\n۰۹۱۲-۱۱۱-۲۲۳۳,نگار جدید,"VIP, حساس",suspended`;
  const custPreview = previewEntityImport('customers', 'csv', custCsv, {
    conflictMode: 'update_matching',
    existingRecords: existingCustomers,
  });
  assert.equal(custPreview.errors.length, 0);
  assert.equal(custPreview.matchedCount, 1);
  const mergedCust = applyEntityImport(
    'customers',
    existingCustomers,
    custPreview,
    'update_matching'
  );
  assert.equal(mergedCust.length, 1);
  assert.equal(mergedCust[0].mobile, '09121112233');
  assert.equal(mergedCust[0].name, 'نگار جدید');
  assert.deepEqual(mergedCust[0].tags, ['VIP', 'حساس']);
  assert.equal(mergedCust[0].status, 'suspended');
});
