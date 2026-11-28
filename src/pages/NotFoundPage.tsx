import React, { useEffect, useState } from 'react';
import { ArrowRight, Compass, Search, ShoppingBag } from 'lucide-react';
import { useRouter } from '@/context/RouterContext';
import { useStorefrontStore } from '@/stores/useStorefrontStore';
import { useOpsActivityStore } from '@/stores/useOpsActivityStore';
import { isEntityPublished } from '@/services/scheduler';

export const NotFoundPage: React.FC<{ customTitle?: string; customMessage?: string }> = ({
  customTitle,
  customMessage,
}) => {
  const { path, navigate } = useRouter();
  const { categories, seo, cms } = useStorefrontStore();
  const visibleCategories = categories.filter(
    (c) =>
      isEntityPublished(c) &&
      (!cms.rules.hideZeroStockCategories || c.productCount > 0)
  );
  const { recordNotFoundHit } = useOpsActivityStore();
  const [searchQuery, setSearchQuery] = useState('');

  useEffect(() => {
    const cleanPath = path.split('?')[0].trim() || '/';
    const redirectMatch = seo.redirects.find(
      (r) => r.active && r.from.trim() === cleanPath && r.to.trim()
    );
    if (redirectMatch) {
      navigate(redirectMatch.to);
      return;
    }
    recordNotFoundHit(
      cleanPath,
      typeof document !== 'undefined' ? document.referrer || undefined : undefined
    );
  }, [path, seo.redirects, navigate, recordNotFoundHit]);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const q = searchQuery.trim();
    navigate(q ? `/shop?q=${encodeURIComponent(q)}` : '/shop');
  };

  return (
    <div className="min-h-[68vh] bg-[#FCFAF8] flex items-center justify-center px-4 py-14 text-right">
      <div className="max-w-xl w-full bg-white rounded-[24px] border border-[#EFEAEF] p-6 sm:p-10 text-center space-y-5 shadow-[0_12px_32px_rgba(23,21,23,0.04)]">
        <div className="w-16 h-16 rounded-2xl bg-[#FFF0F7] border border-[#F7B9D8] text-[#9E1E5D] flex items-center justify-center mx-auto">
          <Compass className="w-8 h-8" aria-hidden="true" />
        </div>

        <div className="space-y-2">
          <span className="inline-block px-3 py-1 rounded-full bg-[#FAF7F8] border border-[#EAE2E6] text-xs font-extrabold text-[#9E1E5D]">
            خطای ۴۰۴ — صفحه پیدا نشد
          </span>
          <h1 className="text-lg sm:text-2xl font-black text-[#171517]">
            {customTitle || 'متأسفیم، نشانی مورد نظر در فروشگاه یافت نشد!'}
          </h1>
          <p className="text-xs sm:text-sm text-[#595452] leading-relaxed">
            {customMessage ||
              'ممکن است نشانی این محصول یا مقاله تغییر کرده باشد یا به زباله‌دان منتقل شده باشد. می‌توانید محصول مورد نظرتان را جستجو کنید:'}
          </p>
        </div>

        <form onSubmit={handleSearch} className="flex items-center gap-2">
          <div className="relative flex-1">
            <Search
              className="w-4 h-4 text-[#7A7477] absolute right-3.5 top-1/2 -translate-y-1/2"
              aria-hidden="true"
            />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="نام محصول، برند یا دسته را بنویسید..."
              aria-label="جستجو در فروشگاه"
              className="w-full h-11 rounded-[10px] bg-[#FAF7F8] border border-[#E5DDE1] focus:border-[#9E1E5D] focus:bg-white pr-10 pl-3 text-xs outline-none"
            />
          </div>
          <button
            type="submit"
            className="h-11 px-5 rounded-[10px] bg-[#9E1E5D] hover:bg-[#83194F] text-white text-xs font-bold transition-colors"
          >
            جستجو
          </button>
        </form>

        <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
          {visibleCategories.slice(0, 5).map((cat) => (
            <button
              key={cat.id}
              type="button"
              onClick={() => navigate(`/shop?category=${cat.slug}`)}
              className="px-3 py-1.5 rounded-full bg-[#FCFAF8] border border-[#EAE2E6] hover:border-[#9E1E5D] text-[11px] font-bold text-[#595452] hover:text-[#9E1E5D]"
            >
              {cat.title}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center justify-center gap-3 pt-2 border-t border-[#F2ECEF]">
          <button
            type="button"
            onClick={() => navigate('/')}
            className="min-h-[42px] px-5 rounded-[10px] border border-[#E5DDE1] hover:border-[#9E1E5D] text-xs font-bold text-[#171517] inline-flex items-center gap-1.5"
          >
            <ArrowRight className="w-4 h-4" aria-hidden="true" />
            <span>بازگشت به صفحه اصلی</span>
          </button>
          <button
            type="button"
            onClick={() => navigate('/shop')}
            className="min-h-[42px] px-5 rounded-[10px] bg-[#171517] hover:bg-[#2F2A2D] text-white text-xs font-bold inline-flex items-center gap-1.5"
          >
            <ShoppingBag className="w-4 h-4" aria-hidden="true" />
            <span>مشاهده فروشگاه</span>
          </button>
        </div>
      </div>
    </div>
  );
};
