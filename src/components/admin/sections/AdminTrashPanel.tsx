import React, { useMemo, useState } from 'react';
import { RotateCcw, Search, Trash2 } from 'lucide-react';
import { useOpsActivityStore } from '@/stores/useOpsActivityStore';
import { useStorefrontStore } from '@/stores/useStorefrontStore';
import { useToastStore } from '@/stores/useToastStore';
import { TrashEntityType } from '@/types';
import { toFa } from '@/utils/formatters';
import { AdminModal, AdminPanel, EmptyState, StatusBadge } from '../AdminPrimitives';

const ENTITY_LABELS: Record<TrashEntityType, string> = {
  product: 'محصول',
  category: 'دسته‌بندی',
  brand: 'برند',
  post: 'نوشته مجله',
  page: 'برگه',
  coupon: 'کد تخفیف',
  review: 'دیدگاه',
  question: 'پرسش محصول',
  form: 'فرم اختصاصی',
};

export const AdminTrashPanel: React.FC = () => {
  const { trashItems, removeTrashEntry, emptyTrash } = useOpsActivityStore();
  const { restoreFromTrash } = useStorefrontStore();
  const { showToast } = useToastStore();

  const [typeFilter, setTypeFilter] = useState<'all' | TrashEntityType>('all');
  const [search, setSearch] = useState('');
  const [confirmEmptyOpen, setConfirmEmptyOpen] = useState(false);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return trashItems.filter((item) => {
      if (typeFilter !== 'all' && item.entityType !== typeFilter) return false;
      if (q && !`${item.title} ${item.subtitle || ''}`.toLowerCase().includes(q)) {
        return false;
      }
      return true;
    });
  }, [trashItems, typeFilter, search]);

  return (
    <div className="space-y-5">
      <AdminPanel
        title={`زباله‌دان و بازیابی موارد حذف‌شده (${toFa(trashItems.length)} مورد)`}
        subtitle="تمام موارد حذف‌شده ابتدا به زباله‌دان منتقل می‌شوند تا امکان بازگردانی کامل آن‌ها وجود داشته باشد"
        actions={
          trashItems.length > 0 && (
            <button
              type="button"
              onClick={() => setConfirmEmptyOpen(true)}
              className="min-h-[38px] px-3.5 rounded-[8px] border border-[#FCA5A5] bg-[#FEE2E2] hover:bg-[#FCA5A5]/40 text-[#B91C1C] text-xs font-bold inline-flex items-center gap-1.5"
            >
              <Trash2 className="w-4 h-4" />
              <span>تخلیه کامل زباله‌دان</span>
            </button>
          )
        }
      >
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap gap-1.5">
              <button
                type="button"
                onClick={() => setTypeFilter('all')}
                className={`min-h-[34px] px-3 rounded-[8px] text-[11px] font-bold border ${
                  typeFilter === 'all'
                    ? 'bg-[#171517] border-[#171517] text-white'
                    : 'bg-white border-[#EAE2E6] text-[#595452]'
                }`}
              >
                همه ({toFa(trashItems.length)})
              </button>
              {(Object.keys(ENTITY_LABELS) as TrashEntityType[]).map((kind) => {
                const count = trashItems.filter((t) => t.entityType === kind).length;
                if (count === 0) return null;
                return (
                  <button
                    key={kind}
                    type="button"
                    onClick={() => setTypeFilter(kind)}
                    className={`min-h-[34px] px-3 rounded-[8px] text-[11px] font-bold border ${
                      typeFilter === kind
                        ? 'bg-[#9E1E5D] border-[#9E1E5D] text-white'
                        : 'bg-white border-[#EAE2E6] text-[#595452]'
                    }`}
                  >
                    {ENTITY_LABELS[kind]} ({toFa(count)})
                  </button>
                );
              })}
            </div>

            <div className="relative w-full sm:w-64">
              <Search
                className="w-4 h-4 text-[#6D666A] absolute right-3 top-1/2 -translate-y-1/2"
                aria-hidden="true"
              />
              <input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="جستجو در زباله‌دان..."
                className="w-full h-9 rounded-[8px] border border-[#E5DDE1] bg-[#FCFAF8] pr-9 pl-3 text-xs"
              />
            </div>
          </div>

          {filtered.length === 0 ? (
            <EmptyState
              title="زباله‌دان خالی است"
              description="هیچ مورد حذف‌شده‌ای مطابق این فیلتر وجود ندارد."
            />
          ) : (
            <div className="space-y-2.5">
              {filtered.map((item) => (
                <div
                  key={item.id}
                  className="p-3.5 rounded-[12px] border border-[#EAE2E6] bg-[#FCFAF8] flex flex-wrap items-center justify-between gap-3 text-xs"
                >
                  <div className="space-y-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <StatusBadge
                        tone="neutral"
                        label={ENTITY_LABELS[item.entityType]}
                        hideIcon
                      />
                      <strong className="text-[#171517] font-extrabold">
                        {item.title}
                      </strong>
                    </div>
                    <p className="text-[11px] text-[#6D666A]">
                      {item.subtitle ? `${item.subtitle} · ` : ''}حذف‌شده در{' '}
                      {item.deletedAt} توسط {item.deletedBy}
                    </p>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        if (restoreFromTrash(item.id)) {
                          showToast(`«${item.title}» با موفقیت بازیابی شد.`, 'success');
                        }
                      }}
                      className="min-h-[36px] px-3 rounded-[8px] bg-[#EEFDF5] border border-[#B6E9CE] text-[#08794C] hover:bg-[#D1FAE5] font-bold inline-flex items-center gap-1.5"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                      <span>بازگردانی</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        removeTrashEntry(item.id);
                        showToast('مورد به‌صورت دائمی پاک شد.', 'warning');
                      }}
                      className="min-h-[36px] px-3 rounded-[8px] border border-[#FCA5A5] bg-white hover:bg-[#FEE2E2] text-[#B91C1C] font-bold"
                    >
                      حذف دائم
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </AdminPanel>

      <AdminModal
        isOpen={confirmEmptyOpen}
        onClose={() => setConfirmEmptyOpen(false)}
        title="تخلیه کامل زباله‌دان"
        maxWidthClass="max-w-md"
      >
        <div className="space-y-4 text-xs">
          <p className="text-[#595452] leading-relaxed">
            آیا مطمئن هستید؟ با تخلیه کامل زباله‌دان، تمام {toFa(trashItems.length)}{' '}
            مورد ذخیره‌شده به‌صورت دائمی حذف می‌شوند و قابل بازیابی نخواهند بود.
          </p>
          <div className="flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={() => setConfirmEmptyOpen(false)}
              className="min-h-[38px] px-4 rounded-[8px] border border-[#E5DDE1] font-bold"
            >
              انصراف
            </button>
            <button
              type="button"
              onClick={() => {
                emptyTrash();
                setConfirmEmptyOpen(false);
                showToast('زباله‌دان به‌طور کامل تخلیه شد.', 'warning');
              }}
              className="min-h-[38px] px-4 rounded-[8px] bg-[#B91C1C] text-white font-bold"
            >
              تخلیه دائمی
            </button>
          </div>
        </div>
      </AdminModal>
    </div>
  );
};
