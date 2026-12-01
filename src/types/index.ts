export interface Shade {
  id: string;
  code: string;
  name: string;
  hex: string;
  undertone: 'سرد' | 'طبیعی' | 'گرم';
  stock: number;
}

export interface VolumeOption {
  id: string;
  size: string; // e.g. "60ml", "100ml", "200ml"
  price: number;
  stock: number;
}

export interface ProductVariant {
  id: string;
  sku: string;
  name: string;
  price: number;
  stock: number;
  shade?: Shade;
  volume?: VolumeOption;
}

export interface Product {
  id: string;
  slug: string;
  title: string;
  titleEn: string;
  brand: string;
  brandEn: string;
  categorySlug: string;
  subCategorySlug: string;
  rating: number;
  reviewCount: number;
  inStock: boolean;
  stockCount: number;
  isFeatured?: boolean;
  isFlashDeal?: boolean;
  discountPercent?: number;
  originalPrice: number;
  salePrice: number;
  images: string[];
  thumbnail: string;
  description: string;
  shortDescription: string;
  routineSteps?: string[];
  inciTags?: string[];
  inciText?: string;
  safetyScore?: number; // 1-10 (e.g. 9.8 Clean/Hypoallergenic)
  skinTypes?: ('چرب' | 'خشک' | 'مختلط' | 'حساس' | 'انواع پوست')[];
  fragranceNotes?: ('خنک' | 'گرم' | 'تلخ' | 'شیرین' | 'ملایم')[];
  isVariable: boolean;
  shades?: Shade[];
  volumes?: VolumeOption[];
  variants?: ProductVariant[];
  cogs?: number;
  expiryLabel?: string;
  metaTitle?: string;
  metaDescription?: string;
  focusKeyword?: string;
  keywordSynonyms?: string[];
  cornerstone?: boolean;
  canonicalUrl?: string;
  seoRobots?: 'index,follow' | 'noindex,follow' | 'noindex,nofollow';
  ogTitle?: string;
  ogDescription?: string;
  publishStatus?: 'published' | 'draft' | 'scheduled';
  publishAt?: string;
  unpublishAt?: string;
}

export interface SubCategory {
  id: string;
  slug: string;
  title: string;
  titleEn: string;
  productCount: number;
  items?: string[];
}

export interface Category {
  id: string;
  slug: string;
  title: string;
  titleEn: string;
  iconName: string;
  image: string;
  coverImage?: string;
  iconImg?: string;
  color: string; // Accent color for the card
  tileBg?: string; // Pastel tile background matching Mobile Offcanvas
  badgeText?: string;
  shortDesc?: string;
  descriptionHtml?: string;
  showInHomeCarousel?: boolean;
  productCount: number;
  subCategories: SubCategory[];
  metaTitle?: string;
  metaDescription?: string;
  focusKeyword?: string;
  keywordSynonyms?: string[];
  cornerstone?: boolean;
  canonicalUrl?: string;
  seoRobots?: 'index,follow' | 'noindex,follow' | 'noindex,nofollow';
  ogTitle?: string;
  ogDescription?: string;
  publishStatus?: 'published' | 'draft' | 'scheduled';
  publishAt?: string;
  unpublishAt?: string;
}

export interface CartItem {
  id: string; // unique item id = `${productId}-${shadeId || 'none'}-${volumeId || 'none'}`
  product: Product;
  quantity: number;
  selectedShade?: Shade;
  selectedVolume?: VolumeOption;
  unitPrice: number;
}

export interface CustomerInfo {
  fullName: string;
  mobile: string;
  email?: string;
  province: string;
  city: string;
  address: string;
  postalCode: string;
  notes?: string;
}

export type ShippingMethod = 'tipax' | 'pishtaz' | (string & {});
export type PaymentMethod = 'online' | 'snapppay' | 'card_to_card' | 'cod' | (string & {});

export interface Order {
  id: string;
  orderNumber: string;
  items: CartItem[];
  subtotal: number;
  discount: number;
  shippingCost: number;
  total: number;
  monthlyInstallment?: number;
  customerInfo: CustomerInfo;
  shippingMethod: ShippingMethod;
  paymentMethod: PaymentMethod;
  status: 'processing' | 'shipped' | 'delivered';
  createdAt: string;
  trackingCode: string;
}

