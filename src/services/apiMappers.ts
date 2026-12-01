import { resolveApiAssetUrl } from './apiClient';
import { appearanceSections } from './cmsAppearance';
import {
  AdminOrder,
  AdminPermission,
  BlogPost,
  BrandItem,
  CartItem,
  Category,
  CmsConfig,
  ContactSubmission,
  CouponRule,
  CtaTemplate,
  CustomPage,
  LedgerEntry,
  ManagedUser,
  MediaAsset,
  PaymentGatewayConfig,
  Product,
  ProductQuestion,
  Review,
  SavedAddress,
  SeoSettings,
  ShippingCarrierConfig,
  StockAlertRequest,
  UserProfile,
  WebhookEndpoint,
} from '@/types';

type Rec = Record<string, unknown>;

const asStr = (v: unknown, fallback = ''): string => (typeof v === 'string' ? v : fallback);
const asNum = (v: unknown, fallback = 0): number =>
  typeof v === 'number' && Number.isFinite(v) ? v : typeof v === 'string' && v !== '' && !Number.isNaN(Number(v)) ? Number(v) : fallback;
const asBool = (v: unknown, fallback = false): boolean => (typeof v === 'boolean' ? v : fallback);
const asStrArr = (v: unknown): string[] =>
  Array.isArray(v) ? v.filter((x): x is string => typeof x === 'string') : [];

const ROLE_TO_FRONTEND_ROLE_ID: Record<string, string> = {
  super_admin: 'role-super-admin',
  store_manager: 'role-catalog-manager',
  fulfillment_operator: 'role-order-operator',
  accountant: 'role-accountant',
  content_editor: 'role-editor',
  support_agent: 'role-support',
  customer: 'role-customer',
};

const FRONTEND_ROLE_ID_TO_BACKEND: Record<string, string> = {
  'role-super-admin': 'super_admin',
  'role-catalog-manager': 'store_manager',
  'role-order-operator': 'fulfillment_operator',
  'role-accountant': 'accountant',
  'role-editor': 'content_editor',
  'role-support': 'support_agent',
  'role-customer': 'customer',
};

export function mapBackendRoleToFrontendId(backendRole: string): string {
  return ROLE_TO_FRONTEND_ROLE_ID[backendRole] || `role-${backendRole}`;
}

export function mapFrontendRoleIdToBackend(roleId: string): string {
  return FRONTEND_ROLE_ID_TO_BACKEND[roleId] || 'support_agent';
}

export function mapBackendPermissionsToFrontend(
  backendRole: string,
  backendPerms: string[] = []
): AdminPermission[] {
  if (backendRole === 'super_admin') {
    return [
      'overview',
      'posts.manage',
      'pages.manage',
      'media.manage',
      'catalog.read',
      'catalog.write',
      'catalog.bulk',
      'orders.read',
      'orders.write',
      'coupons.manage',
      'feedback.manage',
      'forms.manage',
      'appearance.manage',
      'payments_accounting',
      'seo_growth',
      'webhooks.manage',
      'users_roles.manage',
      'settings_danger',
    ];
  }

  const out = new Set<AdminPermission>();
  const direct: AdminPermission[] = [
    'overview',
    'posts.manage',
    'pages.manage',
    'media.manage',
    'catalog.read',
    'catalog.write',
    'catalog.bulk',
    'orders.read',
    'coupons.manage',
    'forms.manage',
    'webhooks.manage',
  ];

  for (const p of backendPerms) {
    if ((direct as string[]).includes(p)) out.add(p as AdminPermission);
    if (p === 'categories.write' || p === 'brands.write' || p === 'quiz.write') out.add('catalog.write');
    if (p === 'orders.tracking' || p === 'orders.settlement') out.add('orders.write');
    if (p === 'reviews.manage' || p === 'inbox.manage' || p === 'questions.manage' || p === 'alerts.manage' || p === 'crm_notes.write') {
      out.add('feedback.manage');
    }
    if (p === 'cms.manage' || p === 'cta.manage') out.add('appearance.manage');
    if (p === 'accounting.read' || p === 'ledger.read' || p === 'ledger.write' || p === 'gateways.manage' || p === 'shipping.manage' || p === 'sms.manage' || p === 'customers.export') {
      out.add('payments_accounting');
    }
    if (p === 'seo.manage') out.add('seo_growth');
    if (p === 'users.manage') out.add('users_roles.manage');
    if (p === 'api_keys.manage' || p === 'audit.read' || p === 'backup.manage' || p === 'rules.manage') {
      out.add('settings_danger');
    }
  }
  return Array.from(out);
}

