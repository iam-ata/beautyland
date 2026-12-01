import React, { useState, useEffect } from 'react';
import { BellRing, Heart, Zap, Eye, ChevronLeft, GitCompareArrows } from 'lucide-react';
import { apiRequest, isApiEnabled } from '@/services/apiClient';
import { mapApiProduct } from '@/services/apiMappers';
import { ProductGallery } from '@/components/product/ProductGallery';
import { ShadeSelector } from '@/components/product/ShadeSelector';
import { VolumeSelector } from '@/components/product/VolumeSelector';
import { VariablePurchaseAction } from '@/components/product/VariablePurchaseAction';
import { SnappPayBanner } from '@/components/product/SnappPayBanner';
import { ProductTabs } from '@/components/product/ProductTabs';
import { RelatedProducts } from '@/components/product/RelatedProducts';
import { RecentlyViewedStrip } from '@/components/product/RecentlyViewedStrip';
import { TrustBadgesStrip } from '@/components/common/TrustBadgesStrip';
import { NotFoundPage } from '@/pages/NotFoundPage';
import { useStorefrontStore } from '@/stores/useStorefrontStore';
import { Product, Shade, VolumeOption } from '@/types';
import { useWishlistStore } from '@/stores/useWishlistStore';
import { useCompareStore } from '@/stores/useCompareStore';
import { useRecentlyViewedStore } from '@/stores/useRecentlyViewedStore';
import { useToastStore } from '@/stores/useToastStore';
import { useRouter } from '@/context/RouterContext';
import { formatToman, toFa } from '@/utils/formatters';
import { getEffectiveStockCount } from '@/utils/storefrontHelpers';
import { isEntityPublished } from '@/services/scheduler';
import { useAuthStore } from '@/stores/useAuthStore';

