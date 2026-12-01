import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import {
  ApiError,
  apiRequest,
  createIdempotencyKey,
  getStoredToken,
  isApiEnabled,
} from '@/services/apiClient';
import {
  mapApiAddress,
  mapApiBlogPost,
  mapApiBrand,
  mapApiCategory,
  mapApiContact,
  mapApiCoupon,
  mapApiCta,
  mapApiLedger,
  mapApiManagedUserToPayload,
  mapApiMediaAsset,
  mapApiOrder,
  mapApiPage,
  mapApiProduct,
  mapApiProductToPayload,
  mapApiQuestion,
  mapApiReview,
  mapApiStockAlert,
  mapApiUserToManagedUser,
  mapApiWebhook,
  mergeBootstrapCms,
  mergeBootstrapSeo,
} from '@/services/apiMappers';
import {
  AdminOrder,
  AdminOrderStatus,
  AdminRoleDefinition,
  BlogPost,
  BrandItem,
  CartItem,
  Category,
  CmsConfig,
  ContactSubmission,
  CouponRule,
  CtaTemplate,
  CustomerCrmNote,
  CustomerInfo,
  CustomFormDefinition,
  CustomPage,
  FormSubmission,
  LedgerEntry,
  ManagedUser,
  MediaAsset,
  OrderCustomerRequest,
  PaymentMethod,
  Product,
  ProductQuestion,
  RedirectRule,
  Review,
  SavedAddress,
  SeoPageConfig,
  SeoSettings,
  ShippingMethod,
  StockAlertRequest,
  WebhookEndpoint,
} from '@/types';
import { BLOG_POSTS, BRANDS, CATEGORIES, PRODUCTS, REVIEWS } from '@/data/mockData';
import {
  INITIAL_CMS,
  INITIAL_CONTACT_SUBMISSIONS,
  INITIAL_COUPONS,
  INITIAL_CTA_TEMPLATES,
  INITIAL_CUSTOM_FORMS,
  INITIAL_CUSTOM_PAGES,
  INITIAL_CUSTOMER_NOTES,
  INITIAL_FORM_SUBMISSIONS,
  INITIAL_LEDGER,
  INITIAL_MANAGED_USERS,
  INITIAL_MEDIA_ASSETS,
  INITIAL_ORDERS,
  INITIAL_PRODUCT_QUESTIONS,
  INITIAL_ROLES,
  INITIAL_SAVED_ADDRESSES,
  INITIAL_SEO,
  INITIAL_STOCK_ALERTS,
  INITIAL_WEBHOOKS,
} from '@/data/adminDefaults';
import { getProductCogs } from '@/utils/accounting';
import { getNowShamsiLabel, getTodayIso } from '@/utils/formatters';
import { normalizeMobileNumber } from '@/utils/storefrontHelpers';
import { dispatchWebhookToEndpoint } from '@/services/webhooks';
import { WebhookEventType } from '@/types';
import { useOpsActivityStore } from './useOpsActivityStore';

const mergeHomeSections = (incoming?: CmsConfig['homeSections']): CmsConfig['homeSections'] => {
  if (!incoming || !incoming.length) return INITIAL_CMS.homeSections;
  const merged = incoming.map((sec) => {
    const def = INITIAL_CMS.homeSections.find((d) => d.id === sec.id);
    if (!def) return sec;
    return {
      ...def,
      ...sec,
      titleOverride: sec.titleOverride ?? def.titleOverride,
      subtitle: sec.subtitle ?? def.subtitle,
      ctaText: sec.ctaText ?? def.ctaText,
      ctaLink: sec.ctaLink ?? def.ctaLink,
      itemLimit: sec.itemLimit ?? def.itemLimit,
    };
  });
  INITIAL_CMS.homeSections.forEach((def) => {
    if (!merged.some((m) => m.id === def.id)) merged.push(def);
  });
  return merged;
};

export const mergeSeoWithDefaults = (incoming?: Partial<SeoSettings>): SeoSettings => {
  const basePages = incoming?.pages?.length ? [...incoming.pages] : [...INITIAL_SEO.pages];
  INITIAL_SEO.pages.forEach((defPage) => {
    if (!basePages.some((p) => p.path === defPage.path)) {
      basePages.push(defPage);
    }
  });
  return {
    ...INITIAL_SEO,
    ...(incoming || {}),
    aiCrawlers: {
      ...INITIAL_SEO.aiCrawlers,
      ...(incoming?.aiCrawlers || {}),
    },
    schemaEnabled: {
      ...INITIAL_SEO.schemaEnabled,
      ...(incoming?.schemaEnabled || {}),
    },
    pages: basePages,
    redirects: incoming?.redirects?.length ? incoming.redirects : INITIAL_SEO.redirects,
    scripts: {
      ...INITIAL_SEO.scripts!,
      ...(incoming?.scripts || {}),
      verificationMeta: {
        ...(INITIAL_SEO.scripts?.verificationMeta || {}),
        ...(incoming?.scripts?.verificationMeta || {}),
      },
    },
  };
};

export const mergeCmsWithDefaults = (incoming?: Partial<CmsConfig>): CmsConfig => {
  const rawFooter = {
    ...INITIAL_CMS.footer,
    ...(incoming?.footer || {}),
  };
  if (rawFooter.enamadImage === '/dow-assets/enamad.webp') {
    rawFooter.enamadImage = '/dow-assets/enamad.png';
  }
  if (rawFooter.samandehiImage === '/dow-assets/samandehi.webp') {
    rawFooter.samandehiImage = '/dow-assets/samandehi.png';
  }

  const rawBlog = {
    ...INITIAL_CMS.blogPage,
    ...(incoming?.blogPage || {}),
  };
  if (rawBlog.choiceImage === '/dow-assets/article-guide.webp') {
    rawBlog.choiceImage = '/dow-assets/blog-choice-collage.png';
  }

  return {
    ...INITIAL_CMS,
    ...(incoming || {}),
    siteSettings: {
      ...INITIAL_CMS.siteSettings!,
      ...(incoming?.siteSettings || {}),
    },
    homeSections: mergeHomeSections(incoming?.homeSections),
    announcement: {
      ...INITIAL_CMS.announcement,
      ...(incoming?.announcement || {}),
      openInNewTab: incoming?.announcement?.openInNewTab ?? INITIAL_CMS.announcement.openInNewTab ?? false,
    },
    footer: rawFooter,
    flashDeals: {
      ...INITIAL_CMS.flashDeals!,
      ...(incoming?.flashDeals || {}),
    },
    perfumePromos: {
      ...INITIAL_CMS.perfumePromos,
      ...(incoming?.perfumePromos || {}),
    },
    perfumeShowcase: {
      ...INITIAL_CMS.perfumeShowcase,
      ...(incoming?.perfumeShowcase || {}),
      featuredSpecs: {
        ...INITIAL_CMS.perfumeShowcase.featuredSpecs,
        ...(incoming?.perfumeShowcase?.featuredSpecs || {}),
      },
    },
    quizConfig: {
      ...INITIAL_CMS.quizConfig,
      ...(incoming?.quizConfig || {}),
      options: {
        skinTypes:
          incoming?.quizConfig?.options?.skinTypes?.length
            ? incoming.quizConfig.options.skinTypes
            : INITIAL_CMS.quizConfig.options!.skinTypes,
        concerns:
          incoming?.quizConfig?.options?.concerns?.length
            ? incoming.quizConfig.options.concerns
            : INITIAL_CMS.quizConfig.options!.concerns,
        finishes:
          incoming?.quizConfig?.options?.finishes?.length
            ? incoming.quizConfig.options.finishes
            : INITIAL_CMS.quizConfig.options!.finishes,
      },
    },
    rules: {
      ...INITIAL_CMS.rules,
      ...(incoming?.rules || {}),
    },
    headerUi: {
      ...INITIAL_CMS.headerUi,
      ...(incoming?.headerUi || {}),
      searchPopularTags: incoming?.headerUi?.searchPopularTags?.length
        ? incoming.headerUi.searchPopularTags
        : INITIAL_CMS.headerUi.searchPopularTags,
    },
    footerUi: {
      ...INITIAL_CMS.footerUi,
      ...(incoming?.footerUi || {}),
    },
    whyChooseUs: {
      ...INITIAL_CMS.whyChooseUs,
      ...(incoming?.whyChooseUs || {}),
    },
    routinesSection: {
      ...INITIAL_CMS.routinesSection,
      ...(incoming?.routinesSection || {}),
    },
    aboutPage: {
      ...INITIAL_CMS.aboutPage,
      ...(incoming?.aboutPage || {}),
    },
    originalPage: {
      ...INITIAL_CMS.originalPage,
      ...(incoming?.originalPage || {}),
    },
    blogPage: rawBlog,
    contactPage: {
      ...INITIAL_CMS.contactPage,
      ...(incoming?.contactPage || {}),
    },
    routineDetailPages:
      incoming?.routineDetailPages?.length
        ? incoming.routineDetailPages
        : INITIAL_CMS.routineDetailPages,
    commercePages: {
      ...INITIAL_CMS.commercePages,
      ...(incoming?.commercePages || {}),
    },
    shopPages: {
      ...INITIAL_CMS.shopPages,
      ...(incoming?.shopPages || {}),
    },
    pdpUi: {
      ...INITIAL_CMS.pdpUi,
      ...(incoming?.pdpUi || {}),
      tabsLabels: {
        ...INITIAL_CMS.pdpUi.tabsLabels,
        ...(incoming?.pdpUi?.tabsLabels || {}),
      },
      descHighlights: incoming?.pdpUi?.descHighlights?.length
        ? incoming.pdpUi.descHighlights
        : INITIAL_CMS.pdpUi.descHighlights,
      educationPills: incoming?.pdpUi?.educationPills?.length
        ? incoming.pdpUi.educationPills
        : INITIAL_CMS.pdpUi.educationPills,
    },
    welcomePopup: {
      ...INITIAL_CMS.welcomePopup,
      ...(incoming?.welcomePopup || {}),
    },
    maintenanceMode: {
      ...INITIAL_CMS.maintenanceMode,
      ...(incoming?.maintenanceMode || {}),
    },
    conditionalPopups:
      incoming?.conditionalPopups || INITIAL_CMS.conditionalPopups || [],
    floatingWidget: {
      ...INITIAL_CMS.floatingWidget!,
      ...(incoming?.floatingWidget || {}),
    },
  };
};

interface StorefrontState {
  products: Product[];
  categories: Category[];
  brands: BrandItem[];
  blogPosts: BlogPost[];
  reviews: Review[];
  cms: CmsConfig;
  orders: AdminOrder[];
  coupons: CouponRule[];
  ledgerEntries: LedgerEntry[];
  seo: SeoSettings;
  customerNotes: CustomerCrmNote[];
  customPages: CustomPage[];
  mediaAssets: MediaAsset[];
  ctaTemplates: CtaTemplate[];
  contactSubmissions: ContactSubmission[];
  stockAlerts: StockAlertRequest[];
  productQuestions: ProductQuestion[];
  savedAddresses: SavedAddress[];
  customForms: CustomFormDefinition[];
  formSubmissions: FormSubmission[];
  webhooks: WebhookEndpoint[];
  managedUsers: ManagedUser[];
  roles: AdminRoleDefinition[];
  isHydrated: boolean;
  isLoadingBootstrap: boolean;
  apiError: string | null;
  lastPlacedOrder: AdminOrder | null;

  hydrateFromApi: () => Promise<void>;
  hydrateCustomerPortalFromApi: () => Promise<void>;
  hydrateAdminFromApi: () => Promise<void>;
  submitOrderViaApi: (payload: {
    items: CartItem[];
    customerInfo: CustomerInfo;
    shippingMethod: ShippingMethod;
    gatewayCode: string;
    couponCode?: string;
    receiptMediaUrl?: string;
  }) => Promise<{
    order: AdminOrder;
    payment: {
      requiresRedirect: boolean;
      redirectUrl?: string | null;
      authority?: string | null;
      gatewayCode: string;
      isSandbox: boolean;
    };
  }>;
  verifySandboxPayment: (gatewayCode: string, authority: string) => Promise<AdminOrder>;
  trackOrderViaApi: (orderNumber: string, mobile: string) => Promise<AdminOrder>;