export function mapApiUserToProfile(raw: Rec): UserProfile {
  return {
    id: String(raw.id ?? raw.external_id ?? ''),
    name: asStr(raw.name, 'کاربر'),
    username: asStr(raw.username) || undefined,
    roleId: mapBackendRoleToFrontendId(asStr(raw.role, 'customer')),
    mobile: asStr(raw.mobile),
    email: asStr(raw.email),
    address: asStr(raw.address),
    city: asStr(raw.city),
    ordersCount: asNum(raw.orders_count, 0),
  };
}

export function mapApiUserToManagedUser(raw: Rec): ManagedUser {
  const role = asStr(raw.role, 'customer');
  return {
    id: String(raw.id ?? ''),
    name: asStr(raw.name, 'کاربر'),
    mobile: asStr(raw.mobile),
    email: asStr(raw.email),
    username: asStr(raw.username),
    passcode: '',
    roleId: mapBackendRoleToFrontendId(role),
    kind: role === 'customer' ? 'customer' : 'staff',
    status: raw.status === 'suspended' ? 'suspended' : 'active',
    permissionOverrides: mapBackendPermissionsToFrontend(role, asStrArr(raw.permissions)),
    createdAt: asStr(raw.created_at, '1405/09/01'),
    lastLoginAt: asStr(raw.otp_last_login_at) || undefined,
  };
}

export function mapApiProduct(raw: Rec): Product {
  const seo = (raw.seo_meta && typeof raw.seo_meta === 'object' ? raw.seo_meta : {}) as Rec;
  const rawShades = Array.isArray(raw.shades) ? (raw.shades as Rec[]) : undefined;
  const rawVolumes = Array.isArray(raw.volumes) ? (raw.volumes as Rec[]) : undefined;
  const thumbnail = resolveApiAssetUrl(asStr(raw.thumbnail, '/dow-assets/product-cream.webp'));
  const images = asStrArr(raw.images).map(resolveApiAssetUrl);

  return {
    id: String(raw.id ?? raw.external_id ?? ''),
    slug: asStr(raw.slug),
    title: asStr(raw.title),
    titleEn: asStr(raw.title_en),
    brand: asStr(raw.brand_name),
    brandEn: asStr(raw.brand_en),
    categorySlug: asStr(raw.category_slug),
    subCategorySlug: asStr(raw.sub_category_slug),
    rating: asNum(raw.rating, 4.8),
    reviewCount: asNum(raw.review_count, 0),
    inStock: asBool(raw.in_stock, true),
    stockCount: asNum(raw.stock_count, 0),
    isFeatured: asBool(raw.is_featured, false),
    isFlashDeal: asBool(raw.is_flash_deal, false),
    discountPercent: asNum(raw.discount_percent, 0),
    originalPrice: asNum(raw.original_price, 0),
    salePrice: asNum(raw.sale_price, 0),
    cogs: raw.cogs !== null && raw.cogs !== undefined ? asNum(raw.cogs) : undefined,
    expiryLabel: asStr(raw.expiry_label) || undefined,
    images: images.length > 0 ? images : [thumbnail],
    thumbnail,
    shortDescription: asStr(raw.short_description),
    description: asStr(raw.description),
    routineSteps: asStrArr(raw.routine_steps),
    inciTags: asStrArr(raw.inci_tags),
    inciText: asStr(raw.inci_text) || undefined,
    safetyScore: raw.safety_score !== null && raw.safety_score !== undefined ? asNum(raw.safety_score) : undefined,
    skinTypes: asStrArr(raw.skin_types) as Product['skinTypes'],
    fragranceNotes: asStrArr(raw.fragrance_notes) as Product['fragranceNotes'],
    isVariable: asBool(raw.is_variable, Boolean((rawShades && rawShades.length) || (rawVolumes && rawVolumes.length))),
    shades: rawShades?.map((s) => ({
      id: String(s.id ?? ''),
      code: asStr(s.code),
      name: asStr(s.name),
      hex: asStr(s.hex, '#C97B84'),
      undertone: (asStr(s.undertone, 'طبیعی') as 'سرد' | 'طبیعی' | 'گرم'),
      stock: asNum(s.stock, 0),
    })),
    volumes: rawVolumes?.map((v) => ({
      id: String(v.id ?? ''),
      size: asStr(v.size),
      price: asNum(v.price, 0),
      stock: asNum(v.stock, 0),
    })),
    metaTitle: asStr(seo.metaTitle) || undefined,
    metaDescription: asStr(seo.metaDescription) || undefined,
    focusKeyword: asStr(seo.focusKeyword) || undefined,
    keywordSynonyms: asStrArr(seo.keywordSynonyms),
    cornerstone: asBool(seo.cornerstone, false),
    canonicalUrl: asStr(seo.canonicalUrl) || undefined,
    seoRobots: (asStr(seo.seoRobots) || undefined) as Product['seoRobots'],
    publishStatus: (asStr(raw.publish_status, 'published') as Product['publishStatus']),
    publishAt: asStr(raw.publish_at) || undefined,
    unpublishAt: asStr(raw.unpublish_at) || undefined,
  };
}