export interface Review {
  id: string;
  productId: string;
  author: string;
  rating: number;
  date: string;
  comment: string;
  isBuyerVerified: boolean;
  shadeUsed?: string;
  status?: 'approved' | 'pending' | 'rejected';
  adminReply?: string;
}

export interface FilterState {
  categorySlug?: string;
  subCategorySlug?: string;
  brand?: string;
  minPrice?: number;
  maxPrice?: number;
  skinType?: string;
  fragranceNote?: string;
  audience?: string;
  color?: string;
  volume?: string;
  inStockOnly?: boolean;
  sortBy:
    | 'popular'
    | 'highest-discount'
    | 'newest'
    | 'cheapest'
    | 'expensive'
    | 'most-viewed'
    | 'rating';
}

export interface UserProfile {
  id: string;
  name: string;
  username?: string;
  roleId?: string;
  mobile: string;
  email: string;
  address: string;
  city: string;
  ordersCount: number;
}

export interface ToastItem {
  id: string;
  message: string;
  subtitle?: string;
  type: 'success' | 'info' | 'warning' | 'error';
  duration?: number;
  isExiting?: boolean;
  presentation?: 'cart' | 'wishlist';
}

export interface BlogPost {
  id: string;
  slug: string;
  title: string;
  excerpt: string;
  content: string[];
  bodyHtml?: string;
  readTime: string;
  category: string;
  date: string;
  author: string;
  image: string;
  tags: string[];
  metaTitle?: string;
  metaDescription?: string;
  focusKeyword?: string;
  keywordSynonyms?: string[];
  cornerstone?: boolean;
  canonicalUrl?: string;
  seoRobots?: 'index,follow' | 'noindex,follow' | 'noindex,nofollow';
  ogTitle?: string;
  ogDescription?: string;
  publishStatus?: 'published' | 'draft' | 'scheduled';
  publishAt?: string;
  unpublishAt?: string;
}

export interface BrandItem {
  id?: string;
  slug?: string;
  name: string;
  nameEn: string;
  country: string;
  logo: string;
  count: number;
  isLuxury?: boolean;
  bio?: string;
}

export interface HeroSlide {
  id: string;
  kicker: string;
  title: string;
  description: string;
  image: string;
  ctaText: string;
  link: string;
  openInNewTab?: boolean;
  bgColor: string;
  publishStatus?: 'published' | 'draft' | 'scheduled';
  publishAt?: string;
  unpublishAt?: string;
}

export interface PromoBanner {
  id: string;
  title: string;
  link: string;
  openInNewTab?: boolean;
  image: string;
  bg: string;
  accentFrom: string;
  ctaText?: string;
  publishStatus?: 'published' | 'draft' | 'scheduled';
  publishAt?: string;
  unpublishAt?: string;
}

export type HomeSectionKey =
  | 'hero'
  | 'categories'
  | 'newProducts'
  | 'promos'
  | 'flashDeals'
  | 'routines'
  | 'bestSellers'
  | 'brands'
  | 'whyChooseUs'
  | 'perfumePromos'
  | 'perfumesShowcase'
  | 'blog';

export interface HomeSectionConfig {
  id: HomeSectionKey;
  label: string;
  visible: boolean;
  titleOverride?: string;
  subtitle?: string;
  ctaText?: string;
  ctaLink?: string;
  ctaNewTab?: boolean;
  itemLimit?: number;
}

export interface NavLinkItem {
  id: string;
  label: string;
  url: string;
  openInNewTab?: boolean;
  visible: boolean;
  highlight?: boolean;
}

export interface WhyChooseFeature {
  id: string;
  title: string;
  desc: string;
  icon: 'shield' | 'phone' | 'truck' | 'droplets' | 'award' | 'sparkles';
}

export interface RoutineStepConfig {
  num: string;
  title: string;
  productSlug: string;
}

export interface RoutineCardConfig {
  id: string;
  title: string;
  image: string;
  highlightDefault?: boolean;
  steps: RoutineStepConfig[];
}

export interface FaqItem {
  id: string;
  question: string;
  answer: string;
}

