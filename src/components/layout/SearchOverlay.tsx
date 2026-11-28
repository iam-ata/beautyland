import React, { useState, useEffect, useRef } from 'react';
import {
  Eye,
  LayoutGrid,
  List,
  Search,
  ShieldAlert,
  TrendingUp,
  X,
} from 'lucide-react';
import { useStorefrontStore } from '@/stores/useStorefrontStore';
import { useRouter } from '@/context/RouterContext';
import { useAnimatedPresence } from '@/hooks/useAnimatedPresence';
import { isEntityPublished } from '@/services/scheduler';
import { toFa } from '@/utils/formatters';

interface SearchOverlayProps {
  isOpen: boolean;
  onClose: () => void;
}

export const SearchOverlay: React.FC<SearchOverlayProps> = ({ isOpen, onClose }) => {
  const [query, setQuery] = useState('');
  const inputRef = useRef<HTMLInputElement>(null);
  const { products, categories, cms } = useStorefrontStore();
  const { navigate } = useRouter();
  const { shouldRender, isExiting } = useAnimatedPresence(isOpen, 210);

  useEffect(() => {
    if (isOpen) {
      setTimeout(() => inputRef.current?.focus(), 60);
    }
  }, [isOpen]);

  useEffect(() => {
    if (shouldRender) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = '';
      setQuery('');
    }
    return () => {
      document.body.style.overflow = '';
    };
  }, [shouldRender]);

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!shouldRender) return null;

  const q = query.trim().toLowerCase();

  const publishedProducts = products.filter((p) => isEntityPublished(p));
  const filteredProducts = q
    ? publishedProducts.filter(
        (p) =>
          p.title.toLowerCase().includes(q) ||
          p.titleEn.toLowerCase().includes(q) ||
          p.brand.toLowerCase().includes(q) ||
          (p.description || '').toLowerCase().includes(q)
      )
    : [];

  const publishedCategories = categories.filter((c) => isEntityPublished(c));
  const validCategories = cms.rules.hideZeroStockCategories
    ? publishedCategories.filter((c) => c.productCount > 0)
    : publishedCategories;
  const filteredCategories = q
    ? validCategories.filter(
        (c) =>
          c.title.toLowerCase().includes(q) ||
          c.subCategories.some(
            (sub) =>
              sub.title.toLowerCase().includes(q) ||
              (sub.items && sub.items.some((item) => item.toLowerCase().includes(q)))
          )
      )
    : [];

  const handleProductClick = (slug: string) => {
    navigate(`/product/${slug}`);
    onClose();
  };

  const handleCategoryClick = (categorySlug: string) => {
    navigate(`/shop?category=${categorySlug}`);
    onClose();
  };

  const noResults =
    q !== '' && filteredProducts.length === 0 && filteredCategories.length === 0;

  return (
    <div
      className={`fixed inset-0 z-50 ${isExiting ? 'pointer-events-none' : ''}`}
    >
      {/* Semi-Transparent Dark Backdrop matching Search (step1-3).png */}
      <div
        className={`fixed inset-0 bg-black/50 backdrop-blur-[1px] ${
          isExiting ? 'animate-fadeOut' : 'animate-fadeIn'
        }`}
        onClick={onClose}
      />

      {/* Docked Right Header Container matching exact Top Header alignment */}
      <div className="relative z-10 figma-header-container pt-11 sm:pt-12 flex flex-col items-stretch sm:items-start">
        <div
          className={`w-full sm:w-[540px] md:w-[560px] space-y-2.5 ${
            isExiting ? 'animate-modalOut' : 'animate-modalIn'
          }`}
        >
          {/* Card 1: Docked Rounded Input Pill (Separate from dropdown card per Search (step1-3).png) */}
          <div
            className={`flex items-center px-3.5 h-[52px] sm:h-[56px] rounded-[14px] bg-white shadow-xl border ${
              q ? 'border-[#C03479]' : 'border-[#E5DDE1]'
            }`}
          >
            <Search
              className="w-6 h-6 text-[#171517] ml-3 flex-shrink-0 stroke-[1.35]"
              aria-hidden="true"
            />
            <input
              ref={inputRef}
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={cms.headerUi.searchPlaceholder}
              className={`w-full text-sm font-medium bg-transparent outline-none ${
                q ? 'text-[#9E1E5D]' : 'text-[#171517]'
              } placeholder:text-[#8E878A]`}
            />
            <button
              type="button"
              onClick={query ? () => setQuery('') : onClose}
              className="w-8 h-8 rounded-[7px] bg-[#F4F2F3] hover:bg-[#EAE5E7] text-[#171517] flex items-center justify-center mr-2 flex-shrink-0 transition-colors"
              aria-label={query ? 'پاک کردن جستجو' : 'بستن جستجو'}
            >
              <X className="w-4 h-4 stroke-[1.8]" />
            </button>
          </div>

          {/* Card 2: Detached Results Card */}
          <div className="w-full rounded-[16px] bg-white shadow-2xl border border-[#EDE6EA] p-4 sm:p-5 max-h-[70vh] overflow-y-auto space-y-5">
            {!q ? (
              /* Step 1: Popular Searches State */
              <div className="space-y-3 text-right">
                <div className="flex items-center gap-2 text-xs font-bold text-[#7A7477]">
                  <TrendingUp className="w-4 h-4 stroke-[1.5]" aria-hidden="true" />
                  <span>{cms.headerUi.searchPopularHeading}</span>
                </div>
                <div className="flex flex-wrap gap-2">
                  {cms.headerUi.searchPopularTags.map((tag) => (
                    <button
                      key={tag}
                      type="button"
                      onClick={() => setQuery(tag)}
                      className="px-3.5 py-1.5 rounded-full bg-white hover:bg-[#FFF0F7] border border-[#E2DADC] hover:border-[#C03479] text-xs font-medium text-[#595452] hover:text-[#C03479] transition-colors"
                    >
                      {tag}
                    </button>
                  ))}
                </div>
              </div>
            ) : noResults ? (
              /* Step 3: Empty State */
              <div className="py-8 text-center space-y-2.5">
                <ShieldAlert
                  className="w-11 h-11 text-[#595452] stroke-[1.4] mx-auto"
                  aria-hidden="true"
                />
                <p className="text-sm font-bold text-[#595452]">
                  {cms.headerUi.searchEmptyText}
                </p>
              </div>
            ) : (
              /* Step 2: Live Results Split */
              <div className="space-y-4">
                {filteredProducts.length > 0 && (
                  <div className="space-y-3">
                    <div className="flex items-center gap-2 text-xs font-bold text-[#7A7477]">
                      <List className="w-4 h-4 stroke-[1.5]" aria-hidden="true" />
                      <span>محصولات</span>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      {filteredProducts
                        .slice(0, cms.headerUi.searchResultsLimit || 4)
                        .map((product) => (
                        <button
                          key={product.id}
                          type="button"
                          onClick={() => handleProductClick(product.slug)}
                          className="p-2.5 rounded-[12px] bg-[#FAF8F9] hover:bg-[#FFF0F7]/50 border border-[#F2ECEF] hover:border-[#C03479]/50 flex items-center gap-3 text-right transition-colors group"
                        >
                          <div className="w-14 h-14 rounded-lg bg-white p-1.5 flex items-center justify-center flex-shrink-0">
                            <img
                              src={product.thumbnail}
                              alt={product.title}
                              className="max-w-full max-h-full object-contain"
                            />
                          </div>
                          <div className="min-w-0 flex-1">
                            <span className="block text-[11px] sm:text-xs font-bold text-[#171517] group-hover:text-[#A02362] transition-colors line-clamp-2 leading-[1.75]">
                              {product.title}
                            </span>
                          </div>
                        </button>
                      ))}
                    </div>

                    <button
                      type="button"
                      onClick={() => {
                        navigate(`/shop?q=${encodeURIComponent(query.trim())}`);
                        onClose();
                      }}
                      className="w-full py-2.5 rounded-[10px] border border-[#C03479] text-[#A02362] hover:bg-[#FFF0F7] text-xs font-bold flex items-center justify-center gap-2 transition-colors"
                    >
                      <Eye className="w-4 h-4 stroke-[1.8]" aria-hidden="true" />
                      <span>مشاهده همه {toFa(filteredProducts.length)} محصول</span>
                    </button>
                  </div>
                )}

                {filteredCategories.length > 0 && (
                  <div className="space-y-2.5 pt-3 border-t border-[#EFEAEF]">
                    <div className="flex items-center gap-2 text-xs font-bold text-[#7A7477]">
                      <LayoutGrid className="w-4 h-4 stroke-[1.5]" aria-hidden="true" />
                      <span>دسته‌بندی‌ها</span>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {filteredCategories.map((cat) => (
                        <button
                          key={cat.id}
                          type="button"
                          onClick={() => handleCategoryClick(cat.slug)}
                          className="px-3.5 py-1.5 rounded-full bg-white hover:bg-[#FFF0F7] border border-[#E2DADC] hover:border-[#C03479] text-xs font-medium text-[#595452] hover:text-[#C03479] transition-colors"
                        >
                          {cat.title}
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