export function mapApiCategory(raw: Rec): Category {
  const subs = Array.isArray(raw.sub_categories)
    ? (raw.sub_categories as Rec[])
    : Array.isArray(raw.subCategories)
      ? (raw.subCategories as Rec[])
      : [];

  return {
    id: String(raw.id ?? raw.external_id ?? ''),
    slug: asStr(raw.slug),
    title: asStr(raw.title),
    titleEn: asStr(raw.title_en),
    iconName: asStr(raw.icon_name, 'Sparkles'),
    image: asStr(raw.image),
    coverImage: asStr(raw.cover_image) || undefined,
    color: asStr(raw.color, 'from-pink-500/10 to-rose-500/20'),
    shortDesc: asStr(raw.short_desc) || undefined,
    descriptionHtml: asStr(raw.description_html) || undefined,
    showInHomeCarousel: asBool(raw.show_in_home_carousel, true),
    productCount: asNum(raw.product_count, 0),
    subCategories: subs.map((s) => ({
      id: String(s.id ?? ''),
      slug: asStr(s.slug),
      title: asStr(s.title),
      titleEn: asStr(s.title_en),
      productCount: asNum(s.product_count, 0),
    })),
    publishStatus: (asStr(raw.publish_status, 'published') as Category['publishStatus']),
  };
}

export function mapApiBrand(raw: Rec): BrandItem {
  return {
    id: String(raw.id ?? ''),
    slug: asStr(raw.slug) || undefined,
    name: asStr(raw.name),
    nameEn: asStr(raw.name_en),
    country: asStr(raw.country),
    logo: asStr(raw.logo),
    count: asNum(raw.product_count, 0),
    isLuxury: asBool(raw.is_luxury, false),
    bio: asStr(raw.bio) || undefined,
  };
}

export function mapApiCartSummaryToCartItems(
  summary: Rec,
  catalogProducts: Product[]
): { items: CartItem[]; couponCode: string | null; couponDiscount: number } {
  const rawItems = Array.isArray(summary.items) ? (summary.items as Rec[]) : [];
  const items: CartItem[] = rawItems.map((row) => {
    const productId = String(row.product_id ?? '');
    const matched =
      catalogProducts.find((p) => p.id === productId || p.slug === asStr(row.slug)) ?? {
        id: productId,
        slug: asStr(row.slug),
        title: asStr(row.title),
        titleEn: '',
        brand: '',
        brandEn: '',
        categorySlug: 'skincare',
        subCategorySlug: '',
        rating: 5,
        reviewCount: 0,
        inStock: true,
        stockCount: 99,
        originalPrice: asNum(row.unit_price),
        salePrice: asNum(row.unit_price),
        images: [asStr(row.thumbnail, '/dow-assets/product-cream.webp')],
        thumbnail: asStr(row.thumbnail, '/dow-assets/product-cream.webp'),
        description: '',
        shortDescription: '',
        isVariable: Boolean(row.shade_id || row.volume_id),
      };

    const shadeId = row.shade_id ? String(row.shade_id) : undefined;
    const volumeId = row.volume_id ? String(row.volume_id) : undefined;

    return {
      id: String(row.id ?? `${productId}-${shadeId || 'none'}-${volumeId || 'none'}`),
      product: matched,
      quantity: asNum(row.qty, 1),
      selectedShade: shadeId
        ? matched.shades?.find((s) => s.id === shadeId) ?? {
            id: shadeId,
            code: shadeId,
            name: asStr(row.shade_name),
            hex: asStr(row.shade_hex, '#C97B84'),
            undertone: 'طبیعی',
            stock: 99,
          }
        : undefined,
      selectedVolume: volumeId
        ? matched.volumes?.find((v) => v.id === volumeId) ?? {
            id: volumeId,
            size: asStr(row.volume_size),
            price: asNum(row.unit_price),
            stock: 99,
          }
        : undefined,
      unitPrice: asNum(row.unit_price),
    };
  });

  return {
    items,
    couponCode: asStr(summary.coupon_code) || null,
    couponDiscount: asNum(summary.coupon_discount, 0),
  };
}