export interface PaymentGatewayConfig {
  id: string;
  code: string;
  title: string;
  description: string;
  enabled: boolean;
  isDefault?: boolean;
  mode: 'sandbox' | 'live';
  merchantId: string;
  terminalId?: string;
  cardNumber?: string;
  iban?: string;
  accountHolder?: string;
  feePct: number;
  minOrderAmount: number;
  maxOrderAmount: number;
  badgeText?: string;
  lastTestedAt?: string;
  lastTestStatus?: 'ok' | 'warning';
}

export interface ShippingCarrierConfig {
  id: string;
  name: string;
  description: string;
  estimatedDays: string;
  cost: number;
  eligibleForFreeShipping: boolean;
  enabled: boolean;
  allowedCities: string[];
}

export interface SmsTemplateConfig {
  id: string;
  event: 'order_created' | 'order_shipped' | 'order_delivered' | 'low_stock';
  label: string;
  enabled: boolean;
  template: string;
}

export type PageBlockType =
  | 'hero'
  | 'richtext'
  | 'callout'
  | 'faq'
  | 'split'
  | 'cta'
  | 'productGrid'
  | 'pickedProducts'
  | 'comparisonTable'
  | 'videoEmbed'
  | 'countdown'
  | 'reviewsStrip'
  | 'form';

export interface PageBlock {
  id: string;
  type: PageBlockType;
  title?: string;
  subtitle?: string;
  body?: string;
  imageUrl?: string;
  ctaText?: string;
  ctaLink?: string;
  ctaNewTab?: boolean;
  tone?: 'brand' | 'emerald' | 'neutral';
  categorySlug?: string;
  productIds?: string[];
  videoUrl?: string;
  countdownTarget?: string;
  formSlug?: string;
  faqs?: FaqItem[];
}

export type PageTemplateKey =
  | 'blocks'
  | 'routine'
  | 'original'
  | 'about'
  | 'campaign'
  | 'faq';

export interface CustomPageTemplateData {
  routine?: {
    steps: { num: string; title: string; filterKey: string; desc: string }[];
    usageSections: { title: string; text: string }[];
    faqs: { q: string; a: string }[];
  };
  original?: {
    heroTitle: string;
    heroSubtitle: string;
    heroCta: string;
    heroImage: string;
    bannerTitle: string;
    bannerBody: string;
    rotatingBadgeText: string;
    shelves: {
      id: string;
      title: string;
      subtitleEn: string;
      categorySlug: string;
      promoImage: string;
      imageOnLeft: boolean;
    }[];
  };
  about?: {
    kicker: string;
    subheadline: string;
    storyTitle: string;
    storyBody: string;
    missionTitle: string;
    missionBody: string;
    portraitImage?: string;
    missionImage?: string;
    stats: { value: number; prefix?: string; suffix?: string; label: string }[];
  };
  campaign?: {
    badge: string;
    heroTitle: string;
    heroSubtitle: string;
    heroImage?: string;
    countdownTarget?: string;
    categorySlug?: string;
    productIds?: string[];
    ctaText?: string;
    ctaLink?: string;
    ctaNewTab?: boolean;
    faqs?: FaqItem[];
  };
}

export interface CustomPage {
  id: string;
  slug: string;
  title: string;
  subtitle?: string;
  status: 'published' | 'draft' | 'scheduled';
  publishAt?: string;
  unpublishAt?: string;
  template?: PageTemplateKey;
  routeMode?: 'page' | 'routine';
  templateData?: CustomPageTemplateData;
  showInFooter?: boolean;
  updatedAt: string;
  metaTitle?: string;
  metaDescription?: string;
  focusKeyword?: string;
  keywordSynonyms?: string[];
  cornerstone?: boolean;
  canonicalUrl?: string;
  seoRobots?: 'index,follow' | 'noindex,follow' | 'noindex,nofollow';
  blocks: PageBlock[];
}

export type CtaBoxTone = 'brand' | 'emerald' | 'warm' | 'dark';

export interface CtaTemplate {
  id: string;
  name: string;
  tone: CtaBoxTone;
  badge?: string;
  title: string;
  subtitle: string;
  buttonText: string;
  buttonUrl: string;
  secondaryButtonText?: string;
  secondaryButtonUrl?: string;
  createdAt: string;
}

export interface MediaAsset {
  id: string;
  title: string;
  altText?: string;
  url: string;
  folder: 'banners' | 'products' | 'editorial' | 'brand' | 'uploads';
  addedAt: string;
}

