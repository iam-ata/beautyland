import React, { useState, useMemo, useEffect } from 'react';
import { StickyGlassHeader } from '@/components/shop/StickyGlassHeader';
import { FilterSidebar } from '@/components/shop/FilterSidebar';
import { FilterDrawer } from '@/components/shop/FilterDrawer';
import { ActiveFilterChips } from '@/components/shop/ActiveFilterChips';
import { ProductCard } from '@/components/shop/ProductCard';
import { Pagination } from '@/components/shop/Pagination';
import { useStorefrontStore } from '@/stores/useStorefrontStore';
import { FilterState } from '@/types';
import { useRouter } from '@/context/RouterContext';
import { RichContentRenderer } from '@/components/common/RichContentRenderer';
import { isEntityPublished } from '@/services/scheduler';
import { useCatalogPage } from '@/hooks/useCatalogPage';
import { filterAndSortProducts } from '@/utils/catalogFilter';

export const BrandsPage: React.FC = () => {
  const { products, brands, cms, isHydrated } = useStorefrontStore();
  const sp = cms.shopPages;
  const { queryParams, navigate } = useRouter();
  const initialBrand = (
    brands.find((brand) => brand.name === queryParams.get('brand')) || brands[5] || brands[0]
  )?.name;

  const [filterState, setFilterState] = useState<FilterState>({
    brand: initialBrand,
    sortBy: 'popular',
  });
  const [isMobileFiltersOpen, setIsMobileFiltersOpen] = useState(false);
  const [currentPage, setCurrentPage] = useState(1);
  const [isAboutExpanded, setIsAboutExpanded] = useState(false);
  const itemsPerPage = sp.shopItemsPerPage || 12;

  useEffect(() => {
    setFilterState((previous) => ({ ...previous, brand: initialBrand }));
    setCurrentPage(1);
  }, [initialBrand]);

  const currentBrand =
    brands.find((b) => b.name === filterState.brand) || brands[5] || brands[0];
  const selectedBrandName = currentBrand?.name;

  const handleSelectBrand = (brandName: string) => {
    setFilterState((prev) => ({ ...prev, brand: brandName }));
    setCurrentPage(1);
  };

  const handleFilterChange = (updates: Partial<FilterState>) => {
    setFilterState((prev) => ({ ...prev, ...updates }));
    setCurrentPage(1);
  };

  const handleResetFilters = () => {
    setFilterState({
      brand: selectedBrandName,
      categorySlug: undefined,
      subCategorySlug: undefined,
      skinType: undefined,
      fragranceNote: undefined,
      audience: undefined,
      color: undefined,
      volume: undefined,
      inStockOnly: false,
      sortBy: 'popular',
    });
    setCurrentPage(1);
  };

  const filteredProducts = useMemo(() => {
    const publishedProducts = products.filter((p) => isEntityPublished(p));
    const brandMatches = publishedProducts.filter(
      (p) => !selectedBrandName || p.brand === selectedBrandName
    );
    return filterAndSortProducts(brandMatches, filterState);
  }, [selectedBrandName, filterState, products]);

  const { total: totalResults, pageCount: totalPages, items: paginatedProducts, loading } =
    useCatalogPage(filterState, currentPage, itemsPerPage, filteredProducts);

  useEffect(() => {
    if (!loading && currentPage > Math.max(1, totalPages)) setCurrentPage(Math.max(1, totalPages));
  }, [loading, currentPage, totalPages]);

  // Chip filters exclude the active route brand itself unless user adds extra attribute filters
  const extraChipFilters: FilterState = {
    ...filterState,
    brand: undefined,
  };

  if (!currentBrand) {
    return (
      <div role="status" className="figma-container py-16 text-sm">
        {isHydrated ? 'برندی برای نمایش وجود ندارد.' : 'در حال بارگذاری برندها…'}
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#FCFAF8] pb-16 text-right">
      {/* Breadcrumb & Horizontal Brand Logo Switcher */}
      <div className="bg-white">
        <div className="figma-container pt-4 pb-4 space-y-4">
        <nav className="flex items-center gap-1.5 text-xs text-[#8E878A]">
          <button
            type="button"
            onClick={() => navigate('/')}
            className="hover:text-[#C03479] transition-colors"
          >
            خانه
          </button>
          <span>‹</span>
          <span>برندها</span>
          <span>‹</span>
          <span className="text-[#171517] font-bold">{currentBrand.name}</span>
        </nav>

        {/* Compact Brand Selector Strip matching site design tokens */}
        <div className="flex items-center gap-2.5 overflow-x-auto no-scrollbar pb-1">
          {brands.map((b) => {
            const isActive = b.name === currentBrand.name;
            return (
              <button
                key={b.name}
                type="button"
                onClick={() => handleSelectBrand(b.name)}
                className={`flex-none inline-flex items-center gap-2 px-3 py-1.5 rounded-full border text-xs font-bold transition-all ${
                  isActive
                    ? 'bg-white border-[#C03479] text-[#A02362] shadow-2xs'
                    : 'bg-white border-[#EFEAEF] text-[#595452] hover:border-[#C03479]/50'
                }`}
              >
                {b.logo && (
                  <img
                    src={b.logo}
                    alt={b.name}
                    className="w-6 h-6 rounded-full object-contain"
                  />
                )}
                <span>{b.name}</span>
              </button>
            );
          })}
        </div>
      </div>
      </div>

      {/* Sticky Glass Header with Selected Brand Title (Matching Brands Archive template.png) */}
      <StickyGlassHeader
        totalResults={totalResults}
        filterState={filterState}
        onFilterChange={handleFilterChange}
        onOpenMobileFilters={() => setIsMobileFiltersOpen(true)}
        title={currentBrand.name}
        activeChipsSlot={
          <ActiveFilterChips
            filterState={extraChipFilters}
            onFilterChange={handleFilterChange}
            onResetFilters={handleResetFilters}
          />
        }
      />

      {/* Main Layout */}
      <div id="brand-catalog-top" className="figma-container pt-6">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-7 items-start">
          {/* Desktop Sticky Sidebar */}
          <div className="hidden lg:block lg:col-span-3 sticky top-[132px] max-h-[calc(100vh-150px)] overflow-y-auto no-scrollbar">
            <FilterSidebar
              filterState={filterState}
              onFilterChange={handleFilterChange}
              onResetFilters={handleResetFilters}
              hideBrandsFilter
            />
          </div>

          {/* 3-Col Brand Products Grid */}
          <div className="min-w-0 lg:col-span-9" aria-busy={loading} data-catalog-grid>

            {paginatedProducts.length === 0 ? (
              <div className="p-12 text-center bg-white rounded-2xl border border-[#EFEAEF] space-y-3">
                <p className="text-sm font-bold text-[#171517]">
                  {sp.brandsEmptyMessage || `محصولی با فیلترهای انتخابی در برند ${currentBrand.name} یافت نشد.`}
                </p>
                <button
                  type="button"
                  onClick={handleResetFilters}
                  className="py-2 px-5 rounded-lg bg-[#C03479] text-white text-xs font-bold"
                >
                  {sp.shopResetLabel || 'حذف همه فیلترها'}
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-2 md:grid-cols-3 gap-3.5 sm:gap-5">
                {paginatedProducts.map((product) => (
                  <ProductCard key={product.id} product={product} />
                ))}
              </div>
            )}

            <Pagination
              currentPage={currentPage}
              totalPages={totalPages}
              onPageChange={setCurrentPage}
              scrollTargetId="brand-catalog-top"
            />
          </div>
        </div>

        {/* Expandable Brand Bio (Matching Brands Archive template.png bottom) */}
        <section className="mt-14 pt-8 border-t border-[#EAE2E6] space-y-3 text-right">
          <h2 className="text-sm sm:text-base font-extrabold text-[#171517]">
            درباره محصولات برند {currentBrand.name}
          </h2>
          {currentBrand.bio?.trim() ? (
            <RichContentRenderer
              content={currentBrand.bio}
              className={`text-xs sm:text-[13px] text-[#595452] leading-[2] transition-all ${
                isAboutExpanded ? '' : 'line-clamp-3'
              }`}
            />
          ) : (
            <p
              className={`text-xs sm:text-[13px] text-[#595452] leading-[2] transition-all ${
                isAboutExpanded ? '' : 'line-clamp-3'
              }`}
            >
              {`برند ${currentBrand.name} (${currentBrand.nameEn}) یکی از نام‌های معتبر و پرطرفدار در تولید محصولات تخصصی مراقبت پوست، مو و زیبایی است که با تکیه بر فرمولاسیون استاندارد و ترکیبات مؤثر، جایگاه ویژه‌ای نزد مصرف‌کنندگان دارد. کلیه محصولات برند ${currentBrand.name} در فروشگاه آنلاین بیوتی لند به‌صورت مستقیم، دارای اصالت تضمین‌شده و با تاریخ انقضای معتبر عرضه می‌شوند.`}
            </p>
          )}
          <button
            type="button"
            onClick={() => setIsAboutExpanded((p) => !p)}
            className="inline-flex items-center gap-1.5 text-xs font-extrabold text-[#A02362] hover:text-[#83194F]"
          >
            <span>{isAboutExpanded ? 'بستن' : 'بیشتر'}</span>
            <span>←</span>
          </button>
        </section>
      </div>

      <FilterDrawer
        isOpen={isMobileFiltersOpen}
        onClose={() => setIsMobileFiltersOpen(false)}
        filterState={filterState}
        onFilterChange={handleFilterChange}
        onResetFilters={handleResetFilters}
        hideBrandsFilter
      />
    </div>
  );
};
