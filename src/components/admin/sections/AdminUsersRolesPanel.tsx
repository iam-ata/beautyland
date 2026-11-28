import React, { useMemo, useState } from 'react';
import {
  CheckSquare,
  Edit3,
  Eye,
  EyeOff,
  KeyRound,
  Plus,
  RefreshCw,
  Search,
  Shield,
  ShieldAlert,
  ShieldCheck,
  Trash2,
  UserCheck,
  UserPlus,
  UserX,
  Users,
} from 'lucide-react';
import { AdminPermission, AdminRoleDefinition, ManagedUser } from '@/types';
import { useAuthStore } from '@/stores/useAuthStore';
import { useOpsActivityStore } from '@/stores/useOpsActivityStore';
import { useStorefrontStore } from '@/stores/useStorefrontStore';
import { useToastStore } from '@/stores/useToastStore';
import { useRouter } from '@/context/RouterContext';
import { ALL_PERMISSIONS, PERMISSION_LABELS } from '@/services/rbac';
import { getNowShamsiLabel, toFa } from '@/utils/formatters';
import { normalizeMobileNumber } from '@/utils/storefrontHelpers';
import {
  AdminModal,
  AdminPanel,
  EmptyState,
  ErrorNotice,
  FieldLabel,
  StatusBadge,
} from '../AdminPrimitives';

interface AdminUsersRolesPanelProps {
  mode: 'users' | 'roles';
}

const createEmptyUser = (defaultRoleId = 'store_manager'): ManagedUser => ({
  id: `usr-${Date.now()}`,
  name: '',
  username: '',
  mobile: '',
  email: '',
  kind: 'staff',
  roleId: defaultRoleId,
  status: 'active',
  passcode: '',
  permissionOverrides: [],
  notes: '',
  createdAt: getNowShamsiLabel(),
});

const PERMISSION_GROUPS: { title: string; keys: AdminPermission[] }[] = [
  {
    title: 'داشبورد و محتوا',
    keys: ['overview', 'posts.manage', 'pages.manage', 'media.manage'],
  },
  {
    title: 'فروشگاه، محصولات و سفارشات',
    keys: [
      'catalog.read',
      'catalog.write',
      'catalog.bulk',
      'orders.read',
      'orders.write',
      'coupons.manage',
    ],
  },
  {
    title: 'ارتباط با مشتری و فرم‌ها',
    keys: ['feedback.manage', 'forms.manage'],
  },
  {
    title: 'طراحی، سئو، مالی و تنظیمات حساس',
    keys: [
      'appearance.manage',
      'payments_accounting',
      'seo_growth',
      'webhooks.manage',
      'users_roles.manage',
      'settings_danger',
    ],
  },
];

