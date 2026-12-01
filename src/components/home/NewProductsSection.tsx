import React, { useState } from 'react';
import { ArrowRight, ArrowLeft } from 'lucide-react';
import { useCatalogPage } from '@/hooks/useCatalogPage';
import { ProductCard } from '@/components/shop/ProductCard';
import { isEntityPublished } from '@/services/scheduler';
import { useStorefrontStore } from '@/stores/useStorefrontStore';

export const NewProductsSection: React.FC = () => {
  const { products, cms } = useStorefrontStore();
  const [activeTab, setActiveTab] = useState('all');
  const [batchIndex, setBatchIndex] = useState(0);
  const secCfg = cms.homeSections.find((s) => s.id === 'newProducts');
  const titleOverride = secCfg?.titleOverride?.trim();
  const hasCustomTitle = titleOverride && !/^جدیدترین[ ‌]?های\s*بیوتی[ ‌]?لند$/.test(titleOverride);

  // Filter tabs matching 03_categories.jpg + Comments 40 & 41
  const tabs = [
    { id: 'all', title: 'همه' },
    { id: 'makeup', title: 'آرایشی' },
    { id: 'sunscreen', title: 'ضد آفتاب' },
    { id: 'hair', title: 'مو' },
    { id: 'mother', title: 'مادر و کودک' },
    { id: 'nails', title: 'لاک ناخن' },
  ];

  const categoryByTab: Record<string, string[]> = {
    makeup: ['face-makeup', 'eye-makeup'],
    sunscreen: ['sunscreen'],
    hair: ['haircare'],
    mother: ['mother-child'],
  };
  const categorySlugs = categoryByTab[activeTab];
  const subCategory = activeTab === 'nails' ? 'nails' : undefined;
  const matchingProducts = products.filter((product) =>
    isEntityPublished(product) &&
    (!categorySlugs || categorySlugs.includes(product.categorySlug)) &&
    (!subCategory || product.subCategorySlug === subCategory),
  );

  const batchSize = secCfg?.itemLimit || 8;
  const { items: displayed, pageCount, loading } = useCatalogPage(
    { sortBy: 'newest', subCategorySlug: subCategory },
    batchIndex + 1,
    batchSize,
    matchingProducts,
    '',
    categorySlugs,
  );
  const totalBatches = Math.max(1, pageCount);
  const handleNextBatch = () => setBatchIndex((prev) => (prev + 1) % totalBatches);
  const handlePrevBatch = () => setBatchIndex((prev) => (prev - 1 + totalBatches) % totalBatches);

  const handleTabToggle = (tabId: string) => {
    // Allow deactivating active filter by clicking it again (Comment 41)
    if (activeTab === tabId && tabId !== 'all') {
      setActiveTab('all');
    } else {
      setActiveTab(tabId);
    }
    setBatchIndex(0);
  };

  return (
    <section
      id="new"
      className="figma-container pt-10 md:pt-16 pb-4 text-right"
    >
      {/* Header Row matching main-titles.png + Home - Tablet.png + Home - Desktop.png */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-2.5 pb-4 sm:gap-4 sm:pb-5">
        <h2 className="section-title-accent text-lg sm:text-[22px] font-extrabold text-[#171517]">
          {hasCustomTitle ? (
            <span>{titleOverride}</span>
          ) : (
            <>
              <span>جدیدترین‌های</span>
              <span className="text-[#C03479]">بیوتی‌لند</span>
            </>
          )}
        </h2>

        {/* Filter Pills + Separator + Batch Arrows */}
        <div className="flex items-center justify-between lg:justify-end gap-5">
          <div
            className="flex items-center gap-1 sm:gap-2 overflow-x-auto no-scrollbar lg:border-l lg:border-[#EAE4E4] lg:pl-5 py-1"
            role="group"
            aria-label="فیلتر محصولات جدید"
          >
            {tabs.map((tab) => {
              const isActive = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => handleTabToggle(tab.id)}
                  aria-pressed={isActive}
                  className={`px-2 sm:px-3.5 py-1 rounded-full text-xs sm:text-[13px] font-medium whitespace-nowrap transition-all border flex items-center gap-1.5 ${
                    isActive
                      ? 'border-[#C03479] text-[#A02362] bg-white'
                      : 'border-[#E3DDDE] text-[#595452] hover:border-[#C03479] hover:text-[#A02362] bg-transparent'
                  }`}
                >
                  {isActive && (
                    <span className="w-1.5 h-1.5 rounded-full bg-[#C03479]" />
                  )}
                  <span>{tab.title}</span>
                </button>
              );
            })}
          </div>

          {/* Batch Replace Navigation Controls */}
          <div className="hidden sm:flex items-center gap-2.5 flex-shrink-0">
            <button
              type="button"
              onClick={handlePrevBatch}
              disabled={loading || totalBatches <= 1}
              className="w-11 h-11 md:w-[50px] md:h-[50px] rounded-[8px] bg-[#FFF0F7] text-[#C03479] hover:bg-[#A02362] hover:text-white flex items-center justify-center transition-colors"
              aria-label="دسته قبلی"
              title="۸ محصول قبلی"
            >
              <ArrowRight className="w-5 h-5 stroke-[1.9]" />
            </button>
            <button
              type="button"
              onClick={handleNextBatch}
              disabled={loading || totalBatches <= 1}
              className="w-11 h-11 md:w-[50px] md:h-[50px] rounded-[8px] bg-[#FFF0F7] text-[#C03479] hover:bg-[#A02362] hover:text-white flex items-center justify-center transition-colors"
              aria-label="دسته بعدی"
              title="۸ محصول بعدی"
            >
              <ArrowLeft className="w-5 h-5 stroke-[1.9]" />
            </button>
          </div>
        </div>
      </div>

      {/* Product Grid: Mobile Horizontal Snap Carousel, Tablet 3x2 (6 cards per home.css), Desktop 4x2 (Full 8-Card Batch) */}
      <div
        key={`${activeTab}-${batchIndex}-${loading}`}
        aria-busy={loading}
        data-new-product-batch
        className="mt-1 sm:mt-4 -mx-4 px-4 sm:mx-0 sm:px-0 flex sm:grid sm:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-4 lg:gap-6 overflow-x-auto sm:overflow-visible no-scrollbar snap-x snap-mandatory pb-2 figma-state-in"
      >
        {displayed.map((product, idx) => (
          <div
            key={product.id}
            className={`min-w-[48%] sm:min-w-0 snap-start ${
              idx >= 6 ? 'sm:hidden lg:block' : ''
            }`}
          >
            <ProductCard product={product} />
          </div>
        ))}
      </div>
    </section>
  );
};
