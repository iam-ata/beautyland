import { OriginalsMedia } from '@/components/common/OriginalsMedia';
import React, { useId, useRef } from 'react';
import { ArrowLeft, ArrowRight, ShoppingBag } from 'lucide-react';
import { useStorefrontStore } from '@/stores/useStorefrontStore';
import { useCartStore } from '@/stores/useCartStore';
import { Product } from '@/types';
import { useRouter } from '@/context/RouterContext';
import { isEntityPublished } from '@/services/scheduler';
import { formatToman } from '@/utils/formatters';
import { scrollOneCard } from '@/utils/storefrontMotion';

interface CategoryShelfProps {
  title: string;
  subtitleEn: string;
  categorySlug: string;
  promoImage: string;
  imageOnRight?: boolean;
  bandBgColor: string;
  accentColor: string;
  products: Product[];
}

const SHELF_THEMES = [
  { bandBg: '#FDF2F7', accent: '#C03479' },
  { bandBg: '#F4F5F6', accent: '#6E676B' },
  { bandBg: '#EEF8EE', accent: '#5D8C61' },
  { bandBg: '#FAF2EA', accent: '#9A6B42' },
];

const OriginalFlatProductCard: React.FC<{ product: Product }> = ({ product }) => {
  const { navigate } = useRouter();
  const { addItem } = useCartStore();

  const handleQuickAdd = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (product.isVariable) {
      navigate(`/product/${product.slug}`);
    } else {
      addItem(product, 1, undefined, undefined, false);
    }
  };

  return (
    <article
      onClick={() => navigate(`/product/${product.slug}`)}
      className="group relative bg-white rounded-none p-4 sm:p-6 flex flex-col justify-between text-center cursor-pointer transition-all hover:ring-1 hover:ring-inset hover:ring-[#171517]"
    >
      {/* Top-Left Bag Quick Action matching Components/pro cart 2.png */}
      <button
        type="button"
        onClick={handleQuickAdd}
        className="w-8 h-8 flex items-center justify-center text-[#171517] hover:text-[#C03479] transition-colors self-end"
        aria-label={`افزودن ${product.title} به سبد`}
        title="افزودن به سبد خرید"
      >
        <ShoppingBag className="w-[18px] h-[18px] stroke-[1.5]" />
      </button>

      {/* Clean Product Stage */}
      <div className="aspect-square w-full flex items-center justify-center p-2 my-2">
        <img
          src={product.thumbnail}
          alt={product.title}
          loading="lazy"
          decoding="async"
          className="max-w-full max-h-full object-contain mix-blend-multiply group-hover:scale-105 transition-transform duration-300"
        />
      </div>

      {/* Centered Title + Strikethrough & Price */}
      <div className="space-y-2.5 pt-2">
        <h3 className="text-xs sm:text-[13.5px] font-bold text-[#171517] group-hover:text-[#C03479] line-clamp-2 leading-[1.7] transition-colors">
          {product.title}
        </h3>

        <div className="space-y-0.5">
          {product.originalPrice > product.salePrice && (
            <del className="block text-[11px] sm:text-xs text-[#8E878A]">
              {formatToman(product.originalPrice)}
            </del>
          )}
          <strong className="block text-xs sm:text-[14px] font-extrabold text-[#171517]">
            {formatToman(product.salePrice)}
          </strong>
        </div>
      </div>
    </article>
  );
};