export function mapApiOrder(raw: Rec): AdminOrder {
  const itemsRaw = Array.isArray(raw.items) ? (raw.items as Rec[]) : [];
  const reqRaw =
    raw.cancel_return_request && typeof raw.cancel_return_request === 'object'
      ? (raw.cancel_return_request as Rec)
      : null;

  return {
    id: String(raw.id ?? raw.external_id ?? raw.order_number ?? ''),
    userId: raw.user_id == null ? raw.user_id as null | undefined : String(raw.user_id),
    orderNumber: asStr(raw.order_number),
    createdAt: asStr(raw.shamsi_created_at, '1405/09/01'),
    createdAtIso: asStr(raw.iso_date, new Date().toISOString().slice(0, 10)),
    customerName: asStr(raw.customer_name),
    mobile: asStr(raw.mobile),
    email: asStr(raw.email) || undefined,
    province: asStr(raw.province),
    city: asStr(raw.city),
    address: asStr(raw.address),
    postalCode: asStr(raw.postal_code),
    items: itemsRaw.map((i) => ({
      productId: String(i.product_id ?? ''),
      title: asStr(i.title),
      sku: asStr(i.sku) || undefined,
      shadeId: i.shade_id ? String(i.shade_id) : undefined,
      shadeName: asStr(i.shade_name) || undefined,
      volumeId: i.volume_id ? String(i.volume_id) : undefined,
      volumeSize: asStr(i.volume_size) || undefined,
      qty: asNum(i.qty, 1),
      unitPrice: asNum(i.unit_price, 0),
      unitCogs: asNum(i.unit_cogs, 0),
      thumbnail: asStr(i.thumbnail, '/dow-assets/product-cream.webp'),
    })),
    subtotal: asNum(raw.subtotal, 0),
    discount: asNum(raw.discount, 0),
    couponCode: asStr(raw.coupon_code) || undefined,
    shippingCost: asNum(raw.shipping_cost, 0),
    vatAmount: asNum(raw.vat_amount, 0),
    gatewayFee: asNum(raw.gateway_fee, 0),
    total: asNum(raw.total, 0),
    paymentMethod: asStr(raw.payment_method, 'online') as AdminOrder['paymentMethod'],
    gateway: asStr(raw.gateway_code, 'sep'),
    gatewayTitle: asStr(raw.gateway_title) || undefined,
    shippingMethod: asStr(raw.shipping_method, 'pishtaz') as AdminOrder['shippingMethod'],
    shippingTitle: asStr(raw.shipping_title) || undefined,
    status: asStr(raw.status, 'pending') as AdminOrder['status'],
    trackingCode: asStr(raw.tracking_code),
    notes: asStr(raw.notes) || undefined,
    settlementStatus: raw.settlement_status === 'settled' ? 'settled' : 'pending',
    customerRequest: reqRaw
      ? {
          type: reqRaw.type === 'return' ? 'return' : 'cancel',
          reason: asStr(reqRaw.reason),
          requestedAt: asStr(reqRaw.requested_at || reqRaw.requestedAt),
          status: (asStr(reqRaw.status, 'pending') as 'pending' | 'approved' | 'rejected'),
          adminResponse: asStr(reqRaw.admin_response || reqRaw.adminResponse) || undefined,
        }
      : undefined,
    stockRestored: asBool(raw.stock_restored, false),
    source: raw.source === 'import' ? 'import' : 'checkout',
  };
}

export function mapApiAddress(raw: Rec): SavedAddress {
  return {
    id: String(raw.id ?? raw.external_id ?? ''),
    ownerMobile: asStr(raw.mobile),
    label: asStr(raw.label, 'آدرس'),
    fullName: asStr(raw.full_name),
    mobile: asStr(raw.mobile),
    province: asStr(raw.province),
    city: asStr(raw.city),
    address: asStr(raw.address),
    postalCode: asStr(raw.postal_code),
    isDefault: asBool(raw.is_default, false),
  };
}

export function mapApiBlogPost(raw: Rec): BlogPost {
  const seo = (raw.seo_meta && typeof raw.seo_meta === 'object' ? raw.seo_meta : {}) as Rec;
  return {
    id: String(raw.id ?? raw.external_id ?? ''),
    slug: asStr(raw.slug),
    title: asStr(raw.title),
    excerpt: asStr(raw.excerpt),
    content: asStrArr(raw.content),
    bodyHtml: asStr(raw.body_html) || undefined,
    readTime: asStr(raw.read_time, '۵ دقیقه'),
    category: asStr(raw.category, 'مراقبت پوست'),
    date: asStr(raw.date_label, '1405/09/01'),
    author: asStr(raw.author, 'تیم تحریریه بیوتی لند'),
    image: resolveApiAssetUrl(asStr(raw.image, '/dow-assets/article-skin.webp')),
    tags: asStrArr(raw.tags),
    metaTitle: asStr(seo.metaTitle) || undefined,
    metaDescription: asStr(seo.metaDescription) || undefined,
    publishStatus: (asStr(raw.publish_status, 'published') as BlogPost['publishStatus']),
  };
}

