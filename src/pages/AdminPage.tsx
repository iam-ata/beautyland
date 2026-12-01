import React from 'react';
import { useAuthStore } from '@/stores/useAuthStore';
import { useRouter } from '@/context/RouterContext';
import { AdminGate } from '@/components/admin/AdminGate';
import { AdminLayout } from '@/components/admin/AdminLayout';
import { resolveAdminRoute } from '@/components/admin/adminMenu';
import { AdminOverview } from '@/components/admin/AdminOverview';
import { AdminCatalogPanel } from '@/components/admin/AdminCatalogPanel';
import { AdminSalesPanel } from '@/components/admin/AdminSalesPanel';
import { AdminGatewaysPanel } from '@/components/admin/AdminGatewaysPanel';
import { AdminAccountingPanel } from '@/components/admin/AdminAccountingPanel';
import { AdminSeoPanel } from '@/components/admin/AdminSeoPanel';
import { AdminCustomersPanel } from '@/components/admin/AdminCustomersPanel';
import { AdminAppearancePanels } from '@/components/admin/sections/AdminAppearancePanels';
import { AdminContentPanels } from '@/components/admin/sections/AdminContentPanels';
import { AdminPagesPanel } from '@/components/admin/sections/AdminPagesPanel';
import { AdminMediaPanel } from '@/components/admin/sections/AdminMediaPanel';
import { AdminRulesPanel } from '@/components/admin/sections/AdminRulesPanel';
import { AdminAttributesPanel } from '@/components/admin/sections/AdminAttributesPanel';
import { AdminShopPagesPanel } from '@/components/admin/sections/AdminShopPagesPanel';
import { AdminGeneralSettingsPanel } from '@/components/admin/sections/AdminGeneralSettingsPanel';
import { AdminTrashPanel } from '@/components/admin/sections/AdminTrashPanel';
import { AdminImportExportPanel } from '@/components/admin/sections/AdminImportExportPanel';
import { AdminFormsPanel } from '@/components/admin/sections/AdminFormsPanel';
import { AdminWebhooksPanel } from '@/components/admin/sections/AdminWebhooksPanel';
import { AdminUsersRolesPanel } from '@/components/admin/sections/AdminUsersRolesPanel';
import { AdminAuditLogPanel } from '@/components/admin/sections/AdminAuditLogPanel';
import { AdminSchedulePanel } from '@/components/admin/sections/AdminSchedulePanel';
import { AdminScriptsPanel } from '@/components/admin/sections/AdminScriptsPanel';
import { Admin404MonitorPanel } from '@/components/admin/sections/Admin404MonitorPanel';
import { AdminPanel } from '@/components/admin/AdminPrimitives';
import { AdminProductEditorPage } from '@/components/admin/editors/AdminProductEditorPage';
import { AdminPostEditorPage } from '@/components/admin/editors/AdminPostEditorPage';
import { AdminCategoryEditorPage } from '@/components/admin/editors/AdminCategoryEditorPage';
import { AdminBrandEditorPage } from '@/components/admin/editors/AdminBrandEditorPage';
import { AdminCouponEditorPage } from '@/components/admin/editors/AdminCouponEditorPage';
import { canAccessAdminRoute, resolveUserPermissions } from '@/services/rbac';
import { useStorefrontStore } from '@/stores/useStorefrontStore';
import { isApiEnabled } from '@/services/apiClient';
import { AdminServiceSettings } from '@/components/admin/sections/AdminServiceSettings';
import { AdminServerAudit } from '@/components/admin/sections/AdminServerAudit';
import { AdminServerBackup } from '@/components/admin/sections/AdminServerBackup';

