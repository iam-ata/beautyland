import React, { useRef } from 'react';
import { ArrowRight, ArrowLeft } from 'lucide-react';
import { Product } from '@/types';
import { isEntityPublished } from '@/services/scheduler';
import { useStorefrontStore } from '@/stores/useStorefrontStore';
import { ProductCard } from '../shop/ProductCard';

interface RelatedProductsProps {
  currentProduct: Product;
  titlePrefix?: string;
  titleAccent?: string;
  items?: Product[];
}

export const RelatedProducts: React.FC<RelatedProductsProps> = ({
  currentProduct,
  titlePrefix = 'محصولات',
  titleAccent = 'مشابه',
  items,
}) => {
  const { products } = useStorefrontStore();
  const scrollRef = useRef<HTMLDivElement>(null);

  // Comment 30: Show products from same category
  const related = (
    items ||
    products.filter(
      (p) =>
        isEntityPublished(p) &&
        p.id !== currentProduct.id &&
        (p.categorySlug === currentProduct.categorySlug ||
          p.subCategorySlug === currentProduct.subCategorySlug)
    )
  ).slice(0, 6);

  if (related.length === 0) return null;

  const slideOne = (dir: 'prev' | 'next') => {
    if (!scrollRef.current) return;
    scrollRef.current.scrollBy({
      left: dir === 'next' ? -300 : 300,
      behavior: 'smooth',
    });
  };

  return (
    <section className="pt-4 text-right">
      <div className="flex items-center justify-between gap-4 pb-5">
        <h3 className="section-title-accent text-base sm:text-[20px] font-extrabold text-[#171517]">
          <span>{titlePrefix}</span>
          {titleAccent && <span className="text-[#C03479]">{titleAccent}</span>}
        </h3>

        <div className="hidden sm:flex items-center gap-2 flex-shrink-0">
          <button
            type="button"
            onClick={() => slideOne('prev')}
            className="w-10 h-10 rounded-[10px] bg-[#FFF0F7] text-[#C03479] hover:bg-[#C03479] hover:text-white flex items-center justify-center transition-colors"
            aria-label="قبلی"
          >
            <ArrowRight className="w-4 h-4 stroke-[1.9]" />
          </button>
          <button
            type="button"
            onClick={() => slideOne('next')}
            className="w-10 h-10 rounded-[10px] bg-[#FFF0F7] text-[#C03479] hover:bg-[#C03479] hover:text-white flex items-center justify-center transition-colors"
            aria-label="بعدی"
          >
            <ArrowLeft className="w-4 h-4 stroke-[1.9]" />
          </button>
        </div>
      </div>

      <div
        ref={scrollRef}
        className="flex md:grid md:grid-cols-3 lg:grid-cols-4 gap-3.5 sm:gap-5 overflow-x-auto no-scrollbar scroll-smooth snap-x snap-mandatory pb-2"
      >
        {related.slice(0, 4).map((prod) => (
          <div key={prod.id} className="flex-none w-[52%] sm:w-[44%] md:w-auto snap-start">
            <ProductCard product={prod} />
          </div>
        ))}
      </div>
    </section>
  );
};