  // Custom Pages, Media, CTA Templates & Contact Inbox
  upsertCustomPage: (page: CustomPage) => void;
  duplicatePage: (pageId: string) => CustomPage | null;
  deleteCustomPage: (pageId: string) => void;
  addMediaAsset: (asset: Omit<MediaAsset, 'id' | 'addedAt'>) => void;
  updateMediaAsset: (
    assetId: string,
    updates: Partial<Pick<MediaAsset, 'title' | 'altText' | 'folder'>>
  ) => void;
  deleteMediaAsset: (assetId: string) => void;
  upsertCtaTemplate: (tpl: CtaTemplate) => void;
  deleteCtaTemplate: (tplId: string) => void;
  submitContactForm: (payload: { name: string; phone: string; note: string }) => void;
  updateContactStatus: (
    submissionId: string,
    status: ContactSubmission['status'],
    adminNote?: string
  ) => void;
  bulkUpdateContacts: (ids: string[], status: ContactSubmission['status']) => void;
  bulkDeleteContacts: (ids: string[]) => void;
  deleteContactSubmission: (submissionId: string) => void;

  // Catalog CRUD
  upsertProduct: (product: Product) => void;
  duplicateProduct: (productId: string) => Product | null;
  deleteProduct: (productId: string) => void;
  updateProductStock: (productId: string, stockCount: number) => void;

  // Categories & Brands
  upsertCategory: (category: Category) => void;
  deleteCategory: (categoryId: string) => void;
  upsertBrand: (brand: BrandItem, originalName?: string) => void;
  deleteBrand: (brandName: string) => void;

  // Blog, Reviews & Q&A
  upsertBlogPost: (post: BlogPost) => void;
  duplicatePost: (postId: string) => BlogPost | null;
  deleteBlogPost: (postId: string) => void;
  addReview: (review: Review) => void;
  updateReviewStatus: (
    reviewId: string,
    status: 'approved' | 'pending' | 'rejected',
    adminReply?: string
  ) => void;
  bulkUpdateReviews: (
    ids: string[],
    status: 'approved' | 'pending' | 'rejected'
  ) => void;
  bulkDeleteReviews: (ids: string[]) => void;
  deleteReview: (reviewId: string) => void;

  addProductQuestion: (payload: {
    productId: string;
    author: string;
    question: string;
  }) => ProductQuestion;
  updateProductQuestion: (
    questionId: string,
    updates: Partial<Pick<ProductQuestion, 'answer' | 'status'>>
  ) => void;
  deleteProductQuestion: (questionId: string) => void;

  subscribeStockAlert: (
    payload: Omit<StockAlertRequest, 'id' | 'status' | 'createdAt'>
  ) => StockAlertRequest;
  updateStockAlertStatus: (
    alertId: string,
    status: StockAlertRequest['status']
  ) => void;
  deleteStockAlert: (alertId: string) => void;

  upsertSavedAddress: (addr: SavedAddress) => void;
  deleteSavedAddress: (addressId: string) => void;

  replaceMediaUrlReferences: (oldUrl: string, newUrl: string) => void;
  restoreFromTrash: (trashId: string) => boolean;

  // CMS & Rules
  updateCms: (updater: (prev: CmsConfig) => CmsConfig) => void;
  reorderHomeSection: (index: number, direction: 'up' | 'down') => void;

  // Orders & Checkout Sync
  createOrderFromCheckout: (payload: {
    items: CartItem[];
    subtotal: number;
    discount: number;
    couponCode?: string;
    shippingCost: number;
    total: number;
    customerInfo: CustomerInfo;
    shippingMethod: ShippingMethod;
    paymentMethod: PaymentMethod;
    gateway: string;
  }) => AdminOrder;
  updateOrderStatus: (orderId: string, status: AdminOrderStatus) => void;
  updateOrderTracking: (
    orderId: string,
    trackingCode: string,
    settlementStatus?: 'settled' | 'pending',
    notes?: string
  ) => void;
  submitOrderCancelReturnRequest: (
    orderId: string,
    type: OrderCustomerRequest['type'],
    reason: string
  ) => void;
  resolveOrderCancelReturnRequest: (
    orderId: string,
    decision: 'approved' | 'rejected',
    adminResponse?: string
  ) => void;

  // Coupons
  upsertCoupon: (coupon: CouponRule) => void;
  duplicateCoupon: (couponId: string) => CouponRule | null;
  deleteCoupon: (couponId: string) => void;

  // Accounting Ledger
  addLedgerEntry: (entry: Omit<LedgerEntry, 'id'>) => Promise<void>;
  deleteLedgerEntry: (entryId: string) => Promise<void>;

  // SEO
  updateSeo: (updater: (prev: SeoSettings) => SeoSettings) => void;
  upsertSeoPage: (page: SeoPageConfig) => void;
  upsertRedirect: (redirect: RedirectRule) => void;
  deleteRedirect: (redirectId: string) => void;

  // Customer CRM Notes
  upsertCustomerNote: (note: CustomerCrmNote) => void;

  // Batch Setters (Bulk & Import/Export)
  setProductsBatch: (products: Product[]) => void;
  setCategoriesBatch: (categories: Category[]) => void;
  setBrandsBatch: (brands: BrandItem[]) => void;
  setPostsBatch: (posts: BlogPost[]) => void;
  setCouponsBatch: (coupons: CouponRule[]) => void;
  setOrdersBatch: (orders: AdminOrder[]) => void;

  // Custom Forms & Unified Submissions
  upsertCustomForm: (form: CustomFormDefinition) => void;
  duplicateCustomForm: (formId: string) => CustomFormDefinition | null;
  deleteCustomForm: (formId: string) => void;
  submitCustomForm: (
    formSlug: string,
    data: Record<string, string | boolean>
  ) => FormSubmission | null;
  updateFormSubmissionStatus: (
    submissionId: string,
    status: FormSubmission['status'],
    adminNote?: string
  ) => void;
  deleteFormSubmission: (submissionId: string) => void;

  // Webhooks & RBAC Users/Roles
  upsertWebhook: (hook: WebhookEndpoint) => void;
  deleteWebhook: (hookId: string) => void;
  upsertRole: (role: AdminRoleDefinition) => void;
  deleteRole: (roleId: string) => void;
  upsertManagedUser: (user: ManagedUser) => void;
  deleteManagedUser: (userId: string) => void;

  // Export / Import / Reset
  exportSnapshotJson: () => string;
  importSnapshotJson: (
    raw: string,
    options?: { includeUsersAndRoles?: boolean }
  ) => { ok: boolean; error?: string };
  resetToDefaults: (options?: { includeUsersAndRoles?: boolean }) => void;
}

const seedProductsWithDefaults = (): Product[] =>
  PRODUCTS.map((p) => ({
    ...p,
    cogs: p.cogs ?? Math.round(p.salePrice * 0.62),
    metaTitle: p.metaTitle ?? `${p.title} | خرید اصل از بیوتی لند`,
    metaDescription: p.metaDescription ?? (p.shortDescription || p.description),
    focusKeyword: p.focusKeyword ?? p.brand,
    seoRobots: p.seoRobots ?? 'index,follow',
  }));

const seedReviewsWithDefaults = (): Review[] =>
  REVIEWS.map((r) => ({ ...r, status: r.status ?? 'approved' }));

const seedPostsWithDefaults = (): BlogPost[] =>
  BLOG_POSTS.map((b) => ({
    ...b,
    metaTitle: b.metaTitle ?? b.title,
    metaDescription: b.metaDescription ?? b.excerpt,
    focusKeyword: b.focusKeyword ?? b.tags[0] ?? b.category,
  }));

const recalculateCategoryCounts = (
  categories: Category[],
  products: Product[]
): Category[] => {
  return categories.map((cat) => {
    if (cat.slug === 'empty-archive') {
      return cat;
    }
    const matching = products.filter((p) => p.categorySlug === cat.slug && p.stockCount > 0);
    // Keep realistic minimum seed count if catalog items are untouched, or dynamically drop to 0 if all items removed/zeroed
    const hasSeededItems = products.some((p) => p.categorySlug === cat.slug);
    if (!hasSeededItems && cat.productCount === 0) {
      return { ...cat, productCount: 0 };
    }
    const updatedCount =
      matching.length === 0 && hasSeededItems
        ? 0
        : Math.max(matching.length, cat.productCount);
    return {
      ...cat,
      productCount: updatedCount,
    };
  });
};

const uniqueCopySlug = (baseSlug: string, existingSlugs: string[]): string => {
  const clean = baseSlug.replace(/-copy(-\d+)?$/, '');
  const first = `${clean}-copy`;
  if (!existingSlugs.includes(first)) return first;
  let n = 2;
  while (existingSlugs.includes(`${first}-${n}`)) n += 1;
  return `${first}-${n}`;
};

