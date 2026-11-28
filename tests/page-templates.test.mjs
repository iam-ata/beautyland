import test from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'vite';

let vite;
let buildCustomPageFromTemplate;
let INITIAL_CMS;

test.before(async () => {
  vite = await createServer({
    server: { middlewareMode: true, hmr: false },
    appType: 'custom',
    optimizeDeps: { noDiscovery: true },
    logLevel: 'silent',
  });
  const mod = await vite.ssrLoadModule('/src/data/pageTemplates.ts');
  buildCustomPageFromTemplate = mod.buildCustomPageFromTemplate;
  const defMod = await vite.ssrLoadModule('/src/data/adminDefaults.ts');
  INITIAL_CMS = defMod.INITIAL_CMS;
});

test.after(async () => {
  await vite?.close();
});

test('buildCustomPageFromTemplate clones routine template cleanly without colliding on reserved slugs', () => {
  const created = buildCustomPageFromTemplate('routine', [], INITIAL_CMS, {
    desiredSlug: 'skin',
    sourceRoutineSlug: 'skin',
  });
  assert.equal(created.template, 'routine');
  assert.equal(created.routeMode, 'routine');
  assert.notEqual(created.slug, 'skin');
  assert.ok(created.templateData?.routine?.steps?.length >= 4);

  // Mutating cloned data does not mutate INITIAL_CMS
  created.templateData.routine.steps[0].title = 'گام تغییریافته';
  assert.notEqual(INITIAL_CMS.routineDetailPages[0].steps[0].title, 'گام تغییریافته');
});

test('buildCustomPageFromTemplate generates campaign and original templates with blocks/data', () => {
  const campaign = buildCustomPageFromTemplate('campaign', [], INITIAL_CMS, {
    title: 'کمپین یلدایی',
    desiredSlug: 'yalda',
  });
  assert.equal(campaign.slug, 'yalda');
  assert.equal(campaign.routeMode, 'page');
  assert.ok(campaign.templateData?.campaign?.heroTitle);

  const orig = buildCustomPageFromTemplate('original', [], INITIAL_CMS, {
    desiredSlug: 'original-products',
  });
  assert.notEqual(orig.slug, 'original-products');
  assert.ok(orig.templateData?.original?.shelves?.length > 0);
});
