import React, { useMemo, useState } from 'react';
import { CalendarClock, CheckCircle2, Clock, Edit3, EyeOff, RefreshCw } from 'lucide-react';
import { useStorefrontStore } from '@/stores/useStorefrontStore';
import { useToastStore } from '@/stores/useToastStore';
import { useRouter } from '@/context/RouterContext';
import {
  formatTehranReadable,
  getPublishBadgeState,
  isCouponActiveAt,
  PublishBadgeInfo,
} from '@/services/scheduler';
import { toFa } from '@/utils/formatters';
import { AdminPanel, EmptyState, StatusBadge } from '../AdminPrimitives';

interface ScheduleRow {
  uid: string;
  entityType: 'product' | 'post' | 'page' | 'slide' | 'banner' | 'coupon';
  typeLabel: string;
  id: string;
  title: string;
  editPath: string;
  publishAt?: string;
  unpublishAt?: string;
  badge: PublishBadgeInfo;
}

export const AdminSchedulePanel: React.FC = () => {
  const {
    products,
    blogPosts,
    customPages,
    cms,
    coupons,
    upsertProduct,
    upsertBlogPost,
    upsertCustomPage,
    updateCms,
    upsertCoupon,
  } = useStorefrontStore();
  const { showToast } = useToastStore();
  const { navigate } = useRouter();

  const [stateFilter, setStateFilter] = useState<'all' | 'scheduled' | 'expired' | 'draft' | 'published'>('all');
  const [typeFilter, setTypeFilter] = useState<'all' | ScheduleRow['entityType']>('all');

  const rows = useMemo<ScheduleRow[]>(() => {
    const nowMs = Date.now();
    const list: ScheduleRow[] = [];

    products.forEach((p) => {
      list.push({
        uid: `product-${p.id}`,
        entityType: 'product',
        typeLabel: 'محصول',
        id: p.id,
        title: p.title,
        editPath: `/admin/catalog/product/${p.id}`,
        publishAt: p.publishAt,
        unpublishAt: p.unpublishAt,
        badge: getPublishBadgeState(p, nowMs),
      });
    });

    blogPosts.forEach((b) => {
      list.push({
        uid: `post-${b.id}`,
        entityType: 'post',
        typeLabel: 'مقاله مجله',
        id: b.id,
        title: b.title,
        editPath: `/admin/catalog/post/${b.id}`,
        publishAt: b.publishAt,
        unpublishAt: b.unpublishAt,
        badge: getPublishBadgeState(b, nowMs),
      });
    });

    customPages.forEach((pg) => {
      list.push({
        uid: `page-${pg.id}`,
        entityType: 'page',
        typeLabel: 'برگه',
        id: pg.id,
        title: pg.title,
        editPath: '/admin/pages',
        publishAt: pg.publishAt,
        unpublishAt: pg.unpublishAt,
        badge: getPublishBadgeState(pg, nowMs),
      });
    });

    cms.heroSlides.forEach((sl) => {
      list.push({
        uid: `slide-${sl.id}`,
        entityType: 'slide',
        typeLabel: 'اسلاید هیرو',
        id: sl.id,
        title: sl.title,
        editPath: '/admin/appearance/hero',
        publishAt: sl.publishAt,
        unpublishAt: sl.unpublishAt,
        badge: getPublishBadgeState(sl, nowMs),
      });
    });

    cms.promoBanners.forEach((bn) => {
      list.push({
        uid: `banner-${bn.id}`,
        entityType: 'banner',
        typeLabel: 'بنر تبلیغاتی',
        id: bn.id,
        title: bn.title,
        editPath: '/admin/appearance/banners',
        publishAt: bn.publishAt,
        unpublishAt: bn.unpublishAt,
        badge: getPublishBadgeState(bn, nowMs),
      });
    });

    coupons.forEach((c) => {
      const valid = isCouponActiveAt(c, nowMs);
      list.push({
        uid: `coupon-${c.id}`,
        entityType: 'coupon',
        typeLabel: 'کد تخفیف',
        id: c.id,
        title: `${c.code} (${c.description})`,
        editPath: `/admin/sales/coupon/${c.id}`,
        unpublishAt: c.expiresAt,
        badge: !c.active
          ? { state: 'draft', label: 'متوقف', tone: 'neutral' }
          : !valid
          ? { state: 'expired', label: 'منقضی‌شده', tone: 'warning' }
          : { state: 'published', label: 'فعال', tone: 'success' },
      });
    });

    // Sort scheduled & expired & drafts first for editorial triage
    const weight: Record<PublishBadgeInfo['state'], number> = {
      scheduled: 0,
      expired: 1,
      draft: 2,
      published: 3,
    };
    return list.sort((a, b) => weight[a.badge.state] - weight[b.badge.state]);
  }, [products, blogPosts, customPages, cms.heroSlides, cms.promoBanners, coupons]);

  const counts = useMemo(
    () => ({
      scheduled: rows.filter((r) => r.badge.state === 'scheduled').length,
      expired: rows.filter((r) => r.badge.state === 'expired').length,
      draft: rows.filter((r) => r.badge.state === 'draft').length,
      published: rows.filter((r) => r.badge.state === 'published').length,
    }),
    [rows]
  );

  const filtered = useMemo(
    () =>
      rows.filter((r) => {
        if (stateFilter !== 'all' && r.badge.state !== stateFilter) return false;
        if (typeFilter !== 'all' && r.entityType !== typeFilter) return false;
        return true;
      }),
    [rows, stateFilter, typeFilter]
  );

  const handleQuickPublishState = (
    row: ScheduleRow,
    targetState: 'published' | 'draft'
  ) => {
    if (row.entityType === 'product') {
      const target = products.find((p) => p.id === row.id);
      if (target) {
        upsertProduct({
          ...target,
          publishStatus: targetState,
          publishAt: targetState === 'published' ? undefined : target.publishAt,
          unpublishAt: targetState === 'published' ? undefined : target.unpublishAt,
        });
      }
    } else if (row.entityType === 'post') {
      const target = blogPosts.find((p) => p.id === row.id);
      if (target) {
        upsertBlogPost({
          ...target,
          publishStatus: targetState,
          publishAt: targetState === 'published' ? undefined : target.publishAt,
          unpublishAt: targetState === 'published' ? undefined : target.unpublishAt,
        });
      }
    } else if (row.entityType === 'page') {
      const target = customPages.find((p) => p.id === row.id);
      if (target) {
        upsertCustomPage({
          ...target,
          status: targetState,
          publishAt: targetState === 'published' ? undefined : target.publishAt,
          unpublishAt: targetState === 'published' ? undefined : target.unpublishAt,
        });
      }
    } else if (row.entityType === 'slide') {
      updateCms((prev) => ({
        ...prev,
        heroSlides: prev.heroSlides.map((s) =>
          s.id === row.id
            ? {
                ...s,
                publishStatus: targetState,
                publishAt: targetState === 'published' ? undefined : s.publishAt,
                unpublishAt: targetState === 'published' ? undefined : s.unpublishAt,
              }
            : s
        ),
      }));
    } else if (row.entityType === 'banner') {
      updateCms((prev) => ({
        ...prev,
        promoBanners: prev.promoBanners.map((b) =>
          b.id === row.id
            ? {
                ...b,
                publishStatus: targetState,
                publishAt: targetState === 'published' ? undefined : b.publishAt,
                unpublishAt: targetState === 'published' ? undefined : b.unpublishAt,
              }
            : b
        ),
      }));
    } else if (row.entityType === 'coupon') {
      const target = coupons.find((c) => c.id === row.id);
      if (target) {
        upsertCoupon({ ...target, active: targetState === 'published' });
      }
    }

    showToast(
      targetState === 'published'
        ? `«${row.title}» فوراً منتشر و فعال شد.`
        : `«${row.title}» به حالت پیش‌نویس/متوقف درآمد.`,
      'success'
    );
  };

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <div className="p-4 rounded-[14px] bg-white border border-[#EAE2E6]">
          <p className="text-[11px] text-[#6D666A] flex items-center gap-1.5">
            <Clock className="w-3.5 h-3.5 text-[#0369A1]" />
            <span>در صف زمان‌بندی</span>
          </p>
          <p className="text-lg font-black text-[#0369A1] mt-1">{toFa(counts.scheduled)}</p>
        </div>
        <div className="p-4 rounded-[14px] bg-white border border-[#EAE2E6]">
          <p className="text-[11px] text-[#6D666A] flex items-center gap-1.5">
            <CalendarClock className="w-3.5 h-3.5 text-[#D97706]" />
            <span>منقضی‌شده (توقف خودکار)</span>
          </p>
          <p className="text-lg font-black text-[#D97706] mt-1">{toFa(counts.expired)}</p>
        </div>
        <div className="p-4 rounded-[14px] bg-white border border-[#EAE2E6]">
          <p className="text-[11px] text-[#6D666A] flex items-center gap-1.5">
            <EyeOff className="w-3.5 h-3.5 text-[#595452]" />
            <span>پیش‌نویس / مخفی</span>
          </p>
          <p className="text-lg font-black text-[#595452] mt-1">{toFa(counts.draft)}</p>
        </div>
        <div className="p-4 rounded-[14px] bg-white border border-[#EAE2E6]">
          <p className="text-[11px] text-[#6D666A] flex items-center gap-1.5">
            <CheckCircle2 className="w-3.5 h-3.5 text-[#08794C]" />
            <span>منتشرشده روی سایت</span>
          </p>
          <p className="text-lg font-black text-[#08794C] mt-1">{toFa(counts.published)}</p>
        </div>
      </div>

      <AdminPanel
        title="تقویم و صف زمان‌بندی انتشار کمپین و محتوا (Asia/Tehran +۰۳:۳۰)"
        subtitle="مدیریت یکپارچه تاریخ شروع و پایان نمایش محصولات، مقالات، برگه‌ها، بنرها، اسلایدها و کوپن‌ها"
      >
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-[#F2ECEF]">
            <div className="flex flex-wrap gap-1.5">
              {(
                [
                  { id: 'all', label: `همه (${toFa(rows.length)})` },
                  { id: 'scheduled', label: `زمان‌بندی‌شده (${toFa(counts.scheduled)})` },
                  { id: 'expired', label: `منقضی‌شده (${toFa(counts.expired)})` },
                  { id: 'draft', label: `پیش‌نویس (${toFa(counts.draft)})` },
                  { id: 'published', label: `منتشرشده (${toFa(counts.published)})` },
                ] as const
              ).map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setStateFilter(t.id)}
                  className={`min-h-[34px] px-3 rounded-[8px] text-xs font-bold ${
                    stateFilter === t.id
                      ? 'bg-[#9E1E5D] text-white'
                      : 'bg-[#FCFAF8] border border-[#EAE2E6] text-[#595452]'
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>

            <select
              value={typeFilter}
              onChange={(e) => setTypeFilter(e.target.value as typeof typeFilter)}
              aria-label="فیلتر نوع آیتم"
              className="h-9 rounded-[8px] border border-[#E5DDE1] bg-[#FCFAF8] px-2.5 text-xs"
            >
              <option value="all">همه بخش‌ها</option>
              <option value="product">محصولات</option>
              <option value="post">مقالات مجله</option>
              <option value="page">برگه‌ها</option>
              <option value="slide">اسلایدر هیرو</option>
              <option value="banner">بنرهای تبلیغاتی</option>
              <option value="coupon">کدهای تخفیف</option>
            </select>
          </div>

          {filtered.length === 0 ? (
            <EmptyState
              title="موردی در این وضعیت یافت نشد"
              description="از داخل ویرایشگر محصول، مقاله، برگه یا بنر می‌توانید تاریخ شروع و انقضا تعیین کنید."
            />
          ) : (
            <div className="space-y-2.5">
              {filtered.map((r) => (
                <div
                  key={r.uid}
                  className="p-3.5 rounded-[12px] border border-[#EAE2E6] bg-[#FCFAF8] flex flex-wrap items-center justify-between gap-3"
                >
                  <div className="space-y-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <StatusBadge tone="neutral" label={r.typeLabel} />
                      <strong className="text-xs sm:text-sm font-black text-[#171517] truncate">
                        {r.title}
                      </strong>
                      <StatusBadge tone={r.badge.tone} label={r.badge.label} />
                    </div>
                    <p className="text-[11px] text-[#595452] flex flex-wrap gap-x-4 gap-y-1">
                      <span>شروع انتشار: {formatTehranReadable(r.publishAt)}</span>
                      <span>انقضا / توقف: {formatTehranReadable(r.unpublishAt)}</span>
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    {r.badge.state !== 'published' ? (
                      <button
                        type="button"
                        onClick={() => handleQuickPublishState(r, 'published')}
                        className="min-h-[34px] px-3 rounded-[8px] border border-[#B6E9CE] bg-[#EEFDF5] text-[#08794C] text-[11px] font-bold inline-flex items-center gap-1"
                      >
                        <RefreshCw className="w-3.5 h-3.5" />
                        <span>انتشار فوری</span>
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => handleQuickPublishState(r, 'draft')}
                        className="min-h-[34px] px-3 rounded-[8px] border border-[#E5DDE1] bg-white text-[#595452] text-[11px] font-bold inline-flex items-center gap-1 hover:border-[#B91C1C] hover:text-[#B91C1C]"
                      >
                        <EyeOff className="w-3.5 h-3.5" />
                        <span>پیش‌نویس</span>
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={() => navigate(r.editPath)}
                      className="min-h-[34px] px-3 rounded-[8px] border border-[#E5DDE1] bg-white hover:border-[#9E1E5D] text-xs font-bold inline-flex items-center gap-1"
                    >
                      <Edit3 className="w-3.5 h-3.5 text-[#9E1E5D]" />
                      <span>ویرایش</span>
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </AdminPanel>
    </div>
  );
};
