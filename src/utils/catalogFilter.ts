import { FilterState, Product } from '@/types';

const normalizeFaDigits = (text: string): string =>
  text
    .replace(/[۰-۹]/g, (d) => String('۰۱۲۳۴۵۶۷۸۹'.indexOf(d)))
    .replace(/[٠-٩]/g, (d) => String('٠١٢٣٤٥٦٧٨٩'.indexOf(d)));

/**
 * Filters and sorts storefront products according to active Shop / Brand filter state.
 */
export function filterAndSortProducts(
  products: Product[],
  filterState: FilterState,
  searchQuery = ''
): Product[] {
  let result = [...products];
  const q = searchQuery.trim().toLowerCase();

  if (q) {
    result = result.filter(
      (p) =>
        p.title.toLowerCase().includes(q) ||
        p.titleEn.toLowerCase().includes(q) ||
        p.brand.toLowerCase().includes(q) ||
        (p.description || '').toLowerCase().includes(q)
    );
  }

  if (filterState.categorySlug) {
    result = result.filter((p) => p.categorySlug === filterState.categorySlug);
  }

  if (filterState.subCategorySlug) {
    result = result.filter((p) => p.subCategorySlug === filterState.subCategorySlug);
  }

  if (filterState.brand) {
    result = result.filter((p) => p.brand === filterState.brand);
  }

  if (filterState.skinType) {
    result = result.filter(
      (p) =>
        p.skinTypes &&
        (p.skinTypes.includes(filterState.skinType as any) ||
          p.skinTypes.includes('انواع پوست'))
    );
  }

  if (filterState.fragranceNote) {
    result = result.filter(
      (p) =>
        p.fragranceNotes &&
        p.fragranceNotes.includes(filterState.fragranceNote as any)
    );
  }

  if (filterState.audience) {
    if (filterState.audience === 'آقایان') {
      result = result.filter(
        (p) =>
          p.subCategorySlug === 'men-perfume' ||
          p.title.includes('مردانه') ||
          p.description.includes('مردانه')
      );
    } else if (filterState.audience === 'بانوان') {
      result = result.filter(
        (p) => p.subCategorySlug !== 'men-perfume' && !p.title.includes('مردانه')
      );
    }
  }

  if (filterState.color) {
    const colorKw = filterState.color;
    result = result.filter((p) => {
      const shadeMatch = p.shades?.some(
        (s) => s.name.includes(colorKw) || s.undertone.includes(colorKw)
      );
      const textMatch =
        p.title.includes(colorKw) ||
        (p.shortDescription || '').includes(colorKw) ||
        (colorKw === 'زرشکی' && (p.categorySlug === 'face-makeup' || (p.shades?.length ?? 0) > 0)) ||
        (colorKw === 'صورتی' && (p.categorySlug === 'face-makeup' || (p.shades?.length ?? 0) > 0));
      return Boolean(shadeMatch || textMatch);
    });
  }

  if (filterState.volume) {
    const volNum = normalizeFaDigits(filterState.volume).replace(/[^\d]/g, '');
    result = result.filter((p) => {
      const volMatch = p.volumes?.some((v) =>
        normalizeFaDigits(v.size).includes(volNum)
      );
      const titleMatch =
        volNum !== '' &&
        (normalizeFaDigits(p.title).includes(volNum) ||
          p.title.includes(filterState.volume!));
      return Boolean(volMatch || titleMatch);
    });
  }

  if (filterState.inStockOnly) {
    result = result.filter((p) => p.inStock);
  }

  if (filterState.maxPrice) {
    result = result.filter((p) => p.salePrice <= (filterState.maxPrice || Infinity));
  }

  switch (filterState.sortBy) {
    case 'highest-discount':
      result.sort((a, b) => (b.discountPercent || 0) - (a.discountPercent || 0));
      break;
    case 'cheapest':
      result.sort((a, b) => a.salePrice - b.salePrice);
      break;
    case 'expensive':
      result.sort((a, b) => b.salePrice - a.salePrice);
      break;
    case 'newest':
      result.sort((a, b) => (b.isFlashDeal ? 1 : 0) - (a.isFlashDeal ? 1 : 0));
      break;
    case 'most-viewed':
      result.sort((a, b) => b.rating - a.rating || b.reviewCount - a.reviewCount);
      break;
    case 'popular':
    default:
      result.sort((a, b) => b.reviewCount - a.reviewCount);
      break;
  }

  return result;
}
