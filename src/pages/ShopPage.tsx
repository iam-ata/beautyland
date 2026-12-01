import React, { useState, useMemo, useEffect, useRef } from 'react';
import { ArrowRight, ArrowLeft } from 'lucide-react';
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
import { scrollOneCard } from '@/utils/storefrontMotion';
import { filterAndSortProducts } from '@/utils/catalogFilter';

export const ShopPage: React.FC = () => {
  const { products, categories, cms } = useStorefrontStore();
  const { queryParams, navigate } = useRouter();
  const stripRef = useRef<HTMLDivElement>(null);

  const [filterState, setFilterState] = useState<FilterState>(() => ({
    categorySlug: queryParams.get('category') || undefined,
    subCategorySlug: queryParams.get('subCategory') || undefined,
    brand: queryParams.get('brand') || undefined,
    skinType: queryParams.get('skinType') || undefined,
    fragranceNote: queryParams.get('fragranceNote') || undefined,
    inStockOnly: queryParams.get('inStock') === 'true',
    maxPrice: queryParams.get('maxPrice') ? Number(queryParams.get('maxPrice')) : undefined,
    sortBy: 'popular',
  }));

  const [isMobileFiltersOpen, setIsMobileFiltersOpen] = useState(false);
  const [currentPage, setCurrentPage] = useState(1);
  const [isAboutExpanded, setIsAboutExpanded] = useState(false);
  const sp = cms.shopPages;
  const itemsPerPage = sp.shopItemsPerPage || 12;

  useEffect(() => {
    setFilterState((prev) => ({
      ...prev,
      categorySlug: queryParams.get('category') || undefined,
      subCategorySlug: queryParams.get('subCategory') || undefined,
      brand: queryParams.get('brand') || undefined,
    }));
    setCurrentPage(1);
  }, [queryParams]);

  const handleFilterChange = (updates: Partial<FilterState>) => {
    setFilterState((prev) => ({ ...prev, ...updates }));
    setCurrentPage(1);
  };

  const handleResetFilters = () => {
    setFilterState({
      categorySlug: undefined,
      subCategorySlug: undefined,
      brand: undefined,
      skinType: undefined,
      fragranceNote: undefined,
      audience: undefined,
      color: undefined,
      volume: undefined,
      inStockOnly: false,
      maxPrice: undefined,
      sortBy: 'popular',
    });
    setCurrentPage(1);
  };

  // Category strip covers map
  const coverMap: Record<string, string> = {
    'face-makeup': '/dow-assets/category-cover-makeup.webp',
    skincare: '/dow-assets/category-cover-skin.webp',
    haircare: '/dow-assets/category-cover-hair.webp',
    sunscreen: '/dow-assets/category-cover-sun.webp',
    'body-care': '/dow-assets/category-cover-body.webp',
    'eye-makeup': '/dow-assets/category-cover-eyes.webp',
    hygiene: '/dow-assets/category-cover-hygiene.webp',
    fragrance: '/dow-assets/category-cover-fragrance.webp',
  };

  // Comment 19: Only categories with available published products
  const publishedCategories = categories.filter((c) => isEntityPublished(c));
  const availableCategories = cms.rules.hideZeroStockCategories
    ? publishedCategories.filter((c) => c.productCount > 0)
    : publishedCategories;
  const activeCategory = availableCategories.find(
    (c) => c.slug === filterState.categorySlug
  );
  const searchQuery = queryParams.get('q')?.trim() || '';

  // Single-card strip scroll per Comment 24
  const scrollCategoryStrip = (dir: 'prev' | 'next') => {
    scrollOneCard(stripRef.current, dir);
  };

  // AJAX Filter & Sort using shared catalog filter helper
  const publishedProducts = useMemo(
    () => products.filter((p) => isEntityPublished(p)),
    [products]
  );
  const filteredProducts = useMemo(
    () => filterAndSortProducts(publishedProducts, filterState, searchQuery),
    [filterState, searchQuery, publishedProducts]
  );

  const { total: totalResults, pageCount: totalPages, items: paginatedProducts, loading } =
    useCatalogPage(filterState, currentPage, itemsPerPage, filteredProducts, searchQuery);

  useEffect(() => {
    if (!loading && currentPage > Math.max(1, totalPages)) setCurrentPage(Math.max(1, totalPages));
  }, [loading, currentPage, totalPages]);

  const pageHeading = searchQuery
    ? `نتایج جستجو برای ” ${searchQuery} “`
    : filterState.brand
    ? filterState.brand
    : activeCategory?.title || sp.shopDefaultTitle || 'فروشگاه';

  return (
    <div className="min-h-screen bg-[#FCFAF8] pb-16 text-right" data-search-results={searchQuery ? 'true' : undefined}>
      {/* Top Breadcrumb + Category / Child Category Strip on White Surface (hidden on search results page per Figma search results.png) */}
      {!searchQuery && (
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
              <button
                type="button"
                onClick={handleResetFilters}
                className={`hover:text-[#C03479] transition-colors ${
                  !activeCategory ? 'text-[#171517] font-bold' : ''
                }`}
              >
                فروشگاه
              </button>
              {activeCategory && (
                <>
                  <span>‹</span>
                  <span className="text-[#171517] font-bold">
                    {activeCategory.title}
                  </span>
                </>
              )}
            </nav>

            {/* Scrollable Category Strip flanked by Right/Left Circular Arrows (Matching shop_desktop_1_0.png) */}
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => scrollCategoryStrip('prev')}
                className="hidden md:flex w-8 h-8 rounded-full bg-[#F4F2F3] hover:bg-[#FFF0F7] border border-[#EAE2E6] hover:border-[#C03479] text-[#595452] hover:text-[#C03479] items-center justify-center flex-shrink-0 transition-colors"
                aria-label="دسته قبلی"
              >
                <ArrowRight className="w-4 h-4" />
              </button>

              <div
                ref={stripRef}
                className="flex-1 flex items-center gap-3 overflow-x-auto no-scrollbar scroll-smooth py-1"
              >
                {activeCategory
                  ? activeCategory.subCategories
                      .filter((s) => s.productCount > 0)
                      .map((sub) => {
                        const isSubActive = filterState.subCategorySlug === sub.slug;
                        return (
                          <button
                            key={sub.id}
                            type="button"
                            onClick={() =>
                              handleFilterChange({
                                subCategorySlug: isSubActive ? undefined : sub.slug,
                              })
                            }
                            className={`group flex-none w-[176px] sm:w-[194px] rounded-[12px] p-2.5 border flex items-center gap-3 text-right transition-all ${
                              isSubActive
                                ? 'bg-white border-[#C03479] shadow-sm'
                                : 'bg-[#F4F2F3]/80 border-transparent hover:bg-white hover:border-[#C03479]'
                            }`}
                          >
                            <img
                              src={
                                activeCategory.coverImage ||
                                coverMap[activeCategory.slug] ||
                                activeCategory.image ||
                                '/dow-assets/category-cover-makeup.webp'
                              }
                              alt={sub.title}
                              className="w-12 h-12 rounded-lg object-cover flex-shrink-0 bg-white"
                            />
                            <div className="min-w-0">
                              <span className="block text-xs font-extrabold text-[#171517] group-hover:text-[#C03479] truncate">
                                {sub.title}
                              </span>
                              <span
                                className={`text-[10px] text-[#C03479] transition-opacity ${
                                  isSubActive ? 'opacity-100' : 'opacity-0 group-hover:opacity-100'
                                }`}
                              >
                                مشاهده دسته ←
                              </span>
                            </div>
                          </button>
                        );
                      })
                  : availableCategories.map((cat) => (
                      <button
                        key={cat.id}
                        type="button"
                        onClick={() =>
                          handleFilterChange({
                            categorySlug: cat.slug,
                            subCategorySlug: undefined,
                          })
                        }
                        className="group flex-none w-[176px] sm:w-[194px] bg-[#F4F2F3]/80 hover:bg-white rounded-[12px] p-2.5 border border-transparent hover:border-[#C03479] flex items-center gap-3 text-right transition-all"
                      >
                        <img
                          src={cat.coverImage || coverMap[cat.slug] || cat.image}
                          alt={cat.title}
                          className="w-12 h-12 rounded-lg object-cover flex-shrink-0 bg-white"
                        />
                        <div className="min-w-0">
                          <span className="block text-xs font-extrabold text-[#171517] group-hover:text-[#C03479] truncate">
                            {cat.title}
                          </span>
                          <span className="text-[10px] text-[#C03479] opacity-0 group-hover:opacity-100 transition-opacity">
                            مشاهده دسته ←
                          </span>
                        </div>
                      </button>
                    ))}
              </div>

              <button
                type="button"
                onClick={() => scrollCategoryStrip('next')}
                className="hidden md:flex w-8 h-8 rounded-full bg-[#F4F2F3] hover:bg-[#FFF0F7] border border-[#EAE2E6] hover:border-[#C03479] text-[#595452] hover:text-[#C03479] items-center justify-center flex-shrink-0 transition-colors"
                aria-label="دسته بعدی"
              >
                <ArrowLeft className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Sticky Glass Header (`glass-head`, Comments 4, 22, 25) */}
      <StickyGlassHeader
        totalResults={totalResults}
        filterState={filterState}
        onFilterChange={handleFilterChange}
        onOpenMobileFilters={() => setIsMobileFiltersOpen(true)}
        title={pageHeading}
        activeChipsSlot={
          <ActiveFilterChips
            filterState={filterState}
            onFilterChange={handleFilterChange}
            onResetFilters={handleResetFilters}
          />
        }
      />

      {/* Main Catalog Area */}
      <div id="catalog-top" className="figma-container pt-6">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-7 items-start">
          {/* Desktop Sticky Sidebar (Comment 25: Sticky underneath glass-head) */}
          <div className="hidden lg:block lg:col-span-3 sticky top-[132px] max-h-[calc(100vh-150px)] overflow-y-auto no-scrollbar">
            <FilterSidebar
              filterState={filterState}
              onFilterChange={handleFilterChange}
              onResetFilters={handleResetFilters}
            />
          </div>

          {/* Grid Column (9/12 on Desktop = 3 Product Cards per row matching shop page template) */}
          <div className="min-w-0 lg:col-span-9" aria-busy={loading} data-catalog-grid>

            {paginatedProducts.length === 0 ? (
              <div className="p-12 text-center bg-white rounded-2xl border border-[#EFEAEF] space-y-3">
                <p className="text-sm font-extrabold text-[#171517]">
                  {sp.shopEmptyMessage}
                </p>
                <button
                  type="button"
                  onClick={handleResetFilters}
                  className="py-2 px-5 rounded-lg bg-[#C03479] text-white text-xs font-bold"
                >
                  {sp.shopResetLabel}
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
              scrollTargetId="catalog-top"
            />
          </div>
        </div>

        {/* Bottom Expandable About Store / SEO Section (Matching archive template.png) */}
        <section className="mt-14 pt-8 border-t border-[#EAE2E6] space-y-3 text-right">
          <h2 className="text-sm sm:text-base font-extrabold text-[#171517]">
            {activeCategory
              ? `درباره محصولات ${activeCategory.title}`
              : sp.shopAboutTitle || 'درباره فروشگاه بیوتی لند'}
          </h2>
          {activeCategory?.descriptionHtml?.trim() ? (
            <RichContentRenderer
              content={activeCategory.descriptionHtml}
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
              {sp.shopAboutFallbackHtml}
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

      {/* Tablet Right / Mobile Bottom Filter Drawer (Comments 11, 21, 23) */}
      <FilterDrawer
        isOpen={isMobileFiltersOpen}
        onClose={() => setIsMobileFiltersOpen(false)}
        filterState={filterState}
        onFilterChange={handleFilterChange}
        onResetFilters={handleResetFilters}
      />
    </div>
  );
};