export interface ContactSubmission {
  id: string;
  name: string;
  phone: string;
  note: string;
  createdAt: string;
  status: 'unread' | 'read' | 'replied';
  adminNote?: string;
}

export interface StorefrontRules {
  hideZeroStockCategories: boolean;
  showCategoryCounts: boolean;
  stickyHeaderBlur: boolean;
  stickyFilterBlur: boolean;
  lockVariablePurchaseUntilSelected: boolean;
  enableSnappPay: boolean;
  snappPayFeePct: number;
  gatewayFeePct: number;
  vatPct: number;
  freeShippingThreshold: number;
  pishtazCost: number;
  tipaxCost: number;
  toastDurationMs: number;
  rotateGuaranteeBadge: boolean;
  heroAutoplayMs: number;
}

export interface SiteGeneralSettings {
  siteTagline: string;
  siteDescription: string;
  footerLogoUrl?: string;
  faviconUrl?: string;
  currencyLabel: string;
  dateFormat: 'shamsi' | 'iso';
  timezoneLabel: string;
  defaultMetaTitleSuffix: string;
  defaultExcerptWords: number;
  postsPerPage: number;
  autoApproveReviews: boolean;
  autoApproveQna: boolean;
  enableProductCompare: boolean;
  enableRecentlyViewed: boolean;
  enableGuestTracking: boolean;
  enableBackInStockAlerts: boolean;
}

