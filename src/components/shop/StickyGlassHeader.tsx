import React, { useState, useEffect, useRef } from 'react';
import { ArrowUpDown, SlidersHorizontal, X } from 'lucide-react';
import { FilterState } from '@/types';
import { useStorefrontStore } from '@/stores/useStorefrontStore';
import { useAnimatedPresence } from '@/hooks/useAnimatedPresence';

interface StickyGlassHeaderProps {
  totalResults: number;
  filterState: FilterState;
  onFilterChange: (updates: Partial<FilterState>) => void;
  onOpenMobileFilters: () => void;
  title?: string;
  activeCategoryTitle?: string;
  activeChipsSlot?: React.ReactNode;
}

export const StickyGlassHeader: React.FC<StickyGlassHeaderProps> = ({
  totalResults,
  filterState,
  onFilterChange,
  onOpenMobileFilters,
  title,
  activeCategoryTitle,
  activeChipsSlot,
}) => {
  const { cms } = useStorefrontStore();
  const [isSortOpen, setIsSortOpen] = useState(false);
  const sortPresence = useAnimatedPresence(isSortOpen, 210);
  const sortRef = useRef<HTMLDivElement>(null);

  const sortOptions: { id: FilterState['sortBy']; label: string }[] = [
    { id: 'popular', label: 'محبوب‌ترین' },
    { id: 'highest-discount', label: 'بیشترین تخفیف' },
    { id: 'newest', label: 'جدیدترین' },
    { id: 'cheapest', label: 'کمترین قیمت' },
    { id: 'expensive', label: 'بیشترین قیمت' },
    { id: 'most-viewed', label: 'پربازدیدترین' },
  ];

  const activeSortLabel =
    sortOptions.find((o) => o.id === filterState.sortBy)?.label || 'مرتب‌سازی براساس';

  useEffect(() => {
    const handleOutside = (e: MouseEvent) => {
      if (sortRef.current && !sortRef.current.contains(e.target as Node)) {
        setIsSortOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, []);

  const heading = title
    ? title
    : activeCategoryTitle
    ? activeCategoryTitle
    : 'فروشگاه';

  return (
    /* Sticky glass header container named `glass-head` matching High fidelity - shop / sort popop across Desktop, Tablet, Mobile */
    <>
      {sortPresence.shouldRender && (
        <div
          aria-hidden="true"
          className={`hidden md:block fixed inset-0 bg-black/30 z-[45] ${
            sortPresence.isExiting ? 'animate-fadeOut pointer-events-none' : 'animate-fadeIn'
          }`}
          onClick={() => setIsSortOpen(false)}
        />
      )}

      <div
        className={`glass-head sticky top-[58px] md:top-[64px] border-b border-[#EAE2E6]/80 transition-all ${
          sortPresence.shouldRender
            ? 'z-50 bg-white'
            : `z-30 ${
                cms.rules.stickyFilterBlur
                  ? 'bg-white/90 backdrop-blur-[12px]'
                  : 'bg-white'
              }`
        }`}
      >
        {sortPresence.shouldRender && (
          <div
            aria-hidden="true"
            className={`hidden md:block absolute inset-0 bg-black/30 z-10 ${
              sortPresence.isExiting ? 'animate-fadeOut pointer-events-none' : 'animate-fadeIn'
            }`}
            onClick={() => setIsSortOpen(false)}
          />
        )}
        <div className="figma-container py-3.5 md:py-4 space-y-3">
          {/* Top Bar Row (Desktop/Tablet: single horizontal bar; Mobile: Title+Count row 1 & Filter/Sort row 2) */}
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
            <div className="flex items-center justify-between gap-3">
              <h1 className="text-base sm:text-xl font-black text-[#171517]">
                {heading}
              </h1>
              <span className="md:hidden text-xs font-medium text-[#7A7477]">
                {totalResults.toLocaleString('fa-IR')} محصول
              </span>
            </div>

            <div className="flex items-center justify-between md:justify-end gap-2.5 sm:gap-3">
              <span className="hidden md:inline text-xs font-medium text-[#7A7477] ml-1">
                {totalResults.toLocaleString('fa-IR')} محصول
              </span>

              {/* Tablet & Mobile Filter Trigger Button (Matching High fidelity - shop- Tablet/Mobile.png) */}
              <button
                type="button"
                onClick={onOpenMobileFilters}
                className="lg:hidden inline-flex items-center gap-1.5 px-4 py-2 rounded-[8px] bg-[#9E1E5D] hover:bg-[#83194F] text-white text-xs font-bold transition-colors"
              >
                <span>فیلترها</span>
                <SlidersHorizontal className="w-3.5 h-3.5" />
              </button>

              {/* Sort Dropdown Trigger (Pink outline + text matching filters.png & sort popop - desktop.png) */}
              <div className={`relative ${sortPresence.shouldRender ? 'z-30' : ''}`} ref={sortRef}>
                <button
                  type="button"
                  onClick={() => setIsSortOpen((p) => !p)}
                  className="inline-flex items-center justify-between gap-2 px-3.5 py-2 min-w-[152px] rounded-[8px] bg-white text-xs font-bold transition-colors border border-[#C03479] text-[#C03479]"
                >
                  <span>
                    {filterState.sortBy === 'popular'
                      ? 'مرتب‌سازی براساس'
                      : activeSortLabel}
                  </span>
                  <ArrowUpDown className="w-3.5 h-3.5 text-[#C03479]" />
                </button>

                {/* Desktop/Tablet Popover Dropdown (Flush centered list matching sort popop - desktop.png) */}
                {sortPresence.shouldRender && (
                  <div
                    className={`hidden md:block absolute left-0 top-full mt-1 w-full min-w-[164px] bg-white rounded-b-[14px] rounded-t-[6px] border border-[#EAE2E6] shadow-[0_14px_34px_rgba(23,21,23,0.14)] py-2 z-50 ${
                      sortPresence.isExiting
                        ? 'animate-modalOut pointer-events-none'
                        : 'animate-modalIn'
                    }`}
                  >
                    {sortOptions.map((opt) => {
                      const isActive = filterState.sortBy === opt.id;
                      return (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() => {
                            onFilterChange({ sortBy: opt.id });
                            setIsSortOpen(false);
                          }}
                          className={`w-full px-3 py-2 text-center text-xs transition-colors ${
                            isActive
                              ? 'text-[#171517] font-extrabold bg-[#FAF7F8]'
                              : 'text-[#6E676B] font-medium hover:bg-[#FCFAF8] hover:text-[#C03479]'
                          }`}
                        >
                          {opt.label}
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Active Filter Chips Row inside Toolbar (Matching shop_desktop_1_0.png & search_desktop_0.png) */}
          {activeChipsSlot}
        </div>
      </div>

      {/* Mobile Bottom Sheet Sort Drawer placed outside backdrop-filter stacking context so z-50 overlays Header cleanly */}
      {sortPresence.shouldRender && (
        <div
          className={`md:hidden fixed inset-0 z-50 ${
            sortPresence.isExiting ? 'pointer-events-none' : ''
          }`}
        >
          <div
            className={`fixed inset-0 bg-black/50 backdrop-blur-[1px] ${
              sortPresence.isExiting ? 'animate-fadeOut' : 'animate-fadeIn'
            }`}
            onClick={() => setIsSortOpen(false)}
          />
          <div
            className={`fixed bottom-0 inset-x-0 bg-white rounded-t-[24px] p-5 pb-8 space-y-2 shadow-2xl ${
              sortPresence.isExiting ? 'animate-toastOutDown' : 'animate-toastInUp'
            }`}
          >
            <div className="relative flex items-center justify-center py-2">
              <span className="text-sm font-extrabold text-[#C03479] flex items-center gap-1.5">
                <span>مرتب‌سازی براساس</span>
                <ArrowUpDown className="w-4 h-4" />
              </span>
              <button
                type="button"
                onClick={() => setIsSortOpen(false)}
                className="absolute left-0 top-1 w-8 h-8 rounded-lg bg-[#F4F2F3] text-[#171517] flex items-center justify-center"
                aria-label="بستن"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="space-y-1 pt-1">
              {sortOptions.map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => {
                    onFilterChange({ sortBy: opt.id });
                    setIsSortOpen(false);
                  }}
                  className={`w-full py-3 text-center text-xs transition-colors ${
                    filterState.sortBy === opt.id
                      ? 'text-[#171517] font-extrabold'
                      : 'text-[#6E676B] font-medium'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>
        </div>
      )}
    </>
  );
};