export const ProductDetailPage: React.FC = () => {
  const { products, categories, cms, subscribeStockAlert } = useStorefrontStore();
  const { isAdmin } = useAuthStore();
  const { path, navigate } = useRouter();
  const { toggleWishlist, isInWishlist } = useWishlistStore();
  const { compareIds, toggleCompare } = useCompareStore();
  const { recordViewedProduct } = useRecentlyViewedStore();
  const { showToast } = useToastStore();

  const slug = path.replace('/product/', '').split('?')[0];
  const [detail, setDetail] = useState<{ slug: string; product?: Product }>();
  const apiEnabled = isApiEnabled();
  const rawProduct = (detail?.slug === slug ? detail.product : undefined) || products.find((p) => p.slug === slug);

  useEffect(() => {
    if (!apiEnabled || !slug) return;
    const request = new AbortController();
    void apiRequest<Record<string, unknown>>('/products/' + encodeURIComponent(slug), { signal: request.signal })
      .then((result) => {
        if (!request.signal.aborted) setDetail({ slug, product: mapApiProduct(result) });
      })
      .catch(() => {
        if (!request.signal.aborted) setDetail({ slug });
      });
    return () => request.abort();
  }, [apiEnabled, slug]);
  const product =
    rawProduct && (isEntityPublished(rawProduct) || isAdmin) ? rawProduct : undefined;

  const [selectedShade, setSelectedShade] = useState<Shade | undefined>(undefined);
  const [selectedVolume, setSelectedVolume] = useState<VolumeOption | undefined>(
    product && !product.isVariable ? product.volumes?.[0] : undefined
  );
  const [stockAlertContact, setStockAlertContact] = useState('');
  const [stockAlertSent, setStockAlertSent] = useState(false);

  // Reset selected variants & record recently viewed when navigating to a product
  useEffect(() => {
    if (!product) return;
    setSelectedShade(undefined);
    setSelectedVolume(product.isVariable ? undefined : product.volumes?.[0]);
    setStockAlertSent(false);
    recordViewedProduct(product.id);
  }, [product?.id, product?.isVariable, product?.volumes, recordViewedProduct]);

  if (!product) {
    if (apiEnabled && detail?.slug !== slug) {
      return <div role="status" className="figma-container py-16 text-sm">در حال بارگذاری محصول…</div>;
    }
    return (
      <NotFoundPage
        customTitle="محصول مورد نظر یافت نشد"
        customMessage="این محصول در فروشگاه موجود نیست یا نشانی آن تغییر کرده است."
      />
    );
  }

  const isSaved = isInWishlist(product.id);
  const isCompared = compareIds.includes(product.id);
  const effectiveStock = getEffectiveStockCount(product, selectedShade, selectedVolume);
  const isOutOfStock =
    !product.inStock ||
    product.stockCount <= 0 ||
    ((Boolean(selectedShade) || Boolean(selectedVolume)) && effectiveStock <= 0);
  const category = categories.find((c) => c.slug === product.categorySlug);
  const subCategory = category?.subCategories?.find(
    (s) => s.slug === product.subCategorySlug
  );

  const effectivePrice = selectedVolume ? selectedVolume.price : product.salePrice;
  const effectiveOriginalPrice = selectedVolume
    ? Math.round(selectedVolume.price * 1.15)
    : product.originalPrice;
  const hasDiscount = effectiveOriginalPrice > effectivePrice;
  const discountPct = hasDiscount
    ? Math.round(
        ((effectiveOriginalPrice - effectivePrice) / effectiveOriginalPrice) * 100
      )
    : product.discountPercent || 0;

  const alsoBought = products
    .filter((p) => isEntityPublished(p) && p.id !== product.id && p.isFeatured)
    .slice(0, 4);

  return (
    <div className="min-h-screen bg-[#FCFAF8] pb-16 pt-4 sm:pt-7 text-right">
      <div className="figma-container space-y-10 sm:space-y-12">
        {/* Top Two-Column Showcase (RTL Desktop & Tablet: Info on RIGHT, Gallery on LEFT; Mobile: Gallery top) */}
        <div className="grid grid-cols-1 md:grid-cols-12 gap-6 lg:gap-10 items-start">
          {/* Product Gallery Column (Top on Mobile, Visual LEFT on Tablet/Desktop) */}
          <div className="md:col-span-6 lg:col-span-5 order-1 md:order-2">
            <ProductGallery
              images={product.images}
              title={product.title}
              subtitleEn={product.titleEn}
            />
          </div>

          {/* Product Info Column (Visual RIGHT on Tablet/Desktop) */}
          <div className="md:col-span-6 lg:col-span-7 order-2 md:order-1 space-y-4">
            {/* Clean Breadcrumb Row */}
            <nav className="flex items-center gap-1 text-[11px] sm:text-xs text-[#7A7477] overflow-x-auto no-scrollbar">
              {category ? (
                <>
                  <button
                    type="button"
                    onClick={() => navigate(`/shop?category=${category.slug}`)}
                    className="hover:text-[#C03479] whitespace-nowrap"
                  >
                    {category.title}
                  </button>
                  {subCategory && (
                    <>
                      <ChevronLeft className="w-3.5 h-3.5 flex-shrink-0 text-[#9B9497]" />
                      <button
                        type="button"
                        onClick={() =>
                          navigate(
                            `/shop?category=${category.slug}&subCategory=${subCategory.slug}`
                          )
                        }
                        className="hover:text-[#C03479] whitespace-nowrap"
                      >
                        {subCategory.title}
                      </button>
                    </>
                  )}
                  <ChevronLeft className="w-3.5 h-3.5 flex-shrink-0 text-[#9B9497]" />
                  <span className="text-[#171517] font-bold truncate max-w-[200px]">
                    {product.brand}
                  </span>
                </>
              ) : (
                <>
                  <button
                    type="button"
                    onClick={() => navigate('/')}
                    className="hover:text-[#C03479] whitespace-nowrap"
                  >
                    خانه
                  </button>
                  <ChevronLeft className="w-3.5 h-3.5 flex-shrink-0 text-[#9B9497]" />
                  <span className="text-[#171517] font-bold truncate max-w-[200px]">
                    {product.brand}
                  </span>
                </>
              )}
            </nav>

            {/* Title + Wishlist Heart Row */}
            <div className="space-y-1.5">
              <div className="flex items-start justify-between gap-4">
                <h1 className="text-base sm:text-xl lg:text-[22px] font-black text-[#171517] leading-[1.6]">
                  {product.title}
                </h1>

                <div className="flex items-center gap-1 flex-shrink-0 mt-0.5">
                  {cms.siteSettings?.enableProductCompare !== false && (
                    <button
                      type="button"
                      onClick={() => {
                        const res = toggleCompare(product.id);
                        if (res.limitReached) {
                          showToast('حداکثر ۴ محصول را می‌توانید همزمان مقایسه کنید.', 'warning');
                        } else if (res.added) {
                          showToast('به فهرست مقایسه اضافه شد.', 'success');
                        }
                      }}
                      className={`p-1.5 rounded-full transition-colors ${
                        isCompared
                          ? 'bg-[#FFF0F7] text-[#9E1E5D]'
                          : 'text-[#46413F] hover:text-[#C03479]'
                      }`}
                      aria-label="مقایسه این محصول"
                      title="افزودن به مقایسه"
                    >
                      <GitCompareArrows className="w-5 h-5 stroke-[1.6]" aria-hidden="true" />
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => toggleWishlist(product.id, product.title)}
                    className={`p-1 rounded-full transition-colors ${
                      isSaved
                        ? 'text-[#C03479]'
                        : 'text-[#46413F] hover:text-[#C03479]'
                    }`}
                    aria-label="افزودن به علاقه‌مندی‌ها"
                    title="افزودن به علاقه‌مندی‌ها"
                  >
                    <Heart
                      className={`w-6 h-6 stroke-[1.5] ${
                        isSaved ? 'fill-[#C03479] text-[#C03479]' : ''
                      }`}
                    />
                  </button>
                </div>
              </div>

              <p dir="ltr" className="text-[11px] sm:text-xs text-[#7A7477] font-medium text-left">
                {product.titleEn}
              </p>
            </div>

            {/* Metadata Bullets (Right) + Inline Discount/Price Block (Left) */}
            <div className="flex flex-row items-end justify-between gap-3 pt-1">
              <ul className="space-y-1.5 text-xs text-[#595452] list-none p-0 m-0">
                <li>
                  • برند:{' '}
                  <strong className="text-[#171517] font-bold">
                    {product.brandEn}
                  </strong>
                </li>
                <li>
                  • موجودی انبار:{' '}
                  <strong className="text-[#171517] font-bold">
                    {product.inStock ? 'آماده ارسال' : 'ناموجود'}
                  </strong>
                </li>
                <li>
                  • تاریخ انقضا:{' '}
                  <strong className="text-[#171517] font-bold">
                    {product.expiryLabel || cms.commercePages?.defaultExpiryLabel || '۱۴۰۶/۰۳'}
                  </strong>
                </li>
              </ul>

              <div className="flex flex-col items-end gap-1.5 flex-shrink-0">
                {Boolean(discountPct > 0 && hasDiscount) && (
                  <div className="flex items-center gap-2">
                    <del className="text-xs text-[#8E878A]">
                      {formatToman(effectiveOriginalPrice)}
                    </del>
                    <span className="px-2.5 py-0.5 rounded-full bg-[#0C915B] text-white text-[11px] font-bold whitespace-nowrap">
                      {toFa(discountPct)}٪ تخفیف
                    </span>
                  </div>
                )}

                <strong className="text-lg sm:text-[22px] font-black text-[#171517] whitespace-nowrap">
                  {formatToman(effectivePrice)}
                </strong>
              </div>
            </div>

            {/* Color Shades (Inline row with tooltip above active swatch) */}
            {product.shades && product.shades.length > 0 && (
              <ShadeSelector
                shades={product.shades}
                selectedShade={selectedShade}
                onSelectShade={setSelectedShade}
              />
            )}

            {/* Volume Selector (Inline row with boxed volume pills) */}
            {product.volumes && product.volumes.length > 0 && (
              <VolumeSelector
                volumes={product.volumes}
                selectedVolume={selectedVolume}
                onSelectVolume={setSelectedVolume}
              />
            )}

            {/* Clean Stock & Live View Urgency Lines (Aligned LEFT in RTL matching Figma Desktop/Tablet/Mobile) */}
            <div className="space-y-1.5 text-xs font-medium pt-1 flex flex-col items-end">
              <div className="flex items-center gap-2 text-[#DC2626]">
                <Zap className="w-4 h-4 stroke-[1.8]" />
                <span>
                  {isOutOfStock
                    ? 'ناموجود در انبار'
                    : `${toFa(effectiveStock)} عدد در انبار باقی مانده`}
                </span>
              </div>
              {cms.commercePages?.liveViewersText?.trim() && (
                <div className="flex items-center gap-2 text-[#595452]">
                  <Eye className="w-4 h-4 stroke-[1.8]" />
                  <span>{cms.commercePages.liveViewersText}</span>
                </div>
              )}
            </div>

            {/* Variable Purchase State Machine */}
            <VariablePurchaseAction
              product={product}
              selectedShade={selectedShade}
              selectedVolume={selectedVolume}
              onRequestSelectOption={() =>
                showToast('لطفاً ابتدا رنگ یا حجم مورد نظر را انتخاب کنید.', 'warning', 4000)
              }
            />

            {/* Back-in-Stock Alert Form when product or selected variant is out of stock */}
            {isOutOfStock && cms.siteSettings?.enableBackInStockAlerts !== false && (
              <div className="p-4 rounded-[14px] border border-[#F7B9D8] bg-[#FFF8FB] space-y-2.5 text-xs">
                <div className="flex items-center gap-2 font-extrabold text-[#9E1E5D]">
                  <BellRing className="w-4 h-4 flex-shrink-0" aria-hidden="true" />
                  <span>موجود شد خبرم کن</span>
                </div>
                {stockAlertSent ? (
                  <p className="text-[#08794C] font-bold">
                    درخواست شما ثبت شد! به محض شارژ مجدد انبار به شما اطلاع می‌دهیم.
                  </p>
                ) : (
                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      const cleanContact = stockAlertContact.trim();
                      if (!cleanContact) return;
                      subscribeStockAlert({
                        productId: product.id,
                        productTitle: product.title,
                        shadeId: selectedShade?.id,
                        shadeName: selectedShade?.name,
                        volumeId: selectedVolume?.id,
                        volumeSize: selectedVolume?.size,
                        contact: cleanContact,
                        channel: cleanContact.includes('@') ? 'email' : 'sms',
                      });
                      setStockAlertSent(true);
                      setStockAlertContact('');
                      showToast('شماره/ایمیل شما برای اطلاع‌رسانی موجودی ثبت شد.', 'success');
                    }}
                    className="flex flex-col sm:flex-row gap-2"
                  >
                    <input
                      type="text"
                      required
                      dir="ltr"
                      value={stockAlertContact}
                      onChange={(e) => setStockAlertContact(e.target.value)}
                      placeholder="0912... یا ایمیل"
                      aria-label="شماره موبایل یا ایمیل اطلاع‌رسانی موجودی"
                      className="flex-1 h-9 rounded-[8px] border border-[#E5DDE1] bg-white px-3 text-left outline-none focus:border-[#9E1E5D]"
                    />
                    <button
                      type="submit"
                      className="h-9 px-4 rounded-[8px] bg-[#9E1E5D] hover:bg-[#83194F] text-white font-bold whitespace-nowrap"
                    >
                      ثبت اطلاع‌رسانی
                    </button>
                  </form>
                )}
              </div>
            )}

            {/* SnappPay BNPL Widget */}
            {cms.rules.enableSnappPay && <SnappPayBanner salePrice={effectivePrice} />}

            {/* Divider + SKU / Category / Tag Meta */}
            <div className="pt-4 border-t border-[#E5DDE1] space-y-1.5 text-xs text-[#595452]">
              <p>
                • شناسه محصول:{' '}
                <strong className="text-[#171517]">
                  {toFa(Number(product.id.replace(/\D/g, '') || 210))}
                </strong>
              </p>
              <p>
                • دسته محصول:{' '}
                <strong className="text-[#171517]">
                  {category?.title || 'مراقبت پوست'}
                </strong>
              </p>
              <p>
                • برچسب محصول:{' '}
                <strong className="text-[#171517]">
                  {(product.inciTags || ['اورجینال', 'مراقبت تخصصی'])
                    .slice(0, 2)
                    .join(' ، ')}
                </strong>
              </p>
            </div>
          </div>
        </div>

        {/* Unified White Card Product Tabs */}
        <ProductTabs product={product} />

        {/* Unified 4-Icon Guarantee Strip */}
        <TrustBadgesStrip />

        {/* Cross-Sell Carousel 1 */}
        <RelatedProducts
          currentProduct={product}
          titlePrefix={cms.pdpUi.alsoBoughtTitle}
          titleAccent=""
          items={alsoBought}
        />

        {/* Cross-Sell Carousel 2 */}
        <RelatedProducts
          currentProduct={product}
          titlePrefix={cms.pdpUi.relatedTitlePrefix}
          titleAccent={cms.pdpUi.relatedTitleAccent}
        />

        {/* Recently Viewed Products */}
        <RecentlyViewedStrip excludeProductId={product.id} />
      </div>
    </div>
  );
};