export interface CmsConfig {
  siteName: string;
  logoUrl: string;
  siteSettings?: SiteGeneralSettings;
  announcement: {
    enabled: boolean;
    text: string;
    link: string;
    openInNewTab?: boolean;
    bgColor: string;
  };
  footer: {
    aboutText: string;
    address: string;
    phone: string;
    supportHours: string;
    whatsappUrl: string;
    instagramUrl: string;
    copyrightText: string;
    socialHeading?: string;
    enamadImage?: string;
    enamadUrl?: string;
    samandehiImage?: string;
    samandehiUrl?: string;
  };
  homeSections: HomeSectionConfig[];
  heroSlides: HeroSlide[];
  heroVideoUrl: string;
  promoBanners: PromoBanner[];
  flashDeals?: {
    tagLine: string;
    countdownHours: number;
    showTimer: boolean;
  };
  perfumePromos: {
    womenTitle: string;
    womenCountLabel: string;
    womenLink: string;
    womenKickerEn?: string;
    womenImage?: string;
    menTitle: string;
    menCountLabel: string;
    menLink: string;
    menKickerEn?: string;
    menImage?: string;
    featuredProductId: string;
  };
  perfumeShowcase: {
    titlePrefix: string;
    titleAccent: string;
    viewAllText: string;
    viewAllLink: string;
    featuredSpecs: {
      temperLabel: string;
      temperValue: string;
      longevityLabel: string;
      longevityValue: string;
      familyLabel: string;
      familyValue: string;
      sillageLabel: string;
      sillageValue: string;
    };
  };
  quizConfig: {
    title: string;
    intro: string;
    bundleDiscountPct: number;
    recommendedProductIds: string[];
    modalTitle?: string;
    step1Title?: string;
    step1Subtitle?: string;
    step2Title?: string;
    step2Subtitle?: string;
    step3Title?: string;
    step3Subtitle?: string;
    options?: {
      skinTypes: string[];
      concerns: string[];
      finishes: string[];
    };
    bannerBadge?: string;
    bannerTitle?: string;
    bannerSubtitle?: string;
    bannerCta?: string;
  };
  rules: StorefrontRules;
  headerNav: NavLinkItem[];
  footerQuickLinks: NavLinkItem[];
  footerImportantLinks: NavLinkItem[];
  headerUi: {
    megamenuLabel: string;
    brandsMenuLabel: string;
    cartLabel: string;
    loginLabel: string;
    profileLabel: string;
    megamenuCtaText: string;
    megamenuCtaLink: string;
    megamenuCtaNewTab?: boolean;
    searchPlaceholder: string;
    searchPopularHeading: string;
    searchPopularTags: string[];
    searchEmptyText: string;
    searchResultsLimit: number;
    mobileMenuTitle?: string;
  };
  footerUi: {
    quickLinksHeading: string;
    importantLinksHeading: string;
    contactHeading: string;
    licensesHeading: string;
    mobileNavHomeLabel?: string;
    mobileNavShopLabel?: string;
    mobileNavCartLabel?: string;
    mobileNavProfileLabel?: string;
  };
  whyChooseUs: {
    kickerEn: string;
    title: string;
    bgColor: string;
    heroImage: string;
    features: WhyChooseFeature[];
  };
  routinesSection: {
    titleMain: string;
    titleAccent: string;
    subtitle: string;
    cards: RoutineCardConfig[];
    faqs: FaqItem[];
  };
  aboutPage: {
    kicker: string;
    subheadline: string;
    title: string;
    lead: string;
    storyKicker: string;
    storyTitle: string;
    storyBody: string;
    missionKicker: string;
    missionTitle: string;
    missionBody: string;
    trustTitle: string;
    trustSubtitle: string;
    contactKicker: string;
    contactTitle: string;
    contactSubtitle: string;
    telegramHandle: string;
    telegramUrl: string;
    instagramHandle: string;
    showStatsBanner: boolean;
    stats: { value: number; prefix?: string; suffix?: string; label: string }[];
    portraitImage?: string;
    missionImage?: string;
    statsBgImage?: string;
    trustKicker?: string;
    servicesCtaText?: string;
    contactCtaText?: string;
  };
  originalPage: {
    heroTitle: string;
    heroSubtitle: string;
    heroCta: string;
    heroImage: string;
    bannerTitle: string;
    bannerBody: string;
    rotatingBadgeText: string;
    ambientImage?: string;
    ambientMediaUrl?: string;
    ambientMediaType?: 'video' | 'gif';
    ctaAllOriginalText?: string;
    shelves?: {
      id: string;
      title: string;
      subtitleEn: string;
      categorySlug: string;
      promoImage: string;
      imageOnLeft: boolean;
    }[];
  };
  blogPage: {
    heroTitle: string;
    heroAccent: string;
    heroSubtitle: string;
    searchPlaceholder: string;
    featuredMainImage: string;
    choiceTitle: string;
    choiceAccent: string;
    choiceSubtitle: string;
    choiceImage: string;
    choiceLinks: {
      id: string;
      title: string;
      slug: string;
      desc?: string;
    }[];
    blogCategories?: {
      id: string;
      label: string;
      terms: string[];
      image: string;
    }[];
    featuredHeadingMain?: string;
    featuredHeadingAccent?: string;
    featuredHeadingSubtitle?: string;
    featuredMainPostTitle?: string;
    featuredMainPostExcerpt?: string;
    featuredMainPostSlug?: string;
    allPostsHeadingMain?: string;
    allPostsHeadingAccent?: string;
    singlePostTocTitle?: string;
    singlePostContinueTitle?: string;
    singlePostContinueAccent?: string;
  };
  contactPage: {
    kicker: string;
    title: string;
    subtitle: string;
    formTitle: string;
    formSubtitle: string;
  };
  routineDetailPages: {
    slug: string;
    label: string;
    title: string;
    subtitle: string;
    steps: {
      num: string;
      title: string;
      filterKey: string;
      desc: string;
    }[];
    usageSections: {
      title: string;
      text: string;
    }[];
    faqs: {
      q: string;
      a: string;
    }[];
  }[];
  commercePages: {
    defaultExpiryLabel: string;
    originGuaranteeLabel: string;
    liveViewersText: string;
    pdpFaqs: FaqItem[];
    orderSuccessHeading: string;
    orderSuccessMessage: string;
    defaultPaymentLabel: string;
  };
  shopPages: {
    shopDefaultTitle: string;
    shopEmptyMessage: string;
    shopResetLabel: string;
    shopItemsPerPage: number;
    shopAboutTitle: string;
    shopAboutFallbackHtml: string;
    brandsDefaultTitle: string;
    brandsSearchPlaceholder?: string;
    brandsEmptyMessage: string;
    cartPageTitle: string;
    cartSummaryTitle: string;
    cartEmptyTitle: string;
    cartEmptySubtitle: string;
    cartEmptyButtonText: string;
    cartEmptyImage: string;
    cartCheckoutCta: string;
    checkoutSubmitLabel: string;
    checkoutTermsNotice: string;
    orderSuccessDetailsCta: string;
    orderSuccessBackCta: string;
    loginTitle: string;
    loginPhoneLabel: string;
    loginPhoneSubmit: string;
    loginOtpSeconds: number;
    loginTermsNotice: string;
    loginTermsUrl: string;
    profileBannerTitle: string;
    profileBannerSubtitle: string;
    profileBannerCta: string;
    profileBannerImage: string;
    profileEmptyOrdersText?: string;
    profileEmptyBookmarksText?: string;
  };
  pdpUi: {
    tabsLabels: {
      specs: string;
      desc: string;
      reviews: string;
      faq: string;
    };
    descDetailImage1: string;
    descDetailImage2: string;
    descHighlights: string[];
    snappPayTitle: string;
    snappPaySubtitleTemplate: string;
    variableLockedCta: string;
    addToCartCta: string;
    relatedTitlePrefix: string;
    relatedTitleAccent: string;
    alsoBoughtTitle: string;
    educationPills: {
      id: string;
      title: string;
      modalTitle: string;
      modalBody: string;
    }[];
  };
  welcomePopup: {
    enabled: boolean;
    title: string;
    subtitle: string;
    body: string;
    couponCode: string;
    ctaText: string;
    ctaLink: string;
    ctaNewTab?: boolean;
    imageUrl: string;
    delaySeconds: number;
  };
  pdpTrustBadges: {
    id: string;
    text: string;
    icon: 'shield' | 'truck' | 'phone' | 'package';
  }[];
  maintenanceMode: {
    enabled: boolean;
    title: string;
    message: string;
    estimatedReturn: string;
  };
  paymentGateways: PaymentGatewayConfig[];
  shippingCarriers: ShippingCarrierConfig[];
  smsTemplates: SmsTemplateConfig[];
  conditionalPopups?: ConditionalPopupRule[];
  floatingWidget?: FloatingWidgetConfig;
}

