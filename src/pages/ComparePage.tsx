import React from 'react';
import { GitCompareArrows, ShoppingBag, Trash2, X } from 'lucide-react';
import { useCompareStore } from '@/stores/useCompareStore';
import { useStorefrontStore } from '@/stores/useStorefrontStore';
import { useCartStore } from '@/stores/useCartStore';
import { useRouter } from '@/context/RouterContext';
import { isEntityPublished } from '@/services/scheduler';
import { formatToman, toFa } from '@/utils/formatters';

export const ComparePage: React.FC = () => {
  const { compareIds, removeCompare, clearCompare } = useCompareStore();
  const { products, cms } = useStorefrontStore();
  const { addItem } = useCartStore();
  const { navigate } = useRouter();

  if (cms.siteSettings?.enableProductCompare === false) {
    return (
      <div className="min-h-[65vh] bg-[#FCFAF8] flex items-center justify-center px-4 py-14 text-center">
        <div className="max-w-md bg-white rounded-[20px] border border-[#EFEAEF] p-8 space-y-4">
          <GitCompareArrows className="w-10 h-10 text-[#9E1E5D] mx-auto" aria-hidden="true" />
          <h1 className="text-lg font-black text-[#171517]">
            مقایسه تخصصی محصولات موقتاً غیرفعال است
          </h1>
          <p className="text-xs text-[#595452] leading-relaxed">
            این قابلیت از تنظیمات فروشگاه غیرفعال شده است. می‌توانید مستقیماً محصولات را در فروشگاه بررسی کنید.
          </p>
          <button
            type="button"
            onClick={() => navigate('/shop')}
            className="min-h-[42px] px-6 rounded-[10px] bg-[#9E1E5D] text-white text-xs font-bold"
          >
            بازگشت به فروشگاه
          </button>
        </div>
      </div>
    );
  }

  const comparedProducts = compareIds
    .map((id) => products.find((p) => p.id === id && isEntityPublished(p)))
    .filter((p): p is NonNullable<typeof p> => Boolean(p));

  if (comparedProducts.length === 0) {
    return (
      <div className="min-h-[65vh] bg-[#FCFAF8] flex items-center justify-center px-4 py-14 text-center">
        <div className="max-w-md bg-white rounded-[20px] border border-[#EFEAEF] p-8 space-y-4">
          <GitCompareArrows className="w-10 h-10 text-[#9E1E5D] mx-auto" aria-hidden="true" />
          <h1 className="text-lg font-black text-[#171517]">
            فهرست مقایسه محصولات خالی است
          </h1>
          <p className="text-xs text-[#595452] leading-relaxed">
            برای مقایسه مشخصات، قیمت، نوع پوست مناسب و ترکیبات شاخص، روی آیکون مقایسه در صفحه محصولات یا کارت فروشگاه کلیک کنید (حداکثر ۴ کالا).
          </p>
          <button
            type="button"
            onClick={() => navigate('/shop')}
            className="min-h-[42px] px-6 rounded-[10px] bg-[#9E1E5D] hover:bg-[#83194F] text-white text-xs font-bold"
          >
            انتخاب محصولات برای مقایسه
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#FCFAF8] py-8 sm:py-10 text-right">
      <div className="figma-container space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-lg sm:text-2xl font-black text-[#171517]">
              مقایسه تخصصی محصولات ({toFa(comparedProducts.length)} کالا)
            </h1>
            <p className="text-xs text-[#6D666A] mt-1">
              مشخصات کلیدی، ترکیبات و قیمت محصولات انتخاب‌شده در کنار هم
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={clearCompare}
              className="min-h-[38px] px-3.5 rounded-[8px] border border-[#FCA5A5] text-[#B91C1C] bg-white hover:bg-[#FEE2E2] text-xs font-bold inline-flex items-center gap-1.5"
            >
              <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
              <span>پاک کردن همه</span>
            </button>
            <button
              type="button"
              onClick={() => navigate('/shop')}
              className="min-h-[38px] px-4 rounded-[8px] bg-[#9E1E5D] text-white text-xs font-bold"
            >
              + افزودن کالا
            </button>
          </div>
        </div>

        <div className="bg-white rounded-[20px] border border-[#EFEAEF] overflow-x-auto">
          <table className="w-full min-w-[680px] text-xs border-collapse">
            <thead>
              <tr className="border-b border-[#EFEAEF] bg-[#FAF7F8]">
                <th className="p-4 text-right font-extrabold text-[#595452] w-44">
                  شاخص مقایسه
                </th>
                {comparedProducts.map((p) => (
                  <th key={p.id} className="p-4 text-center align-top min-w-[180px]">
                    <div className="relative space-y-2.5">
                      <button
                        type="button"
                        onClick={() => removeCompare(p.id)}
                        aria-label={`حذف ${p.title} از مقایسه`}
                        className="w-6 h-6 rounded-full bg-[#FEE2E2] text-[#B91C1C] inline-flex items-center justify-center mr-auto"
                      >
                        <X className="w-3.5 h-3.5" aria-hidden="true" />
                      </button>
                      <img
                        src={p.thumbnail}
                        alt={p.title}
                        onClick={() => navigate(`/product/${p.slug}`)}
                        className="w-24 h-24 object-contain mx-auto cursor-pointer"
                      />
                      <button
                        type="button"
                        onClick={() => navigate(`/product/${p.slug}`)}
                        className="font-extrabold text-[#171517] hover:text-[#9E1E5D] line-clamp-2"
                      >
                        {p.title}
                      </button>
                    </div>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F2ECEF]">
              <tr>
                <td className="p-4 font-bold text-[#595452]">قیمت فروش</td>
                {comparedProducts.map((p) => (
                  <td key={p.id} className="p-4 text-center font-black text-[#171517]">
                    {formatToman(p.salePrice)}
                  </td>
                ))}
              </tr>
              <tr>
                <td className="p-4 font-bold text-[#595452]">برند</td>
                {comparedProducts.map((p) => (
                  <td key={p.id} className="p-4 text-center font-bold">
                    {p.brand}
                  </td>
                ))}
              </tr>
              <tr>
                <td className="p-4 font-bold text-[#595452]">وضعیت موجودی</td>
                {comparedProducts.map((p) => (
                  <td key={p.id} className="p-4 text-center font-bold">
                    {p.inStock && p.stockCount > 0 ? (
                      <span className="text-[#08794C]">موجود ({toFa(p.stockCount)} عدد)</span>
                    ) : (
                      <span className="text-[#DC2626]">ناموجود</span>
                    )}
                  </td>
                ))}
              </tr>
              <tr>
                <td className="p-4 font-bold text-[#595452]">امتیاز کاربران</td>
                {comparedProducts.map((p) => (
                  <td key={p.id} className="p-4 text-center font-bold">
                    {toFa(p.rating)} از ۵ ({toFa(p.reviewCount)} نظر)
                  </td>
                ))}
              </tr>
              <tr>
                <td className="p-4 font-bold text-[#595452]">مناسب نوع پوست</td>
                {comparedProducts.map((p) => (
                  <td key={p.id} className="p-4 text-center text-[#595452]">
                    {p.skinTypes?.length ? p.skinTypes.join('، ') : 'انواع پوست'}
                  </td>
                ))}
              </tr>
              <tr>
                <td className="p-4 font-bold text-[#595452]">ترکیبات شاخص (INCI)</td>
                {comparedProducts.map((p) => (
                  <td key={p.id} className="p-4 text-center text-[#595452]">
                    {p.inciTags?.length ? p.inciTags.join('، ') : 'فرمولاسیون استاندارد'}
                  </td>
                ))}
              </tr>
              <tr>
                <td className="p-4 font-bold text-[#595452]">اقدام</td>
                {comparedProducts.map((p) => (
                  <td key={p.id} className="p-4 text-center">
                    <button
                      type="button"
                      disabled={!p.inStock || p.stockCount <= 0}
                      onClick={() =>
                        p.isVariable
                          ? navigate(`/product/${p.slug}`)
                          : addItem(p, 1, undefined, undefined, true)
                      }
                      className="min-h-[38px] px-4 rounded-[8px] bg-[#9E1E5D] hover:bg-[#83194F] disabled:opacity-45 text-white font-bold inline-flex items-center gap-1.5"
                    >
                      <ShoppingBag className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>{p.isVariable ? 'انتخاب رنگ/حجم' : 'افزودن به سبد'}</span>
                    </button>
                  </td>
                ))}
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