export const AdminUsersRolesPanel: React.FC<AdminUsersRolesPanelProps> = ({
  mode,
}) => {
  const {
    managedUsers,
    roles,
    orders,
    upsertManagedUser,
    deleteManagedUser,
    upsertRole,
    deleteRole,
  } = useStorefrontStore();
  const {
    user: currentUser,
    switchStaffSession,
    impersonatedFromId,
    exitQuickPreview,
  } = useAuthStore();
  const { recordAudit } = useOpsActivityStore();
  const { showToast } = useToastStore();
  const { navigate } = useRouter();

  // Users view state
  const [kindFilter, setKindFilter] = useState<'all' | 'staff' | 'customer'>('all');
  const [roleFilter, setRoleFilter] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [editingUser, setEditingUser] = useState<ManagedUser | null>(null);
  const [isNewUser, setIsNewUser] = useState(false);
  const [showPasscode, setShowPasscode] = useState(false);
  const [formError, setFormError] = useState('');

  // Roles view state
  const [selectedRoleId, setSelectedRoleId] = useState<string>(
    () => roles[0]?.id || 'super_admin'
  );
  const [draftRole, setDraftRole] = useState<AdminRoleDefinition | null>(null);
  const [creatingRole, setCreatingRole] = useState(false);

  const currentRoleTitle = useMemo(() => {
    const matched = roles.find((r) => r.id === currentUser?.roleId);
    return matched?.label || 'مدیر سیستم';
  }, [roles, currentUser?.roleId]);

  const orderCountByMobile = useMemo(() => {
    const map = new Map<string, number>();
    orders.forEach((o) => {
      const m = normalizeMobileNumber(o.mobile);
      if (m) map.set(m, (map.get(m) || 0) + 1);
    });
    return map;
  }, [orders]);

  const staffCount = useMemo(
    () => managedUsers.filter((u) => u.kind === 'staff').length,
    [managedUsers]
  );
  const customerCount = managedUsers.length - staffCount;

  const filteredUsers = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return managedUsers.filter((u) => {
      if (kindFilter !== 'all' && u.kind !== kindFilter) return false;
      if (roleFilter !== 'all' && u.roleId !== roleFilter) return false;
      if (!q) return true;
      return (
        u.name.toLowerCase().includes(q) ||
        (u.username || '').toLowerCase().includes(q) ||
        u.mobile.includes(q) ||
        u.email.toLowerCase().includes(q)
      );
    });
  }, [managedUsers, kindFilter, roleFilter, searchQuery]);

  const openNewUserModal = () => {
    setFormError('');
    setShowPasscode(true);
    setIsNewUser(true);
    setEditingUser(createEmptyUser(roles.find((r) => r.id !== 'super_admin')?.id || 'super_admin'));
  };

  const openEditUserModal = (user: ManagedUser) => {
    setFormError('');
    setShowPasscode(false);
    setIsNewUser(false);
    setEditingUser({ ...user, permissionOverrides: [...(user.permissionOverrides || [])] });
  };

  const handleSaveUser = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingUser) return;

    if (!editingUser.name.trim()) {
      setFormError('نام و نام خانوادگی الزامی است.');
      return;
    }
    if (editingUser.kind === 'staff') {
      if (!editingUser.username?.trim()) {
        setFormError('برای حساب کارمند/مدیر، نام کاربری الزامی است.');
        return;
      }
      const duplicateUsername = managedUsers.some(
        (u) =>
          u.id !== editingUser.id &&
          u.username &&
          u.username.toLowerCase() === editingUser.username?.trim().toLowerCase()
      );
      if (duplicateUsername) {
        setFormError('این نام کاربری قبلاً برای همکار دیگری ثبت شده است.');
        return;
      }
      if (!editingUser.passcode || editingUser.passcode.trim().length < 4) {
        setFormError('گذرواژه همکار باید حداقل ۴ کاراکتر باشد.');
        return;
      }
    } else if (!editingUser.mobile.trim()) {
      setFormError('شماره موبایل برای حساب مشتری الزامی است.');
      return;
    }

    const sanitized: ManagedUser = {
      ...editingUser,
      name: editingUser.name.trim(),
      username: editingUser.kind === 'staff' ? editingUser.username?.trim() || '' : '',
      roleId: editingUser.kind === 'staff' ? editingUser.roleId || 'store_manager' : '',
      passcode: editingUser.kind === 'staff' ? editingUser.passcode?.trim() || '' : '',
      mobile: editingUser.mobile.trim(),
      email: editingUser.email.trim(),
      status: editingUser.id === 'adm-1' ? 'active' : editingUser.status,
      permissionOverrides:
        editingUser.kind === 'staff' ? editingUser.permissionOverrides || [] : [],
    };

    upsertManagedUser(sanitized);
    recordAudit({
      actorId: currentUser?.id || 'adm-1',
      actorName: currentUser?.name || 'مدیر سیستم',
      actorRole: currentRoleTitle,
      action: isNewUser ? 'create' : 'update',
      targetType: 'user',
      targetId: sanitized.id,
      summary: isNewUser
        ? `ایجاد ${sanitized.kind === 'staff' ? 'همکار جدید' : 'مشتری جدید'}: ${sanitized.name}`
        : `به‌روزرسانی اطلاعات و دسترسی ${sanitized.name}`,
    });

    showToast('اطلاعات کاربر با موفقیت ذخیره شد.', 'success');
    setEditingUser(null);
  };

  const handleToggleSuspend = (u: ManagedUser) => {
    if (u.id === 'adm-1' || u.id === currentUser?.id) return;
    const nextStatus = u.status === 'active' ? 'suspended' : 'active';
    upsertManagedUser({ ...u, status: nextStatus });
    recordAudit({
      actorId: currentUser?.id || 'adm-1',
      actorName: currentUser?.name || 'مدیر سیستم',
      actorRole: currentRoleTitle,
      action: 'status_change',
      targetType: 'user',
      targetId: u.id,
      summary:
        nextStatus === 'suspended'
          ? `تعلیق حساب ${u.name}`
          : `فعال‌سازی مجدد حساب ${u.name}`,
    });
    showToast(
      nextStatus === 'suspended' ? 'حساب کاربر معلق شد.' : 'حساب کاربر فعال شد.',
      nextStatus === 'suspended' ? 'warning' : 'success'
    );
  };

  const handleDeleteUser = (u: ManagedUser) => {
    if (u.id === 'adm-1' || u.id === currentUser?.id) return;
    deleteManagedUser(u.id);
    recordAudit({
      actorId: currentUser?.id || 'adm-1',
      actorName: currentUser?.name || 'مدیر سیستم',
      actorRole: currentRoleTitle,
      action: 'delete',
      targetType: 'user',
      targetId: u.id,
      summary: `حذف کاربر ${u.name}`,
    });
    showToast('کاربر حذف شد.', 'info');
  };

  const activeRoleObj = useMemo(() => {
    if (draftRole) return draftRole;
    return roles.find((r) => r.id === selectedRoleId) || roles[0] || null;
  }, [draftRole, roles, selectedRoleId]);

  const handleSelectRole = (role: AdminRoleDefinition) => {
    setCreatingRole(false);
    setSelectedRoleId(role.id);
    setDraftRole({ ...role, permissions: [...role.permissions] });
  };

  const handleStartNewRole = () => {
    const id = `role-${Date.now()}`;
    setCreatingRole(true);
    setDraftRole({
      id,
      name: id,
      label: 'نقش سفارشی جدید',
      description: 'شرح وظایف و دسترسی‌های این نقش...',
      permissions: ['overview', 'catalog.read'],
      isSystem: false,
    });
  };

  const handleToggleRolePermission = (perm: AdminPermission) => {
    if (!activeRoleObj) return;
    if (activeRoleObj.id === 'super_admin' && perm === 'users_roles.manage') {
      showToast('دسترسی مدیریت نقش‌ها برای نقش مدیرکل قابل لغو نیست.', 'warning');
      return;
    }
    const base = { ...activeRoleObj, permissions: [...activeRoleObj.permissions] };
    const has = base.permissions.includes(perm);
    base.permissions = has
      ? base.permissions.filter((p) => p !== perm)
      : [...base.permissions, perm];
    setDraftRole(base);
  };

  const handleSaveRole = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeRoleObj || !activeRoleObj.label.trim()) {
      showToast('عنوان نقش نمی‌تواند خالی باشد.', 'error');
      return;
    }
    const normalized: AdminRoleDefinition = {
      ...activeRoleObj,
      name: activeRoleObj.name || activeRoleObj.id,
      label: activeRoleObj.label.trim(),
      description: activeRoleObj.description.trim(),
      permissions:
        activeRoleObj.id === 'super_admin' &&
        !activeRoleObj.permissions.includes('users_roles.manage')
          ? [...activeRoleObj.permissions, 'users_roles.manage']
          : activeRoleObj.permissions,
    };
    upsertRole(normalized);
    setSelectedRoleId(normalized.id);
    setCreatingRole(false);
    setDraftRole(normalized);
    recordAudit({
      actorId: currentUser?.id || 'adm-1',
      actorName: currentUser?.name || 'مدیر سیستم',
      actorRole: currentRoleTitle,
      action: creatingRole ? 'create' : 'role_change',
      targetType: 'role',
      targetId: normalized.id,
      summary: `${creatingRole ? 'ایجاد نقش' : 'ویرایش دسترسی‌های نقش'} ${normalized.label} (${normalized.permissions.length} مجوز)`,
    });
    showToast(`نقش «${normalized.label}» ذخیره شد.`, 'success');
  };

  const handleDeleteRole = (role: AdminRoleDefinition) => {
    if (role.isSystem) return;
    const assignedCount = managedUsers.filter((u) => u.roleId === role.id).length;
    if (assignedCount > 0) {
      showToast(
        `${toFa(assignedCount)} همکار هم‌اکنون این نقش را دارند. ابتدا نقش آن‌ها را تغییر دهید.`,
        'error',
        5000
      );
      return;
    }
    deleteRole(role.id);
    recordAudit({
      actorId: currentUser?.id || 'adm-1',
      actorName: currentUser?.name || 'مدیر سیستم',
      actorRole: currentRoleTitle,
      action: 'delete',
      targetType: 'role',
      targetId: role.id,
      summary: `حذف نقش سفارشی ${role.label}`,
    });
    const nextFallback = roles.find((r) => r.id !== role.id);
    if (nextFallback) handleSelectRole(nextFallback);
    showToast('نقش سفارشی حذف شد.', 'info');
  };

  if (mode === 'roles') {
    const editableRole = activeRoleObj;
    const staffCountPerRole = (roleId: string) =>
      managedUsers.filter((u) => u.kind === 'staff' && u.roleId === roleId).length;

    return (
      <div className="space-y-5">
        <AdminPanel
          title="مدیریت نقش‌ها و ماتریس سطح دسترسی (RBAC)"
          subtitle="تعریف دقیق مجوزهای هر نقش برای محدود کردن دسترسی همکاران در پنل مدیریت و نوار ابزار"
          actions={
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => navigate('/admin/users')}
                className="min-h-[38px] px-3.5 rounded-[8px] border border-[#E5DDE1] bg-white hover:border-[#9E1E5D] text-xs font-bold inline-flex items-center gap-1.5"
              >
                <Users className="w-4 h-4 text-[#9E1E5D]" />
                <span>لیست همکاران</span>
              </button>
              <button
                type="button"
                onClick={handleStartNewRole}
                className="min-h-[38px] px-3.5 rounded-[8px] bg-[#9E1E5D] hover:bg-[#83194F] text-white text-xs font-bold inline-flex items-center gap-1.5"
              >
                <Plus className="w-4 h-4" />
                <span>ایجاد نقش جدید</span>
              </button>
            </div>
          }
        >
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
            {/* Roles Sidebar */}
            <div className="lg:col-span-4 space-y-2">
              {roles.map((r) => {
                const active = !creatingRole && editableRole?.id === r.id;
                const count = staffCountPerRole(r.id);
                return (
                  <div
                    key={r.id}
                    className={`p-3.5 rounded-[12px] border transition-colors cursor-pointer ${
                      active
                        ? 'border-[#9E1E5D] bg-[#FFF0F7]'
                        : 'border-[#EAE2E6] bg-[#FCFAF8] hover:border-[#D5C3CD]'
                    }`}
                    onClick={() => handleSelectRole(r)}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2 min-w-0">
                        <Shield
                          className={`w-4 h-4 flex-shrink-0 ${
                            active ? 'text-[#9E1E5D]' : 'text-[#595452]'
                          }`}
                        />
                        <strong className="text-xs sm:text-sm font-black text-[#171517] truncate">
                          {r.label}
                        </strong>
                      </div>
                      <StatusBadge
                        tone={r.isSystem ? 'info' : 'brand'}
                        label={r.isSystem ? 'پیش‌فرض' : 'سفارشی'}
                      />
                    </div>
                    <p className="text-[11px] text-[#595452] mt-1.5 line-clamp-2">
                      {r.description}
                    </p>
                    <div className="flex items-center justify-between mt-2.5 pt-2 border-t border-[#EAE2E6]/70 text-[11px] text-[#6D666A]">
                      <span>{toFa(r.permissions.length)} از {toFa(ALL_PERMISSIONS.length)} مجوز</span>
                      <div className="flex items-center gap-2">
                        <span>{toFa(count)} همکار</span>
                        {!r.isSystem && (
                          <button
                            type="button"
                            onClick={(ev) => {
                              ev.stopPropagation();
                              handleDeleteRole(r);
                            }}
                            aria-label={`حذف نقش ${r.label}`}
                            className="p-1 text-[#B91C1C] hover:bg-[#FEE2E2] rounded"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Role Matrix Form */}
            <div className="lg:col-span-8">
              {editableRole ? (
                <form
                  onSubmit={handleSaveRole}
                  className="p-4 sm:p-5 rounded-[14px] border border-[#EAE2E6] bg-[#FCFAF8] space-y-5"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-[#EAE2E6]">
                    <div>
                      <h3 className="text-sm font-black text-[#171517]">
                        {creatingRole ? 'ایجاد نقش اختصاصی جدید' : `تنظیم دسترسی‌های «${editableRole.label}»`}
                      </h3>
                      <p className="text-[11px] text-[#595452]">
                        {toFa(editableRole.permissions.length)} مجوز از {toFa(ALL_PERMISSIONS.length)} مجوز فعال است
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() =>
                          setDraftRole({
                            ...editableRole,
                            permissions: [...ALL_PERMISSIONS],
                          })
                        }
                        className="px-2.5 py-1.5 rounded-[8px] border border-[#E5DDE1] bg-white text-[11px] font-bold hover:border-[#9E1E5D]"
                      >
                        انتخاب همه
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          setDraftRole({
                            ...editableRole,
                            permissions:
                              editableRole.id === 'super_admin'
                                ? ['users_roles.manage']
                                : [],
                          })
                        }
                        className="px-2.5 py-1.5 rounded-[8px] border border-[#E5DDE1] bg-white text-[11px] font-bold hover:border-[#B91C1C]"
                      >
                        پاک کردن
                      </button>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                    <FieldLabel htmlFor="role-title" label="عنوان فارسی نقش">
                      <input
                        id="role-title"
                        type="text"
                        value={editableRole.label}
                        onChange={(e) =>
                          setDraftRole({ ...editableRole, label: e.target.value })
                        }
                        className="w-full h-10 rounded-[8px] border border-[#E5DDE1] bg-white px-3 text-xs font-bold"
                        required
                      />
                    </FieldLabel>
                    <FieldLabel htmlFor="role-desc" label="توضیح مختصر وظایف">
                      <input
                        id="role-desc"
                        type="text"
                        value={editableRole.description}
                        onChange={(e) =>
                          setDraftRole({ ...editableRole, description: e.target.value })
                        }
                        className="w-full h-10 rounded-[8px] border border-[#E5DDE1] bg-white px-3 text-xs"
                      />
                    </FieldLabel>
                  </div>

                  <div className="space-y-4">
                    {PERMISSION_GROUPS.map((grp) => (
                      <div
                        key={grp.title}
                        className="p-3.5 rounded-[12px] bg-white border border-[#EAE2E6] space-y-2.5"
                      >
                        <h4 className="text-xs font-extrabold text-[#9E1E5D]">
                          {grp.title}
                        </h4>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                          {grp.keys.map((perm) => {
                            const checked = editableRole.permissions.includes(perm);
                            const locked =
                              editableRole.id === 'super_admin' &&
                              perm === 'users_roles.manage';
                            return (
                              <label
                                key={perm}
                                className={`flex items-center gap-2.5 p-2 rounded-[8px] border text-xs cursor-pointer transition-colors ${
                                  checked
                                    ? 'bg-[#EEFDF5] border-[#B6E9CE] text-[#08794C] font-bold'
                                    : 'bg-[#FCFAF8] border-[#EAE2E6] text-[#595452]'
                                }`}
                              >
                                <input
                                  type="checkbox"
                                  checked={checked}
                                  disabled={locked}
                                  onChange={() => handleToggleRolePermission(perm)}
                                  className="w-4 h-4 accent-[#9E1E5D]"
                                />
                                <span>{PERMISSION_LABELS[perm]}</span>
                              </label>
                            );
                          })}
                        </div>
                      </div>
                    ))}
                  </div>

                  <div className="flex justify-end pt-2">
                    <button
                      type="submit"
                      className="min-h-[42px] px-6 rounded-[8px] bg-[#9E1E5D] hover:bg-[#83194F] text-white text-xs font-bold inline-flex items-center gap-2"
                    >
                      <CheckSquare className="w-4 h-4" />
                      <span>ذخیره ماتریس دسترسی نقش</span>
                    </button>
                  </div>
                </form>
              ) : (
                <EmptyState
                  title="نقشی انتخاب نشده است"
                  description="از ستون سمت راست یک نقش را انتخاب کنید یا نقش جدید بسازید."
                />
              )}
            </div>
          </div>
        </AdminPanel>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      {impersonatedFromId && (
        <div className="p-3.5 rounded-[12px] bg-[#FFFBEB] border border-[#FCD34D] text-[#92400E] flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2 text-xs font-extrabold">
            <ShieldAlert className="w-4 h-4 flex-shrink-0" />
            <span>
              شما در حالت «نمای تست سریع» با حساب {currentUser?.name} ({currentRoleTitle}) هستید.
            </span>
          </div>
          <button
            type="button"
            onClick={exitQuickPreview}
            className="min-h-[34px] px-3.5 rounded-[8px] bg-[#92400E] text-white text-xs font-bold"
          >
            بازگشت به مدیرکل اصلی
          </button>
        </div>
      )}

      <AdminPanel
        title="مدیریت کاربران، مدیران و کارمندان"
        subtitle="افزودن همکار جدید، تعیین نقش و رمز عبور، تعلیق حساب مشتریان یا همکاران و تست سریع سطح دسترسی"
        actions={
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => navigate('/admin/roles')}
              className="min-h-[38px] px-3.5 rounded-[8px] border border-[#E5DDE1] bg-white hover:border-[#9E1E5D] text-xs font-bold inline-flex items-center gap-1.5"
            >
              <Shield className="w-4 h-4 text-[#9E1E5D]" />
              <span>مدیریت نقش‌ها (RBAC)</span>
            </button>
            <button
              type="button"
              onClick={openNewUserModal}
              className="min-h-[38px] px-3.5 rounded-[8px] bg-[#9E1E5D] hover:bg-[#83194F] text-white text-xs font-bold inline-flex items-center gap-1.5"
            >
              <UserPlus className="w-4 h-4" />
              <span>افزودن کاربر / همکار جدید</span>
            </button>
          </div>
        }
      >
        <div className="space-y-4">
          {/* Filters */}
          <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-[#F2ECEF]">
            <div className="flex flex-wrap items-center gap-1.5">
              {(
                [
                  { id: 'all', label: `همه (${toFa(managedUsers.length)})` },
                  { id: 'staff', label: `کارمندان و مدیران (${toFa(staffCount)})` },
                  { id: 'customer', label: `مشتریان (${toFa(customerCount)})` },
                ] as const
              ).map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setKindFilter(t.id)}
                  className={`min-h-[36px] px-3 rounded-[8px] text-xs font-bold transition-colors ${
                    kindFilter === t.id
                      ? 'bg-[#9E1E5D] text-white'
                      : 'bg-[#FCFAF8] border border-[#EAE2E6] text-[#595452] hover:border-[#9E1E5D]'
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <select
                value={roleFilter}
                onChange={(e) => setRoleFilter(e.target.value)}
                aria-label="فیلتر بر اساس نقش"
                className="h-9 rounded-[8px] border border-[#E5DDE1] bg-[#FCFAF8] px-2.5 text-xs"
              >
                <option value="all">همه نقش‌ها</option>
                {roles.map((r) => (
                  <option key={r.id} value={r.id}>
                    {r.label}
                  </option>
                ))}
              </select>

              <div className="relative min-w-[200px]">
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="جستجوی نام، نام کاربری، موبایل..."
                  className="w-full h-9 rounded-[8px] border border-[#E5DDE1] bg-[#FCFAF8] pr-8 pl-3 text-xs"
                />
                <Search className="w-3.5 h-3.5 text-[#6D666A] absolute right-2.5 top-1/2 -translate-y-1/2" />
              </div>
            </div>
          </div>

          {filteredUsers.length === 0 ? (
            <EmptyState
              title="کاربری با این مشخصات یافت نشد"
              description="عبارت جستجو را تغییر دهید یا همکار جدیدی ایجاد کنید."
            />
          ) : (
            <div className="space-y-3">
              {filteredUsers.map((u) => {
                const roleObj = roles.find((r) => r.id === u.roleId);
                const isSelf = u.id === currentUser?.id;
                const isRootAdmin = u.id === 'adm-1';
                const normMob = normalizeMobileNumber(u.mobile);
                const ordersCount = normMob ? orderCountByMobile.get(normMob) || 0 : 0;
                return (
                  <div
                    key={u.id}
                    className={`p-4 rounded-[12px] border transition-colors ${
                      u.status === 'suspended'
                        ? 'border-[#FCA5A5] bg-[#FEF2F2]/50'
                        : isSelf
                        ? 'border-[#F7B9D8] bg-[#FFF0F7]/50'
                        : 'border-[#EAE2E6] bg-[#FCFAF8]'
                    }`}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div className="space-y-1 min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <strong className="text-xs sm:text-sm font-black text-[#171517]">
                            {u.name}
                          </strong>
                          <StatusBadge
                            tone={u.kind === 'staff' ? 'brand' : 'neutral'}
                            label={u.kind === 'staff' ? roleObj?.label || 'همکار' : 'مشتری'}
                          />
                          <StatusBadge
                            tone={u.status === 'active' ? 'success' : 'danger'}
                            label={u.status === 'active' ? 'فعال' : 'معلق / مسدود'}
                          />
                          {isSelf && <StatusBadge tone="info" label="نشست فعلی شما" />}
                          {u.permissionOverrides && u.permissionOverrides.length > 0 && (
                            <StatusBadge
                              tone="warning"
                              label={`+${toFa(u.permissionOverrides.length)} مجوز ویژه`}
                            />
                          )}
                        </div>
                        <p className="text-[11px] text-[#595452] flex flex-wrap gap-x-3 gap-y-1">
                          {u.username && <span dir="ltr">@{u.username}</span>}
                          <span dir="ltr">{u.mobile || '—'}</span>
                          {u.email && <span dir="ltr">{u.email}</span>}
                          {u.kind === 'customer' && (
                            <span>سفارش‌ها: {toFa(ordersCount)}</span>
                          )}
                          {u.lastLoginAt && <span>آخرین ورود: {u.lastLoginAt}</span>}
                        </p>
                      </div>

                      <div className="flex flex-wrap items-center gap-2">
                        {u.kind === 'staff' && u.status === 'active' && !isSelf && (
                          <button
                            type="button"
                            onClick={() => switchStaffSession(u.id)}
                            className="min-h-[34px] px-3 rounded-[8px] border border-[#B6E9CE] bg-[#EEFDF5] text-[#08794C] text-[11px] font-bold inline-flex items-center gap-1 hover:bg-[#D0FFE8]"
                          >
                            <ShieldCheck className="w-3.5 h-3.5" />
                            <span>نمای تست سریع</span>
                          </button>
                        )}

                        <button
                          type="button"
                          onClick={() => openEditUserModal(u)}
                          className="min-h-[34px] px-3 rounded-[8px] border border-[#E5DDE1] bg-white text-[#171517] text-[11px] font-bold inline-flex items-center gap-1 hover:border-[#9E1E5D]"
                        >
                          <Edit3 className="w-3.5 h-3.5 text-[#9E1E5D]" />
                          <span>ویرایش</span>
                        </button>

                        {!isRootAdmin && !isSelf && (
                          <>
                            <button
                              type="button"
                              onClick={() => handleToggleSuspend(u)}
                              className={`min-h-[34px] px-3 rounded-[8px] border text-[11px] font-bold inline-flex items-center gap-1 ${
                                u.status === 'active'
                                  ? 'border-[#FCA5A5] bg-white text-[#B91C1C] hover:bg-[#FEE2E2]'
                                  : 'border-[#B6E9CE] bg-[#EEFDF5] text-[#08794C]'
                              }`}
                            >
                              {u.status === 'active' ? (
                                <>
                                  <UserX className="w-3.5 h-3.5" />
                                  <span>تعلیق</span>
                                </>
                              ) : (
                                <>
                                  <UserCheck className="w-3.5 h-3.5" />
                                  <span>فعال‌سازی</span>
                                </>
                              )}
                            </button>

                            <button
                              type="button"
                              onClick={() => handleDeleteUser(u)}
                              aria-label={`حذف ${u.name}`}
                              className="w-9 h-[34px] rounded-[8px] border border-[#E5DDE1] bg-white text-[#B91C1C] hover:bg-[#FEE2E2] flex items-center justify-center"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </AdminPanel>

      {/* Add / Edit User Modal */}
      <AdminModal
        isOpen={Boolean(editingUser)}
        onClose={() => setEditingUser(null)}
        title={isNewUser ? 'افزودن کاربر یا همکار جدید' : `ویرایش «${editingUser?.name}»`}
        maxWidthClass="max-w-2xl"
      >
        {editingUser && (
          <form onSubmit={handleSaveUser} className="space-y-4 text-xs">
            <ErrorNotice message={formError} onDismiss={() => setFormError('')} />

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <FieldLabel htmlFor="mu-name" label="نام و نام خانوادگی">
                <input
                  id="mu-name"
                  type="text"
                  value={editingUser.name}
                  onChange={(e) =>
                    setEditingUser({ ...editingUser, name: e.target.value })
                  }
                  className="w-full h-10 rounded-[8px] border border-[#E5DDE1] bg-[#FCFAF8] px-3 font-bold"
                  required
                />
              </FieldLabel>

              <FieldLabel htmlFor="mu-kind" label="نوع حساب">
                <select
                  id="mu-kind"
                  value={editingUser.kind}
                  disabled={editingUser.id === 'adm-1'}
                  onChange={(e) =>
                    setEditingUser({
                      ...editingUser,
                      kind: e.target.value as 'staff' | 'customer',
                    })
                  }
                  className="w-full h-10 rounded-[8px] border border-[#E5DDE1] bg-[#FCFAF8] px-3"
                >
                  <option value="staff">همکار / مدیر پنل (Staff)</option>
                  <option value="customer">مشتری فروشگاه (Customer)</option>
                </select>
              </FieldLabel>

              <FieldLabel htmlFor="mu-mobile" label="شماره موبایل">
                <input
                  id="mu-mobile"
                  type="text"
                  dir="ltr"
                  value={editingUser.mobile}
                  onChange={(e) =>
                    setEditingUser({ ...editingUser, mobile: e.target.value })
                  }
                  placeholder="09123456789"
                  className="w-full h-10 rounded-[8px] border border-[#E5DDE1] bg-[#FCFAF8] px-3 text-left"
                />
              </FieldLabel>

              <FieldLabel htmlFor="mu-email" label="ایمیل">
                <input
                  id="mu-email"
                  type="email"
                  dir="ltr"
                  value={editingUser.email}
                  onChange={(e) =>
                    setEditingUser({ ...editingUser, email: e.target.value })
                  }
                  placeholder="name@beautyland.ir"
                  className="w-full h-10 rounded-[8px] border border-[#E5DDE1] bg-[#FCFAF8] px-3 text-left"
                />
              </FieldLabel>
            </div>

            {editingUser.kind === 'staff' && (
              <div className="p-3.5 rounded-[12px] border border-[#EAE2E6] bg-[#FCFAF8] space-y-3.5">
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <FieldLabel htmlFor="mu-username" label="نام کاربری ورود">
                    <input
                      id="mu-username"
                      type="text"
                      dir="ltr"
                      value={editingUser.username || ''}
                      onChange={(e) =>
                        setEditingUser({ ...editingUser, username: e.target.value })
                      }
                      placeholder="staff-seo"
                      className="w-full h-10 rounded-[8px] border border-[#E5DDE1] bg-white px-3 text-left"
                      required
                    />
                  </FieldLabel>

                  <FieldLabel htmlFor="mu-role" label="نقش دسترسی (Role)">
                    <select
                      id="mu-role"
                      value={editingUser.roleId || 'store_manager'}
                      disabled={editingUser.id === 'adm-1'}
                      onChange={(e) =>
                        setEditingUser({ ...editingUser, roleId: e.target.value })
                      }
                      className="w-full h-10 rounded-[8px] border border-[#E5DDE1] bg-white px-2.5"
                    >
                      {roles.map((r) => (
                        <option key={r.id} value={r.id}>
                          {r.label}
                        </option>
                      ))}
                    </select>
                  </FieldLabel>

                  <FieldLabel htmlFor="mu-pass" label="گذرواژه ورود">
                    <div className="flex items-center gap-1">
                      <div className="relative flex-1">
                        <input
                          id="mu-pass"
                          type={showPasscode ? 'text' : 'password'}
                          dir="ltr"
                          value={editingUser.passcode || ''}
                          onChange={(e) =>
                            setEditingUser({ ...editingUser, passcode: e.target.value })
                          }
                          className="w-full h-10 rounded-[8px] border border-[#E5DDE1] bg-white px-3 pl-8 text-left"
                          required
                        />
                        <button
                          type="button"
                          onClick={() => setShowPasscode((p) => !p)}
                          aria-label="نمایش/مخفی کردن رمز"
                          className="absolute left-2 top-1/2 -translate-y-1/2 text-[#6D666A]"
                        >
                          {showPasscode ? (
                            <EyeOff className="w-3.5 h-3.5" />
                          ) : (
                            <Eye className="w-3.5 h-3.5" />
                          )}
                        </button>
                      </div>
                      <button
                        type="button"
                        title="تولید رمز تصادفی"
                        onClick={() => {
                          setShowPasscode(true);
                          setEditingUser({
                            ...editingUser,
                            passcode: `bl-${Math.random().toString(36).slice(2, 8)}`,
                          });
                        }}
                        className="w-10 h-10 rounded-[8px] border border-[#E5DDE1] bg-white flex items-center justify-center hover:border-[#9E1E5D]"
                      >
                        <RefreshCw className="w-3.5 h-3.5 text-[#9E1E5D]" />
                      </button>
                    </div>
                  </FieldLabel>
                </div>

                {editingUser.id !== 'adm-1' && (
                  <div className="space-y-2 pt-2 border-t border-[#EAE2E6]">
                    <p className="font-extrabold text-[#171517] flex items-center gap-1.5">
                      <KeyRound className="w-3.5 h-3.5 text-[#9E1E5D]" />
                      <span>مجوزهای اضافی فردی (Permission Overrides)</span>
                    </p>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 max-h-44 overflow-y-auto pr-1">
                      {ALL_PERMISSIONS.map((perm) => {
                        const active = (editingUser.permissionOverrides || []).includes(perm);
                        return (
                          <label
                            key={perm}
                            className="flex items-center gap-2 p-1.5 rounded bg-white border border-[#EAE2E6] cursor-pointer text-[11px]"
                          >
                            <input
                              type="checkbox"
                              checked={active}
                              onChange={() => {
                                const cur = editingUser.permissionOverrides || [];
                                setEditingUser({
                                  ...editingUser,
                                  permissionOverrides: active
                                    ? cur.filter((x) => x !== perm)
                                    : [...cur, perm],
                                });
                              }}
                              className="accent-[#9E1E5D]"
                            />
                            <span>{PERMISSION_LABELS[perm]}</span>
                          </label>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <FieldLabel htmlFor="mu-status" label="وضعیت حساب">
                <select
                  id="mu-status"
                  value={editingUser.status}
                  disabled={editingUser.id === 'adm-1'}
                  onChange={(e) =>
                    setEditingUser({
                      ...editingUser,
                      status: e.target.value as 'active' | 'suspended',
                    })
                  }
                  className="w-full h-10 rounded-[8px] border border-[#E5DDE1] bg-[#FCFAF8] px-3"
                >
                  <option value="active">فعال</option>
                  <option value="suspended">معلق / مسدود شده</option>
                </select>
              </FieldLabel>

              <FieldLabel htmlFor="mu-notes" label="یادداشت مدیریتی">
                <input
                  id="mu-notes"
                  type="text"
                  value={editingUser.notes || ''}
                  onChange={(e) =>
                    setEditingUser({ ...editingUser, notes: e.target.value })
                  }
                  className="w-full h-10 rounded-[8px] border border-[#E5DDE1] bg-[#FCFAF8] px-3"
                />
              </FieldLabel>
            </div>

            <div className="flex justify-end gap-2 pt-3 border-t border-[#EAE2E6]">
              <button
                type="button"
                onClick={() => setEditingUser(null)}
                className="min-h-[40px] px-4 rounded-[8px] border border-[#E5DDE1] font-bold"
              >
                انصراف
              </button>
              <button
                type="submit"
                className="min-h-[40px] px-5 rounded-[8px] bg-[#9E1E5D] hover:bg-[#83194F] text-white font-bold"
              >
                ذخیره کاربر
              </button>
            </div>
          </form>
        )}
      </AdminModal>
    </div>
  );
};
