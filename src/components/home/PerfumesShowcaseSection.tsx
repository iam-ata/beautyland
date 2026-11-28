import React, { useState } from 'react';
import { ArrowLeft, Heart, Sun, Clock, Flower2, AudioLines } from 'lucide-react';
import { ProductCard } from '@/components/shop/ProductCard';
import { isEntityPublished } from '@/services/scheduler';
import { useStorefrontStore } from '@/stores/useStorefrontStore';
import { useRouter } from '@/context/RouterContext';
import { useWishlistStore } from '@/stores/useWishlistStore';
import { formatToman } from '@/utils/formatters';

export const PerfumesShowcaseSection: React.FC = () => {
  const { products, cms } = useStorefrontStore();
  const { navigate } = useRouter();
  const { toggleWishlist, isInWishlist } = useWishlistStore();
  const [expanded, setExpanded] = useState(false);

  const secCfg = cms.homeSections.find((s) => s.id === 'perfumesShowcase');
  const showcaseCfg = cms.perfumeShowcase;
  const maxGrid = secCfg?.itemLimit || 8;
  const publishedProducts = products.filter((p) => isEntityPublished(p));

  const featuredPerfume =
    publishedProducts.find((p) => p.id === cms.perfumePromos.featuredProductId) ||
    publishedProducts.find((p) => p.id === 'tom-ford-black-orchid') ||
    publishedProducts[0];

  if (!featuredPerfume) return null;

  const featuredDiscountPct =
    featuredPerfume.discountPercent && featuredPerfume.discountPercent > 0
      ? featuredPerfume.discountPercent
      : featuredPerfume.originalPrice > featuredPerfume.salePrice
      ? Math.round(
          ((featuredPerfume.originalPrice - featuredPerfume.salePrice) /
            featuredPerfume.originalPrice) *
            100
        )
      : 0;

  // Perfume Grid Items (Excluding featured hero item)
  const gridPerfumes = publishedProducts
    .filter((p) => p.categorySlug === 'fragrance' && p.id !== featuredPerfume.id)
    .slice(0, maxGrid);

  const displayProducts =
    gridPerfumes.length >= maxGrid
      ? gridPerfumes
      : [
          ...gridPerfumes,
          ...publishedProducts
            .filter((p) => p.id !== featuredPerfume.id && p.categorySlug !== 'fragrance')
            .slice(0, maxGrid - gridPerfumes.length),
        ];

  const isSaved = isInWishlist(featuredPerfume.id);

  return (
    <section
      id="perfumes"
      className="figma-container pt-16 md:pt-28 pb-4 text-right"
    >
      {/* Header matching main-titles.png */}
      <div className="flex items-center justify-between gap-4 pb-6">
        <h2 className="section-title-accent text-lg sm:text-[22px] font-extrabold text-[#171517]">
          <span>{secCfg?.titleOverride || showcaseCfg.titlePrefix}</span>
          {!secCfg?.titleOverride && (
            <span className="text-[#C03479]">{showcaseCfg.titleAccent}</span>
          )}
        </h2>

        {/* Desktop Link */}
        <button
          type="button"
          onClick={() => navigate(showcaseCfg.viewAllLink || '/shop?category=fragrance')}
          className="hidden lg:inline-flex items-center gap-2 text-xs sm:text-[14px] font-bold text-[#595452] hover:text-[#A02362] transition-colors"
        >
          <span>{secCfg?.ctaText || showcaseCfg.viewAllText}</span>
          <ArrowLeft className="w-4 h-4" />
        </button>

        {/* Tablet/Mobile Toggle Expand Button (Matching Home - Tablet.png / Home - mobile.png) */}
        <button
          type="button"
          onClick={() => setExpanded((prev) => !prev)}
          className="lg:hidden inline-flex items-center gap-2 text-xs sm:text-[14px] font-bold text-[#595452] hover:text-[#A02362] transition-colors"
        >
          <span>{expanded ? 'نمایش کمتر' : 'مشاهده همه'}</span>
          <ArrowLeft className="w-4 h-4" />
        </button>
      </div>

      {/* Asymmetric Layout: Featured Showcase Card (5/12 cols) + 8-Item Grid (7/12 cols) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 lg:gap-6 items-stretch">
        {/* Featured Card (Designer Comment 5: "یک محصول شاخص رو اینجا قرار میدیم") */}
        <article className="lg:col-span-5 h-full bg-white border border-[#C76B9C] rounded-[18px] p-5 sm:p-7 flex flex-col justify-between gap-5 text-center">
          {/* Top Image Stage with 12-Point Starburst Discount Stamp & Wishlist Heart */}
          <div className="relative pt-2">
            {/* Starburst Discount Badge */}
            {featuredDiscountPct > 0 &&
              featuredPerfume.originalPrice > featuredPerfume.salePrice && (
                <span className="starburst-badge absolute top-0 right-0 w-[76px] h-[76px] bg-[#C03479] text-white text-xs font-extrabold flex flex-col items-center justify-center leading-[1.35] shadow-sm">
                  <span>{featuredDiscountPct.toLocaleString('fa-IR')}٪</span>
                  <span>تخفیف</span>
                </span>
              )}

            {/* Clean Pedestal Image */}
            <div
              onClick={() => navigate(`/product/${featuredPerfume.slug}`)}
              className="w-[165px] h-[205px] mx-auto bg-[#F8F8F8] rounded-[10px] flex items-center justify-center p-3 cursor-pointer"
            >
              <img
                src={featuredPerfume.thumbnail}
                alt={featuredPerfume.title}
                loading="lazy"
                decoding="async"
                className="w-full h-full object-contain hover:scale-105 transition-transform duration-300"
              />
            </div>
          </div>

          {/* Product Title */}
          <h3
            onClick={() => navigate(`/product/${featuredPerfume.slug}`)}
            className="text-base sm:text-[17px] font-black text-[#171517] hover:text-[#A02362] cursor-pointer transition-colors"
          >
            {featuredPerfume.title}
          </h3>

          {/* 4 Specification Notes Row */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs py-3 border-y border-[#F1EEEE]">
            <div className="flex flex-col items-center gap-1">
              <Sun className="w-5 h-5 text-[#A02362] stroke-[1.6]" />
              <strong className="text-[#171517] font-bold">
                {showcaseCfg.featuredSpecs.temperLabel}
              </strong>
              <span className="text-[#595452]">
                {showcaseCfg.featuredSpecs.temperValue}
              </span>
            </div>
            <div className="flex flex-col items-center gap-1">
              <Clock className="w-5 h-5 text-[#A02362] stroke-[1.6]" />
              <strong className="text-[#171517] font-bold">
                {showcaseCfg.featuredSpecs.longevityLabel}
              </strong>
              <span className="text-[#595452]">
                {showcaseCfg.featuredSpecs.longevityValue}
              </span>
            </div>
            <div className="flex flex-col items-center gap-1">
              <Flower2 className="w-5 h-5 text-[#A02362] stroke-[1.6]" />
              <strong className="text-[#171517] font-bold">
                {showcaseCfg.featuredSpecs.familyLabel}
              </strong>
              <span className="text-[#595452]">
                {showcaseCfg.featuredSpecs.familyValue}
              </span>
            </div>
            <div className="flex flex-col items-center gap-1">
              <AudioLines className="w-5 h-5 text-[#A02362] stroke-[1.6]" />
              <strong className="text-[#171517] font-bold">
                {showcaseCfg.featuredSpecs.sillageLabel}
              </strong>
              <span className="text-[#595452]">
                {showcaseCfg.featuredSpecs.sillageValue}
              </span>
            </div>
          </div>

          {/* Editorial Description */}
          <p className="text-xs sm:text-[13.5px] text-[#595452] leading-[1.9] text-right">
            {featuredPerfume.description}
          </p>

          {/* Bottom Action & Price Row matching Home - Desktop.png (Price right, Heart + View Button left) */}
          <div className="mt-auto pt-3.5 border-t border-[#F1EEEE] flex items-end justify-between gap-3">
            <div className="flex flex-col text-right">
              {featuredPerfume.originalPrice > featuredPerfume.salePrice && (
                <del className="text-xs text-[#726D6C]">
                  {formatToman(featuredPerfume.originalPrice)}
                </del>
              )}
              <strong className="text-sm sm:text-base font-black text-[#171517]">
                {formatToman(featuredPerfume.salePrice)}
              </strong>
            </div>

            <div className="flex items-center gap-2.5">
              <button
                type="button"
                onClick={() =>
                  toggleWishlist(featuredPerfume.id, featuredPerfume.title)
                }
                className={`w-10 h-10 rounded-full flex items-center justify-center transition-colors ${
                  isSaved
                    ? 'bg-[#FFF0F7] text-[#C03479]'
                    : 'bg-transparent text-[#595452] hover:bg-[#FFF0F7] hover:text-[#C03479]'
                }`}
                aria-label="نشان‌کردن محصول شاخص"
              >
                <Heart
                  className={`w-5 h-5 stroke-[1.6] ${
                    isSaved ? 'fill-[#C03479] text-[#C03479]' : ''
                  }`}
                />
              </button>

              <button
                type="button"
                onClick={() => navigate(`/product/${featuredPerfume.slug}`)}
                className="px-5 py-2.5 rounded-[8px] bg-[#C03479] hover:bg-[#9E1E5D] text-white text-xs sm:text-sm font-bold shadow-xs transition-colors"
              >
                مشاهده محصول
              </button>
            </div>
          </div>
        </article>

        {/* 8-Card 4x2 Perfume Subgrid (Tablet shows 3x2=6 balanced rows unless expanded) */}
        <div className="lg:col-span-7 grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-4 content-between">
          {displayProducts.map((product, idx) => (
            <div
              key={product.id}
              className={
                !expanded && idx >= 6 ? 'sm:hidden lg:block' : ''
              }
            >
              <ProductCard product={product} compact />
            </div>
          ))}
        </div>
      </div>
    </section>
  );
};
