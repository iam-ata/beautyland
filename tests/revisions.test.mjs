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

test('summarizeRevisionDiff detects changed Persian field labels cleanly', async () => {
  const { summarizeRevisionDiff } = await vite.ssrLoadModule('/src/services/revisions.ts');

  const prev = { title: 'سرم پوست', salePrice: 100000, stockCount: 10 };
  const next = { title: 'سرم پوست جدید', salePrice: 120000, stockCount: 10 };

  const diff = summarizeRevisionDiff(prev, next);
  assert.ok(diff.changedKeys.includes('title'));
  assert.ok(diff.changedKeys.includes('salePrice'));
  assert.equal(diff.changedKeys.includes('stockCount'), false);
  assert.ok(diff.summary.includes('عنوان'));
  assert.ok(diff.summary.includes('قیمت'));
});

test('useOpsActivityStore saveRevision deduplicates identical states and enforces 10-per-target & 60-total caps', async () => {
  const { useOpsActivityStore } = await vite.ssrLoadModule(
    '/src/stores/useOpsActivityStore.ts'
  );

  useOpsActivityStore.setState({ revisions: [] });

  const first = useOpsActivityStore.getState().saveRevision({
    entityKind: 'product',
    entityId: 'p-1',
    title: 'محصول ۱',
    summary: 'نسخه اول',
    savedBy: 'admin',
    snapshot: { id: 'p-1', title: 'V1' },
  });
  assert.ok(first);

  const dup = useOpsActivityStore.getState().saveRevision({
    entityKind: 'product',
    entityId: 'p-1',
    title: 'محصول ۱',
    summary: 'تکرار',
    savedBy: 'admin',
    snapshot: { id: 'p-1', title: 'V1' },
  });
  assert.equal(dup, null);

  for (let i = 2; i <= 14; i += 1) {
    useOpsActivityStore.getState().saveRevision({
      entityKind: 'product',
      entityId: 'p-1',
      title: 'محصول ۱',
      summary: `نسخه ${i}`,
      savedBy: 'admin',
      snapshot: { id: 'p-1', title: `V${i}` },
    });
  }

  const forTarget = useOpsActivityStore
    .getState()
    .revisions.filter((r) => r.entityKind === 'product' && r.entityId === 'p-1');
  assert.equal(forTarget.length, 10);

  for (let t = 2; t <= 8; t += 1) {
    for (let i = 1; i <= 10; i += 1) {
      useOpsActivityStore.getState().saveRevision({
        entityKind: 'post',
        entityId: `post-${t}`,
        title: `پست ${t}`,
        summary: `نسخه ${i}`,
        savedBy: 'admin',
        snapshot: { id: `post-${t}`, v: i },
      });
    }
  }

  assert.equal(useOpsActivityStore.getState().revisions.length, 60);
});
