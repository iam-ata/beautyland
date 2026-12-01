import React, { useState, useEffect } from 'react';
import { X, ChevronLeft, ChevronRight, ArrowLeft } from 'lucide-react';
import { useStorefrontStore } from '@/stores/useStorefrontStore';
import { Category } from '@/types';
import { useRouter } from '@/context/RouterContext';
import { useBodyScrollLock } from '@/hooks/useBodyScrollLock';
import { useAnimatedPresence } from '@/hooks/useAnimatedPresence';
import { isEntityPublished } from '@/services/scheduler';
import { SmartLink } from '@/components/common/SmartLink';

interface MobileNavDrawerProps {
  isOpen: boolean;
  onClose: () => void;
}

export const MobileNavDrawer: React.FC<MobileNavDrawerProps> = ({ isOpen, onClose }) => {
  const { categories, cms } = useStorefrontStore();
  const [selectedCategory, setSelectedCategory] = useState<Category | null>(null);
  const [isReturning, setIsReturning] = useState(false);
  const { navigate } = useRouter();
  const { shouldRender, isExiting } = useAnimatedPresence(isOpen, 300);

  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isOpen, onClose]);

  // Body scroll-lock per Designer Comment 21 (reset drilldown once exit finishes)
  useBodyScrollLock(shouldRender);
  useEffect(() => {
    if (shouldRender) return;
    setSelectedCategory(null);
    setIsReturning(false);
  }, [shouldRender]);

  const childPresence = useAnimatedPresence(Boolean(selectedCategory) && !isReturning, 300);
  useEffect(() => {
    if (!isReturning || childPresence.shouldRender) return;
    setSelectedCategory(null);
    setIsReturning(false);
  }, [isReturning, childPresence.shouldRender]);

  if (!shouldRender) return null;

  // Automatically exclude zero-stock & unpublished categories per Designer Comment 19 & 29
  const publishedCategories = categories.filter((c) => isEntityPublished(c));
  const availableCategories = cms.rules.hideZeroStockCategories
    ? publishedCategories.filter((c) => c.productCount > 0)
    : publishedCategories;

  const handleSubCategoryClick = (categorySlug: string, subSlug: string) => {
    navigate(`/shop?category=${categorySlug}&subCategory=${subSlug}`);
    onClose();
  };

  const handleViewAllCategory = (categorySlug: string) => {
    navigate(`/shop?category=${categorySlug}`);
    onClose();
  };

  return (
    <div className={`fixed inset-0 z-50 lg:hidden ${isExiting ? 'pointer-events-none' : ''}`}>
      {/* Backdrop */}
      <div
        className={`fixed inset-0 figma-backdrop ${
          isExiting ? 'animate-fadeOut' : 'animate-fadeIn'
        }`}
        onClick={onClose}
      />

      {/* Full-screen Right Drawer on Mobile (Comment 36: تمام صفحه را بگیرد), Tablet 420px side sheet */}
      <div
        role="dialog"
        aria-modal="true"
        aria-label="دسته‌بندی‌ها"
        className={`fixed inset-y-0 right-0 w-full md:max-w-[420px] bg-white shadow-2xl flex flex-col justify-between overflow-hidden ${
          isExiting ? 'figma-slide-right-out' : 'figma-slide-right-in'
        }`}
      >
        {/* Top Bar matching Mega Menu - Mobile.png & Level 2 Drilldown */}
        <div className="px-5 py-4 border-b border-dashed border-[#E5DDE1] flex items-center justify-between bg-white">
          {selectedCategory ? (
            <button
              type="button"
              onClick={() => setIsReturning(true)}
              className="flex items-center gap-1 text-xs font-bold text-[#171517] bg-[#F4F2F3] hover:bg-[#FFF0F7] hover:text-[#C03479] px-3 py-1.5 rounded-lg transition-colors"
            >
              <ChevronRight className="w-4 h-4" />
              <span>بازگشت</span>
            </button>
          ) : (
            <h2 className="text-sm font-extrabold text-[#171517]">
              {cms.headerUi.mobileMenuTitle || cms.headerUi.megamenuLabel}
            </h2>
          )}

          <button
            type="button"
            onClick={onClose}
            className="flex items-center gap-1.5 text-xs font-bold text-[#171517] bg-[#F4F2F3] hover:bg-[#E8E3E5] px-3 py-1.5 rounded-lg transition-colors"
            aria-label="بستن منو"
          >
            <span>بستن</span>
            <X className="w-3.5 h-3.5" />
          </button>
        </div>

        {/* Scrollable Content Body */}
        <div className="relative min-h-0 flex-1 overflow-hidden">
          {(
            /* Level 1: 2-Column Colored Category Tiles (Matching Mega Menu- category - Mobile.png) */
            <div className="absolute inset-0 space-y-6 overflow-y-auto overscroll-contain p-4 sm:p-5 pb-24"
              aria-hidden={!!selectedCategory && !isReturning}
              {...(selectedCategory && !isReturning ? { inert: '' } : {})}>

              <div className="grid grid-cols-2 gap-3.5">
                {availableCategories.map((cat, idx) => {
                  const isOddLast =
                    availableCategories.length % 2 === 1 &&
                    idx === availableCategories.length - 1;
                  return (
                    <button
                      key={cat.id}
                      type="button"
                      onClick={() => setSelectedCategory(cat)}
                      style={{ backgroundColor: cat.tileBg || '#FFF0F7' }}
                      className={`rounded-[18px] flex items-center border border-black/[0.04] hover:border-[#C03479]/40 transition-all group ${
                        isOddLast
                          ? 'col-span-2 flex-row justify-start text-right py-3.5 px-5 gap-4'
                          : 'flex-col justify-center text-center py-5 px-3 gap-2'
                      }`}
                    >
                      <img
                        src={cat.iconImg || cat.image}
                        alt={cat.title}
                        className={`object-contain group-hover:scale-105 transition-transform flex-shrink-0 ${
                          isOddLast ? 'w-12 h-12' : 'w-14 h-14'
                        }`}
                      />
                      <div className={isOddLast ? 'flex flex-col gap-0.5' : 'flex flex-col items-center gap-1'}>
                        <span className="text-[13px] font-extrabold text-[#171517] leading-snug pt-0.5">
                          {cat.title}
                        </span>
                        {cms.rules.showCategoryCounts && (
                          <span className="text-[11px] text-[#595452]">
                            ( {cat.productCount.toLocaleString('fa-IR')} محصول )
                          </span>
                        )}
                      </div>
                    </button>
                  );
                })}
              </div>

              {/* Quick Page Navigation Links */}
              <div className="pt-4 border-t border-[#EFEAEF] grid grid-cols-2 gap-2.5 text-xs font-bold">
                <button
                  type="button"
                  onClick={() => {
                    navigate('/brands');
                    onClose();
                  }}
                  className="py-2.5 px-3 rounded-xl bg-[#FCFAF8] border border-[#EAE2E6] text-[#171517] hover:border-[#C03479] hover:text-[#C03479] flex items-center justify-between"
                >
                  <span>برندها</span>
                  <ArrowLeft className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => {
                    navigate('/original-products');
                    onClose();
                  }}
                  className="py-2.5 px-3 rounded-xl bg-[#FFF0F7] border border-[#FFD0E7] text-[#C03479] flex items-center justify-between"
                >
                  <span>محصولات اورجینال</span>
                  <ArrowLeft className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => {
                    navigate('/about');
                    onClose();
                  }}
                  className="py-2.5 px-3 rounded-xl bg-[#FCFAF8] border border-[#EAE2E6] text-[#171517] hover:border-[#C03479] flex items-center justify-between"
                >
                  <span>درباره ما</span>
                  <ArrowLeft className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => {
                    navigate('/about?section=contact');
                    onClose();
                  }}
                  className="py-2.5 px-3 rounded-xl bg-[#FCFAF8] border border-[#EAE2E6] text-[#171517] hover:border-[#C03479] flex items-center justify-between"
                >
                  <span>تماس با ما</span>
                  <ArrowLeft className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          )}
          {selectedCategory && childPresence.shouldRender && (
            /* Level 2: Child Subcategories Drilldown (Matching Mega Menu.png + Comment 35) */
            <div data-category-drilldown className={`absolute inset-0 z-10 space-y-5 overflow-y-auto overscroll-contain bg-white p-4 sm:p-5 pb-24 ${isReturning ? 'figma-slide-right-out pointer-events-none' : 'figma-slide-right-in'}`}>
              <div className="flex items-center justify-between pb-4 border-b border-dashed border-[#EAE2E6]">
                <div>
                  <h3 className="text-base font-extrabold text-[#171517]">
                    {selectedCategory.title}
                  </h3>
                  {cms.rules.showCategoryCounts && (
                    <span className="text-xs font-bold text-[#08794C]">
                      ( {selectedCategory.productCount.toLocaleString('fa-IR')} محصول )
                    </span>
                  )}
                </div>

                <SmartLink
                  to={`/shop?category=${selectedCategory.slug}`}
                  openInNewTab={cms.headerUi.megamenuCtaNewTab}
                  onClick={onClose}
                  className="bg-[#E24F97] hover:bg-[#C03479] text-white text-xs font-bold px-3.5 py-2 rounded-lg transition-colors"
                >
                  {cms.headerUi.megamenuCtaText}
                </SmartLink>
              </div>

              <div className="grid grid-cols-2 gap-5">
                {selectedCategory.subCategories.map((sub) => (
                  <div key={sub.id} className="space-y-2">
                    <button
                      type="button"
                      onClick={() =>
                        handleSubCategoryClick(selectedCategory.slug, sub.slug)
                      }
                      className="flex items-center gap-1 text-xs font-extrabold text-[#C03479]"
                    >
                      <span className="w-1.5 h-1.5 rounded-full bg-[#08794C]" />
                      <span>{sub.title}</span>
                      <ChevronLeft className="w-3 h-3" />
                    </button>
                    <ul className="space-y-1.5 pr-3">
                      {(sub.items || [sub.title]).map((leaf) => (
                        <li key={leaf}>
                          <button
                            type="button"
                            onClick={() =>
                              handleSubCategoryClick(selectedCategory.slug, sub.slug)
                            }
                            className="text-xs text-[#595452] hover:text-[#C03479] text-right block"
                          >
                            {leaf}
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
  );
};
