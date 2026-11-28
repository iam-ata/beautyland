import React, { useEffect } from 'react';
import { X } from 'lucide-react';
import { FilterSidebar } from './FilterSidebar';
import { ActiveFilterChips, buildActiveFilterChips } from './ActiveFilterChips';
import { useAnimatedPresence } from '@/hooks/useAnimatedPresence';
import { useStorefrontStore } from '@/stores/useStorefrontStore';
import { FilterState } from '@/types';
import { toFa } from '@/utils/formatters';

interface FilterDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  filterState: FilterState;
  onFilterChange: (updates: Partial<FilterState>) => void;
  onResetFilters: () => void;
  hideBrandsFilter?: boolean;
}

export const FilterDrawer: React.FC<FilterDrawerProps> = ({
  isOpen,
  onClose,
  filterState,
  onFilterChange,
  onResetFilters,
  hideBrandsFilter = false,
}) => {
  const { categories } = useStorefrontStore();
  const { shouldRender, isExiting } = useAnimatedPresence(isOpen, 230);
  const activeCount = buildActiveFilterChips(filterState, categories, onFilterChange).length;

  // Body scroll lock & Escape key per Comments 21 & 27
  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isOpen, onClose]);

  useEffect(() => {
    if (shouldRender) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = '';
    }
    return () => {
      document.body.style.overflow = '';
    };
  }, [shouldRender]);

  if (!shouldRender) return null;

  return (
    /* Responsive Drawer: Mobile full-height / bottom sheet, Tablet right drawer (High fidelity - shop filters- Tablet/mobile.png) */
    <div className={`fixed inset-0 z-50 lg:hidden ${isExiting ? 'pointer-events-none' : ''}`}>
      <div
        className={`fixed inset-0 bg-black/45 backdrop-blur-[1px] ${
          isExiting ? 'animate-fadeOut' : 'animate-fadeIn'
        }`}
        onClick={onClose}
      />

      <div
        className={`fixed inset-y-0 right-0 w-full md:w-[390px] bg-white shadow-2xl flex flex-col justify-between overflow-hidden ${
          isExiting ? 'animate-slideOutRight' : 'animate-slideInRight'
        }`}
      >
        {/* Top Bar matching shop filters- Tablet/mobile.png */}
        <div className="px-5 py-4 bg-white border-b border-[#EFEAEF] flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="text-sm font-extrabold text-[#171517]">
              فیلترها
            </span>
            {activeCount > 0 && (
              <span className="text-xs font-bold text-[#08794C]">
                ({toFa(activeCount)} مورد فعال)
              </span>
            )}
          </div>

          <button
            type="button"
            onClick={onClose}
            className="flex items-center gap-1.5 text-xs font-bold text-[#171517] bg-[#F4F2F3] hover:bg-[#EAE5E7] px-3 py-1.5 rounded-lg transition-colors"
          >
            <span>بستن</span>
            <X className="w-3.5 h-3.5" />
          </button>
        </div>

        {/* Scrollable Filter Body */}
        <div className="flex-1 overflow-y-auto px-5 py-4 pb-10 space-y-4">
          {activeCount > 0 && (
            <div className="bg-[#F6F5F6] rounded-[12px] p-3.5">
              <ActiveFilterChips
                filterState={filterState}
                onFilterChange={onFilterChange}
                onResetFilters={onResetFilters}
              />
            </div>
          )}

          <FilterSidebar
            filterState={filterState}
            onFilterChange={onFilterChange}
            onResetFilters={onResetFilters}
            hideBrandsFilter={hideBrandsFilter}
          />
        </div>
      </div>
    </div>
  );
};
