import React, { useEffect, useState } from 'react';
import {
  ChevronDown,
  Download,
  ExternalLink,
  LogOut,
  Menu,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import { useAuthStore } from '@/stores/useAuthStore';
import { useStorefrontStore } from '@/stores/useStorefrontStore';
import { useOpsActivityStore } from '@/stores/useOpsActivityStore';
import { useToastStore } from '@/stores/useToastStore';
import { useRouter } from '@/context/RouterContext';
import { useAnimatedPresence } from '@/hooks/useAnimatedPresence';
import { canAccessAdminRoute, resolveUserPermissions } from '@/services/rbac';
import { downloadTextFile, toFa } from '@/utils/formatters';
import { AdminCommandPalette } from './AdminCommandPalette';
import {
  ADMIN_MENU_GROUPS,
  ResolvedAdminRoute,
} from './adminMenu';

interface AdminLayoutProps {
  activeRoute: ResolvedAdminRoute;
  children: React.ReactNode;
}

export const AdminLayout: React.FC<AdminLayoutProps> = ({
  activeRoute,
  children,
}) => {
  const { user, permissions: sessionPermissions, logout, impersonatedFromId, exitQuickPreview } = useAuthStore();
  const {
    cms,
    orders,
    products,
    reviews,
    contactSubmissions,
    managedUsers,
    roles,
    exportSnapshotJson,
  } = useStorefrontStore();
  const activeManagedUser = managedUsers.find((u) => u.id === user?.id);
  const perms =
    sessionPermissions.length > 0
      ? new Set(sessionPermissions)
      : resolveUserPermissions(activeManagedUser, roles);
  const activeRoleLabel =
    roles.find((r) => r.id === (activeManagedUser?.roleId || user?.roleId))?.label || 'همکار سیستم';

  const visibleMenuGroups = React.useMemo(() => {
    return ADMIN_MENU_GROUPS.map((group) => {
      if (group.directKey) {
        return canAccessAdminRoute(perms, group.directKey) ? group : null;
      }
      if (!group.children?.length) return group;
      const allowedChildren = group.children.filter((sub) =>
        canAccessAdminRoute(perms, sub.id)
      );
      if (allowedChildren.length === 0) return null;
      return { ...group, children: allowedChildren };
    }).filter((g): g is NonNullable<typeof g> => g !== null);
  }, [perms]);
  const { showToast } = useToastStore();
  const { navigate } = useRouter();
  const trashCount = useOpsActivityStore((s) => s.trashItems.length);
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [paletteOpen, setPaletteOpen] = useState(false);
  const mobileDrawer = useAnimatedPresence(mobileNavOpen, 230);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setPaletteOpen((prev) => !prev);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const [expandedGroups, setExpandedGroups] = useState<Record<string, boolean>>(() => ({
    [activeRoute.groupId]: true,
  }));

  useEffect(() => {
    setExpandedGroups((prev) =>
      prev[activeRoute.groupId] ? prev : { ...prev, [activeRoute.groupId]: true }
    );
  }, [activeRoute.groupId]);

  const pendingOrdersCount = orders.filter(
    (o) => o.status === 'pending' || o.status === 'processing'
  ).length;
  const pendingReviewsCount = reviews.filter((r) => r.status === 'pending').length;
  const unreadContactsCount = (contactSubmissions || []).filter(
    (m) => m.status === 'unread'
  ).length;
  const lowStockCount = products.filter((p) => p.stockCount <= 5).length;

  const getBadgeCount = (
    type?: 'orders' | 'lowStock' | 'feedback' | 'reviews' | 'inbox'
  ) => {
    if (type === 'orders') return pendingOrdersCount;
    if (type === 'lowStock') return lowStockCount;
    if (type === 'reviews') return pendingReviewsCount;
    if (type === 'inbox') return unreadContactsCount;
    if (type === 'feedback') return pendingReviewsCount + unreadContactsCount;
    return 0;
  };

  const toggleGroup = (groupId: string) => {
    setExpandedGroups((prev) => ({ ...prev, [groupId]: !prev[groupId] }));
  };

  useEffect(() => {
    if (!mobileNavOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMobileNavOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => {
      window.removeEventListener('keydown', onKey);
    };
  }, [mobileNavOpen]);

  useEffect(() => {
    if (!mobileDrawer.shouldRender) return;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = '';
    };
  }, [mobileDrawer.shouldRender]);

  const handleExportBackup = () => {
    const jsonStr = exportSnapshotJson();
    downloadTextFile(
      `beautyland-backup-${new Date().toISOString().slice(0, 10)}.json`,
      jsonStr,
      'application/json;charset=utf-8'
    );
    showToast('فایل بکاپ کامل فروشگاه دانلود شد.', 'success');
  };

  const handleNavigate = (path: string, isMobile: boolean) => {
    navigate(path);
    if (isMobile) setMobileNavOpen(false);
  };

  const renderNavLinks = (isMobile = false) => (
    <nav aria-label="منوی وردپرسی پنل مدیریت" className="space-y-1">
      {visibleMenuGroups.map((group) => {
        const Icon = group.Icon;
        const hasChildren = Boolean(group.children?.length);
        const isGroupActive = activeRoute.groupId === group.id;
        const isOpen = Boolean(expandedGroups[group.id]);
        const groupBadge = getBadgeCount(group.badgeType);

        if (!hasChildren && group.path) {
          return (
            <button
              key={group.id}
              type="button"
              onClick={() => handleNavigate(group.path!, isMobile)}
              className={`w-full min-h-[42px] px-3 py-2 rounded-[10px] text-xs font-extrabold flex items-center justify-between gap-2 transition-colors text-right ${
                isGroupActive
                  ? 'bg-[#9E1E5D] text-white shadow-xs'
                  : 'text-[#171517] hover:bg-[#FFF0F7] hover:text-[#9E1E5D]'
              }`}
            >
              <span className="flex items-center gap-2.5 min-w-0">
                <Icon className="w-[17px] h-[17px] flex-shrink-0" aria-hidden="true" />
                <span className="truncate">{group.label}</span>
              </span>
            </button>
          );
        }

        return (
          <div key={group.id} className="space-y-1">
            <button
              type="button"
              aria-expanded={isOpen}
              onClick={() => {
                toggleGroup(group.id);
                if (!isOpen && !isGroupActive && group.children?.[0]) {
                  handleNavigate(group.children[0].path, false);
                }
              }}
              className={`w-full min-h-[42px] px-3 py-2 rounded-[10px] text-xs font-extrabold flex items-center justify-between gap-2 transition-colors text-right ${
                isGroupActive
                  ? 'bg-[#FFF0F7] text-[#9E1E5D] border border-[#F7D7E7]'
                  : 'text-[#171517] hover:bg-[#FAF5F7] hover:text-[#9E1E5D] border border-transparent'
              }`}
            >
              <span className="flex items-center gap-2.5 min-w-0">
                <Icon className="w-[17px] h-[17px] flex-shrink-0" aria-hidden="true" />
                <span className="truncate">{group.label}</span>
              </span>
              <span className="flex items-center gap-1.5 flex-shrink-0">
                {groupBadge > 0 && (
                  <span className="px-1.5 py-0.5 rounded-md text-[10px] font-extrabold bg-[#9E1E5D] text-white">
                    {toFa(groupBadge)}
                  </span>
                )}
                <ChevronDown
                  className={`w-3.5 h-3.5 transition-transform duration-200 ${
                    isOpen ? 'rotate-180' : ''
                  }`}
                  aria-hidden="true"
                />
              </span>
            </button>

            {isOpen && group.children && (
              <div className="pr-3 mr-3.5 border-r-2 border-[#EFEAEF] space-y-0.5 py-0.5">
                {group.children.map((sub) => {
                  const isSubActive = activeRoute.key === sub.id;
                  const subBadge = getBadgeCount(sub.badgeType);
                  return (
                    <button
                      key={sub.id}
                      type="button"
                      onClick={() => handleNavigate(sub.path, isMobile)}
                      className={`w-full min-h-[36px] px-3 py-1.5 rounded-[8px] text-[11px] sm:text-xs font-bold flex items-center justify-between gap-2 transition-colors text-right ${
                        isSubActive
                          ? 'bg-[#9E1E5D] text-white shadow-2xs'
                          : 'text-[#595452] hover:bg-[#FFF0F7] hover:text-[#9E1E5D]'
                      }`}
                    >
                      <span className="truncate">{sub.label}</span>
                      {subBadge > 0 && (
                        <span
                          className={`px-1.5 py-0.5 rounded text-[10px] font-extrabold ${
                            isSubActive
                              ? 'bg-white text-[#9E1E5D]'
                              : 'bg-[#FFF0F7] text-[#9E1E5D]'
                          }`}
                        >
                          {toFa(subBadge)}
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        );
      })}
    </nav>
  );

  return (
    <div className="admin-dashboard min-h-screen w-full max-w-full overflow-x-clip bg-[#FCFAF8] text-[#171517] text-right flex print:block">
      {/* Desktop Fixed Right WordPress-style Vertical Sidebar */}
      <aside className="hidden lg:flex lg:flex-col lg:fixed lg:inset-y-0 lg:right-0 lg:z-40 lg:w-64 xl:w-72 bg-white border-l border-[#EAE2E6] justify-between p-3.5 print:hidden">
        <div className="space-y-4 overflow-y-auto no-scrollbar pb-2">
          <div className="pb-3.5 border-b border-[#F2ECEF] flex items-center justify-between gap-2">
            <img
              src={cms.logoUrl || '/dow-assets/logo.png'}
              alt={cms.siteName}
              className="w-20 h-auto object-contain flex-shrink-0"
            />
            <span className="px-2 py-0.5 rounded bg-[#EEFDF5] text-[#08794C] text-[10px] font-extrabold border border-[#B6E9CE]">
              کنترل پنل
            </span>
          </div>

          {renderNavLinks(false)}
        </div>

        <div className="pt-3 border-t border-[#F2ECEF] space-y-2">
          {impersonatedFromId && (
            <button
              type="button"
              onClick={exitQuickPreview}
              className="w-full min-h-[34px] px-3 rounded-[8px] bg-[#FFFBEB] border border-[#FCD34D] text-[#92400E] text-[11px] font-extrabold hover:bg-[#FEF3C7] transition-colors"
            >
              بازگشت از نمای تست سریع
            </button>
          )}
          <div className="px-3 py-2 rounded-[10px] bg-[#FCFAF8] border border-[#EAE2E6] flex items-center justify-between gap-2">
            <div className="min-w-0">
              <p className="text-xs font-extrabold text-[#171517] truncate">
                {user?.name || 'مدیر فروشگاه'}
              </p>
              <p className="text-[11px] text-[#6D666A] truncate">{activeRoleLabel}</p>
            </div>
            <button
              type="button"
              onClick={() => {
                logout();
                navigate('/');
              }}
              aria-label="خروج از حساب مدیریت"
              title="خروج"
              className="w-9 h-9 rounded-[8px] border border-[#E5DDE1] bg-white hover:bg-[#FEE2E2] hover:border-[#FCA5A5] text-[#595452] hover:text-[#B91C1C] flex items-center justify-center transition-colors flex-shrink-0"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </div>
      </aside>

      {/* Main Content Workspace */}
      <div className="flex-1 min-w-0 max-w-full flex flex-col lg:pr-64 xl:pr-72 print:pr-0">
        <header className="sticky top-0 z-30 bg-white/95 backdrop-blur-md border-b border-[#EAE2E6] px-4 md:px-7 py-3 flex items-center justify-between gap-3 print:hidden">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileNavOpen(true)}
              aria-label="باز کردن منوی مدیریت"
              className="lg:hidden w-11 h-11 rounded-[10px] border border-[#E5DDE1] bg-[#FCFAF8] text-[#171517] flex items-center justify-center flex-shrink-0"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="min-w-0">
              <div className="flex items-center gap-1.5 text-[11px] text-[#6D666A] truncate">
                <span>مدیریت بیوتی لند</span>
                {activeRoute.groupLabel !== activeRoute.label && (
                  <>
                    <span>‹</span>
                    <span>{activeRoute.groupLabel}</span>
                  </>
                )}
                <span>‹</span>
                <span className="text-[#9E1E5D] font-bold">{activeRoute.label}</span>
              </div>
              <h1 className="text-sm sm:text-base font-black text-[#171517] truncate">
                {activeRoute.label}
              </h1>
            </div>
          </div>

          <div className="flex items-center gap-2 flex-shrink-0">
            <button
              type="button"
              onClick={() => setPaletteOpen(true)}
              aria-label="جستجوی سریع پنل مدیریت (Ctrl+K)"
              className="min-h-[40px] inline-flex items-center gap-1.5 px-3 py-2 rounded-[8px] border border-[#E5DDE1] bg-[#FCFAF8] hover:border-[#9E1E5D] text-xs font-bold text-[#171517] transition-colors"
            >
              <Search className="w-4 h-4 text-[#9E1E5D]" aria-hidden="true" />
              <span className="hidden md:inline">جستجوی سریع</span>
              <span className="hidden xl:inline text-[10px] px-1.5 py-0.5 rounded bg-white border border-[#EAE2E6] text-[#6D666A]">
                Ctrl+K
              </span>
            </button>

            {trashCount > 0 && perms.has('settings_danger') && (
              <button
                type="button"
                onClick={() => navigate('/admin/tools/trash')}
                className="hidden md:inline-flex min-h-[40px] items-center gap-1.5 px-3 py-2 rounded-[8px] border border-[#EAE2E6] bg-white hover:border-[#9E1E5D] text-xs font-bold text-[#595452]"
                title="زباله‌دان"
              >
                <Trash2 className="w-3.5 h-3.5 text-[#B91C1C]" aria-hidden="true" />
                <span>زباله‌دان ({toFa(trashCount)})</span>
              </button>
            )}

            {perms.has('settings_danger') && (
              <button
                type="button"
                onClick={handleExportBackup}
                className="hidden sm:inline-flex min-h-[40px] items-center gap-1.5 px-3.5 py-2 rounded-[8px] border border-[#E5DDE1] bg-white hover:border-[#9E1E5D] text-xs font-bold text-[#171517] transition-colors"
              >
                <Download className="w-4 h-4 text-[#9E1E5D]" aria-hidden="true" />
                <span>بکاپ JSON</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => navigate('/')}
              className="min-h-[40px] inline-flex items-center gap-1.5 px-3.5 py-2 rounded-[8px] bg-[#9E1E5D] hover:bg-[#83194F] text-white text-xs font-bold transition-colors"
            >
              <span>نمایش ویترین</span>
              <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
          </div>
        </header>

        <div className="px-4 md:px-7 pt-5 pb-1 print:hidden">
          <p className="text-xs text-[#595452] leading-relaxed">
            {activeRoute.subtitle}
          </p>
        </div>

        <main className="flex-1 px-4 md:px-7 py-4 pb-16 min-w-0">{children}</main>
      </div>

      <AdminCommandPalette isOpen={paletteOpen} onClose={() => setPaletteOpen(false)} />

      {/* Mobile / Tablet Slide-In Drawer */}
      {mobileDrawer.shouldRender && (
        <div
          className={`fixed inset-0 z-50 lg:hidden print:hidden ${
            mobileDrawer.isExiting ? 'pointer-events-none' : ''
          }`}
        >
          <div
            className={`fixed inset-0 bg-black/50 backdrop-blur-[2px] ${
              mobileDrawer.isExiting ? 'animate-fadeOut' : 'animate-fadeIn'
            }`}
            onClick={() => setMobileNavOpen(false)}
            aria-hidden="true"
          />
          <div
            role="dialog"
            aria-modal="true"
            aria-label="ناوبری پنل مدیریت"
            className={`fixed inset-y-0 right-0 w-[min(86vw,320px)] bg-white shadow-2xl p-4 flex flex-col justify-between overflow-y-auto ${
              mobileDrawer.isExiting ? 'animate-slideOutRight' : 'animate-slideInRight'
            }`}
          >
            <div className="space-y-5">
              <div className="pb-3.5 border-b border-[#EFEAEF] flex items-center justify-between">
                <img
                  src={cms.logoUrl || '/dow-assets/logo.png'}
                  alt={cms.siteName}
                  className="w-20 h-auto object-contain"
                />
                <button
                  type="button"
                  onClick={() => setMobileNavOpen(false)}
                  aria-label="بستن منو"
                  className="w-11 h-11 rounded-[8px] border border-[#E5DDE1] text-[#171517] flex items-center justify-center"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
              {renderNavLinks(true)}
            </div>

            <div className="pt-4 border-t border-[#EFEAEF] space-y-2">
              {perms.has('settings_danger') && (
                <button
                  type="button"
                  onClick={handleExportBackup}
                  className="w-full min-h-[44px] rounded-[8px] border border-[#E5DDE1] text-xs font-bold text-[#171517] flex items-center justify-center gap-2"
                >
                  <Download className="w-4 h-4 text-[#9E1E5D]" />
                  <span>دریافت بکاپ JSON</span>
                </button>
              )}
              <button
                type="button"
                onClick={() => {
                  logout();
                  navigate('/');
                }}
                className="w-full min-h-[44px] rounded-[8px] bg-[#FEE2E2] text-[#B91C1C] text-xs font-bold flex items-center justify-center gap-2"
              >
                <LogOut className="w-4 h-4" />
                <span>خروج از مدیریت</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
