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

test('authenticateStaffCredentials blocks suspended staff, rejects short wildcard bypasses, and accepts seeded admin', async () => {
  const { authenticateStaffCredentials } = await vite.ssrLoadModule('/src/services/rbac.ts');

  const users = [
    {
      id: 'adm-1',
      name: 'Admin',
      mobile: '09120000001',
      email: 'a@b.ir',
      username: 'admin',
      passcode: 'beautyland-admin',
      roleId: 'super_admin',
      kind: 'staff',
      status: 'active',
      createdAt: '۱۴۰۵/۰۱/۰۱',
    },
    {
      id: 'staff-susp',
      name: 'Suspended',
      mobile: '09120000099',
      email: 's@b.ir',
      username: 'blocked',
      passcode: 'secret1234',
      roleId: 'store_manager',
      kind: 'staff',
      status: 'suspended',
      createdAt: '۱۴۰۵/۰۱/۰۱',
    },
    {
      id: 'cust-1',
      name: 'Customer',
      mobile: '09334216687',
      email: 'c@b.ir',
      username: '09334216687',
      passcode: '',
      roleId: '',
      kind: 'customer',
      status: 'active',
      createdAt: '۱۴۰۵/۰۱/۰۱',
    },
  ];

  assert.equal(authenticateStaffCredentials(users, 'admin', 'any1').ok, false);
  assert.equal(authenticateStaffCredentials(users, '09334216687', '').ok, false);

  const blockedRes = authenticateStaffCredentials(users, 'blocked', 'secret1234');
  assert.equal(blockedRes.ok, false);
  assert.ok(blockedRes.error?.includes('معلق'));

  const okRes = authenticateStaffCredentials(users, '09120000001', 'beautyland-admin');
  assert.equal(okRes.ok, true);
  assert.equal(okRes.user?.id, 'adm-1');
});

test('resolveUserPermissions and canAccessAdminRoute enforce granular role permissions', async () => {
  const { resolveUserPermissions, canAccessAdminRoute } = await vite.ssrLoadModule(
    '/src/services/rbac.ts'
  );

  const roles = [
    {
      id: 'content_seo_editor',
      name: 'content_seo_editor',
      label: 'ادیتور',
      description: '',
      permissions: ['overview', 'posts.manage', 'pages.manage', 'seo_growth'],
    },
  ];
  const editorUser = {
    id: 'staff-2',
    roleId: 'content_seo_editor',
    kind: 'staff',
    status: 'active',
    permissionOverrides: ['media.manage'],
  };

  const perms = resolveUserPermissions(editorUser, roles);
  assert.equal(canAccessAdminRoute(perms, 'posts'), true);
  assert.equal(canAccessAdminRoute(perms, 'media'), true);
  assert.equal(canAccessAdminRoute(perms, 'accounting'), false);
  assert.equal(canAccessAdminRoute(perms, 'users-list'), false);
});