export function mapApiPage(raw: Rec): CustomPage {
  const seo = (raw.seo_meta && typeof raw.seo_meta === 'object' ? raw.seo_meta : {}) as Rec;
  return {
    id: String(raw.id ?? raw.external_id ?? ''),
    slug: asStr(raw.slug),
    title: asStr(raw.title),
    subtitle: asStr(raw.subtitle) || undefined,
    status: (asStr(raw.status, 'published') as CustomPage['status']),
    template: (asStr(raw.template, 'blocks') as CustomPage['template']),
    routeMode: (asStr(raw.route_mode, 'page') as CustomPage['routeMode']),
    showInFooter: asBool(raw.show_in_footer, false),
    updatedAt: asStr(raw.updated_at, '1405/09/01'),
    metaTitle: asStr(seo.metaTitle) || undefined,
    metaDescription: asStr(seo.metaDescription) || undefined,
    blocks: Array.isArray(raw.blocks) ? (raw.blocks as CustomPage['blocks']) : [],
  };
}

export function mapApiCta(raw: Rec): CtaTemplate {
  return {
    id: String(raw.id ?? raw.external_id ?? ''),
    name: asStr(raw.name),
    tone: (asStr(raw.tone, 'brand') as CtaTemplate['tone']),
    badge: asStr(raw.badge) || undefined,
    title: asStr(raw.title),
    subtitle: asStr(raw.subtitle),
    buttonText: asStr(raw.button_text),
    buttonUrl: asStr(raw.button_url, '/shop'),
    createdAt: asStr(raw.created_at_label, '1405/09/01'),
  };
}

export function mapApiCoupon(raw: Rec): CouponRule {
  return {
    id: String(raw.id ?? ''),
    code: asStr(raw.code),
    type: raw.type === 'fixed' ? 'fixed' : 'percent',
    value: asNum(raw.value, 0),
    minOrderAmount: asNum(raw.min_order_amount, 0),
    maxUses: asNum(raw.max_uses, 100),
    usedCount: asNum(raw.used_count, 0),
    active: asBool(raw.active, true),
    expiresAt: asStr(raw.expires_at),
    description: asStr(raw.description),
  };
}

export function mapApiLedger(raw: Rec): LedgerEntry {
  return {
    id: String(raw.id ?? raw.external_id ?? ''),
    date: asStr(raw.date_label, '1405/09/01'),
    isoDate: asStr(raw.iso_date, new Date().toISOString().slice(0, 10)),
    type: raw.type === 'income' ? 'income' : 'expense',
    category: asStr(raw.category),
    title: asStr(raw.title),
    amount: asNum(raw.amount, 0),
    method: (asStr(raw.method, 'حساب بانکی') as LedgerEntry['method']),
    reference: asStr(raw.reference) || undefined,
    note: asStr(raw.note) || undefined,
  };
}

export function mapApiReview(raw: Rec): Review {
  return {
    id: String(raw.id ?? raw.external_id ?? ''),
    productId: String(raw.product_id ?? ''),
    author: asStr(raw.author),
    rating: asNum(raw.rating, 5),
    date: asStr(raw.date_label, '1405/09/01'),
    comment: asStr(raw.comment),
    isBuyerVerified: asBool(raw.is_buyer_verified, false),
    shadeUsed: asStr(raw.shade_used) || undefined,
    status: (asStr(raw.status, 'pending') as Review['status']),
    adminReply: asStr(raw.admin_reply) || undefined,
  };
}

export function mapApiQuestion(raw: Rec): ProductQuestion {
  const statusRaw = asStr(raw.status, 'pending');
  return {
    id: String(raw.id ?? raw.external_id ?? ''),
    productId: String(raw.product_id ?? ''),
    author: asStr(raw.author),
    question: asStr(raw.question),
    answer: asStr(raw.answer) || undefined,
    createdAt: asStr(raw.created_at_label, '1405/09/01'),
    answeredAt: asStr(raw.answered_at_label) || undefined,
    status: statusRaw === 'answered' ? 'approved' : (statusRaw as ProductQuestion['status']),
  };
}

export function mapApiContact(raw: Rec): ContactSubmission {
  return {
    id: String(raw.id ?? raw.external_id ?? ''),
    name: asStr(raw.name),
    phone: asStr(raw.phone),
    note: asStr(raw.note),
    createdAt: asStr(raw.created_at_label, '1405/09/01'),
    status: (asStr(raw.status, 'unread') as ContactSubmission['status']),
    adminNote: asStr(raw.admin_note) || undefined,
  };
}