const OriginalCategoryShelf: React.FC<CategoryShelfProps> = ({
  title,
  subtitleEn,
  categorySlug,
  promoImage,
  imageOnRight = true,
  bandBgColor,
  accentColor,
  products,
}) => {
  const { navigate } = useRouter();
  const railRef = useRef<HTMLDivElement>(null);

  return (
    <section style={{ backgroundColor: bandBgColor }} className="w-full py-10 sm:py-14 md:py-16">
      <div className="figma-container">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-5 lg:gap-6 items-stretch">
          {/* Tall Vertical Promo Poster (Side A on Tablet/Desktop; hidden on Mobile per High fidelity - original products page - Mobile.png) */}
          <div
            onClick={() => navigate(`/shop?category=${categorySlug}`)}
            className={`hidden md:block md:col-span-4 lg:col-span-3 relative overflow-hidden rounded-none cursor-pointer bg-white min-h-[380px] ${
              imageOnRight ? 'md:order-1' : 'md:order-2'
            }`}
          >
            <img
              src={promoImage}
              alt={title}
              loading="lazy"
              decoding="async"
              className="absolute inset-0 w-full h-full object-cover hover:scale-105 transition-transform duration-500"
            />
          </div>

          {/* Right/Left Product Shelf Column (Side B: Header + Joined Flat Grid) */}
          <div
            className={`min-w-0 md:col-span-8 lg:col-span-9 flex flex-col justify-between gap-5 ${
              imageOnRight ? 'md:order-2' : 'md:order-1'
            }`}
          >
            {/* Shelf Header Row */}
            <div className="flex items-end justify-between gap-4">
              <div className="space-y-1 text-right">
                <h2 className="text-base sm:text-xl font-black text-[#171517]">
                  {title}
                </h2>
                <span
                  dir="ltr"
                  style={{ color: accentColor }}
                  className="block text-xs sm:text-sm font-bold"
                >
                  {subtitleEn}
                </span>
              </div>

              <div className="flex flex-col items-end gap-2">
                <button
                  type="button"
                  onClick={() => navigate(`/shop?category=${categorySlug}`)}
                  className="px-4 py-2 rounded-none bg-[#E4E1E3] hover:bg-[#D5D1D4] text-xs font-bold text-[#171517] flex items-center gap-2 transition-colors"
                >
                  <span>مشاهده همه</span>
                  <ArrowLeft className="w-3.5 h-3.5" />
                </button>

                {products.length > 2 && (
                  <div className={`hidden md:flex items-center gap-1.5 ${products.length === 3 ? 'lg:hidden' : ''}`}>
                    <button
                      type="button"
                      onClick={() => scrollOneCard(railRef.current, 'prev')}
                      className="w-9 h-9 rounded-none bg-[#171517] hover:bg-[#C03479] text-white flex items-center justify-center transition-colors"
                      aria-label="قبلی"
                    >
                      <ArrowRight className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => scrollOneCard(railRef.current, 'next')}
                      className="w-9 h-9 rounded-none bg-[#171517] hover:bg-[#C03479] text-white flex items-center justify-center transition-colors"
                      aria-label="بعدی"
                    >
                      <ArrowLeft className="w-4 h-4" />
                    </button>
                  </div>
                )}
              </div>
            </div>

            {/* Joined Flat Product Cells (1px hairline dividers, 0px radius, 2 cols Tablet/Mobile, 3 cols Desktop) */}
            <div
              ref={railRef}
              className="grid grid-flow-col auto-cols-[calc((100%_-_1px)/2)] lg:auto-cols-[calc((100%_-_2px)/3)] overflow-x-auto snap-x snap-mandatory no-scrollbar bg-[#EAE5E8] gap-px border border-[#EAE5E8]"
            >
              {products.map((product) => (
                <div key={product.id} className="min-w-0 snap-start bg-white">
                  <OriginalFlatProductCard product={product} />
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};

const RotatingAuthenticitySeal: React.FC<{ text: string; className?: string }> = ({
  text,
  className = '',
}) => {
  const pathId = `seal-${useId().replace(/:/g, '')}`;
  return (
    <div
      className={`relative rounded-full bg-[#DCDCDC]/70 text-[#0F0F0F] flex items-center justify-center select-none pointer-events-none ${className}`}
    >
      <div className="w-full h-full flex items-center justify-center animate-spin-slow">
        <svg viewBox="0 0 100 100" className="w-full h-full" direction="rtl">
          <defs>
            <path
              id={pathId}
              d="M 50, 86 A 36 36 0 1 1 50 14 A 36 36 0 1 1 50 86"
              fill="none"
            />
          </defs>
          <text
            fill="#0F0F0F"
            fontSize="10.4"
            fontWeight="400"
            fontFamily="Estedad, Vazirmatn, sans-serif"
            textAnchor="middle"
          >
            <textPath href={`#${pathId}`} startOffset="50%">
              {text}
            </textPath>
          </text>
        </svg>
      </div>
    </div>
  );
};

export const OriginalProductsPage: React.FC = () => {
  const { products, cms } = useStorefrontStore();
  const { navigate } = useRouter();
  const cfg = cms.originalPage;

  const defaultShelves = [
    {
      id: 'shelf-makeup',
      title: 'محصولات آرایشی',
      subtitleEn: 'Makeup',
      categorySlug: 'face-makeup',
      promoImage: '/dow-assets/original-pink.webp',
      imageOnLeft: false,
    },
    {
      id: 'shelf-skincare',
      title: 'مراقبت از پوست',
      subtitleEn: 'Skincare',
      categorySlug: 'skincare',
      promoImage: '/dow-assets/category-cover-skin.webp',
      imageOnLeft: true,
    },
    {
      id: 'shelf-haircare',
      title: 'مراقبت از مو',
      subtitleEn: 'Hair Care',
      categorySlug: 'haircare',
      promoImage: '/dow-assets/original-green.webp',
      imageOnLeft: false,
    },
    {
      id: 'shelf-fragrance',
      title: 'عطر و ادکلن',
      subtitleEn: 'Perfumes & Fragrances',
      categorySlug: 'fragrance',
      promoImage: '/dow-assets/about-perfume.webp',
      imageOnLeft: true,
    },
  ];

  const shelves = cfg.shelves?.length ? cfg.shelves : defaultShelves;

  const getShelfProducts = (categorySlug: string): Product[] => {
    const published = products.filter((p) => isEntityPublished(p));
    const matches = published.filter(
      (p) =>
        p.categorySlug === categorySlug ||
        (categorySlug === 'face-makeup' && p.categorySlug === 'eye-makeup') ||
        (categorySlug === 'skincare' && p.categorySlug === 'sunscreen')
    );
    return matches.length >= 3 ? matches : published.slice(0, 3);
  };

  const scrollToCollections = () => {
    const el = document.getElementById('original-collections');
    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  return (
    <div className="min-h-screen bg-white text-right">
      {/* Full-Width Split-Horizon Hero Banner matching High fidelity - original products page - Desktop/Tablet/Mobile.png */}
      <section
        className="w-full overflow-hidden"
        style={{
          background:
            'linear-gradient(to bottom, #F8EEE6 0%, #F8EEE6 55.2%, #5B0810 55.4%, #640914 100%)',
        }}
      >
        <div className="relative max-w-[1440px] mx-auto h-[235px] sm:h-[430px] md:h-[490px] lg:h-[590px]">
          <img
            src={cfg.heroImage || '/dow-assets/original-hero.webp'}
            alt={cfg.heroTitle}
            className="w-full h-full object-cover object-[86%_center] sm:object-right select-none"
          />

          {/* Overlay Copy pinned cleanly into Left Empty Studio Wall across the 55.3% Horizon */}
          <div
            dir="ltr"
            className="absolute inset-0 z-10 w-full px-4 sm:px-6 lg:px-[100px]"
          >
            <div
              dir="rtl"
              className="w-[47%] sm:w-[46%] md:w-[45%] lg:w-[460px] h-full mr-auto text-right flex flex-col"
            >
              {/* Upper 55.3% Cream Band */}
              <div className="h-[55.3%] flex flex-col justify-end pb-2 sm:pb-5 relative">
                <RotatingAuthenticitySeal
                  text={cfg.rotatingBadgeText}
                  className="w-11 h-11 sm:w-20 sm:h-20 lg:w-[86px] lg:h-[86px] mb-1.5 sm:mb-3 self-start"
                />
                <h1 className="text-[11px] sm:text-xl md:text-2xl lg:text-[31px] font-black text-[#2B2527] leading-[1.45] sm:leading-[1.55]">
                  {cfg.heroTitle}
                </h1>
              </div>

              {/* Lower 44.7% Burgundy Band */}
              <div className="h-[44.7%] flex flex-col justify-start pt-2 sm:pt-5 gap-2 sm:gap-4">
                <p className="hidden sm:block text-xs md:text-[14px] text-white/95 leading-[1.95]">
                  {cfg.heroSubtitle}
                </p>
                <div>
                  <button
                    type="button"
                    onClick={scrollToCollections}
                    className="inline-flex items-center gap-1.5 sm:gap-3 px-2.5 sm:px-5 py-1.5 sm:py-2.5 rounded-none bg-white hover:bg-[#FFF0F7] text-[#171517] text-[9px] sm:text-xs md:text-sm font-extrabold transition-colors"
                  >
                    <span>{cfg.heroCta}</span>
                    <ArrowLeft className="w-3 h-3 sm:w-4 sm:h-4" />
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Alternating Flat Full-Width Category Shelves + Mid-Page 50/50 Authenticity Banner */}
      <div id="original-collections">
        {shelves.slice(0, 2).map((shelf, idx) => {
          const theme = SHELF_THEMES[idx % SHELF_THEMES.length];
          return (
            <OriginalCategoryShelf
              key={shelf.id}
              title={shelf.title}
              subtitleEn={shelf.subtitleEn}
              categorySlug={shelf.categorySlug}
              promoImage={
                idx === 1 && shelf.promoImage === '/dow-assets/category-cover-skin.webp'
                  ? '/dow-assets/category-cover-skin.webp'
                  : shelf.promoImage
              }
              imageOnRight={idx % 2 === 0}
              bandBgColor={theme.bandBg}
              accentColor={theme.accent}
              products={getShelfProducts(shelf.categorySlug)}
            />
          );
        })}

        {/* Mid-Page Edge-to-Edge 50/50 Authenticity Banner matching orig_desktop_2.png */}
        <section
          data-originals-media-panel
          className="relative grid w-full grid-cols-1 md:grid-cols-2"
        >
          {/* At narrow widths, the media precedes the text panel. */}
          <div className="relative order-2 min-w-0 min-h-[318px] bg-[linear-gradient(270deg,#7C0E44_0%,#9E1E5D_49.86%,#C03479_100%)] px-2 py-8 text-right text-white flex flex-col items-start gap-4 md:order-1 md:min-h-[464px] md:px-[35px] md:pt-[112px] md:gap-[18px] min-[1100px]:min-h-[800px] min-[1100px]:gap-8 min-[1100px]:px-[clamp(60px,4.1667vw,100px)] min-[1100px]:pt-[257px]">
            <div className="absolute -top-9 left-3.5 z-20 flex md:-top-[37px] md:left-auto md:right-[35px] min-[1100px]:-top-16 min-[1100px]:right-[clamp(60px,4.1667vw,100px)]">
              <RotatingAuthenticitySeal
                text={cfg.rotatingBadgeText}
                className="w-[72px] h-[72px] min-[1100px]:w-[126px] min-[1100px]:h-[126px]"
              />
            </div>

            <h2 className="min-h-8 w-full max-w-[600px] break-words text-[16px] font-bold leading-8 md:text-[14px] md:leading-[26px] min-[1100px]:min-h-[44px] min-[1100px]:text-[20px] min-[1100px]:leading-9 min-[1100px]:font-semibold">
              {cfg.bannerTitle}
            </h2>
            <p className="min-h-[140px] w-full max-w-[600px] break-words text-sm font-normal leading-7 md:min-h-[120px] md:text-xs md:leading-6 min-[1100px]:min-h-[128px] min-[1100px]:text-[16px] min-[1100px]:leading-8">
              {cfg.bannerBody}
            </p>

            <button
              type="button"
              onClick={() => navigate('/shop?original=true')}
              className="inline-flex min-h-[50px] w-[206px] max-w-full items-center justify-between gap-2 rounded-full border border-white/80 pl-2 pr-4 text-xs font-medium text-white transition-colors duration-300 ease-[var(--figma-ease-out)] hover:bg-white hover:text-[#C03479] min-[1100px]:w-[252px] min-[1100px]:text-[16px]"
            >
              <span className="min-w-0 break-words">{cfg.ctaAllOriginalText || 'مشاهده محصولات اورجینال'}</span>
              <span className="w-8 h-8 shrink-0 rounded-full bg-white text-[#0F0F0F] flex items-center justify-center">
                <ArrowLeft className="w-5 h-5" />
              </span>
            </button>
          </div>

          <div className="relative order-1 min-h-[318px] overflow-hidden bg-[#5B0810] md:order-2 md:min-h-[464px] min-[1100px]:min-h-[800px]">
            <OriginalsMedia
              key={`${cfg.ambientMediaType}-${cfg.ambientMediaUrl}`}
              poster={cfg.ambientImage || '/dow-assets/original-hero.webp'}
              url={cfg.ambientMediaUrl}
              type={cfg.ambientMediaType}
            />
          </div>
        </section>

        {shelves.slice(2).map((shelf, idx) => {
          const themeIdx = idx + 2;
          const theme = SHELF_THEMES[themeIdx % SHELF_THEMES.length];
          return (
            <OriginalCategoryShelf
              key={shelf.id}
              title={shelf.title}
              subtitleEn={shelf.subtitleEn}
              categorySlug={shelf.categorySlug}
              promoImage={
                themeIdx === 3 && shelf.promoImage === '/dow-assets/original-neutral.webp'
                  ? '/dow-assets/about-perfume.webp'
                  : shelf.promoImage
              }
              imageOnRight={themeIdx % 2 === 0}
              bandBgColor={theme.bandBg}
              accentColor={theme.accent}
              products={getShelfProducts(shelf.categorySlug)}
            />
          );
        })}
      </div>
    </div>
  );
};