export type AdminOrderStatus =
  | 'pending'
  | 'processing'
  | 'shipped'
  | 'delivered'
  | 'cancelled'
  | 'returned';

export interface AdminOrderItem {
  productId: string;
  title: string;
  sku?: string;
  shadeId?: string;
  shadeName?: string;
  volumeId?: string;
  volumeSize?: string;
  qty: number;
  unitPrice: number;
  unitCogs: number;
  thumbnail: string;
}

export interface OrderCustomerRequest {
  type: 'cancel' | 'return';
  reason: string;
  requestedAt: string;
  status: 'pending' | 'approved' | 'rejected';
  adminResponse?: string;
}

export interface AdminOrder {
  id: string;
  userId?: string | null;
  orderNumber: string;
  createdAt: string;
  createdAtIso: string;
  customerName: string;
  mobile: string;
  email?: string;
  province: string;
  city: string;
  address: string;
  postalCode: string;
  items: AdminOrderItem[];
  subtotal: number;
  discount: number;
  couponCode?: string;
  shippingCost: number;
  vatAmount: number;
  gatewayFee: number;
  total: number;
  paymentMethod: PaymentMethod;
  gateway: string;
  gatewayTitle?: string;
  shippingMethod: ShippingMethod;
  shippingTitle?: string;
  status: AdminOrderStatus;
  trackingCode: string;
  notes?: string;
  settlementStatus: 'settled' | 'pending';
  customerRequest?: OrderCustomerRequest;
  stockRestored?: boolean;
  source?: 'checkout' | 'import';
}

export interface CouponRule {
  id: string;
  code: string;
  type: 'percent' | 'fixed';
  value: number;
  minOrderAmount: number;
  maxUses: number;
  usedCount: number;
  active: boolean;
  expiresAt: string;
  description: string;
}

export interface LedgerEntry {
  id: string;
  date: string;
  isoDate: string;
  type: 'income' | 'expense';
  category: string;
  title: string;
  amount: number;
  method: 'حساب بانکی' | 'درگاه شاپرک' | 'تسویه اسنپ‌پی' | 'صندوق نقد';
  reference?: string;
  note?: string;
}

