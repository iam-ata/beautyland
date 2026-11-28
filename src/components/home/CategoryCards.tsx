import React from 'react';
import { useRouter } from '@/context/RouterContext';
import { isEntityPublished } from '@/services/scheduler';
import { useStorefrontStore } from '@/stores/useStorefrontStore';

const DEFAULT_HOME_CATEGORIES = [
  {
    id: 'cat-face',
    title: 'آرایش صورت',
    slug: 'face-makeup',
    image: '/dow-assets/category-icon-makeup.png',
    activeRing: false,
  },
  {
    id: 'cat-skin',
    title: 'محصولات پوستی',
    slug: 'skincare',
    image: '/dow-assets/category-icon-skin.png',
    activeRing: false,
  },
  {
    id: 'cat-hair',
    title: 'محصولات مو',
    slug: 'haircare',
    image: '/dow-assets/category-icon-hair.png',
    activeRing: false,
  },
  {
    id: 'cat-sun',
    title: 'ضد آفتاب',
    slug: 'sunscreen',
    image: '/dow-assets/category-icon-sun.png',
    activeRing: false,
  },
  {
    id: 'cat-body',
    title: 'مراقبت بدن',
    slug: 'body-care',
    image: '/dow-assets/category-icon-body.png',
    activeRing: false,
  },
  {
    id: 'cat-eyes',
    title: 'آرایش چشم و ابرو',
    slug: 'eye-makeup',
    image: '/dow-assets/category-icon-eyes.png',
    activeRing: false,
  },
  {
    id: 'cat-hygiene',
    title: 'بهداشت شخصی',
    slug: 'hygiene',
    image: '/dow-assets/category-icon-hygiene.png',
    activeRing: false,
  },
];

export const CategoryCards: React.FC = () => {
  const { navigate } = useRouter();
  const { categories: storeCategories, cms } = useStorefrontStore();
  const secCfg = cms.homeSections.find((s) => s.id === 'categories');

  const mappedDefaults = DEFAULT_HOME_CATEGORIES.map((item) => {
    const match = storeCategories.find((c) => c.slug === item.slug);
    if (!match) return { ...item, visible: true, productCount: 1 };
    const cleanIcon = match.iconImg || match.image || item.image;
    return {
      ...item,
      title: match.title || item.title,
      image: cleanIcon,
      visible: match.showInHomeCarousel !== false && isEntityPublished(match),
      productCount: match.productCount,
    };
  });

  const extraStoreCats = storeCategories
    .filter(
      (c) =>
        !DEFAULT_HOME_CATEGORIES.some((d) => d.slug === c.slug) &&
        c.showInHomeCarousel !== false &&
        isEntityPublished(c)
    )
    .map((c) => ({
      id: c.id,
      title: c.title,
      slug: c.slug,
      image: c.iconImg || c.image,
      activeRing: false,
      visible: true,
      productCount: c.productCount,
    }));

  const categories = [...mappedDefaults, ...extraStoreCats]
    .filter((item) => {
      if (!item.visible) return false;
      if (!cms.rules.hideZeroStockCategories) return true;
      return item.productCount > 0;
    })
    .slice(0, secCfg?.itemLimit || 7);

  return (
    /* Touch/mouse horizontal scroll per Designer Comment 16; exact 7 items matching Home - Desktop.png */
    <section
      aria-label="دسته‌بندی محصولات"
      className="figma-container pt-10 md:pt-16 pb-4"
    >
      <div className="flex items-start justify-between gap-4 sm:gap-6 lg:gap-4 overflow-x-auto no-scrollbar scroll-smooth py-2 snap-x">
        {categories.map((cat) => (
          <button
            key={cat.id}
            type="button"
            onClick={() => navigate(`/shop?category=${cat.slug}`)}
            className="flex flex-col items-center gap-2.5 cursor-pointer group flex-shrink-0 w-[76px] sm:w-[114px] md:w-[124px] snap-start focus:outline-none"
          >
            {/* Soft Pink Circle Container with Transparent Vector Icon (matching Home - Desktop/Tablet/mobile.png) */}
            <div
              className="w-[66px] h-[66px] sm:w-[104px] sm:h-[104px] md:w-[114px] md:h-[114px] rounded-full bg-[#FFF0F7] flex items-center justify-center transition-all duration-300 group-hover:-translate-y-1 group-hover:ring-1 group-hover:ring-[#E24F97]/70 group-hover:ring-offset-2 group-hover:ring-offset-[#FFF9FC]"
            >
              <img
                src={cat.image}
                alt={cat.title}
                loading="lazy"
                decoding="async"
                className="w-[70%] h-[70%] object-contain group-hover:scale-105 transition-transform duration-300"
              />
            </div>

            <span className="text-xs sm:text-[13px] md:text-[14px] font-semibold text-[#595452] group-hover:text-[#A02362] transition-colors whitespace-nowrap">
              {cat.title}
            </span>
          </button>
        ))}
      </div>
    </section>
  );
};
