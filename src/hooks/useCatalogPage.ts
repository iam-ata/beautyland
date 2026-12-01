import { useEffect, useState } from 'react';
import { apiRequestFull, isApiEnabled } from '@/services/apiClient';
import { mapApiProduct } from '@/services/apiMappers';
import type { FilterState, Product } from '@/types';

interface CatalogPageResult {
  data: Record<string, unknown>[];
  meta: { total: number; last_page: number };
}

interface CatalogPage {
  items: Product[];
  total: number;
  pageCount: number;
}

const sortParams: Record<FilterState['sortBy'], string> = {
  popular: 'popular',
  'highest-discount': 'discount',
  newest: 'newest',
  cheapest: 'price_asc',
  expensive: 'price_desc',
  'most-viewed': 'rating',
  rating: 'rating',
};

export function useCatalogPage(
  filters: FilterState,
  page: number,
  pageSize: number,
  localItems: Product[],
  query = '',
  categories?: string[],
  requestEnabled = true,
) {
  const enabled = requestEnabled && isApiEnabled();
  const params = new URLSearchParams({ page: String(page), per_page: String(pageSize), sort: sortParams[filters.sortBy] });
  const values = {
    q: query,
    category: categories?.length ? categories.join(',') : filters.categorySlug,
    sub: filters.subCategorySlug,
    brand: filters.brand,
    min_price: filters.minPrice,
    max_price: filters.maxPrice,
    skin_type: filters.skinType,
    fragrance_note: filters.fragranceNote,
    audience: filters.audience,
    color: filters.color,
    volume: filters.volume,
    in_stock: filters.inStockOnly ? 'true' : undefined,
  };
  for (const [key, value] of Object.entries(values)) {
    if (value !== undefined && value !== '') params.set(key, String(value));
  }
  const key = params.toString();

  const [response, setResponse] = useState<{ key: string; page: CatalogPage | null }>();
  useEffect(() => {
    if (!enabled) return;
    const request = new AbortController();
    void apiRequestFull<CatalogPageResult>('/products?' + key, { signal: request.signal })
      .then((result) => {
        if (request.signal.aborted) return;
        setResponse({
          key,
          page: { items: result.data.map(mapApiProduct), total: result.meta.total, pageCount: result.meta.last_page },
        });
      })
      .catch(() => {
        if (!request.signal.aborted) setResponse({ key, page: null });
      });
    return () => request.abort();
  }, [enabled, key]);

  const matchedPage = enabled && response?.key === key ? response.page : undefined;
  const loading = enabled && matchedPage === undefined;
  const fallback: CatalogPage = {
    items: localItems.slice((page - 1) * pageSize, page * pageSize),
    total: localItems.length,
    pageCount: Math.ceil(localItems.length / pageSize),
  };
  return { ...(matchedPage || fallback), loading };
}