export interface SeoPageConfig {
  path: string;
  label: string;
  title: string;
  description: string;
  focusKeyword: string;
  keywordSynonyms?: string[];
  cornerstone?: boolean;
  canonical: string;
  robots: 'index,follow' | 'noindex,follow' | 'noindex,nofollow';
  ogTitle?: string;
  ogDescription?: string;
  ogImage?: string;
}

export interface RedirectRule {
  id: string;
  from: string;
  to: string;
  active: boolean;
}

export interface SeoSettings {
  siteTitleSuffix: string;
  defaultOgImage: string;
  baseDomain: string;
  organizationName: string;
  robotsTxt: string;
  aiCrawlers: {
    gptBot: boolean;
    googleExtended: boolean;
    claudeBot: boolean;
    perplexityBot: boolean;
  };
  schemaEnabled: {
    organization: boolean;
    productOffer: boolean;
    article: boolean;
    breadcrumb: boolean;
  };
  pages: SeoPageConfig[];
  redirects: RedirectRule[];
  scripts?: SiteScriptsConfig;
}

export interface CustomerCrmNote {
  mobile: string;
  skinType?: string;
  tags?: string[];
  note?: string;
}

export interface SavedAddress {
  id: string;
  ownerMobile: string;
  label: string;
  fullName: string;
  mobile: string;
  province: string;
  city: string;
  address: string;
  postalCode: string;
  isDefault?: boolean;
}

export interface StockAlertRequest {
  id: string;
  productId: string;
  productTitle: string;
  shadeId?: string;
  shadeName?: string;
  volumeId?: string;
  volumeSize?: string;
  contact: string;
  channel: 'sms' | 'email';
  status: 'waiting' | 'ready' | 'notified';
  createdAt: string;
}

export interface ProductQuestion {
  id: string;
  productId: string;
  author: string;
  question: string;
  answer?: string;
  createdAt: string;
  answeredAt?: string;
  status: 'pending' | 'approved' | 'rejected';
}

export type TrashEntityType =
  | 'product'
  | 'category'
  | 'brand'
  | 'post'
  | 'page'
  | 'coupon'
  | 'review'
  | 'question'
  | 'form';

export interface TrashItem {
  id: string;
  entityType: TrashEntityType;
  originalId: string;
  title: string;
  subtitle?: string;
  deletedAt: string;
  deletedBy: string;
  snapshot: unknown;
}

export interface NotFoundLogEntry {
  path: string;
  hits: number;
  firstHitAt: string;
  lastHitAt: string;
  lastReferrer?: string;
}

// ---------- Phase 2: Custom Forms ----------
export type CustomFormFieldType =
  | 'text'
  | 'tel'
  | 'email'
  | 'number'
  | 'textarea'
  | 'select'
  | 'radio'
  | 'checkbox'
  | 'date'
  | 'url';

export interface CustomFormField {
  id: string;
  name: string;
  label: string;
  type: CustomFormFieldType;
  placeholder?: string;
  required?: boolean;
  options?: string[];
  width?: 'full' | 'half';
}

export interface CustomFormDefinition {
  id: string;
  slug: string;
  title: string;
  description?: string;
  status: 'active' | 'paused';
  submitLabel: string;
  successMessage: string;
  redirectUrl?: string;
  redirectNewTab?: boolean;
  webhookIds?: string[];
  fields: CustomFormField[];
  createdAt: string;
  updatedAt: string;
}

export interface FormSubmission {
  id: string;
  formId: string;
  formSlug: string;
  formTitle: string;
  data: Record<string, string | boolean>;
  status: 'unread' | 'in_progress' | 'resolved';
  adminNote?: string;
  createdAt: string;
}

// ---------- Phase 2: Event-Driven Webhooks ----------
export type WebhookEventType =
  | 'order.created'
  | 'order.status_changed'
  | 'product.created'
  | 'product.updated'
  | 'product.low_stock'
  | 'stock_alert.requested'
  | 'stock_alert.ready'
  | 'category.updated'
  | 'post.published'
  | 'form.submitted'
  | 'review.submitted'
  | 'question.submitted'
  | 'user.created'
  | 'test.ping';

export type WebhookPayloadFormat = 'standard_json' | 'flat_json' | 'custom_fields';

