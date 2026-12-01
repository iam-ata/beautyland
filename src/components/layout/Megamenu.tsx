import React, { useState } from 'react';
import { ChevronDown, ChevronLeft } from 'lucide-react';
import { useStorefrontStore } from '@/stores/useStorefrontStore';
import { useRouter } from '@/context/RouterContext';
import { useAnimatedPresence } from '@/hooks/useAnimatedPresence';
import { isEntityPublished } from '@/services/scheduler';
import { SmartLink } from '@/components/common/SmartLink';

interface DropdownProps {
  onNavigate?: () => void;
  isSticky?: boolean;
}

export const Megamenu: React.FC<DropdownProps> = ({
  onNavigate,
  isSticky = false,
}) => {
  const { categories, cms } = useStorefrontStore();
  const publishedCategories = categories.filter((c) => isEntityPublished(c));
  const availableCategories = cms.rules.hideZeroStockCategories
    ? publishedCategories.filter((c) => c.productCount > 0)
    : publishedCategories;
  const [activeCategorySlug, setActiveCategorySlug] = useState<string>(
    availableCategories[0]?.slug || 'face-makeup'
  );
  const [isOpen, setIsOpen] = useState(false);
  const menuPresence = useAnimatedPresence(isOpen, 300);
  const { navigate } = useRouter();
  const headerBottomOffset = isSticky
    ? '64px'
    : cms.announcement.enabled
    ? '165px'
    : '125px';

  const currentCategory =
    availableCategories.find((c) => c.slug === activeCategorySlug) ||
    availableCategories[0];

  const handleCategoryClick = (categorySlug?: string) => {
    navigate(categorySlug ? `/shop?category=${categorySlug}` : '/shop');
    setIsOpen(false);
    onNavigate?.();
  };

  const handleSubCategoryClick = (categorySlug: string, subSlug: string) => {
    navigate(`/shop?category=${categorySlug}&subCategory=${subSlug}`);
    setIsOpen(false);
    onNavigate?.();
  };

  return (
    <div
      className="h-full flex items-center"
      onMouseEnter={() => setIsOpen(true)}
      onMouseLeave={() => setIsOpen(false)}
    >
      {/* Trigger (Matching Figma Header.png) */}
      <button
        type="button"
        onClick={() => handleCategoryClick(currentCategory?.slug)}
        className={`flex items-center gap-1.5 py-2 transition-colors whitespace-nowrap font-bold text-[14px] lg:text-[15px] ${
          isOpen ? 'text-[#C03479]' : 'text-[#171517] hover:text-[#C03479]'
        }`}
      >
        <span>{cms.headerUi.megamenuLabel}</span>
        <ChevronDown
          className={`w-3.5 h-3.5 transition-transform duration-200 ${
            isOpen ? 'rotate-180 text-[#C03479]' : 'text-[#595452]'
          }`}
        />
      </button>

      {/* Dimmed Scrim Overlay beneath Header (Matching Mega Menu - Desktop/Tablet.png) */}
      {menuPresence.shouldRender && (
        <div
          aria-hidden="true"
          style={{ top: headerBottomOffset }}
          className={`fixed inset-x-0 bottom-0 figma-backdrop z-30 pointer-events-none ${
            menuPresence.isExiting ? 'animate-fadeOut' : 'animate-fadeIn'
          }`}
        />
      )}

      {/* Overlay Megamenu Panel (Matching Mega Menu - Desktop.png w=1209 & Tablet.png) */}
      {menuPresence.shouldRender && (
        <div
          className={`absolute top-full left-1/2 -translate-x-1/2 pt-0 w-[min(calc(100vw-32px),1209px)] z-50 text-right ${
            menuPresence.isExiting ? 'pointer-events-none' : ''
          }`}
        >
          <div
            className={`bg-white rounded-b-[20px] shadow-[0_20px_50px_rgba(23,21,23,0.16)] border-t border-[#F0EAEF] overflow-hidden flex min-h-[400px] ${
              menuPresence.isExiting ? 'figma-menu-close' : 'figma-state-in'
            }`}
          >
            {/* Right Sidebar: Active Categories matching Mega Menu - Desktop.png */}
            <div className="w-52 lg:w-60 bg-[#FAF7F8] py-2.5 pr-2.5 pl-0 flex flex-col gap-0.5 flex-shrink-0">
              {availableCategories.map((cat) => {
                const isActive = cat.slug === activeCategorySlug;
                return (
                  <button
                    key={cat.id}
                    type="button"
                    onMouseEnter={() => setActiveCategorySlug(cat.slug)}
                    onFocus={() => setActiveCategorySlug(cat.slug)}
                    onClick={() => handleCategoryClick(cat.slug)}
                    className={`w-full flex items-center gap-3 px-3.5 py-2 text-[13px] transition-all text-right ${
                      isActive
                        ? 'bg-white text-[#171517] font-extrabold rounded-r-xl rounded-l-none'
                        : 'text-[#595452] font-medium hover:bg-white/60 hover:text-[#171517] rounded-xl ml-2.5'
                    }`}
                  >
                    {cat.iconImg && (
                      <img
                        src={cat.iconImg}
                        alt=""
                        className="w-8 h-8 object-contain flex-shrink-0"
                      />
                    )}
                    <span className="truncate">{cat.title}</span>
                  </button>
                );
              })}
            </div>

            {/* Left Details Grid */}
            <div className="flex-1 p-6 md:p-7 flex flex-col justify-between bg-white">
              {!currentCategory ? (
                <div className="p-8 text-center text-xs text-[#6D666A]">
                  در حال حاضر دسته‌بندی فعالی برای نمایش وجود ندارد.
                </div>
              ) : (
              <div>
                {/* Top Info Header + View All CTA */}
                <div className="flex items-center justify-between gap-4 pb-4 border-b border-dashed border-[#EAE2E6]">
                  <div>
                    <div className="flex items-center gap-2">
                      <h4 className="text-base font-extrabold text-[#171517]">
                        {currentCategory.title}
                      </h4>
                      {cms.rules.showCategoryCounts && (
                        <span className="text-xs font-bold text-[#08794C]">
                          ( {currentCategory.productCount.toLocaleString('fa-IR')} محصول )
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-[#7A7477] mt-1">
                      {currentCategory.shortDesc ||
                        `انواع محصولات تخصصی ${currentCategory.title} با ضمانت اصالت کالا`}
                    </p>
                  </div>

                  <SmartLink
                    to={`/shop?category=${currentCategory.slug}`}
                    openInNewTab={cms.headerUi.megamenuCtaNewTab}
                    onClick={() => {
                      setIsOpen(false);
                      onNavigate?.();
                    }}
                    className="bg-[#E24F97] hover:bg-[#C03479] text-white text-xs font-bold px-5 py-2.5 rounded-[8px] shadow-xs transition-colors whitespace-nowrap"
                  >
                    {cms.headerUi.megamenuCtaText}
                  </SmartLink>
                </div>

                {/* Multi-Column Child Categories (Tablet 3 cols, Desktop 4 cols per Mega Menu - Tablet/Desktop.png) */}
                <div className="grid grid-cols-3 lg:grid-cols-4 gap-6 pt-5">
                  {currentCategory.subCategories.map((sub) => (
                    <div key={sub.id} className="space-y-2.5">
                      <button
                        type="button"
                        onClick={() =>
                          handleSubCategoryClick(currentCategory.slug, sub.slug)
                        }
                        className="group flex items-center gap-1.5 text-[13px] font-bold text-[#C03479] hover:text-[#9E1E5D]"
                      >
                        <span className="w-1.5 h-1.5 rounded-full bg-[#08794C]" />
                        <span>{sub.title}</span>
                        <ChevronLeft className="w-3.5 h-3.5 group-hover:-translate-x-0.5 transition-transform" />
                      </button>

                      <ul className="space-y-2 pr-3">
                        {(sub.items || [sub.title]).map((leafItem) => (
                          <li key={leafItem}>
                            <button
                              type="button"
                              onClick={() =>
                                handleSubCategoryClick(currentCategory.slug, sub.slug)
                              }
                              className="text-xs text-[#595452] hover:text-[#C03479] transition-colors font-medium block text-right"
                            >
                              {leafItem}
                            </button>
                          </li>
                        ))}
                      </ul>
                    </div>
                  ))}
                </div>
              </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export const BrandsDropdown: React.FC<DropdownProps> = ({
  onNavigate,
  isSticky = false,
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const brandsPresence = useAnimatedPresence(isOpen, 300);
  const { brands, cms } = useStorefrontStore();
  const { path, navigate } = useRouter();
  const headerBottomOffset = isSticky
    ? '64px'
    : cms.announcement.enabled
    ? '165px'
    : '125px';

  const handleBrandClick = (brandName: string) => {
    navigate(`/shop?brand=${encodeURIComponent(brandName)}`);
    setIsOpen(false);
    onNavigate?.();
  };

  const firstRow = brands.slice(0, 5);
  const secondRow = brands.slice(5);

  return (
    <div
      className="h-full flex items-center"
      onMouseEnter={() => setIsOpen(true)}
      onMouseLeave={() => setIsOpen(false)}
    >
      <button
        type="button"
        onClick={() => {
          navigate('/brands');
          setIsOpen(false);
          onNavigate?.();
        }}
        className={`relative py-2 transition-colors whitespace-nowrap font-bold text-[14px] lg:text-[15px] ${
          isOpen || path === '/brands'
            ? 'text-[#C03479]'
            : 'text-[#171517] hover:text-[#C03479]'
        }`}
      >
        {cms.headerUi.brandsMenuLabel}
      </button>

      {brandsPresence.shouldRender && (
        <div
          aria-hidden="true"
          style={{ top: headerBottomOffset }}
          className={`fixed inset-x-0 bottom-0 figma-backdrop z-30 pointer-events-none ${
            brandsPresence.isExiting ? 'animate-fadeOut' : 'animate-fadeIn'
          }`}
        />
      )}

      {/* Brands Megamenu Overlay (Matching Menu- brands - Desktop.png: 5 Top + 4 Centered with vertical hairline dividers) */}
      {brandsPresence.shouldRender && (
        <div
          className={`absolute top-full left-1/2 -translate-x-1/2 pt-0 w-[min(94vw,760px)] z-50 ${
            brandsPresence.isExiting ? 'pointer-events-none' : ''
          }`}
        >
          <div
            className={`bg-white rounded-b-[20px] shadow-[0_20px_50px_rgba(23,21,23,0.16)] border-t border-[#F0EAEF] px-6 py-7 space-y-6 ${
              brandsPresence.isExiting ? 'figma-menu-close' : 'figma-state-in'
            }`}
          >
            {/* Row 1: 5 Brands */}
            <div className="grid grid-cols-5 items-center">
              {firstRow.map((brand) => (
                <button
                  key={brand.name}
                  type="button"
                  onClick={() => handleBrandClick(brand.name)}
                  className="group flex flex-col items-center gap-2.5 px-3 py-1 border-l border-[#EAE4E6] last:border-l-0 text-center"
                >
                  <div className="h-12 w-full flex items-center justify-center">
                    {brand.logo ? (
                      <img
                        src={brand.logo}
                        alt={brand.name}
                        className="max-h-full max-w-[82px] object-contain group-hover:scale-105 transition-transform"
                      />
                    ) : (
                      <span className="text-xs font-semibold" dir="ltr">{brand.nameEn}</span>
                    )}
                  </div>
                  <span className="text-xs font-bold text-[#171517] group-hover:text-[#C03479] transition-colors whitespace-nowrap">
                    {brand.name}
                  </span>
                </button>
              ))}
            </div>

            {/* Row 2: Centered 4 Brands */}
            {secondRow.length > 0 && (
              <div className="flex flex-wrap items-center justify-center">
                {secondRow.map((brand) => (
                  <button
                    key={brand.name}
                    type="button"
                    onClick={() => handleBrandClick(brand.name)}
                    className="group w-1/4 min-w-[110px] flex flex-col items-center gap-2.5 px-3 py-1 border-l border-[#EAE4E6] last:border-l-0 text-center"
                  >
                    <div className="h-12 w-full flex items-center justify-center">
                      {brand.logo ? (
                        <img
                          src={brand.logo}
                          alt={brand.name}
                          className="max-h-full max-w-[82px] object-contain group-hover:scale-105 transition-transform"
                        />
                      ) : (
                        <span className="text-xs font-semibold" dir="ltr">{brand.nameEn}</span>
                      )}
                    </div>
                    <span className="text-xs font-bold text-[#171517] group-hover:text-[#C03479] transition-colors whitespace-nowrap">
                      {brand.name}
                    </span>
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