export function mapApiStockAlert(raw: Rec): StockAlertRequest {
  return {
    id: String(raw.id ?? raw.external_id ?? ''),
    productId: String(raw.product_id ?? ''),
    productTitle: asStr(raw.product_title),
    shadeId: raw.shade_id ? String(raw.shade_id) : undefined,
    volumeId: raw.volume_id ? String(raw.volume_id) : undefined,
    contact: asStr(raw.contact),
    channel: raw.channel === 'email' ? 'email' : 'sms',
    status: (asStr(raw.status, 'waiting') as StockAlertRequest['status']),
    createdAt: asStr(raw.created_at_label, '1405/09/01'),
  };
}

export function mapApiMediaAsset(raw: Rec): MediaAsset {
  return {
    id: String(raw.id ?? ''),
    title: asStr(raw.title),
    altText: asStr(raw.alt_text) || undefined,
    url: asStr(raw.url),
    folder: (asStr(raw.folder, 'uploads') as MediaAsset['folder']),
    addedAt: asStr(raw.added_at, '1405/09/01'),
  };
}

export function mapApiWebhook(raw: Rec): WebhookEndpoint {
  const inc = (raw.included_sections && typeof raw.included_sections === 'object' ? raw.included_sections : {}) as Rec;
  return {
    id: String(raw.id ?? raw.external_id ?? ''),
    name: asStr(raw.name),
    url: asStr(raw.url),
    active: asBool(raw.active, true),
    events: asStrArr(raw.events) as WebhookEndpoint['events'],
    format: (asStr(raw.format, 'standard_json') as WebhookEndpoint['format']),
    includedSections: {
      customer: asBool(inc.customer, true),
      items: asBool(inc.items, true),
      totals: asBool(inc.totals, true),
      meta: asBool(inc.meta, true),
      utm: asBool(inc.utm, false),
    },
    customHeaders: Array.isArray(raw.custom_headers) ? (raw.custom_headers as { key: string; value: string }[]) : [],
    retryCount: asNum(raw.retry_count, 1),
    createdAt: asStr(raw.created_at, '1405/09/01'),
  };
}

export function mapApiGateway(raw: Rec): PaymentGatewayConfig {
  return {
    id: String(raw.id ?? raw.external_id ?? raw.code ?? ''),
    code: asStr(raw.code, 'sep'),
    title: asStr(raw.title),
    description: asStr(raw.description),
    enabled: asBool(raw.enabled, true),
    isDefault: asBool(raw.is_default, false),
    mode: raw.mode === 'live' ? 'live' : 'sandbox',
    merchantId: asStr(raw.merchant_id),
    cardNumber: asStr(raw.card_number) || undefined,
    iban: asStr(raw.iban) || undefined,
    accountHolder: asStr(raw.account_holder) || undefined,
    feePct: asNum(raw.fee_pct, 0),
    minOrderAmount: asNum(raw.min_order_amount, 0),
    maxOrderAmount: asNum(raw.max_order_amount, 100000000),
    badgeText: asStr(raw.badge_text) || undefined,
  };
}

export function mapApiCarrier(raw: Rec): ShippingCarrierConfig {
  return {
    id: asStr(raw.code, String(raw.id ?? '')),
    name: asStr(raw.name),
    description: asStr(raw.description),
    estimatedDays: asStr(raw.estimated_days),
    cost: asNum(raw.cost, 0),
    eligibleForFreeShipping: asBool(raw.eligible_for_free_shipping, true),
    enabled: asBool(raw.enabled, true),
    allowedCities: asStrArr(raw.allowed_cities),
  };
}

