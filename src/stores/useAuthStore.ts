import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { AdminPermission, ManagedUser, UserProfile } from '@/types';
import { getNowShamsiLabel } from '@/utils/formatters';
import { normalizeMobileNumber } from '@/utils/storefrontHelpers';
import { authenticateStaffCredentials, resolveUserPermissions } from '@/services/rbac';
import {
  ApiError,
  apiRequest,
  ensureCsrfCookie,
  getStoredToken,
  isApiEnabled,
  setStoredToken,
} from '@/services/apiClient';
import { mapApiUserToProfile, mapBackendPermissionsToFrontend } from '@/services/apiMappers';
import { useOpsActivityStore } from './useOpsActivityStore';
import { useStorefrontStore } from './useStorefrontStore';
import { useToastStore } from './useToastStore';

export type UserRole = 'customer' | 'admin';

interface AuthResult {
  ok: boolean;
  error?: string;
}

interface OtpRequestResult {
  ok: boolean;
  ttlSeconds?: number;
  error?: string;
}

interface AuthResponsePayload {
  user: Record<string, unknown>;
  token?: string;
}

interface AuthState {
  user: UserProfile | null;
  permissions: AdminPermission[];
  isAuthenticated: boolean;
  role: UserRole;
  isAdmin: boolean;
  impersonatedFromId?: string;
  requestOtp: (mobile: string) => Promise<OtpRequestResult>;
  verifyOtp: (mobile: string, code: string) => Promise<AuthResult>;
  login: (mobile: string, name?: string, email?: string) => AuthResult;
  loginAsStaff: (identifier: string, passcode: string) => Promise<AuthResult>;
  loginAsAdmin: (identity?: string, passcode?: string) => Promise<AuthResult>;
  refreshSession: () => Promise<void>;
  switchStaffSession: (targetUserId: string) => AuthResult;
  exitQuickPreview: () => void;
  logout: () => Promise<void>;
  updateUser: (profile: Partial<UserProfile>) => Promise<void>;
}

