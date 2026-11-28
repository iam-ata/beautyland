import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowLeft, Command, FileText, Layers, Package, Search, ShoppingBag, X } from 'lucide-react';
import { useRouter } from '@/context/RouterContext';
import { useAuthStore } from '@/stores/useAuthStore';
import { useStorefrontStore } from '@/stores/useStorefrontStore';
import { canAccessAdminRoute, resolveUserPermissions } from '@/services/rbac';
import { ADMIN_MENU_GROUPS } from './adminMenu';

interface AdminCommandPaletteProps {
  isOpen: boolean;
  onClose: () => void;
}

interface PaletteItem {
  id: string;
  label: string;
  subtitle: string;
  path: string;
  category: 'بخش‌های ادمین' | 'محصولات' | 'سفارش‌ها' | 'نوشته‌ها و برگه‌ها';
  Icon: React.ElementType;
}

export const AdminCommandPalette: React.FC<AdminCommandPaletteProps> = ({
  isOpen,
  onClose,
}) => {
  const { navigate } = useRouter();
  const { user } = useAuthStore();
  const { products, orders, blogPosts, customPages, managedUsers, roles } =
    useStorefrontStore();
  const [query, setQuery] = useState('');
  const inputRef = useRef<HTMLInputElement>(null);

  const perms = useMemo(() => {
    const active = managedUsers.find((u) => u.id === user?.id);
    return resolveUserPermissions(active, roles);
  }, [managedUsers, roles, user?.id]);

  useEffect(() => {
    if (!isOpen) return;
    setQuery('');
    const t = setTimeout(() => inputRef.current?.focus(), 40);
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => {
      clearTimeout(t);
      window.removeEventListener('keydown', onKey);
    };
  }, [isOpen, onClose]);

  const items = useMemo<PaletteItem[]>(() => {
    const all: PaletteItem[] = [];

    for (const grp of ADMIN_MENU_GROUPS) {
      if (grp.path && (!grp.directKey || canAccessAdminRoute(perms, grp.directKey))) {
        all.push({
          id: `menu-${grp.id}`,
          label: grp.label,
          subtitle: grp.subtitle || grp.path,
          path: grp.path,
          category: 'بخش‌های ادمین',
          Icon: Command,
        });
      }
      for (const ch of grp.children || []) {
        if (!canAccessAdminRoute(perms, ch.id)) continue;
        all.push({
          id: `menu-${ch.id}`,
          label: `${grp.label} › ${ch.label}`,
          subtitle: ch.subtitle,
          path: ch.path,
          category: 'بخش‌های ادمین',
          Icon: Command,
        });
      }
    }

    if (perms.has('catalog.write') || perms.has('catalog.read')) {
      products.slice(0, 60).forEach((p) => {
        all.push({
          id: `prod-${p.id}`,
          label: p.title,
          subtitle: `${p.brand} · /${p.slug}`,
          path: `/admin/catalog/product/${p.id}`,
          category: 'محصولات',
          Icon: Package,
        });
      });
    }

    if (perms.has('orders.read')) {
      orders.slice(0, 30).forEach((ord) => {
        all.push({
          id: `ord-${ord.id}`,
          label: `سفارش #${ord.orderNumber} (${ord.customerName})`,
          subtitle: `${ord.city} · ${ord.mobile}`,
          path: '/admin/orders',
          category: 'سفارش‌ها',
          Icon: ShoppingBag,
        });
      });
    }

    if (perms.has('posts.manage')) {
      blogPosts.slice(0, 30).forEach((b) => {
        all.push({
          id: `post-${b.id}`,
          label: b.title,
          subtitle: `/blog/${b.slug}`,
          path: `/admin/catalog/post/${b.id}`,
          category: 'نوشته‌ها و برگه‌ها',
          Icon: FileText,
        });
      });
    }

    if (perms.has('pages.manage')) {
      customPages.forEach((pg) => {
        all.push({
          id: `page-${pg.id}`,
          label: pg.title,
          subtitle: `/page/${pg.slug}`,
          path: '/admin/pages',
          category: 'نوشته‌ها و برگه‌ها',
          Icon: Layers,
        });
      });
    }

    return all;
  }, [products, orders, blogPosts, customPages, perms]);

  const results = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return items.slice(0, 12);
    return items
      .filter((it) => `${it.label} ${it.subtitle} ${it.path}`.toLowerCase().includes(q))
      .slice(0, 16);
  }, [items, query]);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[70] flex items-start justify-center pt-16 px-4 text-right">
      <div
        className="fixed inset-0 bg-black/50 backdrop-blur-[2px]"
        onClick={onClose}
        aria-hidden="true"
      />
      <div
        role="dialog"
        aria-modal="true"
        aria-label="جستجوی سریع پنل مدیریت"
        className="relative z-10 w-full max-w-2xl bg-white rounded-[18px] border border-[#EAE2E6] shadow-2xl overflow-hidden"
      >
        <div className="px-4 py-3 border-b border-[#EFEAEF] flex items-center gap-3 bg-[#FCFAF8]">
          <Search className="w-4 h-4 text-[#9E1E5D] flex-shrink-0" aria-hidden="true" />
          <input
            ref={inputRef}
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="نام صفحه، محصول، سفارش، مقاله یا تنظیم مورد نظر را تایپ کنید..."
            className="flex-1 bg-transparent text-xs sm:text-sm font-bold text-[#171517] outline-none"
          />
          <button
            type="button"
            onClick={onClose}
            aria-label="بستن جستجوی سریع"
            className="w-8 h-8 rounded-[8px] border border-[#E5DDE1] bg-white text-[#595452] flex items-center justify-center"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="max-h-[62vh] overflow-y-auto divide-y divide-[#F5F0F2] p-2">
          {results.length === 0 ? (
            <p className="py-10 text-center text-xs text-[#6D666A]">
              موردی مطابق جستجوی شما یافت نشد.
            </p>
          ) : (
            results.map((item) => {
              const Icon = item.Icon;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    navigate(item.path);
                    onClose();
                  }}
                  className="w-full px-3.5 py-2.5 rounded-[10px] hover:bg-[#FFF0F7] text-right flex items-center justify-between gap-3 transition-colors group"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <span className="w-8 h-8 rounded-[8px] bg-[#FCFAF8] border border-[#EAE2E6] group-hover:border-[#F7B9D8] text-[#9E1E5D] flex items-center justify-center flex-shrink-0">
                      <Icon className="w-4 h-4" />
                    </span>
                    <div className="min-w-0">
                      <p className="text-xs font-extrabold text-[#171517] truncate">
                        {item.label}
                      </p>
                      <p className="text-[11px] text-[#6D666A] truncate">
                        {item.category} · {item.subtitle}
                      </p>
                    </div>
                  </div>
                  <ArrowLeft className="w-3.5 h-3.5 text-[#9E1E5D] opacity-0 group-hover:opacity-100 flex-shrink-0" />
                </button>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
};
