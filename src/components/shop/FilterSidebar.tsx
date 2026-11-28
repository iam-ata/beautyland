import React, { useState } from 'react';
import { ChevronUp, ChevronDown, Search, Check, Plus, Minus } from 'lucide-react';
import { useStorefrontStore } from '@/stores/useStorefrontStore';
import { FilterState } from '@/types';

interface FilterSidebarProps {
  filterState: FilterState;
  onFilterChange: (updates: Partial<FilterState>) => void;
  onResetFilters?: () => void;
  hideBrandsFilter?: boolean;
}

export const FilterSidebar: React.FC<FilterSidebarProps> = ({
  filterState,
  onFilterChange,
  hideBrandsFilter = false,
}) => {
  const { categories, brands, cms } = useStorefrontStore();
  // Accordion expand/collapse state matching filters.png
  const [openSections, setOpenSections] = useState<Record<string, boolean>>({
    categories: true,
    brands: true,
    suitable: true,
    color: true,
    volume: true,
  });

  const [catQuery, setCatQuery] = useState('');
  const [brandQuery, setBrandQuery] = useState('');
  const [expandedCatSlug, setExpandedCatSlug] = useState<string | null>(
    filterState.categorySlug || null
  );

  const toggleSection = (key: string) => {
    setOpenSections((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  // Exclude 0-stock categories per Comment 19
  const availableCategories = categories.filter(
    (c) =>
      (!cms.rules.hideZeroStockCategories || c.productCount > 0) &&
      c.title.toLowerCase().includes(catQuery.trim().toLowerCase())
  );

  const filteredBrands = brands.filter((b) =>
    `${b.name} ${b.nameEn}`.toLowerCase().includes(brandQuery.trim().toLowerCase())
  );

  // Comment 20: Dynamic filter group options adapt by active category
  const isSkincare =
    filterState.categorySlug === 'skincare' ||
    filterState.categorySlug === 'sunscreen';
  const isFragrance = filterState.categorySlug === 'fragrance';

  const suitableTitle = isSkincare
    ? 'مناسب نوع پوست'
    : isFragrance
    ? 'طبع رایحه'
    : 'مناسب برای';

  const suitableOptions = isSkincare
    ? ['پوست چرب', 'پوست خشک', 'پوست مختلط', 'پوست حساس']
    : isFragrance
    ? ['خنک', 'گرم', 'تلخ', 'شیرین', 'ملایم']
    : ['بانوان', 'آقایان'];

  const colors = [
    { label: 'آبی', hex: '#1890FF' },
    { label: 'زرشکی', hex: '#C03479' },
    { label: 'زرد', hex: '#EAB308' },
    { label: 'صورتی', hex: '#F472B6' },
    { label: 'سبز', hex: '#08794C' },
    { label: 'بنفش', hex: '#9333EA' },
    { label: 'مشکی', hex: '#171517' },
  ];

  const volumes = ['۵۰ میل', '۱۰۰ میل', '۲۵۰ میل'];

  return (
    <aside className="w-full divide-y divide-[#EDE6EA] text-right">
      {/* 1. Categories Accordion (Matching High fidelity - shop- Desktop.png & filters.png) */}
      <div className="py-4 first:pt-1 space-y-3">
        <button
          type="button"
          onClick={() => toggleSection('categories')}
          className="w-full flex items-center justify-between text-xs font-extrabold text-[#171517]"
        >
          <span>دسته‌بندی</span>
          {openSections.categories ? (
            <ChevronUp className="w-4 h-4 text-[#595452]" />
          ) : (
            <ChevronDown className="w-4 h-4 text-[#595452]" />
          )}
        </button>

        {openSections.categories && (
          <div className="space-y-3 pt-1">
            {/* Internal Search Box */}
            <div className="flex items-center gap-2 rounded-full bg-[#F4F2F3] border border-transparent focus-within:border-[#08794C] focus-within:bg-white px-3.5 py-2 transition-colors">
              <Search className="w-4 h-4 text-[#7A7477] flex-shrink-0 stroke-[1.6]" />
              <input
                type="text"
                value={catQuery}
                onChange={(e) => setCatQuery(e.target.value)}
                placeholder="جستجوی دسته"
                className="w-full bg-transparent text-[11px] font-medium text-[#171517] placeholder:text-[#8E878A] outline-none"
              />
            </div>

            <div className="space-y-1.5 max-h-56 overflow-y-auto no-scrollbar">
              {availableCategories.map((cat) => {
                const isSelected = filterState.categorySlug === cat.slug;
                const isExpanded = expandedCatSlug === cat.slug;
                return (
                  <div key={cat.id} className="space-y-1">
                    <div className="flex items-center justify-between gap-2 py-1">
                      <button
                        type="button"
                        onClick={() =>
                          onFilterChange({
                            categorySlug: isSelected ? undefined : cat.slug,
                            subCategorySlug: undefined,
                          })
                        }
                        className="flex items-center gap-2 text-right group"
                      >
                        <span
                          className={`w-4 h-4 rounded-[4px] border flex items-center justify-center flex-shrink-0 transition-colors ${
                            isSelected
                              ? 'bg-[#08794C] border-[#08794C] text-white'
                              : 'border-[#D0C8CC] bg-white group-hover:border-[#08794C]'
                          }`}
                        >
                          {isSelected && <Check className="w-3 h-3 stroke-[2.5]" />}
                        </span>
                        <span
                          className={`text-xs ${
                            isSelected
                              ? 'font-bold text-[#171517]'
                              : 'font-medium text-[#595452] group-hover:text-[#171517]'
                          }`}
                        >
                          {cat.title}{' '}
                          <span className="text-[11px] text-[#8E878A]">
                            ({cat.productCount.toLocaleString('fa-IR')})
                          </span>
                        </span>
                      </button>

                      {cat.subCategories.length > 0 && (
                        <button
                          type="button"
                          onClick={() =>
                            setExpandedCatSlug(isExpanded ? null : cat.slug)
                          }
                          className="p-0.5 text-[#7A7477] hover:text-[#171517]"
                          aria-label={isExpanded ? 'بستن زیردسته‌ها' : 'باز کردن زیردسته‌ها'}
                        >
                          {isExpanded ? (
                            <Minus className="w-3.5 h-3.5" />
                          ) : (
                            <Plus className="w-3.5 h-3.5" />
                          )}
                        </button>
                      )}
                    </div>

                    {isExpanded && cat.subCategories.length > 0 && (
                      <div className="pr-5 space-y-1 border-r border-[#F0EAEF] mr-2">
                        {cat.subCategories
                          .filter((s) => s.productCount > 0)
                          .map((sub) => {
                            const subActive = filterState.subCategorySlug === sub.slug;
                            return (
                              <button
                                key={sub.id}
                                type="button"
                                onClick={() =>
                                  onFilterChange({
                                    categorySlug: cat.slug,
                                    subCategorySlug: subActive ? undefined : sub.slug,
                                  })
                                }
                                className="flex items-center gap-2 py-0.5 w-full text-right group"
                              >
                                <span
                                  className={`w-3.5 h-3.5 rounded-[4px] border flex items-center justify-center flex-shrink-0 ${
                                    subActive
                                      ? 'bg-[#08794C] border-[#08794C] text-white'
                                      : 'border-[#D0C8CC] bg-white group-hover:border-[#08794C]'
                                  }`}
                                >
                                  {subActive && <Check className="w-2.5 h-2.5 stroke-[2.5]" />}
                                </span>
                                <span
                                  className={`text-[11px] ${
                                    subActive
                                      ? 'font-bold text-[#08794C]'
                                      : 'text-[#595452]'
                                  }`}
                                >
                                  {sub.title} ({sub.productCount.toLocaleString('fa-IR')})
                                </span>
                              </button>
                            );
                          })}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>

      {/* 2. Brands Accordion */}
      {!hideBrandsFilter && (
        <div className="py-4 space-y-3">
          <button
            type="button"
            onClick={() => toggleSection('brands')}
            className="w-full flex items-center justify-between text-xs font-extrabold text-[#171517]"
          >
            <span>برندها</span>
            {openSections.brands ? (
              <ChevronUp className="w-4 h-4 text-[#595452]" />
            ) : (
              <ChevronDown className="w-4 h-4 text-[#595452]" />
            )}
          </button>

          {openSections.brands && (
            <div className="space-y-3 pt-1">
              <div className="flex items-center gap-2 rounded-full bg-[#F4F2F3] border border-transparent focus-within:border-[#08794C] focus-within:bg-white px-3.5 py-2 transition-colors">
                <Search className="w-4 h-4 text-[#7A7477] flex-shrink-0 stroke-[1.6]" />
                <input
                  type="text"
                  value={brandQuery}
                  onChange={(e) => setBrandQuery(e.target.value)}
                  placeholder="جستجوی برند"
                  className="w-full bg-transparent text-[11px] font-medium text-[#171517] placeholder:text-[#8E878A] outline-none"
                />
              </div>

              <div className="space-y-1.5 max-h-44 overflow-y-auto no-scrollbar">
                {filteredBrands.map((brand) => {
                  const isSelected = filterState.brand === brand.name;
                  return (
                    <button
                      key={brand.name}
                      type="button"
                      onClick={() =>
                        onFilterChange({ brand: isSelected ? undefined : brand.name })
                      }
                      className="flex items-center gap-2 py-1 w-full text-right group"
                    >
                      <span
                        className={`w-4 h-4 rounded-[4px] border flex items-center justify-center flex-shrink-0 transition-colors ${
                          isSelected
                            ? 'bg-[#08794C] border-[#08794C] text-white'
                            : 'border-[#D0C8CC] bg-white group-hover:border-[#08794C]'
                        }`}
                      >
                        {isSelected && <Check className="w-3 h-3 stroke-[2.5]" />}
                      </span>
                      <span
                        className={`text-xs ${
                          isSelected ? 'font-bold text-[#171517]' : 'text-[#595452]'
                        }`}
                      >
                        {brand.name}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      )}

      {/* 3. Dynamic Radio Group ("مناسب برای" / "نوع پوست" / "طبع رایحه" — Comment 20) */}
      <div className="py-4 space-y-3">
        <button
          type="button"
          onClick={() => toggleSection('suitable')}
          className="w-full flex items-center justify-between text-xs font-extrabold text-[#171517]"
        >
          <span>{suitableTitle}</span>
          {openSections.suitable ? (
            <ChevronUp className="w-4 h-4 text-[#595452]" />
          ) : (
            <ChevronDown className="w-4 h-4 text-[#595452]" />
          )}
        </button>

        {openSections.suitable && (
          <div className="flex flex-wrap gap-3 pt-1">
            {suitableOptions.map((opt) => {
              const currentValue = isSkincare
                ? filterState.skinType
                : isFragrance
                ? filterState.fragranceNote
                : filterState.audience;
              const normalizedOpt = opt.replace('پوست ', '');
              const isSelected = currentValue === normalizedOpt;

              const handleSelect = () => {
                if (isSkincare) {
                  onFilterChange({
                    skinType: isSelected ? undefined : normalizedOpt,
                  });
                } else if (isFragrance) {
                  onFilterChange({
                    fragranceNote: isSelected ? undefined : normalizedOpt,
                  });
                } else {
                  onFilterChange({
                    audience: isSelected ? undefined : normalizedOpt,
                  });
                }
              };

              return (
                <button
                  key={opt}
                  type="button"
                  onClick={handleSelect}
                  className="inline-flex items-center gap-1.5 text-xs group"
                >
                  <span
                    className={`w-4 h-4 rounded-full border flex items-center justify-center transition-colors ${
                      isSelected
                        ? 'border-[#08794C] bg-[#08794C] text-white'
                        : 'border-[#D0C8CC] bg-white group-hover:border-[#08794C]'
                    }`}
                  >
                    {isSelected && <Check className="w-2.5 h-2.5 stroke-[2.5]" />}
                  </span>
                  <span
                    className={
                      isSelected ? 'font-bold text-[#171517]' : 'text-[#595452]'
                    }
                  >
                    {opt}
                  </span>
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* 4. Color Pills Grid (Matching filters.png) */}
      <div className="py-4 space-y-3">
        <button
          type="button"
          onClick={() => toggleSection('color')}
          className="w-full flex items-center justify-between text-xs font-extrabold text-[#171517]"
        >
          <span>رنگ</span>
          {openSections.color ? (
            <ChevronUp className="w-4 h-4 text-[#595452]" />
          ) : (
            <ChevronDown className="w-4 h-4 text-[#595452]" />
          )}
        </button>

        {openSections.color && (
          <div className="flex flex-wrap gap-1.5 pt-1">
            {colors.map((c) => {
              const isSelected = filterState.color === c.label;
              return (
                <button
                  key={c.label}
                  type="button"
                  onClick={() =>
                    onFilterChange({ color: isSelected ? undefined : c.label })
                  }
                  className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-medium border transition-colors ${
                    isSelected
                      ? 'border-[#08794C] bg-[#E9F9F0] text-[#08794C] font-bold'
                      : 'border-[#E6E1E3] bg-white text-[#595452] hover:border-[#C03479]'
                  }`}
                >
                  <span
                    className="w-2.5 h-2.5 rounded-full flex-shrink-0"
                    style={{ backgroundColor: c.hex }}
                  />
                  <span>{c.label}</span>
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* 5. Volume & Stock Accordion */}
      <div className="py-4 space-y-3">
        <button
          type="button"
          onClick={() => toggleSection('volume')}
          className="w-full flex items-center justify-between text-xs font-extrabold text-[#171517]"
        >
          <span>حجم</span>
          {openSections.volume ? (
            <ChevronUp className="w-4 h-4 text-[#595452]" />
          ) : (
            <ChevronDown className="w-4 h-4 text-[#595452]" />
          )}
        </button>

        {openSections.volume && (
          <div className="space-y-1.5 pt-1">
            {volumes.map((v) => {
              const isSelected = filterState.volume === v;
              return (
                <button
                  key={v}
                  type="button"
                  onClick={() =>
                    onFilterChange({ volume: isSelected ? undefined : v })
                  }
                  className="flex items-center gap-2 py-1 w-full text-right group"
                >
                  <span
                    className={`w-4 h-4 rounded-[4px] border flex items-center justify-center flex-shrink-0 ${
                      isSelected
                        ? 'bg-[#08794C] border-[#08794C] text-white'
                        : 'border-[#D0C8CC] bg-white group-hover:border-[#08794C]'
                    }`}
                  >
                    {isSelected && <Check className="w-3 h-3 stroke-[2.5]" />}
                  </span>
                  <span
                    className={`text-xs ${
                      isSelected ? 'font-bold text-[#171517]' : 'text-[#595452]'
                    }`}
                  >
                    {v}
                  </span>
                </button>
              );
            })}

            <button
              type="button"
              onClick={() =>
                onFilterChange({ inStockOnly: !filterState.inStockOnly })
              }
              className="flex items-center gap-2 py-1 pt-2 border-t border-[#F4F0F2] w-full text-right group"
            >
              <span
                className={`w-4 h-4 rounded-[4px] border flex items-center justify-center flex-shrink-0 ${
                  filterState.inStockOnly
                    ? 'bg-[#08794C] border-[#08794C] text-white'
                    : 'border-[#D0C8CC] bg-white group-hover:border-[#08794C]'
                }`}
              >
                {filterState.inStockOnly && (
                  <Check className="w-3 h-3 stroke-[2.5]" />
                )}
              </span>
              <span className="text-xs font-medium text-[#171517]">
                فقط کالاهای موجود
              </span>
            </button>
          </div>
        )}
      </div>
    </aside>
  );
};
