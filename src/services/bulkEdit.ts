import {
  AdminOrder,
  AdminOrderStatus,
  BlogPost,
  BrandItem,
  Category,
  CouponRule,
  Product,
} from '@/types';

export interface ProductBulkPatch {
  priceMode?: 'none' | 'percent' | 'fixed_delta' | 'set_discount_pct';
  priceDelta?: number;
  stockMode?: 'none' | 'set' | 'delta';
  stockValue?: number;
  categorySlug?: string;
  isFeatured?: boolean;
  isFlashDeal?: boolean;
  inStock?: boolean;
  publishStatus?: Product['publishStatus'];
}

export const applyProductBulkPatch = (
  products: Product[],
  selectedIds: string[],
  patch: ProductBulkPatch
): Product[] => {
  const idSet = new Set(selectedIds);
  if (idSet.size === 0) return products;

  return products.map((prod) => {
    if (!idSet.has(prod.id)) return prod;

    let originalPrice = prod.originalPrice;
    let salePrice = prod.salePrice;
    let discountPercent = prod.discountPercent || 0;
    let volumes = prod.volumes ? prod.volumes.map((v) => ({ ...v })) : undefined;
    let shades = prod.shades ? prod.shades.map((s) => ({ ...s })) : undefined;

    if (patch.priceMode === 'percent' && typeof patch.priceDelta === 'number') {
      const factor = 1 + patch.priceDelta / 100;
      originalPrice = Math.max(0, Math.round(originalPrice * factor));
      salePrice = Math.max(0, Math.round(salePrice * factor));
      if (volumes) {
        volumes = volumes.map((v) => ({
          ...v,
          price: Math.max(0, Math.round(v.price * factor)),
        }));
      }
    } else if (patch.priceMode === 'fixed_delta' && typeof patch.priceDelta === 'number') {
      originalPrice = Math.max(0, originalPrice + patch.priceDelta);
      salePrice = Math.max(0, salePrice + patch.priceDelta);
      if (volumes) {
        volumes = volumes.map((v) => ({
          ...v,
          price: Math.max(0, v.price + (patch.priceDelta || 0)),
        }));
      }
    } else if (
      patch.priceMode === 'set_discount_pct' &&
      typeof patch.priceDelta === 'number'
    ) {
      const prevDiscountFactor =
        discountPercent > 0 && discountPercent < 100
          ? 1 - discountPercent / 100
          : 1;
      discountPercent = Math.min(99, Math.max(0, Math.round(patch.priceDelta)));
      const nextDiscountFactor = 1 - discountPercent / 100;
      salePrice = Math.max(
        0,
        Math.round(originalPrice * nextDiscountFactor)
      );
      if (volumes) {
        volumes = volumes.map((v) => {
          const basePrice = v.price / prevDiscountFactor;
          return {
            ...v,
            price: Math.max(0, Math.round(basePrice * nextDiscountFactor)),
          };
        });
      }
    }

    if (originalPrice > salePrice && patch.priceMode !== 'set_discount_pct') {
      discountPercent = Math.round(((originalPrice - salePrice) / originalPrice) * 100);
    } else if (originalPrice <= salePrice && patch.priceMode === 'set_discount_pct' && discountPercent === 0) {
      discountPercent = 0;
    }

    let stockCount = prod.stockCount;
    if (patch.stockMode === 'set' && typeof patch.stockValue === 'number') {
      const targetVal = Math.max(0, Math.round(patch.stockValue));
      if (shades?.length) {
        shades = shades.map((s) => ({ ...s, stock: targetVal }));
      }
      if (volumes?.length) {
        volumes = volumes.map((v) => ({ ...v, stock: targetVal }));
      }
      if (shades?.length || volumes?.length) {
        const shSum = shades ? shades.reduce((acc, s) => acc + s.stock, 0) : 0;
        const volSum = volumes ? volumes.reduce((acc, v) => acc + v.stock, 0) : 0;
        stockCount = Math.max(shSum, volSum);
      } else {
        stockCount = targetVal;
      }
    } else if (patch.stockMode === 'delta' && typeof patch.stockValue === 'number') {
      const delta = Math.round(patch.stockValue);
      if (shades?.length) {
        shades = shades.map((s) => ({ ...s, stock: Math.max(0, s.stock + delta) }));
      }
      if (volumes?.length) {
        volumes = volumes.map((v) => ({ ...v, stock: Math.max(0, v.stock + delta) }));
      }
      if (shades?.length || volumes?.length) {
        const shSum = shades ? shades.reduce((acc, s) => acc + s.stock, 0) : 0;
        const volSum = volumes ? volumes.reduce((acc, v) => acc + v.stock, 0) : 0;
        stockCount = Math.max(shSum, volSum);
      } else {
        stockCount = Math.max(0, stockCount + delta);
      }
    }

    const inStock =
      typeof patch.inStock === 'boolean' ? patch.inStock : stockCount > 0;

    return {
      ...prod,
      originalPrice,
      salePrice,
      discountPercent,
      stockCount,
      inStock,
      shades,
      volumes,
      categorySlug:
        patch.categorySlug !== undefined && patch.categorySlug !== ''
          ? patch.categorySlug
          : prod.categorySlug,
      isFeatured:
        typeof patch.isFeatured === 'boolean' ? patch.isFeatured : prod.isFeatured,
      isFlashDeal:
        typeof patch.isFlashDeal === 'boolean' ? patch.isFlashDeal : prod.isFlashDeal,
      publishStatus:
        patch.publishStatus !== undefined ? patch.publishStatus : prod.publishStatus,
    };
  });
};

