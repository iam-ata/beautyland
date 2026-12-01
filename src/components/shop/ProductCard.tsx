import React, { useRef } from 'react';
import { ShoppingBag, Heart, GitCompareArrows } from 'lucide-react';
import { Product } from '@/types';
import { useCartStore } from '@/stores/useCartStore';
import { useWishlistStore } from '@/stores/useWishlistStore';
import { useCompareStore } from '@/stores/useCompareStore';
import { useStorefrontStore } from '@/stores/useStorefrontStore';
import { useToastStore } from '@/stores/useToastStore';
import { useRouter } from '@/context/RouterContext';
import { formatToman, toFa } from '@/utils/formatters';

interface ProductCardProps {
  product: Product;
  compact?: boolean;
}

export const ProductCard: React.FC<ProductCardProps> = ({
  product,
  compact = false,
}) => {
  const { navigate } = useRouter();
  const cardImage = useRef<HTMLImageElement>(null);
  const { addItem } = useCartStore();
  const { toggleWishlist, isInWishlist } = useWishlistStore();
  const { compareIds, toggleCompare } = useCompareStore();
  const enableCompare = useStorefrontStore(
    (s) => s.cms.siteSettings?.enableProductCompare !== false
  );
  const { showToast } = useToastStore();

  const isSaved = isInWishlist(product.id);
  const isCompared = compareIds.includes(product.id);
  const isOutOfStock = !product.inStock || product.stockCount <= 0;
  const discountPct =
    product.discountPercent && product.discountPercent > 0
      ? product.discountPercent
      : product.originalPrice > product.salePrice
      ? Math.round(((product.originalPrice - product.salePrice) / product.originalPrice) * 100)
      : 0;
  const hasDiscount = discountPct > 0 && product.originalPrice > product.salePrice;

  const handleCardClick = () => {
    navigate(`/product/${product.slug}`, { image: cardImage.current });
  };

  const handleQuickAdd = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (product.isVariable) {
      navigate(`/product/${product.slug}`);
    } else if (!isOutOfStock) {
      addItem(product, 1, undefined, undefined, false);
    } else {
      navigate(`/product/${product.slug}`);
    }
  };

  const handleToggleCompare = (e: React.MouseEvent) => {
    e.stopPropagation();
    const res = toggleCompare(product.id);
    if (res.limitReached) {
      showToast('حداکثر ۴ محصول را می‌توانید همزمان مقایسه کنید.', 'warning');
    } else if (res.added) {
      showToast('به فهرست مقایسه اضافه شد.', 'success');
    }
  };

  return (
    <article
      onClick={handleCardClick}
      onKeyDown={(event) => { if (event.target === event.currentTarget && (event.key === 'Enter' || event.key === ' ')) { event.preventDefault(); handleCardClick(); } }}
      tabIndex={0}
      aria-label={product.title}
      className={`group bg-white cursor-pointer flex flex-col justify-between text-right transition-[border-color,box-shadow] duration-100 ease-[var(--figma-ease-in)] border border-transparent hover:border-[#C03479] hover:shadow-[0_12px_28px_rgba(23,21,23,0.06)] ${
        compact ? 'rounded-xl p-2.5' : 'rounded-[18px] p-3.5 sm:p-[18px]'
      }`}
    >
      {/* Product Image Box (Matching FILE SAMPLES/Components/Products - cart-1.png) */}
      <div className="relative aspect-[1/1.04] w-full bg-[#F8F8F8] rounded-[8px] overflow-hidden flex items-center justify-center p-2.5">
        <img
          ref={cardImage}
          src={product.thumbnail}
          alt={product.title}
          loading="lazy"
          decoding="async"
          className="w-full h-full object-contain transition-opacity duration-100 ease-[var(--figma-ease-in)]"
        />

        {/* Wishlist Heart + Compare Stack at Top-Right */}
        <div className="absolute top-2.5 right-2.5 flex flex-col gap-1.5">
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              toggleWishlist(product.id, product.title);
            }}
            className={`w-8 h-8 rounded-full flex items-center justify-center transition-all ${
              isSaved
                ? 'bg-white text-[#C03479] shadow-xs'
                : 'bg-white/75 text-[#595452] hover:text-[#C03479]'
            }`}
            aria-label="افزودن به علاقه‌مندی‌ها"
            title="علاقه‌مندی‌ها"
          >
            <Heart
              className={`w-[18px] h-[18px] stroke-[1.6] ${
                isSaved ? 'fill-[#C03479] text-[#C03479]' : ''
              }`}
            />
          </button>
          {!compact && enableCompare && (
            <button
              type="button"
              onClick={handleToggleCompare}
              className={`w-8 h-8 rounded-full flex items-center justify-center transition-all ${
                isCompared
                  ? 'bg-[#9E1E5D] text-white shadow-xs'
                  : 'bg-white/75 text-[#595452] hover:text-[#C03479] opacity-90 sm:opacity-0 sm:group-hover:opacity-100 focus:opacity-100'
              }`}
              aria-label={`مقایسه ${product.title}`}
              title="مقایسه محصول"
            >
              <GitCompareArrows className="w-4 h-4 stroke-[1.7]" aria-hidden="true" />
            </button>
          )}
        </div>

        {/* Emerald Green Discount Pill / Out of Stock Pill at Bottom-Right */}
        {isOutOfStock ? (
          <span
            className={`absolute bottom-2.5 right-2.5 rounded-full font-bold bg-[#595452] text-white leading-none ${
              compact ? 'px-2 py-1 text-[10px]' : 'px-2.5 py-1 text-[11px]'
            }`}
          >
            ناموجود
          </span>
        ) : (
          hasDiscount && (
            <span
              className={`absolute bottom-2.5 right-2.5 rounded-full font-bold bg-[#08794C] text-white leading-none ${
                compact ? 'px-2 py-1 text-[10px]' : 'px-2.5 py-1 text-[11px]'
              }`}
            >
              {toFa(discountPct)}٪ تخفیف
            </span>
          )
        )}
      </div>

      {/* Centered 2-line product title matching Products - cart-1.png & Home - Desktop.png */}
      <div className={compact ? 'pt-2.5 pb-2 min-h-[52px]' : 'pt-3.5 pb-2.5 min-h-[68px]'}>
        <h3
          className={`text-center font-bold text-[#171517] group-hover:text-[#A02362] transition-colors line-clamp-2 overflow-hidden leading-[1.65] p-0 m-0 ${
            compact ? 'text-[11px] sm:text-xs' : 'text-[13px] sm:text-[14px]'
          }`}
        >
          {product.title}
        </h3>
      </div>

      {/* Bottom Price (RTL Right) + Bag Icon Button (RTL Left) */}
      <div className="mt-auto pt-2.5 border-t border-[#F1EEEE] flex items-end justify-between gap-2">
        <div className="flex flex-col text-right min-h-[36px] justify-end">
          {hasDiscount && (
            <del
              className={`text-[#726D6C] leading-tight whitespace-nowrap ${
                compact ? 'text-[10px]' : 'text-[11px]'
              }`}
            >
              {formatToman(product.originalPrice)}
            </del>
          )}
          <strong
            className={`font-extrabold text-[#171517] leading-tight whitespace-nowrap ${
              compact ? 'text-[11px] sm:text-xs' : 'text-[13px] sm:text-[14px]'
            }`}
          >
            {formatToman(product.salePrice)}
          </strong>
        </div>

        <button
          type="button"
          onClick={handleQuickAdd}
          className={`rounded-[6px] text-[#171517] hover:text-[#A02362] hover:bg-[#FFF0F7] flex items-center justify-center transition-colors flex-shrink-0 ${
            compact ? 'w-7 h-7' : 'w-9 h-9'
          }`}
          aria-label={`افزودن ${product.title} به سبد خرید`}
          title={product.isVariable ? 'انتخاب رنگ / حجم' : 'افزودن به سبد خرید'}
        >
          <ShoppingBag className={`${compact ? 'w-4 h-4' : 'w-5 h-5'} stroke-[1.6]`} />
        </button>
      </div>
    </article>
  );
};