export function mergeBootstrapCms(
  base: CmsConfig,
  apiCms: Rec | undefined,
  apiRules: Rec | undefined,
  apiGateways: Rec[] | undefined,
  apiCarriers: Rec[] | undefined
): CmsConfig {
  const cms = apiCms ?? {};
  const brand = (cms.brandConfig && typeof cms.brandConfig === 'object' ? cms.brandConfig : {}) as Rec;
  const identity = cms.siteIdentity && typeof cms.siteIdentity === 'object' ? cms.siteIdentity as Rec : {};
  const siteSettings = identity.siteSettings ?? cms.siteSettings;
  const appearance: Rec = {};
  Object.entries(appearanceSections).forEach(([section, keys]) => {
    const saved = cms[`appearance-${section}`];
    if (!saved || typeof saved !== 'object') return;
    for (const key of keys) {
      const value = (saved as Rec)[key];
      if (value !== null && value !== undefined) appearance[key] = value;
    }
  });

  const homeSettings = appearance.homeSections ?? cms.homeSections;
  const rawSections = Array.isArray(homeSettings) ? (homeSettings.filter(s => s && typeof s === 'object') as Rec[]) : [];
  const defaultOrder = [...base.homeSections].sort((a, b) => {
    if (!Array.isArray(appearance.homeSections)) return 0;
    const rank = (id: string) => {
      const index = rawSections.findIndex(section => section.id === id);
      return index < 0 ? rawSections.length : index;
    };
    return rank(a.id) - rank(b.id);
  });
  const mergedHomeSections = defaultOrder.map((defSec) => {
    const matched = rawSections.find((s) => s.id === defSec.id);
    if (!matched) return defSec;
    return {
      ...defSec,
      label: asStr(matched.label, defSec.label),
      visible: typeof matched.visible === 'boolean' ? matched.visible : typeof matched.enabled === 'boolean' ? matched.enabled : defSec.visible,
      titleOverride: asStr(matched.titleOverride) || defSec.titleOverride,
      subtitle: asStr(matched.subtitle) || defSec.subtitle,
      ctaText: asStr(matched.ctaText) || defSec.ctaText,
      ctaLink: asStr(matched.ctaLink) || defSec.ctaLink,
      itemLimit: asNum(matched.itemLimit, defSec.itemLimit ?? 0) || defSec.itemLimit,
    };
  });

  const slideSettings = appearance.heroSlides ?? cms.heroSlides;
  const rawSlides = Array.isArray(slideSettings) ? (slideSettings.filter(s => s && typeof s === 'object') as Rec[]) : [];
  const isLegacySeedSlide = rawSlides.length === 1 && rawSlides[0]?.id === 'slide-1' &&
    rawSlides[0].title === 'روتین درخشان پوست شیشه‌ای' && rawSlides[0].image === '/dow-assets/hero-care.webp';
  const mergedSlides =
    !isLegacySeedSlide && rawSlides.length > 0 && rawSlides.every((s) => typeof s.title === 'string' && typeof s.image === 'string')
      ? rawSlides.map((s, idx) => ({
          ...(base.heroSlides[idx] ?? base.heroSlides[0]),
          id: asStr(s.id, `slide-${idx + 1}`),
          kicker: asStr(s.kicker, base.heroSlides[idx]?.kicker ?? 'کلکسیون منتخب'),
          title: asStr(s.title),
          description: asStr(s.description, asStr(s.subtitle, base.heroSlides[idx]?.description ?? '')),
          image: asStr(s.image, base.heroSlides[idx]?.image ?? '/dow-assets/hero-care.webp'),
          ctaText: asStr(s.ctaText, 'مشاهده محصولات'),
          link: asStr(s.link, asStr(s.ctaLink, '/shop')),
          bgColor: asStr(s.bgColor, base.heroSlides[idx]?.bgColor ?? '#FFF5F8'),
          openInNewTab: typeof s.openInNewTab === 'boolean' ? s.openInNewTab : undefined,
        }))
      : Array.isArray(appearance.heroSlides) && rawSlides.length === 0 ? [] : base.heroSlides;

  const maintRaw = cms.maintenanceMode;
  const maintEnabled =
    typeof maintRaw === 'boolean'
      ? maintRaw
      : maintRaw && typeof maintRaw === 'object'
        ? Boolean((maintRaw as Rec).enabled ?? (maintRaw as Rec).value)
        : Boolean(apiRules?.maintenanceMode);

  const originalMedia = cms.originalPanelMedia && typeof cms.originalPanelMedia === 'object'
    ? cms.originalPanelMedia as Rec
    : null;

  return {
    ...base,
    ...(appearance as Partial<CmsConfig>),
    siteName: asStr(identity.siteName, asStr(cms.siteName, asStr(brand.brandName, base.siteName))),
    logoUrl: asStr(identity.logoUrl, asStr(cms.logoUrl, base.logoUrl)),
    siteSettings: {
      ...(base.siteSettings ?? {}),
      siteTagline: asStr(brand.brandTagline, base.siteSettings?.siteTagline ?? ''),
      ...(siteSettings && typeof siteSettings === 'object' ? (siteSettings as Partial<CmsConfig['siteSettings']>) : {}),
    } as CmsConfig['siteSettings'],
    footer: {
      ...base.footer,
      ...(cms.footer && typeof cms.footer === 'object' ? (cms.footer as Partial<CmsConfig['footer']>) : {}),
      phone: asStr(brand.supportPhone, base.footer.phone),
      ...(appearance.footer && typeof appearance.footer === 'object' ? appearance.footer as Partial<CmsConfig['footer']> : {}),
    },
    homeSections: mergedHomeSections,
    originalPage: {
      ...base.originalPage,
      ...(originalMedia ? {
        ambientImage: asStr(originalMedia.poster) || base.originalPage.ambientImage,
        ambientMediaUrl: asStr(originalMedia.url),
        ambientMediaType: originalMedia.type === 'video' || originalMedia.type === 'gif' ? originalMedia.type : undefined,
      } : {}),
    },
    heroSlides: mergedSlides,
    maintenanceMode: {
      ...base.maintenanceMode,
      ...(typeof maintRaw === 'object' && maintRaw !== null ? (maintRaw as Partial<CmsConfig['maintenanceMode']>) : {}),
      enabled: maintEnabled,
    },
    rules: {
      ...base.rules,
      vatPct: apiRules?.vatPct !== undefined ? asNum(apiRules.vatPct, base.rules.vatPct) : base.rules.vatPct,
      freeShippingThreshold:
        apiRules?.freeShippingThreshold !== undefined
          ? asNum(apiRules.freeShippingThreshold, base.rules.freeShippingThreshold)
          : base.rules.freeShippingThreshold,
    },
    paymentGateways:
      Array.isArray(apiGateways) && apiGateways.length > 0 ? apiGateways.map(mapApiGateway) : base.paymentGateways,
    shippingCarriers:
      Array.isArray(apiCarriers) && apiCarriers.length > 0 ? apiCarriers.map(mapApiCarrier) : base.shippingCarriers,
  };
}