export const applyCategoryBulkPatch = (
  categories: Category[],
  selectedIds: string[],
  patch: { showInHomeCarousel?: boolean; badgeText?: string }
): Category[] => {
  const idSet = new Set(selectedIds);
  if (idSet.size === 0) return categories;
  return categories.map((cat) =>
    idSet.has(cat.id)
      ? {
          ...cat,
          showInHomeCarousel:
            typeof patch.showInHomeCarousel === 'boolean'
              ? patch.showInHomeCarousel
              : cat.showInHomeCarousel,
          badgeText:
            patch.badgeText !== undefined ? patch.badgeText : cat.badgeText,
        }
      : cat
  );
};

export const applyPostBulkPatch = (
  posts: BlogPost[],
  selectedIds: string[],
  patch: {
    category?: string;
    author?: string;
    publishStatus?: BlogPost['publishStatus'];
  }
): BlogPost[] => {
  const idSet = new Set(selectedIds);
  if (idSet.size === 0) return posts;
  return posts.map((post) =>
    idSet.has(post.id)
      ? {
          ...post,
          category:
            patch.category !== undefined && patch.category !== ''
              ? patch.category
              : post.category,
          author:
            patch.author !== undefined && patch.author !== ''
              ? patch.author
              : post.author,
          publishStatus:
            patch.publishStatus !== undefined
              ? patch.publishStatus
              : post.publishStatus,
        }
      : post
  );
};

export const applyBrandBulkPatch = (
  brands: BrandItem[],
  selectedKeys: string[],
  patch: { isLuxury?: boolean; country?: string }
): BrandItem[] => {
  const keySet = new Set(selectedKeys);
  if (keySet.size === 0) return brands;
  return brands.map((b) =>
    keySet.has(b.id || b.name) || keySet.has(b.name)
      ? {
          ...b,
          isLuxury:
            typeof patch.isLuxury === 'boolean' ? patch.isLuxury : b.isLuxury,
          country:
            patch.country !== undefined && patch.country !== ''
              ? patch.country
              : b.country,
        }
      : b
  );
};

export const applyCouponBulkPatch = (
  coupons: CouponRule[],
  selectedIds: string[],
  patch: { active?: boolean; expiresAt?: string }
): CouponRule[] => {
  const idSet = new Set(selectedIds);
  if (idSet.size === 0) return coupons;
  return coupons.map((c) =>
    idSet.has(c.id)
      ? {
          ...c,
          active: typeof patch.active === 'boolean' ? patch.active : c.active,
          expiresAt:
            patch.expiresAt !== undefined && patch.expiresAt !== ''
              ? patch.expiresAt
              : c.expiresAt,
        }
      : c
  );
};

export const applyOrderStatusBulk = (
  orders: AdminOrder[],
  selectedIds: string[],
  status: AdminOrderStatus
): AdminOrder[] => {
  const idSet = new Set(selectedIds);
  if (idSet.size === 0) return orders;
  return orders.map((ord) => (idSet.has(ord.id) ? { ...ord, status } : ord));
};