export interface WebhookEndpoint {
  id: string;
  name: string;
  url: string;
  active: boolean;
  events: WebhookEventType[];
  format: WebhookPayloadFormat;
  includedSections: {
    customer: boolean;
    items: boolean;
    totals: boolean;
    meta: boolean;
    utm: boolean;
  };
  customHeaders: { key: string; value: string }[];
  secretToken?: string;
  retryCount: number;
  createdAt: string;
}

export interface WebhookDeliveryLog {
  id: string;
  webhookId: string;
  webhookName: string;
  event: WebhookEventType;
  targetUrl: string;
  format: WebhookPayloadFormat;
  status: 'delivered' | 'simulated_cors' | 'failed';
  httpStatus?: number;
  durationMs: number;
  requestPayloadJson: string;
  responseSnippet: string;
  createdAt: string;
  attemptCount: number;
}

// ---------- Phase 2: Multi-User RBAC & Audit Log ----------
export type AdminPermission =
  | 'overview'
  | 'posts.manage'
  | 'pages.manage'
  | 'media.manage'
  | 'catalog.read'
  | 'catalog.write'
  | 'catalog.bulk'
  | 'orders.read'
  | 'orders.write'
  | 'coupons.manage'
  | 'feedback.manage'
  | 'forms.manage'
  | 'appearance.manage'
  | 'payments_accounting'
  | 'seo_growth'
  | 'webhooks.manage'
  | 'users_roles.manage'
  | 'settings_danger';

export interface AdminRoleDefinition {
  id: string;
  name: string;
  label: string;
  description: string;
  isSystem?: boolean;
  permissions: AdminPermission[];
}

export interface ManagedUser {
  id: string;
  name: string;
  mobile: string;
  email: string;
  username: string;
  passcode: string;
  roleId: string;
  kind: 'staff' | 'customer';
  status: 'active' | 'suspended';
  permissionOverrides?: AdminPermission[];
  avatarUrl?: string;
  createdAt: string;
  lastLoginAt?: string;
  notes?: string;
}

export type AuditActionType =
  | 'create'
  | 'update'
  | 'delete'
  | 'restore'
  | 'bulk_edit'
  | 'import'
  | 'export'
  | 'status_change'
  | 'role_change'
  | 'login'
  | 'webhook_test';

export interface AuditLogEntry {
  id: string;
  actorId: string;
  actorName: string;
  actorRole: string;
  action: AuditActionType;
  targetType: string;
  targetId: string;
  summary: string;
  createdAt: string;
}

// ---------- Phase 3: Revisions, Conditional Popups & Scripts ----------
export type RevisionEntityKind = 'cms' | 'page' | 'post' | 'product';

export interface RevisionSnapshot {
  id: string;
  entityKind: RevisionEntityKind;
  entityId: string;
  title: string;
  summary: string;
  savedBy: string;
  savedAt: string;
  snapshot: unknown;
}

export interface ConditionalPopupRule {
  id: string;
  title: string;
  subtitle: string;
  body?: string;
  couponCode?: string;
  ctaText: string;
  ctaLink: string;
  ctaNewTab?: boolean;
  imageUrl?: string;
  enabled: boolean;
  triggerType: 'delay' | 'scroll_pct' | 'exit_intent';
  triggerValue: number;
  pageScope: 'all' | 'home' | 'shop' | 'product' | 'cart' | 'custom_prefix';
  pathPrefix?: string;
  minCartTotal?: number;
  frequency: 'once_session' | 'once_day' | 'always';
  publishAt?: string;
  unpublishAt?: string;
}

export interface FloatingWidgetConfig {
  enabled: boolean;
  mode: 'whatsapp' | 'phone' | 'form' | 'link';
  label: string;
  target: string;
  openInNewTab?: boolean;
  pageScope: 'all' | 'shop' | 'product' | 'home';
  accentColor?: string;
}

export interface SiteScriptsConfig {
  scriptsEnabled: boolean;
  gtmId?: string;
  ga4Id?: string;
  clarityId?: string;
  chatProvider: 'none' | 'raychat' | 'goftino' | 'crisp' | 'custom';
  chatWidgetId?: string;
  verificationMeta: {
    google?: string;
    torob?: string;
    emalls?: string;
    customName?: string;
    customContent?: string;
  };
  customHeadHtml?: string;
  customBodyEndHtml?: string;
  customCss?: string;
}