export function mergeBootstrapSeo(base: SeoSettings, apiSeo: Rec | undefined): SeoSettings {
  if (!apiSeo || typeof apiSeo !== 'object') return base;
  const globalSeo = (apiSeo.global && typeof apiSeo.global === 'object' ? apiSeo.global : {}) as Rec;
  return {
    ...base,
    siteTitleSuffix: asStr(globalSeo.siteTitleSuffix, base.siteTitleSuffix),
    organizationName: asStr(globalSeo.organizationName, base.organizationName),
  };
}

export function mapApiProductToPayload(product: Product, categoryNumericId: number, brandNumericId?: number | null): Rec {
  return {
    slug: product.slug,
    title: product.title,
    title_en: product.titleEn || null,
    brand_id: brandNumericId ?? null,
    brand_name: product.brand,
    brand_en: product.brandEn || null,
    category_id: categoryNumericId,
    category_slug: product.categorySlug,
    sub_category_slug: product.subCategorySlug || null,
    in_stock: product.stockCount > 0,
    stock_count: Math.max(0, Math.round(product.stockCount)),
    is_featured: Boolean(product.isFeatured),
    is_flash_deal: Boolean(product.isFlashDeal),
    discount_percent: Math.max(0, Math.min(99, Math.round(product.discountPercent ?? 0))),
    original_price: Math.max(0, Math.round(product.originalPrice)),
    sale_price: Math.max(0, Math.round(product.salePrice)),
    cogs: product.cogs !== undefined ? Math.max(0, Math.round(product.cogs)) : null,
    expiry_label: product.expiryLabel || null,
    thumbnail: product.thumbnail,
    images: product.images,
    short_description: product.shortDescription,
    description: product.description,
    routine_steps: product.routineSteps ?? [],
    inci_tags: product.inciTags ?? [],
    inci_text: product.inciText || null,
    safety_score: product.safetyScore ?? null,
    skin_types: product.skinTypes ?? [],
    fragrance_notes: product.fragranceNotes ?? [],
    is_variable: Boolean(product.isVariable),
    publish_status: product.publishStatus ?? 'published',
    seo_meta: {
      metaTitle: product.metaTitle,
      metaDescription: product.metaDescription,
      focusKeyword: product.focusKeyword,
      keywordSynonyms: product.keywordSynonyms,
      cornerstone: product.cornerstone,
      canonicalUrl: product.canonicalUrl,
      seoRobots: product.seoRobots,
    },
    shades: product.shades?.map((s, idx) => ({
      id: /^\d+$/.test(s.id) ? Number(s.id) : undefined,
      code: s.code,
      name: s.name,
      hex: s.hex,
      undertone: s.undertone,
      stock: Math.max(0, Math.round(s.stock)),
      sort_order: idx + 1,
    })),
    volumes: product.volumes?.map((v, idx) => ({
      id: /^\d+$/.test(v.id) ? Number(v.id) : undefined,
      size: v.size,
      price: Math.max(0, Math.round(v.price)),
      stock: Math.max(0, Math.round(v.stock)),
      sort_order: idx + 1,
    })),
  };
}

export function mapApiManagedUserToPayload(user: ManagedUser): Rec {
  return {
    name: user.name,
    username: user.username || null,
    email: user.email || null,
    mobile: user.mobile || null,
    role: mapFrontendRoleIdToBackend(user.roleId),
    status: user.status,
    ...(user.passcode ? { password: user.passcode } : {}),
  };
}