export const AdminPage: React.FC = () => {
  const { isAdmin, user, permissions: sessionPermissions, refreshSession } = useAuthStore();
  const { managedUsers, roles, hydrateAdminFromApi } = useStorefrontStore();
  const { path, navigate } = useRouter();

  React.useEffect(() => {
    void refreshSession();
  }, [refreshSession]);

  React.useEffect(() => {
    if (isAdmin) {
      void hydrateAdminFromApi();
    }
  }, [isAdmin, hydrateAdminFromApi]);

  const activeManagedUser = managedUsers.find((u) => u.id === user?.id);
  const effectiveUser =
    activeManagedUser && activeManagedUser.kind === 'staff'
      ? activeManagedUser
      : isAdmin && user
        ? {
            id: user.id,
            name: user.name,
            mobile: user.mobile,
            email: user.email,
            username: user.username || '',
            passcode: '',
            roleId: user.roleId || 'role-super-admin',
            kind: 'staff' as const,
            status: 'active' as const,
            permissionOverrides: sessionPermissions,
            createdAt: '',
          }
        : undefined;

  if (!isAdmin || !effectiveUser || effectiveUser.status !== 'active') {
    return <AdminGate />;
  }

  const perms =
    sessionPermissions.length > 0
      ? new Set(sessionPermissions)
      : resolveUserPermissions(effectiveUser, roles);

  const clean = path.replace(/^\/admin\/?/, '').split('?')[0];
  const segments = clean.split('/').filter(Boolean);
  const activeRoute = resolveAdminRoute(path);

  const renderDenied = () => (
    <AdminPanel
      title="عدم دسترسی به این بخش"
      subtitle="نقش کاربری شما مجوز مشاهده یا ویرایش این بخش را ندارد."
    >
      <div className="p-4 rounded-[12px] bg-[#FEF2F2] border border-[#FCA5A5] text-xs text-[#991B1B] space-y-3">
        <p className="font-bold leading-relaxed">
          بر اساس ماتریس دسترسی (RBAC)، حساب کاربری فعلی شما اجازه ورود به مسیر{' '}
          <span dir="ltr" className="font-extrabold">
            {activeRoute.label}
          </span>{' '}
          را ندارد. در صورت نیاز از مدیرکل سیستم بخواهید دسترسی مربوطه را فعال کند.
        </p>
        <button
          type="button"
          onClick={() => navigate('/admin')}
          className="min-h-[38px] px-4 rounded-[8px] bg-[#9E1E5D] text-white font-bold"
        >
          بازگشت به صفحه اصلی پنل
        </button>
      </div>
    </AdminPanel>
  );

  const renderContent = () => {
    if (segments[0] === 'catalog' && segments[1] === 'product' && segments[2]) {
      return perms.has('catalog.write') ? (
        <AdminProductEditorPage productId={segments[2]} />
      ) : (
        renderDenied()
      );
    }
    if (segments[0] === 'catalog' && segments[1] === 'category' && segments[2]) {
      return perms.has('catalog.write') ? (
        <AdminCategoryEditorPage categoryId={segments[2]} />
      ) : (
        renderDenied()
      );
    }
    if (segments[0] === 'catalog' && segments[1] === 'brand' && segments[2]) {
      return perms.has('catalog.write') ? (
        <AdminBrandEditorPage brandKey={segments[2]} />
      ) : (
        renderDenied()
      );
    }
    if (segments[0] === 'catalog' && segments[1] === 'post' && segments[2]) {
      return perms.has('posts.manage') ? (
        <AdminPostEditorPage postId={segments[2]} />
      ) : (
        renderDenied()
      );
    }
    if (segments[0] === 'sales' && segments[1] === 'coupon' && segments[2]) {
      return perms.has('coupons.manage') ? (
        <AdminCouponEditorPage couponId={segments[2]} />
      ) : (
        renderDenied()
      );
    }

    if (!canAccessAdminRoute(perms, activeRoute.key)) {
      return renderDenied();
    }

    switch (activeRoute.key) {
      case 'overview':
        return <AdminOverview />;
      case 'posts':
        return <AdminCatalogPanel view="blog" />;
      case 'posts-settings':
        return <AdminContentPanels view="posts-settings" />;
      case 'media':
        return <AdminMediaPanel />;
      case 'pages':
        return <AdminPagesPanel />;
      case 'content-about-contact':
        return <AdminContentPanels view="about-contact" />;
      case 'content-original':
        return <AdminContentPanels view="original" />;
      case 'content-routines':
        return <AdminContentPanels view="routines" />;
      case 'content-commerce':
      case 'shop-pages':
        return <AdminShopPagesPanel />;
      case 'comments':
        return <AdminSalesPanel view="reviews" />;
      case 'inbox':
        return <AdminSalesPanel view="inbox" />;
      case 'forms':
        return <AdminFormsPanel />;
      case 'products':
        return <AdminCatalogPanel view="products" />;
      case 'categories':
        return <AdminCatalogPanel view="categories" />;
      case 'brands':
        return <AdminCatalogPanel view="brands" />;
      case 'attributes':
        return <AdminAttributesPanel />;
      case 'quiz':
        return <AdminCustomersPanel view="quiz" />;
      case 'orders':
        return <AdminSalesPanel view="orders" />;
      case 'coupons':
        return <AdminSalesPanel view="coupons" />;
      case 'appearance-home-sections':
        return <AdminAppearancePanels view="home-sections" />;
      case 'appearance-hero':
        return <AdminAppearancePanels view="hero" />;
      case 'appearance-banners':
        return <AdminAppearancePanels view="banners" />;
      case 'appearance-menus':
        return <AdminAppearancePanels view="menus" />;
      case 'appearance-footer':
        return <AdminAppearancePanels view="footer" />;
      case 'appearance-overlays':
        return <AdminAppearancePanels view="overlays" />;
      case 'gateways':
        return isApiEnabled() ? <AdminServiceSettings key="gateways" view="gateways" /> : <AdminGatewaysPanel view="gateways" />;
      case 'shipping':
        return isApiEnabled() ? <AdminServiceSettings key="shipping" view="shipping" /> : <AdminGatewaysPanel view="shipping" />;
      case 'sms':
        return isApiEnabled() ? <AdminServiceSettings key="sms" view="sms" /> : <AdminGatewaysPanel view="sms" />;
      case 'accounting':
        return <AdminAccountingPanel />;
      case 'customers':
        return <AdminCustomersPanel view="crm" />;
      case 'seo-audit':
        return <AdminSeoPanel view="audit" />;
      case 'seo-meta':
        return <AdminSeoPanel view="editor" />;
      case 'seo-technical':
        return <AdminSeoPanel view="technical" />;
      case 'seo-scripts':
        return <AdminScriptsPanel />;
      case 'seo-404':
        return <Admin404MonitorPanel />;
      case 'growth-schedule':
        return <AdminSchedulePanel />;
      case 'settings-general':
        return <AdminGeneralSettingsPanel />;
      case 'settings-rules':
        return isApiEnabled() ? <AdminServiceSettings key="rules" view="rules" /> : <AdminRulesPanel />;
      case 'tools-import-export':
        return <AdminImportExportPanel />;
      case 'tools-webhooks':
        return <AdminWebhooksPanel />;
      case 'tools-audit':
        return isApiEnabled() ? <AdminServerAudit /> : <AdminAuditLogPanel />;
      case 'tools-trash':
        return <AdminTrashPanel />;
      case 'tools-backup':
        return isApiEnabled() ? <AdminServerBackup /> : <AdminCustomersPanel view="backup" />;
      case 'users-list':
        return <AdminUsersRolesPanel mode="users" />;
      case 'users-roles':
        return <AdminUsersRolesPanel mode="roles" />;
      default:
        return <AdminOverview />;
    }
  };

  return <AdminLayout activeRoute={activeRoute}>{renderContent()}</AdminLayout>;
};