const appendSlugRedirect = (
  redirects: RedirectRule[],
  oldPath: string,
  newPath: string
): RedirectRule[] => {
  if (!oldPath || !newPath || oldPath === newPath) return redirects;
  if (redirects.some((r) => r.from === oldPath && r.to === newPath)) return redirects;
  return [
    {
      id: `red-auto-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
      from: oldPath,
      to: newPath,
      active: true,
    },
    ...redirects,
  ];
};

const fireStoreWebhooks = (
  webhooks: WebhookEndpoint[],
  event: WebhookEventType,
  rawData: Record<string, unknown>,
  onlyIds?: string[]
) => {
  const idFilter = onlyIds && onlyIds.length > 0 ? new Set(onlyIds) : null;
  const activeHooks = webhooks.filter(
    (w) =>
      w.active &&
      w.url.trim() &&
      w.events.includes(event) &&
      (!idFilter || idFilter.has(w.id))
  );
  if (activeHooks.length === 0) return;
  const appendLog = useOpsActivityStore.getState().appendWebhookLog;
  activeHooks.forEach((hook) => {
    void dispatchWebhookToEndpoint(hook, event, rawData).then(appendLog);
  });
};

const syncStockAlertReadiness = (
  alerts: StockAlertRequest[],
  updated: Product,
  previous?: Product
): StockAlertRequest[] => {
  if (!alerts.length) return alerts;
  return alerts.map((al) => {
    if (al.productId !== updated.id || al.status !== 'waiting') return al;
    if (al.shadeId) {
      const prevSh = previous?.shades?.find((s) => s.id === al.shadeId)?.stock ?? 0;
      const nextSh = updated.shades?.find((s) => s.id === al.shadeId)?.stock ?? 0;
      return prevSh <= 0 && nextSh > 0 ? { ...al, status: 'ready' } : al;
    }
    if (al.volumeId) {
      const prevVol = previous?.volumes?.find((v) => v.id === al.volumeId)?.stock ?? 0;
      const nextVol = updated.volumes?.find((v) => v.id === al.volumeId)?.stock ?? 0;
      return prevVol <= 0 && nextVol > 0 ? { ...al, status: 'ready' } : al;
    }
    const prevStock = previous?.stockCount ?? 0;
    return prevStock <= 0 && updated.stockCount > 0 ? { ...al, status: 'ready' } : al;
  });
};

const applyOrderStockRestore = (
  order: AdminOrder,
  products: Product[],
  coupons: CouponRule[]
): { nextProducts: Product[]; nextCoupons: CouponRule[] } => {
  const nextProducts = products.map((prod) => {
    const orderItems = order.items.filter((i) => i.productId === prod.id);
    if (orderItems.length === 0) return prod;
    const totalQty = orderItems.reduce((sum, i) => sum + i.qty, 0);
    const nextStock = Math.max(0, prod.stockCount + totalQty);
    const nextShades = prod.shades?.map((sh) => {
      const qtyForShade = orderItems
        .filter((i) => (i.shadeId ? i.shadeId === sh.id : i.shadeName === sh.name))
        .reduce((s, i) => s + i.qty, 0);
      return qtyForShade > 0 ? { ...sh, stock: sh.stock + qtyForShade } : sh;
    });
    const nextVolumes = prod.volumes?.map((vol) => {
      const qtyForVol = orderItems
        .filter((i) => (i.volumeId ? i.volumeId === vol.id : i.volumeSize === vol.size))
        .reduce((s, i) => s + i.qty, 0);
      return qtyForVol > 0 ? { ...vol, stock: vol.stock + qtyForVol } : vol;
    });
    return {
      ...prod,
      stockCount: nextStock,
      inStock: nextStock > 0,
      shades: nextShades,
      volumes: nextVolumes,
    };
  });

  const nextCoupons = order.couponCode
    ? coupons.map((c) =>
        c.code.toUpperCase() === order.couponCode?.toUpperCase()
          ? { ...c, usedCount: Math.max(0, c.usedCount - 1) }
          : c
      )
    : coupons;

  return { nextProducts, nextCoupons };
};

const replaceStringDeep = <T>(input: T, oldStr: string, newStr: string): T => {
  if (typeof input === 'string') {
    return (input === oldStr ? newStr : input) as unknown as T;
  }
  if (Array.isArray(input)) {
    return input.map((item) => replaceStringDeep(item, oldStr, newStr)) as unknown as T;
  }
  if (input && typeof input === 'object') {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(input as Record<string, unknown>)) {
      out[k] = replaceStringDeep(v, oldStr, newStr);
    }
    return out as T;
  }
  return input;
};

const OFFLINE_TEST_SEED = !isApiEnabled();

const unwrapList = <T = Record<string, unknown>>(res: unknown): T[] => {
  if (Array.isArray(res)) return res as T[];
  if (res && typeof res === 'object' && Array.isArray((res as { data?: unknown }).data)) {
    return (res as { data: T[] }).data;
  }
  return [];
};

const isNumericId = (id: string | undefined): boolean => Boolean(id && /^\d+$/.test(id));

let adminHydration: { token: string | null; pending: Promise<void> } | undefined;

const runApiSync = (fn: () => Promise<unknown>): void => {
  if (!isApiEnabled()) return;
  void fn().catch(() => {
    // Individual caller toast or async helpers handle explicit validation feedback
  });
};

export const useStorefrontStore = create<StorefrontState>()(
  persist(
    (set, get) => ({
      products: OFFLINE_TEST_SEED ? seedProductsWithDefaults() : [],
      categories: OFFLINE_TEST_SEED ? CATEGORIES : [],
      brands: OFFLINE_TEST_SEED ? BRANDS : [],
      blogPosts: OFFLINE_TEST_SEED ? seedPostsWithDefaults() : [],
      reviews: OFFLINE_TEST_SEED ? seedReviewsWithDefaults() : [],
      cms: INITIAL_CMS,
      orders: OFFLINE_TEST_SEED ? INITIAL_ORDERS : [],
      coupons: OFFLINE_TEST_SEED ? INITIAL_COUPONS : [],
      ledgerEntries: OFFLINE_TEST_SEED ? INITIAL_LEDGER : [],
      seo: INITIAL_SEO,
      customerNotes: OFFLINE_TEST_SEED ? INITIAL_CUSTOMER_NOTES : [],
      customPages: OFFLINE_TEST_SEED ? INITIAL_CUSTOM_PAGES : [],
      mediaAssets: OFFLINE_TEST_SEED ? INITIAL_MEDIA_ASSETS : [],
      ctaTemplates: OFFLINE_TEST_SEED ? INITIAL_CTA_TEMPLATES : [],
      contactSubmissions: OFFLINE_TEST_SEED ? INITIAL_CONTACT_SUBMISSIONS : [],
      stockAlerts: OFFLINE_TEST_SEED ? INITIAL_STOCK_ALERTS : [],
      productQuestions: OFFLINE_TEST_SEED ? INITIAL_PRODUCT_QUESTIONS : [],
      savedAddresses: OFFLINE_TEST_SEED ? INITIAL_SAVED_ADDRESSES : [],
      customForms: OFFLINE_TEST_SEED ? INITIAL_CUSTOM_FORMS : [],
      formSubmissions: OFFLINE_TEST_SEED ? INITIAL_FORM_SUBMISSIONS : [],
      webhooks: OFFLINE_TEST_SEED ? INITIAL_WEBHOOKS : [],
      managedUsers: OFFLINE_TEST_SEED ? INITIAL_MANAGED_USERS : [],
      roles: INITIAL_ROLES,
      isHydrated: OFFLINE_TEST_SEED,
      isLoadingBootstrap: false,
      apiError: null,
      lastPlacedOrder: null,

      hydrateFromApi: async () => {
        if (!isApiEnabled()) return;
        set({ isLoadingBootstrap: true, apiError: null });
        try {
          const adminView = window.location.pathname.startsWith('/admin');
          const boot = await apiRequest<Record<string, unknown>>('/storefront/bootstrap', {
            cache: adminView ? 'no-cache' : undefined,
          });
          const rawProducts = Array.isArray(boot.products)
            ? (boot.products as Record<string, unknown>[])
            : [
                ...unwrapList<Record<string, unknown>>(boot.featuredProducts),
                ...unwrapList<Record<string, unknown>>(boot.flashDeals),
              ];
          const prodMap = new Map<string, Product>();
          rawProducts.map(mapApiProduct).forEach((p) => prodMap.set(p.id, p));

          const categories = unwrapList<Record<string, unknown>>(boot.categories).map(mapApiCategory);
          const brands = unwrapList<Record<string, unknown>>(boot.brands).map(mapApiBrand);
          const blogPosts = unwrapList<Record<string, unknown>>(boot.posts).map(mapApiBlogPost);
          const customPages = unwrapList<Record<string, unknown>>(boot.pages).map(mapApiPage);
          const ctaTemplates = unwrapList<Record<string, unknown>>(boot.ctaTemplates).map(mapApiCta);

          const mergedCms = mergeBootstrapCms(
            get().cms,
            boot.cms as Record<string, unknown> | undefined,
            boot.rules as Record<string, unknown> | undefined,
            boot.gateways as Record<string, unknown>[] | undefined,
            boot.shippingCarriers as Record<string, unknown>[] | undefined
          );
          const mergedSeo = mergeBootstrapSeo(
            get().seo,
            boot.seo as Record<string, unknown> | undefined
          );

          set({
            products: Array.from(prodMap.values()),
            categories,
            brands,
            blogPosts,
            customPages,
            ctaTemplates,
            cms: mergedCms,
            seo: mergedSeo,
            isHydrated: true,
            isLoadingBootstrap: false,
            apiError: null,
          });
        } catch {
          set({
            isHydrated: true,
            isLoadingBootstrap: false,
            apiError: 'اتصال به سرور و دیتابیس برقرار نشد. لطفاً از اجرای سرویس API اطمینان حاصل کنید.',
          });
        }
      },

      hydrateCustomerPortalFromApi: async () => {
        if (!isApiEnabled()) return;
        const [ordersRes, addrRes] = await Promise.allSettled([
          apiRequest<unknown>('/me/orders'),
          apiRequest<unknown>('/me/addresses'),
        ]);
        set((state) => ({
          orders:
            ordersRes.status === 'fulfilled'
              ? unwrapList<Record<string, unknown>>(ordersRes.value).map(mapApiOrder)
              : state.orders,
          savedAddresses:
            addrRes.status === 'fulfilled'
              ? unwrapList<Record<string, unknown>>(addrRes.value).map(mapApiAddress)
              : state.savedAddresses,
        }));
      },

      hydrateAdminFromApi: () => {
        if (!isApiEnabled()) return Promise.resolve();
        const token = getStoredToken();
        if (adminHydration?.token === token) return adminHydration.pending;
        const load = async () => {
          const requests = await Promise.allSettled([
            apiRequest<unknown>('/admin/products?per_page=100'),
            apiRequest<unknown>('/admin/categories'),
            apiRequest<unknown>('/admin/brands'),
            apiRequest<unknown>('/admin/coupons'),
            apiRequest<unknown>('/admin/orders?per_page=100'),
            apiRequest<unknown>('/admin/ledger?per_page=100'),
            apiRequest<unknown>('/admin/posts?per_page=100'),
            apiRequest<unknown>('/admin/pages'),
            apiRequest<unknown>('/admin/cta-templates'),
            apiRequest<unknown>('/admin/media?per_page=100'),
            apiRequest<unknown>('/admin/reviews'),
            apiRequest<unknown>('/admin/inbox'),
            apiRequest<unknown>('/admin/questions'),
            apiRequest<unknown>('/admin/stock-alerts'),
            apiRequest<unknown>('/admin/forms'),
            apiRequest<unknown>('/admin/form-submissions'),
            apiRequest<unknown>('/admin/webhooks'),
            apiRequest<unknown>('/admin/users'),
            apiRequest<unknown>('/admin/seo/redirects'),
          ]);

          if (token !== getStoredToken()) return;

          const val = (idx: number) =>
            requests[idx].status === 'fulfilled' ? requests[idx].value : null;

          set((state) => {
            const prodList = val(0) ? unwrapList<Record<string, unknown>>(val(0)).map(mapApiProduct) : null;
            const catList = val(1) ? unwrapList<Record<string, unknown>>(val(1)).map(mapApiCategory) : null;
            const brandList = val(2) ? unwrapList<Record<string, unknown>>(val(2)).map(mapApiBrand) : null;
            const couponList = val(3) ? unwrapList<Record<string, unknown>>(val(3)).map(mapApiCoupon) : null;
            const orderList = val(4) ? unwrapList<Record<string, unknown>>(val(4)).map(mapApiOrder) : null;
            const ledgerList = val(5) ? unwrapList<Record<string, unknown>>(val(5)).map(mapApiLedger) : null;
            const postList = val(6) ? unwrapList<Record<string, unknown>>(val(6)).map(mapApiBlogPost) : null;
            const pageList = val(7) ? unwrapList<Record<string, unknown>>(val(7)).map(mapApiPage) : null;
            const ctaList = val(8) ? unwrapList<Record<string, unknown>>(val(8)).map(mapApiCta) : null;
            const mediaList = val(9) ? unwrapList<Record<string, unknown>>(val(9)).map(mapApiMediaAsset) : null;
            const revList = val(10) ? unwrapList<Record<string, unknown>>(val(10)).map(mapApiReview) : null;
            const inboxList = val(11) ? unwrapList<Record<string, unknown>>(val(11)).map(mapApiContact) : null;
            const qList = val(12) ? unwrapList<Record<string, unknown>>(val(12)).map(mapApiQuestion) : null;
            const alertList = val(13) ? unwrapList<Record<string, unknown>>(val(13)).map(mapApiStockAlert) : null;
            const hookList = val(16) ? unwrapList<Record<string, unknown>>(val(16)).map(mapApiWebhook) : null;
            const userList = val(17) ? unwrapList<Record<string, unknown>>(val(17)).map(mapApiUserToManagedUser) : null;
            const redirectRaw = val(18) ? unwrapList<Record<string, unknown>>(val(18)) : null;

            return {
              products: prodList && prodList.length > 0 ? prodList : state.products,
              categories: catList ?? state.categories,
              brands: brandList ?? state.brands,
              coupons: couponList ?? state.coupons,
              orders: orderList ?? state.orders,
              ledgerEntries: ledgerList ?? state.ledgerEntries,
              blogPosts: postList ?? state.blogPosts,
              customPages: pageList ?? state.customPages,
              ctaTemplates: ctaList ?? state.ctaTemplates,
              mediaAssets: mediaList ?? state.mediaAssets,
              reviews: revList ?? state.reviews,
              contactSubmissions: inboxList ?? state.contactSubmissions,
              productQuestions: qList ?? state.productQuestions,
              stockAlerts: alertList ?? state.stockAlerts,
              webhooks: hookList ?? state.webhooks,
              managedUsers: userList ?? state.managedUsers,
              seo: redirectRaw
                ? {
                    ...state.seo,
                    redirects: redirectRaw.map((r) => ({
                      id: String(r.id ?? r.external_id ?? ''),
                      from: String(r.from_path ?? ''),
                      to: String(r.to_path ?? ''),
                      active: Boolean(r.active ?? true),
                    })),
                  }
                : state.seo,
            };
          });
        };
        const pending = load().finally(() => {
          if (adminHydration?.pending === pending) adminHydration = undefined;
        });
        adminHydration = { token, pending };
        return pending;
      },

      submitOrderViaApi: async (payload) => {
        const res = await apiRequest<{
          order: Record<string, unknown>;
          payment: Record<string, unknown>;
        }>('/checkout', {
          method: 'POST',
          idempotencyKey: createIdempotencyKey('chk'),
          body: {
            customer_name: payload.customerInfo.fullName,
            mobile: payload.customerInfo.mobile,
            email: payload.customerInfo.email || null,
            province: payload.customerInfo.province,
            city: payload.customerInfo.city,
            address: payload.customerInfo.address,
            postal_code: payload.customerInfo.postalCode,
            shipping_method: payload.shippingMethod,
            gateway_code: payload.gatewayCode,
            coupon_code: payload.couponCode || null,
            notes: payload.customerInfo.notes || null,
            receipt_media_url: payload.receiptMediaUrl || null,
            items: payload.items.map((item) => ({
              product_id: Number(item.product.id),
              shade_id: item.selectedShade && isNumericId(item.selectedShade.id) ? Number(item.selectedShade.id) : null,
              volume_id: item.selectedVolume && isNumericId(item.selectedVolume.id) ? Number(item.selectedVolume.id) : null,
              qty: item.quantity,
            })),
          },
        });
        const mappedOrder = mapApiOrder(res.order);
        const pay = res.payment ?? {};
        const meta = (pay.meta && typeof pay.meta === 'object' ? pay.meta : {}) as Record<string, unknown>;

        set((state) => ({
          lastPlacedOrder: mappedOrder,
          orders: [mappedOrder, ...state.orders.filter((o) => o.orderNumber !== mappedOrder.orderNumber)],
        }));

        return {
          order: mappedOrder,
          payment: {
            requiresRedirect: Boolean(pay.requires_redirect),
            redirectUrl: typeof pay.redirect_url === 'string' ? pay.redirect_url : null,
            authority: typeof pay.authority === 'string' ? pay.authority : null,
            gatewayCode: typeof pay.gateway_code === 'string' ? pay.gateway_code : payload.gatewayCode,
            isSandbox: meta.mode === 'sandbox',
          },
        };
      },

      verifySandboxPayment: async (gatewayCode, authority) => {
        const res = await apiRequest<{ verified: boolean; message?: string; order: Record<string, unknown> }>(
          `/payments/callback/${encodeURIComponent(gatewayCode)}?authority=${encodeURIComponent(authority)}&status=OK`
        );
        if (!res.verified) throw new ApiError(422, { detail: res.message || 'پرداخت تایید نشد.' });
        const receipt = mapApiOrder(res.order);
        const current = get().lastPlacedOrder;
        const mappedOrder = current?.orderNumber === receipt.orderNumber
          ? { ...current, total: receipt.total, status: receipt.status, settlementStatus: receipt.settlementStatus }
          : receipt;
        set((state) => ({
          lastPlacedOrder: mappedOrder,
          orders: [mappedOrder, ...state.orders.filter((o) => o.orderNumber !== mappedOrder.orderNumber)],
        }));
        return mappedOrder;
      },

      trackOrderViaApi: async (orderNumber, mobile) => {
        const res = await apiRequest<Record<string, unknown>>('/orders/track', {
          method: 'POST',
          body: {
            order_number: orderNumber.trim(),
            mobile: mobile.trim(),
          },
        });
        return mapApiOrder(res);
      },

      upsertCtaTemplate: (tpl) => {
        set((state) => {
          const exists = state.ctaTemplates.some((t) => t.id === tpl.id);
          return {
            ctaTemplates: exists
              ? state.ctaTemplates.map((t) => (t.id === tpl.id ? tpl : t))
              : [tpl, ...state.ctaTemplates],
          };
        });
        runApiSync(async () => {
          const saved = await apiRequest<Record<string, unknown>>('/admin/cta-templates', {
            method: 'POST',
            body: {
              name: tpl.name,
              tone: tpl.tone,
              badge: tpl.badge || null,
              title: tpl.title,
              subtitle: tpl.subtitle,
              button_text: tpl.buttonText,
              button_url: tpl.buttonUrl,
            },
          });
          const mapped = mapApiCta(saved);
          set((s) => ({
            ctaTemplates: s.ctaTemplates.map((t) => (t.id === tpl.id ? mapped : t)),
          }));
        });
      },

      deleteCtaTemplate: (tplId) => {
        set((state) => ({
          ctaTemplates: state.ctaTemplates.filter((t) => t.id !== tplId),
        }));
        if (isNumericId(tplId)) {
          runApiSync(() => apiRequest(`/admin/cta-templates/${tplId}`, { method: 'DELETE' }));
        }
      },

      upsertCustomPage: (page) =>
        set((state) => {
          const prev = state.customPages.find((p) => p.id === page.id);
          const nextPages = prev
            ? state.customPages.map((p) => (p.id === page.id ? page : p))
            : [page, ...state.customPages];
          let nextRedirects = state.seo.redirects;
          if (prev && prev.slug && page.slug && prev.slug !== page.slug) {
            const oldPrefix = prev.routeMode === 'routine' ? '/routine/' : '/page/';
            const newPrefix = page.routeMode === 'routine' ? '/routine/' : '/page/';
            nextRedirects = appendSlugRedirect(
              nextRedirects,
              `${oldPrefix}${prev.slug}`,
              `${newPrefix}${page.slug}`
            );
          }
          return {
            customPages: nextPages,
            seo:
              nextRedirects === state.seo.redirects
                ? state.seo
                : { ...state.seo, redirects: nextRedirects },
          };
        }),

      duplicatePage: (pageId) => {
        const state = get();
        const orig = state.customPages.find((p) => p.id === pageId);
        if (!orig) return null;
        const copySlug = uniqueCopySlug(
          orig.slug,
          state.customPages.map((p) => p.slug)
        );
        const copy: CustomPage = {
          ...JSON.parse(JSON.stringify(orig)),
          id: `pg-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
          slug: copySlug,
          title: `${orig.title} (کپی)`,
          status: 'draft',
          updatedAt: getNowShamsiLabel().split('|')[0].trim(),
        };
        set((s) => ({ customPages: [copy, ...s.customPages] }));
        return copy;
      },

      deleteCustomPage: (pageId) => {
        set((state) => {
          const target = state.customPages.find((p) => p.id === pageId);
          if (target) {
            useOpsActivityStore.getState().moveToTrash({
              entityType: 'page',
              originalId: target.id,
              title: target.title,
              subtitle: `${target.routeMode === 'routine' ? '/routine/' : '/page/'}${target.slug}`,
              snapshot: target,
            });
          }
          return {
            customPages: state.customPages.filter((p) => p.id !== pageId),
          };
        });
        if (isNumericId(pageId)) {
          runApiSync(() => apiRequest(`/admin/pages/${pageId}`, { method: 'DELETE' }));
        }
      },

      addMediaAsset: (asset) =>
        set((state) => ({
          mediaAssets: [
            {
              ...asset,
              id: `med-${Date.now()}-${state.mediaAssets.length}`,
              addedAt: getNowShamsiLabel().split('|')[0].trim(),
            },
            ...state.mediaAssets,
          ],
        })),

      updateMediaAsset: (assetId, updates) =>
        set((state) => ({
          mediaAssets: state.mediaAssets.map((m) =>
            m.id === assetId ? { ...m, ...updates } : m
          ),
        })),

      deleteMediaAsset: (assetId) => {
        set((state) => ({
          mediaAssets: state.mediaAssets.filter((m) => m.id !== assetId),
        }));
        if (isNumericId(assetId)) {
          runApiSync(() => apiRequest(`/admin/media/${assetId}`, { method: 'DELETE' }));
        }
      },

      submitContactForm: (payload) => {
        const tempId = `msg-${Date.now()}`;
        set((state) => ({
          contactSubmissions: [
            {
              id: tempId,
              name: payload.name.trim(),
              phone: payload.phone.trim(),
              note: payload.note.trim(),
              createdAt: getNowShamsiLabel(),
              status: 'unread',
            },
            ...state.contactSubmissions,
          ],
        }));
        runApiSync(async () => {
          const saved = await apiRequest<Record<string, unknown>>('/contact', {
            method: 'POST',
            body: { name: payload.name.trim(), phone: payload.phone.trim(), note: payload.note.trim() },
          });
          const mapped = mapApiContact(saved);
          set((s) => ({
            contactSubmissions: s.contactSubmissions.map((m) => (m.id === tempId ? mapped : m)),
          }));
        });
      },

      bulkUpdateContacts: (ids, status) =>
        set((state) => ({
          contactSubmissions: state.contactSubmissions.map((c) =>
            ids.includes(c.id) ? { ...c, status } : c
          ),
        })),

      bulkDeleteContacts: (ids) =>
        set((state) => ({
          contactSubmissions: state.contactSubmissions.filter(
            (c) => !ids.includes(c.id)
          ),
        })),

      updateContactStatus: (submissionId, status, adminNote) => {
        set((state) => ({
          contactSubmissions: state.contactSubmissions.map((m) =>
            m.id === submissionId
              ? { ...m, status, adminNote: adminNote ?? m.adminNote }
              : m
          ),
        }));
        if (isNumericId(submissionId)) {
          runApiSync(() =>
            apiRequest(`/admin/inbox/${submissionId}`, {
              method: 'PATCH',
              body: { status, admin_note: adminNote ?? null },
            })
          );
        }
      },

      deleteContactSubmission: (submissionId) =>
        set((state) => ({
          contactSubmissions: state.contactSubmissions.filter((m) => m.id !== submissionId),
        })),

      upsertProduct: (product) => {
        const state = get();
        const prev = state.products.find((p) => p.id === product.id);
        const normalized: Product = {
          ...product,
          inStock: product.stockCount > 0,
          discountPercent:
            product.originalPrice > product.salePrice
              ? Math.round(
                  ((product.originalPrice - product.salePrice) / product.originalPrice) * 100
                )
              : 0,
        };
        const nextProducts = prev
          ? state.products.map((p) => (p.id === normalized.id ? normalized : p))
          : [normalized, ...state.products];
        let nextRedirects = state.seo.redirects;
        if (prev && prev.slug && normalized.slug && prev.slug !== normalized.slug) {
          nextRedirects = appendSlugRedirect(
            nextRedirects,
            `/product/${prev.slug}`,
            `/product/${normalized.slug}`
          );
        }
        const nextStockAlerts = syncStockAlertReadiness(state.stockAlerts, normalized, prev);
        const newlyReady = nextStockAlerts.filter(
          (al, idx) => al.status === 'ready' && state.stockAlerts[idx]?.status === 'waiting'
        );
        set({
          products: nextProducts,
          categories: recalculateCategoryCounts(state.categories, nextProducts),
          stockAlerts: nextStockAlerts,
          seo:
            nextRedirects === state.seo.redirects
              ? state.seo
              : { ...state.seo, redirects: nextRedirects },
        });
        const hooks = get().webhooks;
        fireStoreWebhooks(hooks, prev ? 'product.updated' : 'product.created', {
          meta: { productId: normalized.id, slug: normalized.slug, title: normalized.title },
          totals: { salePrice: normalized.salePrice, stockCount: normalized.stockCount },
        });
        if (normalized.stockCount <= 5) {
          fireStoreWebhooks(hooks, 'product.low_stock', {
            meta: { productId: normalized.id, slug: normalized.slug, title: normalized.title },
            totals: { stockCount: normalized.stockCount },
          });
        }
        newlyReady.forEach((al) => {
          fireStoreWebhooks(hooks, 'stock_alert.ready', {
            customer: { mobile: al.contact },
            meta: { alertId: al.id, productId: al.productId, productTitle: al.productTitle },
          });
        });

        if (isApiEnabled()) {
          const catMatch = state.categories.find((c) => c.slug === normalized.categorySlug);
          const brandMatch = state.brands.find((b) => b.name === normalized.brand);
          const catIdNum = catMatch && isNumericId(catMatch.id) ? Number(catMatch.id) : 1;
          const brandIdNum = brandMatch && isNumericId(brandMatch.id) ? Number(brandMatch.id) : null;
          const payload = mapApiProductToPayload(normalized, catIdNum, brandIdNum);

          runApiSync(async () => {
            const saved = prev && isNumericId(normalized.id)
              ? await apiRequest<Record<string, unknown>>(`/admin/products/${normalized.id}`, { method: 'PUT', body: payload })
              : await apiRequest<Record<string, unknown>>('/admin/products', { method: 'POST', body: payload });
            const mapped = mapApiProduct(saved);
            set((s) => ({
              products: s.products.map((p) => (p.id === normalized.id || p.slug === mapped.slug ? mapped : p)),
            }));
          });
        }
      },

      duplicateProduct: (productId) => {
        const state = get();
        const orig = state.products.find((p) => p.id === productId);
        if (!orig) return null;
        const copySlug = uniqueCopySlug(
          orig.slug,
          state.products.map((p) => p.slug)
        );
        const cloned: Product = {
          ...JSON.parse(JSON.stringify(orig)),
          id: `prod-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
          slug: copySlug,
          title: `${orig.title} (کپی)`,
        };
        set((s) => {
          const nextProducts = [cloned, ...s.products];
          return {
            products: nextProducts,
            categories: recalculateCategoryCounts(s.categories, nextProducts),
          };
        });
        fireStoreWebhooks(get().webhooks, 'product.created', {
          meta: {
            productId: cloned.id,
            slug: cloned.slug,
            title: cloned.title,
            salePrice: cloned.salePrice,
            stockCount: cloned.stockCount,
            sourceId: orig.id,
          },
        });
        return cloned;
      },

      deleteProduct: (productId) => {
        set((state) => {
          const target = state.products.find((p) => p.id === productId);
          if (target) {
            useOpsActivityStore.getState().moveToTrash({
              entityType: 'product',
              originalId: target.id,
              title: target.title,
              subtitle: `/${target.slug}`,
              snapshot: target,
            });
          }
          const nextProducts = state.products.filter((p) => p.id !== productId);
          return {
            products: nextProducts,
            categories: recalculateCategoryCounts(state.categories, nextProducts),
          };
        });
        if (isNumericId(productId)) {
          runApiSync(() => apiRequest(`/admin/products/${productId}`, { method: 'DELETE' }));
        }
      },

      updateProductStock: (productId, stockCount) => {
        const state = get();
        const prev = state.products.find((p) => p.id === productId);
        const safeStock = Math.max(0, stockCount);
        let updatedProd: Product | undefined;
        const nextProducts = state.products.map((p) => {
          if (p.id !== productId) return p;
          updatedProd = { ...p, stockCount: safeStock, inStock: safeStock > 0 };
          return updatedProd;
        });
        const nextStockAlerts = updatedProd
          ? syncStockAlertReadiness(state.stockAlerts, updatedProd, prev)
          : state.stockAlerts;
        const newlyReady = nextStockAlerts.filter(
          (al, idx) => al.status === 'ready' && state.stockAlerts[idx]?.status === 'waiting'
        );
        set({
          products: nextProducts,
          categories: recalculateCategoryCounts(state.categories, nextProducts),
          stockAlerts: nextStockAlerts,
        });
        if (updatedProd) {
          const hooks = get().webhooks;
          fireStoreWebhooks(hooks, 'product.updated', {
            meta: { productId: updatedProd.id, slug: updatedProd.slug, title: updatedProd.title },
            totals: { salePrice: updatedProd.salePrice, stockCount: updatedProd.stockCount },
          });
          if (updatedProd.stockCount <= 5) {
            fireStoreWebhooks(hooks, 'product.low_stock', {
              meta: { productId: updatedProd.id, slug: updatedProd.slug, title: updatedProd.title },
              totals: { stockCount: updatedProd.stockCount },
            });
          }
          newlyReady.forEach((al) => {
            fireStoreWebhooks(hooks, 'stock_alert.ready', {
              customer: { mobile: al.contact },
              meta: { alertId: al.id, productId: al.productId, productTitle: al.productTitle },
            });
          });
        }
      },

      upsertCategory: (category) => {
        set((state) => {
          const exists = state.categories.some((c) => c.id === category.id);
          return {
            categories: exists
              ? state.categories.map((c) => (c.id === category.id ? category : c))
              : [...state.categories, category],
          };
        });
        fireStoreWebhooks(get().webhooks, 'category.updated', {
          meta: { categoryId: category.id, slug: category.slug, title: category.title },
        });
        const catPayload = {
          slug: category.slug,
          title: category.title,
          title_en: category.titleEn || null,
          icon_name: category.iconName,
          image: category.image || null,
          cover_image: category.coverImage || null,
          color: category.color,
          short_desc: category.shortDesc || null,
          description_html: category.descriptionHtml || null,
          show_in_home_carousel: Boolean(category.showInHomeCarousel ?? true),
          publish_status: category.publishStatus ?? 'published',
        };
        runApiSync(() =>
          isNumericId(category.id)
            ? apiRequest(`/admin/categories/${category.id}`, { method: 'PUT', body: catPayload })
            : apiRequest('/admin/categories', { method: 'POST', body: catPayload })
        );
      },

      deleteCategory: (categoryId) => {
        set((state) => {
          const target = state.categories.find((c) => c.id === categoryId);
          if (target) {
            useOpsActivityStore.getState().moveToTrash({
              entityType: 'category',
              originalId: target.id,
              title: target.title,
              subtitle: target.slug,
              snapshot: target,
            });
          }
          return {
            categories: state.categories.filter((c) => c.id !== categoryId),
          };
        });
        if (isNumericId(categoryId)) {
          runApiSync(() => apiRequest(`/admin/categories/${categoryId}`, { method: 'DELETE' }));
        }
      },

      upsertBrand: (brand, originalName) => {
        set((state) => {
          const targetName = originalName || brand.name;
          const exists = state.brands.some((b) => b.name === targetName);
          return {
            brands: exists
              ? state.brands.map((b) => (b.name === targetName ? brand : b))
              : [...state.brands, brand],
          };
        });
        const brandSlug =
          brand.slug ||
          brand.nameEn.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') ||
          `brand-${Date.now()}`;
        const brandPayload = {
          slug: brandSlug,
          name: brand.name,
          name_en: brand.nameEn,
          country: brand.country,
          logo: brand.logo,
          is_luxury: Boolean(brand.isLuxury),
          bio: brand.bio || null,
        };
        runApiSync(() =>
          isNumericId(brand.id)
            ? apiRequest(`/admin/brands/${brand.id}`, { method: 'PUT', body: brandPayload })
            : apiRequest('/admin/brands', { method: 'POST', body: brandPayload })
        );
      },

      deleteBrand: (brandName) => {
        const target = get().brands.find((b) => b.name === brandName);
        set((state) => {
          if (target) {
            useOpsActivityStore.getState().moveToTrash({
              entityType: 'brand',
              originalId: target.name,
              title: target.name,
              subtitle: target.nameEn,
              snapshot: target,
            });
          }
          return {
            brands: state.brands.filter((b) => b.name !== brandName),
          };
        });
        if (target && isNumericId(target.id)) {
          runApiSync(() => apiRequest(`/admin/brands/${target.id}`, { method: 'DELETE' }));
        }
      },

      upsertBlogPost: (post) => {
        set((state) => {
          const prev = state.blogPosts.find((p) => p.id === post.id);
          const nextPosts = prev
            ? state.blogPosts.map((p) => (p.id === post.id ? post : p))
            : [post, ...state.blogPosts];
          let nextRedirects = state.seo.redirects;
          if (prev && prev.slug && post.slug && prev.slug !== post.slug) {
            nextRedirects = appendSlugRedirect(
              nextRedirects,
              `/blog/${prev.slug}`,
              `/blog/${post.slug}`
            );
          }
          return {
            blogPosts: nextPosts,
            seo:
              nextRedirects === state.seo.redirects
                ? state.seo
                : { ...state.seo, redirects: nextRedirects },
          };
        });
        if (!post.publishStatus || post.publishStatus === 'published') {
          fireStoreWebhooks(get().webhooks, 'post.published', {
            meta: { postId: post.id, slug: post.slug, title: post.title, category: post.category },
          });
        }
        const postPayload = {
          slug: post.slug,
          title: post.title,
          excerpt: post.excerpt,
          content: post.content,
          body_html: post.bodyHtml || null,
          read_time: post.readTime,
          category: post.category,
          date_label: post.date,
          author: post.author,
          image: post.image,
          tags: post.tags,
          publish_status: post.publishStatus ?? 'published',
        };
        runApiSync(() =>
          isNumericId(post.id)
            ? apiRequest(`/admin/posts/${post.id}`, { method: 'PUT', body: postPayload })
            : apiRequest('/admin/posts', { method: 'POST', body: postPayload })
        );
      },

      duplicatePost: (postId) => {
        const state = get();
        const orig = state.blogPosts.find((p) => p.id === postId);
        if (!orig) return null;
        const copySlug = uniqueCopySlug(
          orig.slug,
          state.blogPosts.map((p) => p.slug)
        );
        const cloned: BlogPost = {
          ...JSON.parse(JSON.stringify(orig)),
          id: `blog-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
          slug: copySlug,
          title: `${orig.title} (کپی)`,
        };
        set((s) => ({ blogPosts: [cloned, ...s.blogPosts] }));
        return cloned;
      },

      deleteBlogPost: (postId) => {
        set((state) => {
          const target = state.blogPosts.find((p) => p.id === postId);
          if (target) {
            useOpsActivityStore.getState().moveToTrash({
              entityType: 'post',
              originalId: target.id,
              title: target.title,
              subtitle: `/blog/${target.slug}`,
              snapshot: target,
            });
          }
          return {
            blogPosts: state.blogPosts.filter((p) => p.id !== postId),
          };
        });
        if (isNumericId(postId)) {
          runApiSync(() => apiRequest(`/admin/posts/${postId}`, { method: 'DELETE' }));
        }
      },

      addReview: (review) => {
        const autoApprove = Boolean(get().cms.siteSettings?.autoApproveReviews);
        const resolvedStatus =
          review.status ?? (autoApprove ? 'approved' : 'pending');
        set((state) => ({
          reviews: [{ ...review, status: resolvedStatus }, ...state.reviews],
        }));
        fireStoreWebhooks(get().webhooks, 'review.submitted', {
          customer: { name: review.author },
          meta: { productId: review.productId, rating: review.rating, comment: review.comment },
        });
        if (isNumericId(review.productId)) {
          runApiSync(() =>
            apiRequest(`/products/${review.productId}/reviews`, {
              method: 'POST',
              body: {
                author: review.author,
                rating: review.rating,
                comment: review.comment,
                shade_used: review.shadeUsed || null,
              },
            })
          );
        }
      },

      updateReviewStatus: (reviewId, status, adminReply) => {
        set((state) => ({
          reviews: state.reviews.map((r) =>
            r.id === reviewId
              ? { ...r, status, adminReply: adminReply ?? r.adminReply }
              : r
          ),
        }));
        if (isNumericId(reviewId)) {
          runApiSync(() =>
            apiRequest(`/admin/reviews/${reviewId}`, {
              method: 'PATCH',
              body: { status, ...(adminReply !== undefined ? { admin_reply: adminReply } : {}) },
            })
          );
        }
      },

      bulkUpdateReviews: (ids, status) =>
        set((state) => ({
          reviews: state.reviews.map((r) =>
            ids.includes(r.id) ? { ...r, status } : r
          ),
        })),

      bulkDeleteReviews: (ids) =>
        set((state) => {
          state.reviews
            .filter((r) => ids.includes(r.id))
            .forEach((target) => {
              useOpsActivityStore.getState().moveToTrash({
                entityType: 'review',
                originalId: target.id,
                title: `دیدگاه ${target.author}`,
                subtitle: target.comment.slice(0, 60),
                snapshot: target,
              });
            });
          return {
            reviews: state.reviews.filter((r) => !ids.includes(r.id)),
          };
        }),

      deleteReview: (reviewId) =>
        set((state) => {
          const target = state.reviews.find((r) => r.id === reviewId);
          if (target) {
            useOpsActivityStore.getState().moveToTrash({
              entityType: 'review',
              originalId: target.id,
              title: `دیدگاه ${target.author}`,
              subtitle: target.comment.slice(0, 60),
              snapshot: target,
            });
          }
          return {
            reviews: state.reviews.filter((r) => r.id !== reviewId),
          };
        }),

      addProductQuestion: (payload) => {
        const autoApprove = Boolean(get().cms.siteSettings?.autoApproveQna);
        const created: ProductQuestion = {
          id: `pq-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
          productId: payload.productId,
          author: payload.author.trim() || 'کاربر بیوتی لند',
          question: payload.question.trim(),
          createdAt: getNowShamsiLabel(),
          status: autoApprove ? 'approved' : 'pending',
        };
        set((state) => ({
          productQuestions: [created, ...state.productQuestions],
        }));
        fireStoreWebhooks(get().webhooks, 'question.submitted', {
          customer: { name: created.author },
          meta: { questionId: created.id, productId: created.productId, question: created.question },
        });
        if (isNumericId(payload.productId)) {
          runApiSync(() =>
            apiRequest(`/products/${payload.productId}/questions`, {
              method: 'POST',
              body: { author: created.author, question: created.question },
            })
          );
        }
        return created;
      },

      updateProductQuestion: (questionId, updates) => {
        set((state) => ({
          productQuestions: state.productQuestions.map((q) =>
            q.id === questionId
              ? {
                  ...q,
                  ...updates,
                  answeredAt: updates.answer ? getNowShamsiLabel() : q.answeredAt,
                }
              : q
          ),
        }));
        if (isNumericId(questionId) && updates.answer) {
          runApiSync(() =>
            apiRequest(`/admin/questions/${questionId}`, {
              method: 'PATCH',
              body: {
                answer: updates.answer,
                status: updates.status === 'approved' ? 'answered' : updates.status || 'answered',
              },
            })
          );
        }
      },

      deleteProductQuestion: (questionId) =>
        set((state) => {
          const target = state.productQuestions.find((q) => q.id === questionId);
          if (target) {
            useOpsActivityStore.getState().moveToTrash({
              entityType: 'question',
              originalId: target.id,
              title: `پرسش ${target.author}`,
              subtitle: target.question.slice(0, 60),
              snapshot: target,
            });
          }
          return {
            productQuestions: state.productQuestions.filter((q) => q.id !== questionId),
          };
        }),

      subscribeStockAlert: (payload) => {
        const cleanContact = payload.contact.trim();
        const existing = get().stockAlerts.find(
          (a) =>
            a.productId === payload.productId &&
            (a.shadeId || '') === (payload.shadeId || '') &&
            (a.volumeId || '') === (payload.volumeId || '') &&
            a.contact === cleanContact &&
            a.status === 'waiting'
        );
        if (existing) return existing;
        const created: StockAlertRequest = {
          ...payload,
          contact: cleanContact,
          id: `sa-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
          status: 'waiting',
          createdAt: getNowShamsiLabel(),
        };
        set((state) => ({
          stockAlerts: [created, ...state.stockAlerts],
        }));
        fireStoreWebhooks(get().webhooks, 'stock_alert.requested', {
          customer: { mobile: created.contact },
          meta: {
            alertId: created.id,
            productId: created.productId,
            productTitle: created.productTitle,
            shadeName: created.shadeName,
            volumeSize: created.volumeSize,
          },
        });
        if (isNumericId(created.productId)) {
          runApiSync(() =>
            apiRequest('/stock-alerts', {
              method: 'POST',
              body: {
                product_id: Number(created.productId),
                shade_id: created.shadeId && isNumericId(created.shadeId) ? Number(created.shadeId) : null,
                volume_id: created.volumeId && isNumericId(created.volumeId) ? Number(created.volumeId) : null,
                contact: created.contact,
                channel: created.channel,
              },
            })
          );
        }
        return created;
      },

      updateStockAlertStatus: (alertId, status) =>
        set((state) => ({
          stockAlerts: state.stockAlerts.map((a) =>
            a.id === alertId ? { ...a, status } : a
          ),
        })),

      deleteStockAlert: (alertId) =>
        set((state) => ({
          stockAlerts: state.stockAlerts.filter((a) => a.id !== alertId),
        })),

      upsertSavedAddress: (addr) => {
        set((state) => {
          const normalized = { ...addr };
          const filtered = state.savedAddresses.filter((a) => a.id !== normalized.id);
          const nextList = normalized.isDefault
            ? filtered.map((a) =>
                a.ownerMobile === normalized.ownerMobile
                  ? { ...a, isDefault: false }
                  : a
              )
            : filtered;
          return {
            savedAddresses: [normalized, ...nextList],
          };
        });
        if (isApiEnabled()) {
          const payload = {
            label: addr.label,
            full_name: addr.fullName,
            mobile: addr.mobile,
            province: addr.province,
            city: addr.city,
            address: addr.address,
            postal_code: addr.postalCode,
            is_default: Boolean(addr.isDefault),
          };
          runApiSync(async () => {
            const saved = isNumericId(addr.id)
              ? await apiRequest<Record<string, unknown>>(`/me/addresses/${addr.id}`, { method: 'PUT', body: payload })
              : await apiRequest<Record<string, unknown>>('/me/addresses', { method: 'POST', body: payload });
            const mapped = mapApiAddress(saved);
            set((s) => ({
              savedAddresses: s.savedAddresses.map((a) => (a.id === addr.id ? mapped : a)),
            }));
          });
        }
      },

      deleteSavedAddress: (addressId) => {
        set((state) => ({
          savedAddresses: state.savedAddresses.filter((a) => a.id !== addressId),
        }));
        if (isNumericId(addressId)) {
          runApiSync(() => apiRequest(`/me/addresses/${addressId}`, { method: 'DELETE' }));
        }
      },

      replaceMediaUrlReferences: (oldUrl, newUrl) => {
        if (!oldUrl || !newUrl || oldUrl === newUrl) return;
        set((state) => ({
          products: replaceStringDeep(state.products, oldUrl, newUrl),
          categories: replaceStringDeep(state.categories, oldUrl, newUrl),
          brands: replaceStringDeep(state.brands, oldUrl, newUrl),
          blogPosts: replaceStringDeep(state.blogPosts, oldUrl, newUrl),
          cms: replaceStringDeep(state.cms, oldUrl, newUrl),
          customPages: replaceStringDeep(state.customPages, oldUrl, newUrl),
          mediaAssets: state.mediaAssets.map((m) =>
            m.url === oldUrl ? { ...m, url: newUrl } : m
          ),
        }));
      },

      restoreFromTrash: (trashId) => {
        const entry = useOpsActivityStore
          .getState()
          .trashItems.find((t) => t.id === trashId);
        if (!entry) return false;
        const snap = entry.snapshot;
        set((state) => {
          switch (entry.entityType) {
            case 'product': {
              const p = snap as Product;
              const nextProducts = [
                p,
                ...state.products.filter((x) => x.id !== p.id),
              ];
              return {
                products: nextProducts,
                categories: recalculateCategoryCounts(state.categories, nextProducts),
              };
            }
            case 'category': {
              const c = snap as Category;
              return {
                categories: [
                  ...state.categories.filter((x) => x.id !== c.id),
                  c,
                ],
              };
            }
            case 'brand': {
              const b = snap as BrandItem;
              return {
                brands: [...state.brands.filter((x) => x.name !== b.name), b],
              };
            }
            case 'post': {
              const bp = snap as BlogPost;
              return {
                blogPosts: [
                  bp,
                  ...state.blogPosts.filter((x) => x.id !== bp.id),
                ],
              };
            }
            case 'page': {
              const pg = snap as CustomPage;
              return {
                customPages: [
                  pg,
                  ...state.customPages.filter((x) => x.id !== pg.id),
                ],
              };
            }
            case 'coupon': {
              const cp = snap as CouponRule;
              return {
                coupons: [cp, ...state.coupons.filter((x) => x.id !== cp.id)],
              };
            }
            case 'review': {
              const rv = snap as Review;
              return {
                reviews: [rv, ...state.reviews.filter((x) => x.id !== rv.id)],
              };
            }
            case 'question': {
              const pq = snap as ProductQuestion;
              return {
                productQuestions: [
                  pq,
                  ...state.productQuestions.filter((x) => x.id !== pq.id),
                ],
              };
            }
            case 'form': {
              const frm = snap as CustomFormDefinition;
              return {
                customForms: [
                  frm,
                  ...state.customForms.filter((x) => x.id !== frm.id),
                ],
              };
            }
            default:
              return {};
          }
        });
        useOpsActivityStore.getState().removeTrashEntry(trashId);
        return true;
      },

      updateCms: (updater) =>
        set((state) => {
          const next = updater(state.cms);
          let syncedRules = next.rules;
          let syncedCarriers = next.shippingCarriers;

          if (
            next.rules !== state.cms.rules &&
            next.shippingCarriers === state.cms.shippingCarriers
          ) {
            syncedCarriers = next.shippingCarriers.map((c) => {
              if (c.id === 'pishtaz') return { ...c, cost: next.rules.pishtazCost };
              if (c.id === 'tipax') return { ...c, cost: next.rules.tipaxCost };
              return c;
            });
          } else if (
            next.shippingCarriers !== state.cms.shippingCarriers &&
            next.rules === state.cms.rules
          ) {
            const pCost =
              next.shippingCarriers.find((c) => c.id === 'pishtaz')?.cost ??
              next.rules.pishtazCost;
            const tCost =
              next.shippingCarriers.find((c) => c.id === 'tipax')?.cost ??
              next.rules.tipaxCost;
            syncedRules = {
              ...next.rules,
              pishtazCost: pCost,
              tipaxCost: tCost,
            };
          }

          return {
            cms: {
              ...next,
              rules: syncedRules,
              shippingCarriers: syncedCarriers,
            },
          };
        }),

      reorderHomeSection: (index, direction) =>
        set((state) => {
          const list = [...state.cms.homeSections];
          const swapIndex = direction === 'up' ? index - 1 : index + 1;
          if (swapIndex < 0 || swapIndex >= list.length) return state;
          [list[index], list[swapIndex]] = [list[swapIndex], list[index]];
          return { cms: { ...state.cms, homeSections: list } };
        }),

      createOrderFromCheckout: (payload) => {
        const state = get();
        const orderNumber = String(Math.floor(130000 + state.orders.length * 17 + 1));
        const matchedGw = state.cms.paymentGateways?.find(
          (g) => g.code === payload.gateway
        );
        const matchedCarrier = state.cms.shippingCarriers?.find(
          (c) => c.id === payload.shippingMethod
        );
        const feePct = matchedGw
          ? matchedGw.feePct
          : payload.gateway === 'snapppay'
          ? state.cms.rules.snappPayFeePct
          : state.cms.rules.gatewayFeePct;
        const vatPct = state.cms.rules.vatPct;
        const vatAmount = Math.round((payload.total * vatPct) / (100 + vatPct));
        const gatewayFee = Math.round((payload.total * feePct) / 100);

        const items = payload.items.map((ci) => {
          const liveProd =
            state.products.find((p) => p.id === ci.product.id) || ci.product;
          return {
            productId: ci.product.id,
            title: ci.product.title,
            sku: ci.product.slug.slice(0, 12).toUpperCase(),
            shadeId: ci.selectedShade?.id,
            shadeName: ci.selectedShade?.name,
            volumeId: ci.selectedVolume?.id,
            volumeSize: ci.selectedVolume?.size,
            qty: ci.quantity,
            unitPrice: ci.unitPrice,
            unitCogs: getProductCogs(liveProd),
            thumbnail: ci.product.thumbnail,
          };
        });

        const newOrder: AdminOrder = {
          id: `ord-${orderNumber}`,
          orderNumber,
          createdAt: getNowShamsiLabel(),
          createdAtIso: getTodayIso(),
          customerName: payload.customerInfo.fullName,
          mobile: payload.customerInfo.mobile,
          email: payload.customerInfo.email,
          province: payload.customerInfo.province,
          city: payload.customerInfo.city,
          address: payload.customerInfo.address,
          postalCode: payload.customerInfo.postalCode,
          items,
          subtotal: payload.subtotal,
          discount: payload.discount,
          couponCode: payload.couponCode || undefined,
          shippingCost: payload.shippingCost,
          vatAmount,
          gatewayFee,
          total: payload.total,
          paymentMethod: payload.paymentMethod,
          gateway: payload.gateway,
          gatewayTitle: matchedGw?.title,
          shippingMethod: payload.shippingMethod,
          shippingTitle: matchedCarrier?.name,
          status: 'pending',
          trackingCode: '',
          notes: payload.customerInfo.notes,
          settlementStatus:
            payload.gateway === 'card_to_card' || payload.gateway === 'cod'
              ? 'pending'
              : 'settled',
          stockRestored: false,
          source: 'checkout',
        };

        // Decrement product, shade, and volume stock in real time
        const nextProducts = state.products.map((prod) => {
          const orderedForProd = payload.items.filter((i) => i.product.id === prod.id);
          if (orderedForProd.length === 0) return prod;
          const totalQty = orderedForProd.reduce((sum, i) => sum + i.quantity, 0);
          const nextStock = Math.max(0, prod.stockCount - totalQty);
          const nextShades = prod.shades?.map((sh) => {
            const qtyForShade = orderedForProd
              .filter((i) => i.selectedShade?.id === sh.id)
              .reduce((s, i) => s + i.quantity, 0);
            return qtyForShade > 0
              ? { ...sh, stock: Math.max(0, sh.stock - qtyForShade) }
              : sh;
          });
          const nextVolumes = prod.volumes?.map((vol) => {
            const qtyForVol = orderedForProd
              .filter((i) => i.selectedVolume?.id === vol.id)
              .reduce((s, i) => s + i.quantity, 0);
            return qtyForVol > 0
              ? { ...vol, stock: Math.max(0, vol.stock - qtyForVol) }
              : vol;
          });
          return {
            ...prod,
            stockCount: nextStock,
            inStock: nextStock > 0,
            shades: nextShades,
            volumes: nextVolumes,
          };
        });

        // Increment coupon redemptions if applied
        const nextCoupons = payload.couponCode
          ? state.coupons.map((c) =>
              c.code.toUpperCase() === payload.couponCode?.toUpperCase()
                ? { ...c, usedCount: c.usedCount + 1 }
                : c
            )
          : state.coupons;

        set({
          orders: [newOrder, ...state.orders],
          products: nextProducts,
          categories: recalculateCategoryCounts(state.categories, nextProducts),
          coupons: nextCoupons,
        });

        const hooks = get().webhooks;
        fireStoreWebhooks(hooks, 'order.created', {
          customer: {
            name: newOrder.customerName,
            mobile: newOrder.mobile,
            email: newOrder.email,
            city: newOrder.city,
          },
          items: newOrder.items,
          totals: {
            subtotal: newOrder.subtotal,
            shippingCost: newOrder.shippingCost,
            discount: newOrder.discount,
            vatAmount: newOrder.vatAmount,
            total: newOrder.total,
          },
          meta: {
            orderId: newOrder.id,
            orderNumber: newOrder.orderNumber,
            gateway: newOrder.gateway,
            shippingMethod: newOrder.shippingMethod,
          },
        });
        nextProducts
          .filter((np) => payload.items.some((ci) => ci.product.id === np.id) && np.stockCount <= 5)
          .forEach((lp) => {
            fireStoreWebhooks(hooks, 'product.low_stock', {
              meta: { productId: lp.id, slug: lp.slug, title: lp.title },
              totals: { stockCount: lp.stockCount },
            });
          });

        return newOrder;
      },

      updateOrderStatus: (orderId, status) => {
        const state = get();
        const target = state.orders.find((o) => o.id === orderId);
        if (!target) return;
        const previousStatus = target.status;
        const shouldRestore =
          (status === 'cancelled' || status === 'returned') && !target.stockRestored;

        let nextProducts = state.products;
        let nextCoupons = state.coupons;
        let nextCategories = state.categories;
        let nextStockAlerts = state.stockAlerts;

        if (shouldRestore) {
          const restored = applyOrderStockRestore(
            target,
            state.products,
            state.coupons
          );
          nextProducts = restored.nextProducts;
          nextCoupons = restored.nextCoupons;
          nextCategories = recalculateCategoryCounts(state.categories, nextProducts);
          nextProducts.forEach((np) => {
            const prevP = state.products.find((p) => p.id === np.id);
            nextStockAlerts = syncStockAlertReadiness(nextStockAlerts, np, prevP);
          });
        }
        const newlyReady = nextStockAlerts.filter(
          (al, idx) => al.status === 'ready' && state.stockAlerts[idx]?.status === 'waiting'
        );

        set({
          products: nextProducts,
          coupons: nextCoupons,
          categories: nextCategories,
          stockAlerts: nextStockAlerts,
          orders: state.orders.map((o) =>
            o.id === orderId
              ? {
                  ...o,
                  status,
                  stockRestored: shouldRestore ? true : o.stockRestored,
                  customerRequest:
                    shouldRestore && o.customerRequest?.status === 'pending'
                      ? { ...o.customerRequest, status: 'approved' }
                      : o.customerRequest,
                }
              : o
          ),
        });

        const hooks = get().webhooks;
        fireStoreWebhooks(hooks, 'order.status_changed', {
          customer: { name: target.customerName, mobile: target.mobile, city: target.city },
          totals: { total: target.total },
          meta: {
            orderId: target.id,
            orderNumber: target.orderNumber,
            previousStatus,
            newStatus: status,
          },
        });
        newlyReady.forEach((al) => {
          fireStoreWebhooks(hooks, 'stock_alert.ready', {
            customer: { mobile: al.contact },
            meta: { alertId: al.id, productId: al.productId, productTitle: al.productTitle },
          });
        });

        if (isNumericId(orderId)) {
          runApiSync(() =>
            apiRequest(`/admin/orders/${orderId}`, { method: 'PATCH', body: { status } })
          );
        }
      },

      updateOrderTracking: (orderId, trackingCode, settlementStatus, notes) => {
        set((state) => ({
          orders: state.orders.map((o) =>
            o.id === orderId
              ? {
                  ...o,
                  trackingCode,
                  settlementStatus: settlementStatus ?? o.settlementStatus,
                  notes: notes ?? o.notes,
                }
              : o
          ),
        }));
        if (isNumericId(orderId)) {
          runApiSync(() =>
            apiRequest(`/admin/orders/${orderId}`, {
              method: 'PATCH',
              body: {
                tracking_code: trackingCode,
                ...(settlementStatus ? { settlement_status: settlementStatus } : {}),
                ...(notes !== undefined ? { notes } : {}),
              },
            })
          );
        }
      },

      submitOrderCancelReturnRequest: (orderId, type, reason) => {
        set((state) => ({
          orders: state.orders.map((o) =>
            o.id === orderId
              ? {
                  ...o,
                  customerRequest: {
                    type,
                    reason: reason.trim(),
                    requestedAt: getNowShamsiLabel(),
                    status: 'pending',
                  },
                }
              : o
          ),
        }));
        if (isNumericId(orderId)) {
          runApiSync(() =>
            apiRequest(`/me/orders/${orderId}/cancel-return`, {
              method: 'POST',
              body: { type, reason: reason.trim() },
            })
          );
        }
      },

      resolveOrderCancelReturnRequest: (orderId, decision, adminResponse) => {
        const current = get().orders.find((o) => o.id === orderId);
        if (!current?.customerRequest) return;
        if (decision === 'approved') {
          const targetStatus: AdminOrderStatus =
            current.customerRequest.type === 'cancel' ? 'cancelled' : 'returned';
          set((state) => ({
            orders: state.orders.map((o) =>
              o.id === orderId && o.customerRequest
                ? {
                    ...o,
                    customerRequest: {
                      ...o.customerRequest,
                      status: 'approved',
                      adminResponse,
                    },
                  }
                : o
            ),
          }));
          get().updateOrderStatus(orderId, targetStatus);
        } else {
          set((state) => ({
            orders: state.orders.map((o) =>
              o.id === orderId && o.customerRequest
                ? {
                    ...o,
                    customerRequest: {
                      ...o.customerRequest,
                      status: 'rejected',
                      adminResponse,
                    },
                  }
                : o
            ),
          }));
        }
      },

      upsertCoupon: (coupon) => {
        const cleaned: CouponRule = {
          ...coupon,
          code: coupon.code.trim().toUpperCase(),
        };
        set((state) => {
          const exists = state.coupons.some((c) => c.id === cleaned.id);
          return {
            coupons: exists
              ? state.coupons.map((c) => (c.id === cleaned.id ? cleaned : c))
              : [cleaned, ...state.coupons],
          };
        });
        const couponPayload = {
          code: cleaned.code,
          type: cleaned.type,
          value: cleaned.value,
          min_order_amount: cleaned.minOrderAmount,
          max_uses: cleaned.maxUses,
          active: cleaned.active,
          expires_at: cleaned.expiresAt || null,
          description: cleaned.description || null,
        };
        runApiSync(async () => {
          const saved = isNumericId(cleaned.id)
            ? await apiRequest<Record<string, unknown>>(`/admin/coupons/${cleaned.id}`, { method: 'PUT', body: couponPayload })
            : await apiRequest<Record<string, unknown>>('/admin/coupons', { method: 'POST', body: couponPayload });
          const mapped = mapApiCoupon(saved);
          set((s) => ({
            coupons: s.coupons.map((c) => (c.id === cleaned.id || c.code === mapped.code ? mapped : c)),
          }));
        });
      },

      duplicateCoupon: (couponId) => {
        const orig = get().coupons.find((c) => c.id === couponId);
        if (!orig) return null;
        const cloned: CouponRule = {
          ...orig,
          id: `cpn-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
          code: `${orig.code}_COPY`,
          usedCount: 0,
          active: false,
        };
        set((state) => ({ coupons: [cloned, ...state.coupons] }));
        return cloned;
      },

      deleteCoupon: (couponId) => {
        set((state) => {
          const target = state.coupons.find((c) => c.id === couponId);
          if (target) {
            useOpsActivityStore.getState().moveToTrash({
              entityType: 'coupon',
              originalId: target.id,
              title: target.code,
              subtitle: target.description,
              snapshot: target,
            });
          }
          return {
            coupons: state.coupons.filter((c) => c.id !== couponId),
          };
        });
        if (isNumericId(couponId)) {
          runApiSync(() => apiRequest(`/admin/coupons/${couponId}`, { method: 'DELETE' }));
        }
      },

      addLedgerEntry: async (entry) => {
        if (isApiEnabled()) {
          const saved = await apiRequest<Record<string, unknown>>('/admin/ledger', {
            method: 'POST',
            body: {
              date_label: entry.date,
              iso_date: entry.isoDate,
              type: entry.type,
              category: entry.category,
              title: entry.title,
              amount: entry.amount,
              method: entry.method,
              reference: entry.reference || null,
              note: entry.note || null,
            },
          });
          const mapped = mapApiLedger(saved);
          await adminHydration?.pending;
          set((s) => ({ ledgerEntries: [mapped, ...s.ledgerEntries.filter((entry) => entry.id !== mapped.id)] }));
          return;
        }
        set((state) => ({
          ledgerEntries: [{ ...entry, id: `led-${Date.now()}` }, ...state.ledgerEntries],
        }));
      },

      deleteLedgerEntry: async (entryId) => {
        if (isApiEnabled()) {
          await apiRequest(`/admin/ledger/${encodeURIComponent(entryId)}`, { method: 'DELETE' });
          await adminHydration?.pending;
        }
        set((state) => ({
          ledgerEntries: state.ledgerEntries.filter((e) => e.id !== entryId),
        }));
      },

      updateSeo: (updater) => set((state) => ({ seo: updater(state.seo) })),

      upsertSeoPage: (page) =>
        set((state) => {
          const exists = state.seo.pages.some((p) => p.path === page.path);
          return {
            seo: {
              ...state.seo,
              pages: exists
                ? state.seo.pages.map((p) => (p.path === page.path ? page : p))
                : [...state.seo.pages, page],
            },
          };
        }),

      upsertRedirect: (redirect) => {
        set((state) => {
          const exists = state.seo.redirects.some((r) => r.id === redirect.id);
          return {
            seo: {
              ...state.seo,
              redirects: exists
                ? state.seo.redirects.map((r) =>
                    r.id === redirect.id ? redirect : r
                  )
                : [redirect, ...state.seo.redirects],
            },
          };
        });
        runApiSync(() =>
          apiRequest('/admin/seo/redirects', {
            method: 'POST',
            body: { from_path: redirect.from, to_path: redirect.to, status_code: 301, active: redirect.active },
          })
        );
      },

      deleteRedirect: (redirectId) => {
        set((state) => ({
          seo: {
            ...state.seo,
            redirects: state.seo.redirects.filter((r) => r.id !== redirectId),
          },
        }));
        if (isNumericId(redirectId)) {
          runApiSync(() => apiRequest(`/admin/seo/redirects/${redirectId}`, { method: 'DELETE' }));
        }
      },

      upsertCustomerNote: (note) => {
        const normKey = normalizeMobileNumber(note.mobile) || note.mobile;
        set((state) => {
          const idx = state.customerNotes.findIndex(
            (n) => (normalizeMobileNumber(n.mobile) || n.mobile) === normKey
          );
          const normalizedNote = { ...note, mobile: normKey };
          return {
            customerNotes:
              idx >= 0
                ? state.customerNotes.map((n, i) => (i === idx ? normalizedNote : n))
                : [...state.customerNotes, normalizedNote],
          };
        });
        runApiSync(() =>
          apiRequest(`/admin/customers/${encodeURIComponent(normKey)}/crm-note`, {
            method: 'PUT',
            body: { skin_type: note.skinType || null, tags: note.tags ?? [], note: note.note || null },
          })
        );
      },

      setProductsBatch: (products) => {
        const prevState = get();
        const lowThreshold = 5;
        let nextAlerts = prevState.stockAlerts;
        const changedPairs: Array<{ prev?: Product; next: Product }> = [];
        products.forEach((np) => {
          const prev = prevState.products.find((p) => p.id === np.id);
          nextAlerts = syncStockAlertReadiness(nextAlerts, np, prev);
          if (prev !== np) {
            changedPairs.push({ prev, next: np });
          }
        });
        set((state) => ({
          products,
          categories: recalculateCategoryCounts(state.categories, products),
          stockAlerts: nextAlerts,
        }));
        const hooks = get().webhooks;
        changedPairs.forEach(({ prev, next }) => {
          fireStoreWebhooks(hooks, prev ? 'product.updated' : 'product.created', {
            meta: {
              productId: next.id,
              slug: next.slug,
              title: next.title,
              salePrice: next.salePrice,
              stockCount: next.stockCount,
            },
          });
          if (next.stockCount <= lowThreshold) {
            fireStoreWebhooks(hooks, 'product.low_stock', {
              meta: { productId: next.id, title: next.title, stockCount: next.stockCount },
            });
          }
          if ((prev?.stockCount ?? 0) <= 0 && next.stockCount > 0) {
            fireStoreWebhooks(hooks, 'stock_alert.ready', {
              meta: { productId: next.id, title: next.title, stockCount: next.stockCount },
            });
          }
        });
      },

      setCategoriesBatch: (categories) => {
        const prevCats = get().categories;
        set({ categories });
        const hooks = get().webhooks;
        categories.forEach((cat) => {
          const prev = prevCats.find((c) => c.id === cat.id);
          if (prev !== cat) {
            fireStoreWebhooks(hooks, 'category.updated', {
              meta: { categoryId: cat.id, slug: cat.slug, title: cat.title },
            });
          }
        });
      },

      setBrandsBatch: (brands) => set({ brands }),

      setPostsBatch: (blogPosts) => {
        const prevPosts = get().blogPosts;
        set({ blogPosts });
        const hooks = get().webhooks;
        blogPosts.forEach((post) => {
          const prev = prevPosts.find((p) => p.id === post.id);
          if (
            prev !== post &&
            (!post.publishStatus || post.publishStatus === 'published')
          ) {
            fireStoreWebhooks(hooks, 'post.published', {
              meta: {
                postId: post.id,
                slug: post.slug,
                title: post.title,
                category: post.category,
              },
            });
          }
        });
      },

      setCouponsBatch: (coupons) => set({ coupons }),

      setOrdersBatch: (orders) => set({ orders }),

      upsertCustomForm: (form) =>
        set((state) => {
          const exists = state.customForms.some((f) => f.id === form.id);
          return {
            customForms: exists
              ? state.customForms.map((f) => (f.id === form.id ? form : f))
              : [form, ...state.customForms],
          };
        }),

      duplicateCustomForm: (formId) => {
        const state = get();
        const orig = state.customForms.find((f) => f.id === formId);
        if (!orig) return null;
        const copySlug = uniqueCopySlug(
          orig.slug,
          state.customForms.map((f) => f.slug)
        );
        const copy: CustomFormDefinition = {
          ...JSON.parse(JSON.stringify(orig)),
          id: `frm-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
          slug: copySlug,
          title: `${orig.title} (کپی)`,
          status: 'paused',
          updatedAt: getNowShamsiLabel().split('|')[0].trim(),
        };
        set((s) => ({ customForms: [copy, ...s.customForms] }));
        return copy;
      },

      deleteCustomForm: (formId) =>
        set((state) => {
          const target = state.customForms.find((f) => f.id === formId);
          if (target) {
            useOpsActivityStore.getState().moveToTrash({
              entityType: 'form',
              originalId: target.id,
              title: target.title,
              subtitle: `/form/${target.slug}`,
              snapshot: target,
            });
          }
          return {
            customForms: state.customForms.filter((f) => f.id !== formId),
          };
        }),

      submitCustomForm: (formSlug, data) => {
        const state = get();
        const form = state.customForms.find((f) => f.slug === formSlug);
        if (!form || form.status !== 'active') return null;
        const createdAt = getNowShamsiLabel();
        const submission: FormSubmission = {
          id: `fsub-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
          formId: form.id,
          formSlug: form.slug,
          formTitle: form.title,
          data,
          status: 'unread',
          createdAt,
        };
        const bridgeContact: ContactSubmission[] =
          form.slug === 'contact'
            ? [
                {
                  id: submission.id,
                  name: String(data.name || data.fullName || 'کاربر سایت'),
                  phone: String(data.phone || data.mobile || '-'),
                  note: String(data.note || data.message || '-'),
                  createdAt,
                  status: 'unread',
                },
                ...state.contactSubmissions,
              ]
            : state.contactSubmissions;

        set({
          formSubmissions: [submission, ...state.formSubmissions],
          contactSubmissions: bridgeContact,
        });
        fireStoreWebhooks(
          get().webhooks,
          'form.submitted',
          {
            meta: {
              submissionId: submission.id,
              formId: form.id,
              formSlug: form.slug,
              formTitle: form.title,
            },
            data,
          },
          form.webhookIds
        );
        runApiSync(() =>
          apiRequest(`/forms/${encodeURIComponent(form.slug)}/submit`, {
            method: 'POST',
            body: { data },
          })
        );
        return submission;
      },

      updateFormSubmissionStatus: (submissionId, status, adminNote) =>
        set((state) => ({
          formSubmissions: state.formSubmissions.map((s) =>
            s.id === submissionId
              ? { ...s, status, adminNote: adminNote ?? s.adminNote }
              : s
          ),
          contactSubmissions: state.contactSubmissions.map((c) =>
            c.id === submissionId
              ? {
                  ...c,
                  status:
                    status === 'resolved'
                      ? 'replied'
                      : status === 'in_progress'
                      ? 'read'
                      : 'unread',
                  adminNote: adminNote ?? c.adminNote,
                }
              : c
          ),
        })),

      deleteFormSubmission: (submissionId) =>
        set((state) => ({
          formSubmissions: state.formSubmissions.filter((s) => s.id !== submissionId),
          contactSubmissions: state.contactSubmissions.filter((c) => c.id !== submissionId),
        })),

      upsertWebhook: (hook) => {
        set((state) => {
          const exists = state.webhooks.some((w) => w.id === hook.id);
          return {
            webhooks: exists
              ? state.webhooks.map((w) => (w.id === hook.id ? hook : w))
              : [hook, ...state.webhooks],
          };
        });
        runApiSync(() =>
          apiRequest('/admin/webhooks', {
            method: 'POST',
            body: {
              name: hook.name,
              url: hook.url,
              active: hook.active,
              events: hook.events,
              format: hook.format,
              included_sections: ['order', 'customer', 'items'],
              custom_headers: hook.customHeaders,
              retry_count: hook.retryCount,
              secret_token: hook.secretToken || null,
            },
          })
        );
      },

      deleteWebhook: (hookId) => {
        set((state) => ({
          webhooks: state.webhooks.filter((w) => w.id !== hookId),
        }));
        if (isNumericId(hookId)) {
          runApiSync(() => apiRequest(`/admin/webhooks/${hookId}`, { method: 'DELETE' }));
        }
      },

      upsertRole: (role) =>
        set((state) => {
          const exists = state.roles.some((r) => r.id === role.id);
          return {
            roles: exists
              ? state.roles.map((r) => (r.id === role.id ? role : r))
              : [...state.roles, role],
          };
        }),

      deleteRole: (roleId) =>
        set((state) => ({
          roles: state.roles.filter((r) => r.id !== roleId || Boolean(r.isSystem)),
        })),

      upsertManagedUser: (user) => {
        const exists = get().managedUsers.some((u) => u.id === user.id);
        set((state) => ({
          managedUsers: exists
            ? state.managedUsers.map((u) => (u.id === user.id ? user : u))
            : [user, ...state.managedUsers],
        }));
        if (!exists) {
          fireStoreWebhooks(get().webhooks, 'user.created', {
            customer: { name: user.name, mobile: user.mobile, email: user.email },
            meta: { userId: user.id, kind: user.kind, roleId: user.roleId, status: user.status },
          });
        }
        runApiSync(async () => {
          const payload = mapApiManagedUserToPayload(user);
          const saved = isNumericId(user.id)
            ? await apiRequest<Record<string, unknown>>(`/admin/users/${user.id}`, { method: 'PUT', body: payload })
            : await apiRequest<Record<string, unknown>>('/admin/users', { method: 'POST', body: payload });
          const mapped = mapApiUserToManagedUser(saved);
          set((s) => ({
            managedUsers: s.managedUsers.map((u) => (u.id === user.id || u.username === mapped.username ? mapped : u)),
          }));
        });
      },

      deleteManagedUser: (userId) =>
        set((state) => ({
          managedUsers: state.managedUsers.filter(
            (u) => u.id !== userId || u.id === 'adm-1'
          ),
        })),

      exportSnapshotJson: () => {
        const s = get();
        return JSON.stringify(
          {
            exportedAt: new Date().toISOString(),
            products: s.products,
            categories: s.categories,
            brands: s.brands,
            blogPosts: s.blogPosts,
            reviews: s.reviews,
            cms: s.cms,
            orders: s.orders,
            coupons: s.coupons,
            ledgerEntries: s.ledgerEntries,
            seo: s.seo,
            customerNotes: s.customerNotes,
            customPages: s.customPages,
            mediaAssets: s.mediaAssets,
            ctaTemplates: s.ctaTemplates,
            contactSubmissions: s.contactSubmissions,
            stockAlerts: s.stockAlerts,
            productQuestions: s.productQuestions,
            savedAddresses: s.savedAddresses,
            customForms: s.customForms,
            formSubmissions: s.formSubmissions,
            webhooks: s.webhooks,
            managedUsers: s.managedUsers,
            roles: s.roles,
          },
          null,
          2
        );
      },

      importSnapshotJson: (raw, options) => {
        try {
          const parsed = JSON.parse(raw);
          if (!parsed || !Array.isArray(parsed.products) || !parsed.cms) {
            return { ok: false, error: 'ساختار فایل بکاپ JSON نامعتبر است.' };
          }
          const current = get();
          set({
            products: parsed.products,
            categories: parsed.categories || CATEGORIES,
            brands: parsed.brands || BRANDS,
            blogPosts: parsed.blogPosts || seedPostsWithDefaults(),
            reviews: parsed.reviews || seedReviewsWithDefaults(),
            cms: mergeCmsWithDefaults(parsed.cms),
            orders: parsed.orders || INITIAL_ORDERS,
            coupons: parsed.coupons || INITIAL_COUPONS,
            ledgerEntries: parsed.ledgerEntries || INITIAL_LEDGER,
            seo: mergeSeoWithDefaults(parsed.seo),
            customerNotes: parsed.customerNotes || INITIAL_CUSTOMER_NOTES,
            customPages: parsed.customPages || INITIAL_CUSTOM_PAGES,
            mediaAssets: parsed.mediaAssets || INITIAL_MEDIA_ASSETS,
            ctaTemplates: parsed.ctaTemplates || INITIAL_CTA_TEMPLATES,
            contactSubmissions:
              parsed.contactSubmissions || INITIAL_CONTACT_SUBMISSIONS,
            stockAlerts: parsed.stockAlerts || INITIAL_STOCK_ALERTS,
            productQuestions:
              parsed.productQuestions || INITIAL_PRODUCT_QUESTIONS,
            savedAddresses: parsed.savedAddresses || INITIAL_SAVED_ADDRESSES,
            customForms: parsed.customForms || INITIAL_CUSTOM_FORMS,
            formSubmissions:
              parsed.formSubmissions || INITIAL_FORM_SUBMISSIONS,
            webhooks: parsed.webhooks || INITIAL_WEBHOOKS,
            managedUsers:
              options?.includeUsersAndRoles && Array.isArray(parsed.managedUsers)
                ? parsed.managedUsers
                : current.managedUsers,
            roles:
              options?.includeUsersAndRoles && Array.isArray(parsed.roles)
                ? parsed.roles
                : current.roles,
          });
          return { ok: true };
        } catch {
          return { ok: false, error: 'خطا در خواندن فایل JSON.' };
        }
      },

      resetToDefaults: (options) =>
        set((state) => ({
          products: seedProductsWithDefaults(),
          categories: CATEGORIES,
          brands: BRANDS,
          blogPosts: seedPostsWithDefaults(),
          reviews: seedReviewsWithDefaults(),
          cms: INITIAL_CMS,
          orders: INITIAL_ORDERS,
          coupons: INITIAL_COUPONS,
          ledgerEntries: INITIAL_LEDGER,
          seo: INITIAL_SEO,
          customerNotes: INITIAL_CUSTOMER_NOTES,
          customPages: INITIAL_CUSTOM_PAGES,
          mediaAssets: INITIAL_MEDIA_ASSETS,
          ctaTemplates: INITIAL_CTA_TEMPLATES,
          contactSubmissions: INITIAL_CONTACT_SUBMISSIONS,
          stockAlerts: INITIAL_STOCK_ALERTS,
          productQuestions: INITIAL_PRODUCT_QUESTIONS,
          savedAddresses: INITIAL_SAVED_ADDRESSES,
          customForms: INITIAL_CUSTOM_FORMS,
          formSubmissions: INITIAL_FORM_SUBMISSIONS,
          webhooks: INITIAL_WEBHOOKS,
          managedUsers: options?.includeUsersAndRoles
            ? INITIAL_MANAGED_USERS
            : state.managedUsers,
          roles: options?.includeUsersAndRoles ? INITIAL_ROLES : state.roles,
        })),
    }),
    {
      name: 'beauty-land-ops-v2',
      partialize: () => ({}),
      merge: (persistedState, currentState) => {
        const persisted = (persistedState || {}) as Partial<StorefrontState>;
        const normalizeCategoryIcon = (cat: Category): Category => {
          const icon = cat.iconImg || '';
          const match = icon.match(/^\/dow-assets\/category-(makeup|skin|hair|sun|body|eyes|hygiene)\.png$/);
          if (!match) return cat;
          return { ...cat, iconImg: `/dow-assets/category-icon-${match[1]}.png` };
        };
        return {
          ...currentState,
          ...persisted,
          categories: persisted.categories
            ? persisted.categories.map(normalizeCategoryIcon)
            : currentState.categories,
          cms: mergeCmsWithDefaults(persisted.cms),
          seo: mergeSeoWithDefaults(persisted.seo),
          customPages: persisted.customPages || currentState.customPages,
          mediaAssets: persisted.mediaAssets || currentState.mediaAssets,
          ctaTemplates: persisted.ctaTemplates || currentState.ctaTemplates,
          contactSubmissions:
            persisted.contactSubmissions || currentState.contactSubmissions,
          stockAlerts: persisted.stockAlerts || currentState.stockAlerts,
          productQuestions:
            persisted.productQuestions || currentState.productQuestions,
          savedAddresses: persisted.savedAddresses || currentState.savedAddresses,
          customForms: persisted.customForms || currentState.customForms,
          formSubmissions: persisted.formSubmissions || currentState.formSubmissions,
          webhooks: persisted.webhooks || currentState.webhooks,
          managedUsers: persisted.managedUsers || currentState.managedUsers,
          roles: persisted.roles || currentState.roles,
        };
      },
    }
  )
);