export const useAuthStore = create<AuthState>()(
  persist(
    (set, get) => ({
      user: null,
      permissions: [],
      isAuthenticated: false,
      role: 'customer',
      isAdmin: false,
      impersonatedFromId: undefined,

      requestOtp: async (mobile) => {
        const cleaned = normalizeMobileNumber(mobile);
        if (!/^09\d{9}$/.test(cleaned)) {
          return { ok: false, error: 'لطفاً شماره موبایل معتبر ۱۱ رقمی با ۰۹ وارد کنید.' };
        }
        if (!isApiEnabled()) {
          return { ok: true, ttlSeconds: 120 };
        }
        try {
          await ensureCsrfCookie();
          const res = await apiRequest<{ ttl_seconds?: number }>('/auth/otp/request', {
            method: 'POST',
            body: { mobile: cleaned },
          });
          useToastStore.getState().showToast('کد یکبارمصرف ارسال شد.', 'success', 3500);
          return { ok: true, ttlSeconds: res?.ttl_seconds ?? 120 };
        } catch (err) {
          const msg = err instanceof ApiError ? err.detail : 'خطا در ارسال کد تایید.';
          useToastStore.getState().showToast(msg, 'error', 4500);
          return { ok: false, error: msg };
        }
      },

      verifyOtp: async (mobile, code) => {
        const cleaned = normalizeMobileNumber(mobile);
        if (!isApiEnabled()) {
          return get().login(cleaned);
        }
        try {
          await ensureCsrfCookie();
          const res = await apiRequest<AuthResponsePayload>('/auth/otp/verify', {
            method: 'POST',
            body: { mobile: cleaned, code: code.trim() },
          });
          if (res?.token) {
            setStoredToken(res.token);
          }
          const rawUser = res.user;
          const roleVal = typeof rawUser.role === 'string' ? rawUser.role : 'customer';
          const isStaff = roleVal !== 'customer';
          const rawPerms = Array.isArray(rawUser.permissions)
            ? rawUser.permissions.filter((p): p is string => typeof p === 'string')
            : [];
          const mappedPerms = isStaff ? mapBackendPermissionsToFrontend(roleVal, rawPerms) : [];
          const profile = mapApiUserToProfile(rawUser);

          set({
            isAuthenticated: true,
            role: isStaff ? 'admin' : 'customer',
            isAdmin: isStaff,
            permissions: mappedPerms,
            impersonatedFromId: undefined,
            user: profile,
          });

          await useStorefrontStore.getState().hydrateCustomerPortalFromApi();
          if (isStaff) {
            await useStorefrontStore.getState().hydrateAdminFromApi();
          }

          useToastStore.getState().showToast('با موفقیت وارد حساب کاربری خود شدید.', 'success', 4000);
          return { ok: true };
        } catch (err) {
          const msg = err instanceof ApiError ? err.detail : 'کد تایید نامعتبر یا منقضی است.';
          return { ok: false, error: msg };
        }
      },

      login: (mobile, name, email) => {
        const norm = normalizeMobileNumber(mobile);
        if (!/^09\d{9}$/.test(norm)) {
          return { ok: false, error: 'شماره موبایل معتبر وارد کنید.' };
        }
        if (isApiEnabled()) {
          return {
            ok: false,
            error: 'لطفاً ورود را از طریق دریافت و تایید کد ۶ رقمی پیامکی انجام دهید.',
          };
        }

        const store = useStorefrontStore.getState();
        const existing =
          store.managedUsers.find(
            (u) => u.kind === 'customer' && normalizeMobileNumber(u.mobile) === norm
          ) ||
          store.managedUsers.find((u) => normalizeMobileNumber(u.mobile) === norm);

        if (existing && existing.status === 'suspended') {
          const msg = 'حساب کاربری شما مسدود یا معلق شده است و امکان ورود ندارد.';
          useToastStore.getState().showToast(msg, 'error', 5000);
          return { ok: false, error: msg };
        }

        const nowLabel = getNowShamsiLabel();
        const matchingOrdersCount = store.orders.filter(
          (o) => normalizeMobileNumber(o.mobile) === norm
        ).length;

        let resolvedUser: ManagedUser;
        if (existing) {
          resolvedUser = {
            ...existing,
            name: name?.trim() || existing.name,
            email: email?.trim() || existing.email,
            lastLoginAt: nowLabel,
          };
          store.upsertManagedUser(resolvedUser);
        } else {
          resolvedUser = {
            id: `usr-${Date.now()}`,
            name: name?.trim() || 'مشتری بیوتی لند',
            mobile: norm,
            email: email?.trim() || '',
            username: norm,
            passcode: '',
            roleId: '',
            kind: 'customer',
            status: 'active',
            createdAt: nowLabel,
            lastLoginAt: nowLabel,
          };
          store.upsertManagedUser(resolvedUser);
        }

        set({
          isAuthenticated: true,
          role: 'customer',
          isAdmin: false,
          permissions: [],
          impersonatedFromId: undefined,
          user: {
            id: resolvedUser.id,
            name: resolvedUser.name,
            mobile: resolvedUser.mobile || norm,
            email: resolvedUser.email,
            address: '',
            city: '',
            ordersCount: matchingOrdersCount,
          },
        });

        useOpsActivityStore.getState().recordAudit({
          actorId: resolvedUser.id,
          actorName: resolvedUser.name,
          actorRole: 'مشتری',
          action: 'login',
          targetType: 'user',
          targetId: resolvedUser.id,
          summary: `ورود مشتری (${resolvedUser.mobile}) به فروشگاه`,
        });

        return { ok: true };
      },

      loginAsStaff: async (identifier, passcode) => {
        if (isApiEnabled()) {
          try {
            await ensureCsrfCookie();
            const res = await apiRequest<AuthResponsePayload>('/auth/admin/login', {
              method: 'POST',
              body: { identity: identifier.trim(), password: passcode },
            });
            if (res?.token) {
              setStoredToken(res.token);
            }
            const rawUser = res.user;
            const roleVal = typeof rawUser.role === 'string' ? rawUser.role : 'customer';
            const rawPerms = Array.isArray(rawUser.permissions)
              ? rawUser.permissions.filter((p): p is string => typeof p === 'string')
              : [];
            const mappedPerms = mapBackendPermissionsToFrontend(roleVal, rawPerms);
            const profile = mapApiUserToProfile(rawUser);

            set({
              isAuthenticated: true,
              role: 'admin',
              isAdmin: true,
              permissions: mappedPerms,
              impersonatedFromId: undefined,
              user: profile,
            });

            await useStorefrontStore.getState().hydrateAdminFromApi();
            useToastStore.getState().showToast(`خوش آمدید ${profile.name}`, 'success', 4000);
            return { ok: true };
          } catch (err) {
            const msg =
              err instanceof ApiError ? err.detail : 'نام کاربری یا گذرواژه همکار نادرست است.';
            useToastStore.getState().showToast(msg, 'error', 4500);
            return { ok: false, error: msg };
          }
        }

        const store = useStorefrontStore.getState();
        const authRes = authenticateStaffCredentials(store.managedUsers, identifier, passcode);
        if (!authRes.ok || !authRes.user) {
          useToastStore
            .getState()
            .showToast(authRes.error || 'خطا در ورود همکار', 'error', 4000);
          return { ok: false, error: authRes.error };
        }

        const matchedStaff = authRes.user;
        const nowLabel = getNowShamsiLabel();
        store.upsertManagedUser({ ...matchedStaff, lastLoginAt: nowLabel });

        const perms = Array.from(resolveUserPermissions(matchedStaff, store.roles));
        set({
          isAuthenticated: true,
          role: 'admin',
          isAdmin: true,
          permissions: perms,
          impersonatedFromId: undefined,
          user: {
            id: matchedStaff.id,
            name: matchedStaff.name,
            username: matchedStaff.username,
            roleId: matchedStaff.roleId,
            mobile: matchedStaff.mobile,
            email: matchedStaff.email,
            address: '',
            city: '',
            ordersCount: 0,
          },
        });
        return { ok: true };
      },

      loginAsAdmin: async (identity = '', passcode = '') =>
        get().loginAsStaff(identity, passcode),

      refreshSession: async () => {
        if (!isApiEnabled()) return;
        const token = getStoredToken();
        if (!token && !get().isAuthenticated) return;
        try {
          const rawUser = await apiRequest<Record<string, unknown>>('/auth/me');
          const roleVal = typeof rawUser.role === 'string' ? rawUser.role : 'customer';
          const isStaff = roleVal !== 'customer';
          const rawPerms = Array.isArray(rawUser.permissions)
            ? rawUser.permissions.filter((p): p is string => typeof p === 'string')
            : [];
          const mappedPerms = isStaff ? mapBackendPermissionsToFrontend(roleVal, rawPerms) : [];
          const profile = mapApiUserToProfile(rawUser);

          set({
            isAuthenticated: true,
            role: isStaff ? 'admin' : 'customer',
            isAdmin: isStaff,
            permissions: mappedPerms,
            user: profile,
          });
          await useStorefrontStore.getState().hydrateCustomerPortalFromApi();
          if (isStaff) {
            await useStorefrontStore.getState().hydrateAdminFromApi();
          }
        } catch (err) {
          if (err instanceof ApiError && (err.status === 401 || err.status === 403)) {
            setStoredToken(null);
            set({
              isAuthenticated: false,
              role: 'customer',
              isAdmin: false,
              permissions: [],
              impersonatedFromId: undefined,
              user: null,
            });
          }
        }
      },

      switchStaffSession: (targetUserId) => {
        if (isApiEnabled()) {
          return {
            ok: false,
            error: 'در محیط واقعی دیتابیس، تغییر نشست فقط با ورود مستقیم کاربر مجاز است.',
          };
        }

        const current = get();
        const store = useStorefrontStore.getState();
        const currentManaged = store.managedUsers.find((u) => u.id === current.user?.id);
        const currentPerms = resolveUserPermissions(currentManaged, store.roles);
        if (!current.isAdmin || !currentPerms.has('users_roles.manage')) {
          return { ok: false, error: 'دسترسی تعویض جلسه همکار را ندارید.' };
        }
        const target = store.managedUsers.find(
          (u) => u.id === targetUserId && u.kind === 'staff'
        );
        if (!target || target.status !== 'active') {
          return { ok: false, error: 'همکار انتخابی فعال نیست.' };
        }
        const targetPerms = Array.from(resolveUserPermissions(target, store.roles));
        set({
          isAuthenticated: true,
          role: 'admin',
          isAdmin: true,
          permissions: targetPerms,
          impersonatedFromId: current.impersonatedFromId || current.user?.id,
          user: {
            id: target.id,
            name: target.name,
            username: target.username,
            roleId: target.roleId,
            mobile: target.mobile,
            email: target.email,
            address: current.user?.address || '',
            city: current.user?.city || '',
            ordersCount: 0,
          },
        });
        return { ok: true };
      },

      exitQuickPreview: () => {
        const originId = get().impersonatedFromId;
        if (!originId) return;
        const store = useStorefrontStore.getState();
        const orig = store.managedUsers.find(
          (u) => u.id === originId && u.kind === 'staff' && u.status === 'active'
        );
        if (!orig) return;
        set({
          impersonatedFromId: undefined,
          permissions: Array.from(resolveUserPermissions(orig, store.roles)),
          user: {
            id: orig.id,
            name: orig.name,
            username: orig.username,
            roleId: orig.roleId,
            mobile: orig.mobile,
            email: orig.email,
            address: get().user?.address || '',
            city: get().user?.city || '',
            ordersCount: 0,
          },
        });
      },

      logout: async () => {
        if (isApiEnabled() && getStoredToken()) {
          try {
            await apiRequest('/auth/logout', { method: 'POST' });
          } catch {
            // Proceed to clear local session cleanly regardless of token expiry
          }
        }
        setStoredToken(null);
        set({
          isAuthenticated: false,
          role: 'customer',
          isAdmin: false,
          permissions: [],
          impersonatedFromId: undefined,
          user: null,
        });
        useToastStore.getState().showToast('از حساب کاربری خود خارج شدید.', 'info', 4000);
      },

      updateUser: async (profile) => {
        if (isApiEnabled()) {
          try {
            const updatedRaw = await apiRequest<Record<string, unknown>>('/me/profile', {
              method: 'PUT',
              body: {
                name: profile.name,
                email: profile.email || null,
                city: profile.city || null,
                address: profile.address || null,
              },
            });
            const mapped = mapApiUserToProfile(updatedRaw);
            set((state) => ({
              user: state.user ? { ...state.user, ...mapped } : mapped,
            }));
            useToastStore
              .getState()
              .showToast('اطلاعات کاربری در دیتابیس با موفقیت ذخیره شد.', 'success', 4000);
            return;
          } catch (err) {
            const msg = err instanceof ApiError ? err.detail : 'خطا در ذخیره اطلاعات پروفایل.';
            useToastStore.getState().showToast(msg, 'error', 4500);
            throw err;
          }
        }

        set((state) => ({
          user: state.user ? { ...state.user, ...profile } : null,
        }));
        useToastStore
          .getState()
          .showToast('اطلاعات کاربری با موفقیت به‌روزرسانی شد.', 'success', 4000);
      },
    }),
    {
      name: 'beauty-land-auth-v2',
    }
  )
);
