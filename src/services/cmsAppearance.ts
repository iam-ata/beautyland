import type { CmsConfig } from '@/types';

export const appearanceSections = {
  'home-sections': ['homeSections', 'flashDeals'],
  hero: ['announcement', 'heroSlides', 'heroVideoUrl'],
  banners: ['promoBanners', 'perfumePromos', 'perfumeShowcase'],
  menus: ['headerUi', 'headerNav', 'footerQuickLinks', 'footerImportantLinks'],
  footer: ['footer', 'footerUi'],
  overlays: ['welcomePopup', 'conditionalPopups', 'floatingWidget'],
} as const satisfies Record<string, readonly (keyof CmsConfig)[]>;
