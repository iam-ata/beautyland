import React from 'react';
import { HeroSection } from '@/components/home/HeroSection';
import { CategoryCards } from '@/components/home/CategoryCards';
import { NewProductsSection } from '@/components/home/NewProductsSection';
import { PromotionalBanners } from '@/components/home/PromotionalBanners';
import { FlashDealsSlider } from '@/components/home/FlashDealsSlider';
import { RoutineSection } from '@/components/home/RoutineSection';
import { BestSellersSection } from '@/components/home/BestSellersSection';
import { BrandLogosSection } from '@/components/home/BrandLogosSection';
import { WhyChooseUsSection } from '@/components/home/WhyChooseUsSection';
import { PerfumePromosSection } from '@/components/home/PerfumePromosSection';
import { PerfumesShowcaseSection } from '@/components/home/PerfumesShowcaseSection';
import { EducationalGuides } from '@/components/home/EducationalGuides';
import { useStorefrontStore } from '@/stores/useStorefrontStore';
import { HomeSectionKey } from '@/types';

const SECTION_REGISTRY: Record<HomeSectionKey, React.FC> = {
  hero: HeroSection,
  categories: CategoryCards,
  newProducts: NewProductsSection,
  promos: PromotionalBanners,
  flashDeals: FlashDealsSlider,
  routines: RoutineSection,
  bestSellers: BestSellersSection,
  brands: BrandLogosSection,
  whyChooseUs: WhyChooseUsSection,
  perfumePromos: PerfumePromosSection,
  perfumesShowcase: PerfumesShowcaseSection,
  blog: EducationalGuides,
};

export const HomePage: React.FC = () => {
  const { cms } = useStorefrontStore();

  return (
    <div className="bg-[#FCFAF8]">
      {cms.homeSections.map((section) => {
        if (!section.visible) return null;
        const SectionComp = SECTION_REGISTRY[section.id];
        if (!SectionComp) return null;
        return <SectionComp key={section.id} />;
      })}
    </div>
  );
};
