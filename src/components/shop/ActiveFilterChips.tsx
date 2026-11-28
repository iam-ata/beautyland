import React from 'react';
import { X } from 'lucide-react';
import { Category, FilterState } from '@/types';
import { useStorefrontStore } from '@/stores/useStorefrontStore';

export interface ActiveChipItem {
  label: string;
  onRemove: () => void;
}

/**
 * Builds active filter chip descriptors shared between StickyGlassHeader and FilterDrawer.
 */
export function buildActiveFilterChips(
  filterState: FilterState,
  categories: Category[],
  onFilterChange: (updates: Partial<FilterState>) => void
): ActiveChipItem[] {
  const chips: ActiveChipItem[] = [];

  if (filterState.categorySlug) {
    const cat = categories.find((c) => c.slug === filterState.categorySlug);
    chips.push({
      label: `دسته: ${cat ? cat.title : filterState.categorySlug}`,
      onRemove: () =>
        onFilterChange({ categorySlug: undefined, subCategorySlug: undefined }),
    });
  }

  if (filterState.subCategorySlug) {
    const parentCat = categories.find((c) => c.slug === filterState.categorySlug);
    const sub = parentCat?.subCategories.find(
      (s) => s.slug === filterState.subCategorySlug
    );
    chips.push({
      label: `زیردسته: ${sub ? sub.title : filterState.subCategorySlug}`,
      onRemove: () => onFilterChange({ subCategorySlug: undefined }),
    });
  }

  if (filterState.brand) {
    chips.push({
      label: `برند: ${filterState.brand}`,
      onRemove: () => onFilterChange({ brand: undefined }),
    });
  }

  if (filterState.skinType) {
    chips.push({
      label: `پوست: ${filterState.skinType}`,
      onRemove: () => onFilterChange({ skinType: undefined }),
    });
  }

  if (filterState.fragranceNote) {
    chips.push({
      label: `طبع: ${filterState.fragranceNote}`,
      onRemove: () => onFilterChange({ fragranceNote: undefined }),
    });
  }

  if (filterState.audience) {
    chips.push({
      label: `مناسب: ${filterState.audience}`,
      onRemove: () => onFilterChange({ audience: undefined }),
    });
  }

  if (filterState.color) {
    chips.push({
      label: `رنگ: ${filterState.color}`,
      onRemove: () => onFilterChange({ color: undefined }),
    });
  }

  if (filterState.volume) {
    chips.push({
      label: `حجم: ${filterState.volume}`,
      onRemove: () => onFilterChange({ volume: undefined }),
    });
  }

  if (filterState.inStockOnly) {
    chips.push({
      label: 'فقط کالاهای موجود',
      onRemove: () => onFilterChange({ inStockOnly: false }),
    });
  }

  return chips;
}

interface ActiveFilterChipsProps {
  filterState: FilterState;
  onFilterChange: (updates: Partial<FilterState>) => void;
  onResetFilters: () => void;
  className?: string;
}

export const ActiveFilterChips: React.FC<ActiveFilterChipsProps> = ({
  filterState,
  onFilterChange,
  onResetFilters,
  className = '',
}) => {
  const { categories } = useStorefrontStore();
  const chips = buildActiveFilterChips(filterState, categories, onFilterChange);

  if (chips.length === 0) return null;

  return (
    <div className={`flex flex-wrap items-center gap-2 animate-fadeIn ${className}`}>
      <span className="text-xs font-bold text-[#7A7477] ml-1">فیلترهای فعال:</span>

      {chips.map((chip, idx) => (
        <span
          key={idx}
          className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-[#E5F7EF] text-[#08794C]"
        >
          <button
            type="button"
            onClick={chip.onRemove}
            className="text-[#08794C] hover:text-[#035A30] transition-colors"
            title="حذف این فیلتر"
            aria-label={`حذف ${chip.label}`}
          >
            <X className="w-3.5 h-3.5" />
          </button>
          <span>{chip.label}</span>
        </span>
      ))}

      <button
        type="button"
        onClick={onResetFilters}
        className="inline-flex items-center gap-1 px-3 py-1 rounded-full text-xs font-bold bg-[#FBE8EC] text-[#C03479] hover:bg-[#F7D3DC] transition-colors"
      >
        <X className="w-3.5 h-3.5" />
        <span>حذف همه فیلترها</span>
      </button>
    </div>
  );
};
