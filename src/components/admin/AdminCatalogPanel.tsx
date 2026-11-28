import React, { useMemo, useState } from 'react';
import {
  Copy,
  Download,
  Edit3,
  Minus,
  Plus,
  Search,
  SlidersHorizontal,
  Trash2,
} from 'lucide-react';
import { useStorefrontStore } from '@/stores/useStorefrontStore';
import { useOpsActivityStore } from '@/stores/useOpsActivityStore';
import { useAuthStore } from '@/stores/useAuthStore';
import { useToastStore } from '@/stores/useToastStore';
import { useRouter } from '@/context/RouterContext';
import { BlogPost, Category, Product } from '@/types';
import { formatSignedToman, formatToman, toFa } from '@/utils/formatters';
import { getProductCogs } from '@/utils/accounting';
import { resolveUserPermissions } from '@/services/rbac';
import {
  ProductBulkPatch,
  applyBrandBulkPatch,
  applyCategoryBulkPatch,
  applyPostBulkPatch,
  applyProductBulkPatch,
} from '@/services/bulkEdit';
import { EntityExportKind } from '@/services/entityExportImport';
import {
  AdminModal,
  AdminPagination,
  AdminPanel,
  EmptyState,
  FieldLabel,
  StatusBadge,
} from './AdminPrimitives';
import { BulkActionToolbar } from './BulkActionToolbar';
import { AdminImportExportModal } from './AdminImportExportModal';

export type CatalogTab = 'products' | 'categories' | 'brands' | 'blog';

interface AdminCatalogPanelProps {
  view?: CatalogTab;
}

export const AdminCatalogPanel: React.FC<AdminCatalogPanelProps> = ({
  view = 'products',
}) => {
  const {
    products,
    categories,
    brands,
    blogPosts,
    cms,
    roles,
    managedUsers,
    duplicateProduct,
    deleteProduct,
    updateProductStock,
    upsertCategory,
    deleteBrand,
    duplicatePost,
    deleteBlogPost,
    setProductsBatch,
    setCategoriesBatch,
    setBrandsBatch,
    setPostsBatch,
  } = useStorefrontStore();
  const { recordAudit } = useOpsActivityStore();
  const { user } = useAuthStore();
  const { showToast } = useToastStore();
  const { navigate } = useRouter();

  const staffRecord = managedUsers.find(
    (u) => u.id === user?.id || (user?.mobile && u.mobile === user.mobile)
  );
  const perms = resolveUserPermissions(staffRecord, roles);
  const canCatalogWrite = perms.has('catalog.write');
  const canPostsWrite = perms.has('posts.manage');
  const canBulk = perms.has('catalog.bulk');

  const subTab = view;
  const [search, setSearch] = useState('');
  const [catFilter, setCatFilter] = useState('all');
  const [stockFilter, setStockFilter] = useState<'all' | 'in' | 'low' | 'out'>('all');
  const [sortBy, setSortBy] = useState<'default' | 'price_asc' | 'price_desc' | 'stock_asc'>('default');
  const [page, setPage] = useState(1);
  const PAGE_SIZE = 15;

  const [selectedProductIds, setSelectedProductIds] = useState<string[]>([]);
  const [selectedCategoryIds, setSelectedCategoryIds] = useState<string[]>([]);
  const [selectedBrandKeys, setSelectedBrandKeys] = useState<string[]>([]);
  const [selectedPostIds, setSelectedPostIds] = useState<string[]>([]);

  const [productBulkModalOpen, setProductBulkModalOpen] = useState(false);
  const [bulkPriceMode, setBulkPriceMode] = useState<ProductBulkPatch['priceMode']>('none');
  const [bulkPriceDelta, setBulkPriceDelta] = useState<number>(0);
  const [bulkStockMode, setBulkStockMode] = useState<ProductBulkPatch['stockMode']>('none');
  const [bulkStockValue, setBulkStockValue] = useState<number>(10);
  const [bulkCatSlug, setBulkCatSlug] = useState('');
  const [bulkPublishStatus, setBulkPublishStatus] = useState<'' | NonNullable<Product['publishStatus']>>('');
  const [postBulkCategory, setPostBulkCategory] = useState('');
  const [ieModalEntity, setIeModalEntity] = useState<EntityExportKind | null>(null);

  const logBulkAudit = (targetType: string, count: number, desc: string) => {
    recordAudit({
      actorId: user?.id || 'adm-1',
      actorName: user?.name || 'مدیر سیستم',
      actorRole: 'admin',
      action: 'bulk_edit',
      targetType,
      targetId: `${count}`,
      summary: desc,
    });
  };

  const filteredProducts = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = products.filter((p) => {
      if (
        q &&
        !`${p.title} ${p.titleEn} ${p.brand} ${p.slug}`.toLowerCase().includes(q)
      ) {
        return false;
      }
      if (catFilter !== 'all' && p.categorySlug !== catFilter) return false;
      if (stockFilter === 'in' && p.stockCount <= 0) return false;
      if (stockFilter === 'low' && (p.stockCount === 0 || p.stockCount > 5)) return false;
      if (stockFilter === 'out' && p.stockCount > 0) return false;
      return true;
    });
    if (sortBy === 'price_asc') return [...list].sort((a, b) => a.salePrice - b.salePrice);
    if (sortBy === 'price_desc') return [...list].sort((a, b) => b.salePrice - a.salePrice);
    if (sortBy === 'stock_asc') return [...list].sort((a, b) => a.stockCount - b.stockCount);
    return list;
  }, [products, search, catFilter, stockFilter, sortBy]);

  const totalPages = Math.max(1, Math.ceil(filteredProducts.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const pagedProducts = filteredProducts.slice(
    (safePage - 1) * PAGE_SIZE,
    safePage * PAGE_SIZE
  );

  const handleApplyProductBulk = (e: React.FormEvent) => {
    e.preventDefault();
    if (!canCatalogWrite || !canBulk) {
      showToast('دسترسی ویرایش گروهی کاتالوگ برای حساب شما فعال نیست.', 'warning');
      return;
    }
    const next = applyProductBulkPatch(products, selectedProductIds, {
      priceMode: bulkPriceMode,
      priceDelta: Number(bulkPriceDelta) || 0,
      stockMode: bulkStockMode,
      stockValue: Number(bulkStockValue) || 0,
      categorySlug: bulkCatSlug || undefined,
      publishStatus: bulkPublishStatus || undefined,
    });
    setProductsBatch(next);
    logBulkAudit(
      'products',
      selectedProductIds.length,
      `ویرایش گروهی ${toFa(selectedProductIds.length)} محصول`
    );
    showToast(`ویرایش گروهی روی ${toFa(selectedProductIds.length)} محصول اعمال شد.`, 'success');
    setProductBulkModalOpen(false);
    setBulkPriceMode('none');
    setBulkStockMode('none');
    setBulkCatSlug('');
    setBulkPublishStatus('');
  };

  return (
    <div className="space-y-5">
      {/* 1. Products & Shades Tab */}
      {subTab === 'products' && (
        <AdminPanel
          title="کاتالوگ جامع محصولات، قیمت‌گذاری و موجودی لحظه‌ای"
          subtitle="برای ویرایش کامل محصول، گالری تصاویر، شیدهای رنگی، ترکیبات INCI و پیش‌نمایش سئو، وارد صفحه اختصاصی محصول شوید"
          actions={
            <div className="flex flex-wrap items-center gap-2">
              {canBulk && (
                <button
                  type="button"
                  onClick={() => setIeModalEntity('products')}
                  className="min-h-[40px] px-3.5 py-2 rounded-[8px] border border-[#E5DDE1] bg-white hover:border-[#9E1E5D] text-xs font-bold text-[#171517] inline-flex items-center gap-1.5"
                >
                  <Download className="w-4 h-4 text-[#9E1E5D]" aria-hidden="true" />
                  <span>ورودی / خروجی اکسل</span>
                </button>
              )}
              {canCatalogWrite && (
                <button
                  type="button"
                  onClick={() => navigate('/admin/catalog/product/new')}
                  className="min-h-[40px] px-4 py-2 rounded-[8px] bg-[#9E1E5D] hover:bg-[#83194F] text-white text-xs font-bold inline-flex items-center gap-1.5"
                >
                  <Plus className="w-4 h-4" />
                  <span>افزودن محصول جدید</span>
                </button>
              )}
            </div>
          }
        >
          {/* Toolbar */}
          <div className="grid grid-cols-1 md:grid-cols-12 gap-3 pb-3">
            <div className="md:col-span-4 relative">
              <Search
                className="w-4 h-4 text-[#6D666A] absolute right-3 top-1/2 -translate-y-1/2"
                aria-hidden="true"
              />
              <input
                type="search"
                aria-label="جستجوی محصول بر اساس نام یا برند"
                placeholder="جستجوی نام محصول، برند یا Slug..."
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setPage(1);
                }}
                className="w-full h-10 rounded-[8px] border border-[#E5DDE1] bg-[#FCFAF8] pr-9 pl-3 text-xs text-[#171517]"
              />
            </div>

            <div className="md:col-span-3">
              <select
                aria-label="فیلتر بر اساس دسته‌بندی"
                value={catFilter}
                onChange={(e) => {
                  setCatFilter(e.target.value);
                  setPage(1);
                }}
                className="w-full h-10 rounded-[8px] border border-[#E5DDE1] bg-[#FCFAF8] px-3 text-xs text-[#171517]"
              >
                <option value="all">همه دسته‌بندی‌ها</option>
                {categories.map((c) => (
                  <option key={c.id} value={c.slug}>
                    {c.title}
                  </option>
                ))}
              </select>
            </div>

            <div className="md:col-span-3">
              <select
                aria-label="فیلتر بر اساس موجودی انبار"
                value={stockFilter}
                onChange={(e) => {
                  setStockFilter(e.target.value as 'all' | 'in' | 'low' | 'out');
                  setPage(1);
                }}
                className="w-full h-10 rounded-[8px] border border-[#E5DDE1] bg-[#FCFAF8] px-3 text-xs text-[#171517]"
              >
                <option value="all">همه وضعیت‌های موجودی</option>
                <option value="in">فقط کالاهای موجود</option>
                <option value="low">موجودی کم (۵ عدد و کمتر)</option>
                <option value="out">ناموجود (۰ عدد)</option>
              </select>
            </div>

            <div className="md:col-span-2">
              <select
                aria-label="مرتب‌سازی محصولات"
                value={sortBy}
                onChange={(e) => {
                  setSortBy(e.target.value as typeof sortBy);
                  setPage(1);
                }}
                className="w-full h-10 rounded-[8px] border border-[#E5DDE1] bg-[#FCFAF8] px-2.5 text-xs font-bold text-[#171517]"
              >
                <option value="default">مرتب‌سازی پیش‌فرض</option>
                <option value="price_asc">ارزان‌ترین</option>
                <option value="price_desc">گران‌ترین</option>
                <option value="stock_asc">کمترین موجودی</option>
              </select>
            </div>
          </div>

          {(canBulk || canCatalogWrite) && (
            <div className="pb-4">
              <BulkActionToolbar
                selectedCount={selectedProductIds.length}
                totalCount={filteredProducts.length}
                allSelected={
                  filteredProducts.length > 0 &&
                  filteredProducts.every((p) => selectedProductIds.includes(p.id))
                }
                onToggleSelectAll={() =>
                  setSelectedProductIds(
                    filteredProducts.length > 0 &&
                      filteredProducts.every((p) => selectedProductIds.includes(p.id))
                      ? []
                      : filteredProducts.map((p) => p.id)
                  )
                }
                onClear={() => setSelectedProductIds([])}
              >
                {canBulk && canCatalogWrite && (
                  <button
                    type="button"
                    onClick={() => setProductBulkModalOpen(true)}
                    className="min-h-[32px] px-3 rounded-[8px] bg-[#9E1E5D] text-white font-bold inline-flex items-center gap-1"
                  >
                    <SlidersHorizontal className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>ویرایش گروهی قیمت و موجودی</span>
                  </button>
                )}
                {canBulk && (
                  <button
                    type="button"
                    onClick={() => setIeModalEntity('products')}
                    className="min-h-[32px] px-3 rounded-[8px] border border-[#E5DDE1] bg-white font-bold"
                  >
                    خروجی موارد انتخابی
                  </button>
                )}
                {canCatalogWrite && (
                  <button
                    type="button"
                    onClick={() => {
                      selectedProductIds.forEach((id) => deleteProduct(id));
                      logBulkAudit('products', selectedProductIds.length, 'انتقال گروهی محصولات به زباله‌دان');
                      showToast(`${toFa(selectedProductIds.length)} محصول به زباله‌دان منتقل شد.`, 'warning');
                      setSelectedProductIds([]);
                    }}
                    className="min-h-[32px] px-3 rounded-[8px] bg-[#FEE2E2] text-[#B91C1C] font-bold"
                  >
                    انتقال گروهی به زباله‌دان
                  </button>
                )}
              </BulkActionToolbar>
            </div>
          )}

          {filteredProducts.length === 0 ? (
            <EmptyState
              title="محصولی با این فیلتر پیدا نشد"
              description="عبارت جستجو یا فیلتر دسته را تغییر دهید."
              actionLabel="پاک کردن فیلترها"
              onAction={() => {
                setSearch('');
                setCatFilter('all');
                setStockFilter('all');
              }}
            />
          ) : (
            <>
              {/* Desktop Table */}
              <div className="hidden lg:block overflow-x-auto max-w-full">
                <table className="w-full text-right border-collapse">
                  <thead>
                    <tr className="border-b border-[#EAE2E6] text-[11px] font-extrabold text-[#595452]">
                      <th scope="col" className="py-3 px-2 w-8">
                        <input
                          type="checkbox"
                          aria-label="انتخاب همه محصولات صفحه"
                          checked={
                            pagedProducts.length > 0 &&
                            pagedProducts.every((p) => selectedProductIds.includes(p.id))
                          }
                          onChange={(e) =>
                            setSelectedProductIds(
                              e.target.checked
                                ? Array.from(
                                    new Set([
                                      ...selectedProductIds,
                                      ...pagedProducts.map((p) => p.id),
                                    ])
                                  )
                                : selectedProductIds.filter(
                                    (id) => !pagedProducts.some((p) => p.id === id)
                                  )
                            )
                          }
                        />
                      </th>
                      <th scope="col" className="py-3 px-2">تصویر و عنوان محصول</th>
                      <th scope="col" className="py-3 px-2">برند</th>
                      <th scope="col" className="py-3 px-2">قیمت فروش</th>
                      <th scope="col" className="py-3 px-2">بهای خرید / سود</th>
                      <th scope="col" className="py-3 px-2">موجودی زنده</th>
                      <th scope="col" className="py-3 px-2">وضعیت</th>
                      <th scope="col" className="py-3 px-2">عملیات</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#F2ECEF] text-xs">
                    {pagedProducts.map((p) => {
                      const cogs = getProductCogs(p);
                      const margin = p.salePrice - cogs;
                      const isChecked = selectedProductIds.includes(p.id);
                      return (
                        <tr
                          key={p.id}
                          className={`hover:bg-[#FCFAF8] transition-colors ${
                            isChecked ? 'bg-[#FFF0F7]/50' : ''
                          }`}
                        >
                          <td className="py-3 px-2">
                            <input
                              type="checkbox"
                              aria-label={`انتخاب ${p.title}`}
                              checked={isChecked}
                              onChange={(e) =>
                                setSelectedProductIds((prev) =>
                                  e.target.checked
                                    ? [...prev, p.id]
                                    : prev.filter((id) => id !== p.id)
                                )
                              }
                            />
                          </td>
                          <td className="py-3 px-2">
                            <div className="flex items-center gap-3 min-w-[240px]">
                              <img
                                src={p.thumbnail}
                                alt={p.title}
                                loading="lazy"
                                className="w-11 h-11 rounded-[8px] border border-[#EAE2E6] bg-white object-contain p-1 flex-shrink-0"
                              />
                              <div className="min-w-0">
                                <button
                                  type="button"
                                  onClick={() => navigate(`/admin/catalog/product/${p.id}`)}
                                  className="font-bold text-[#171517] hover:text-[#9E1E5D] text-right line-clamp-1 transition-colors"
                                >
                                  {p.title}
                                </button>
                                <p className="text-[11px] text-[#6D666A]" dir="ltr">
                                  /{p.slug}
                                  {p.shades?.length
                                    ? ` · ${p.shades.length} شید`
                                    : p.volumes?.length
                                    ? ` · ${p.volumes.length} حجم`
                                    : ''}
                                </p>
                              </div>
                            </div>
                          </td>
                          <td className="py-3 px-2 font-semibold text-[#595452] whitespace-nowrap">
                            {p.brand}
                          </td>
                          <td className="py-3 px-2 whitespace-nowrap">
                            <strong className="text-[#171517] block">
                              {formatToman(p.salePrice)}
                            </strong>
                            {p.originalPrice > p.salePrice && (
                              <span className="text-[10px] text-[#6D666A] line-through">
                                {formatToman(p.originalPrice)}
                              </span>
                            )}
                          </td>
                          <td className="py-3 px-2 whitespace-nowrap">
                            <span className="block text-[#595452]">{formatToman(cogs)}</span>
                            <span className="text-[10px] font-bold text-[#08794C]">
                              سود: {formatSignedToman(margin)}
                            </span>
                          </td>
                          <td className="py-3 px-2 whitespace-nowrap">
                            {canCatalogWrite ? (
                              <div className="inline-flex items-center gap-1 border border-[#E5DDE1] rounded-[8px] bg-white p-0.5">
                                <button
                                  type="button"
                                  aria-label={`افزایش موجودی ${p.title}`}
                                  onClick={() => updateProductStock(p.id, p.stockCount + 1)}
                                  className="w-7 h-7 rounded flex items-center justify-center hover:bg-[#FFF0F7] text-[#171517]"
                                >
                                  <Plus className="w-3.5 h-3.5" />
                                </button>
                                <span className="min-w-[30px] text-center font-extrabold">
                                  {toFa(p.stockCount)}
                                </span>
                                <button
                                  type="button"
                                  aria-label={`کاهش موجودی ${p.title}`}
                                  onClick={() => updateProductStock(p.id, p.stockCount - 1)}
                                  className="w-7 h-7 rounded flex items-center justify-center hover:bg-[#FEE2E2] text-[#171517]"
                                >
                                  <Minus className="w-3.5 h-3.5" />
                                </button>
                              </div>
                            ) : (
                              <span className="font-extrabold">{toFa(p.stockCount)} عدد</span>
                            )}
                          </td>
                          <td className="py-3 px-2 whitespace-nowrap">
                            {p.stockCount === 0 ? (
                              <StatusBadge tone="danger" label="اتمام موجودی" />
                            ) : p.stockCount <= 5 ? (
                              <StatusBadge tone="warning" label="کمبود انبار" />
                            ) : (
                              <StatusBadge tone="success" label="موجود" />
                            )}
                          </td>
                          <td className="py-3 px-2 whitespace-nowrap">
                            {canCatalogWrite ? (
                              <div className="flex items-center gap-1.5">
                                <button
                                  type="button"
                                  onClick={() => navigate(`/admin/catalog/product/${p.id}`)}
                                  className="min-h-[34px] px-2.5 rounded-[8px] border border-[#E5DDE1] bg-white hover:border-[#9E1E5D] text-[#171517] hover:text-[#9E1E5D] font-bold inline-flex items-center gap-1"
                                >
                                  <Edit3 className="w-3.5 h-3.5" />
                                  <span>ویرایش</span>
                                </button>
                                <button
                                  type="button"
                                  aria-label={`تکثیر ${p.title}`}
                                  title="تکثیر محصول"
                                  onClick={() => {
                                    const cloned = duplicateProduct(p.id);
                                    if (cloned) {
                                      showToast(`نسخه کپی محصول ساخته شد (${cloned.slug}).`, 'success');
                                    }
                                  }}
                                  className="w-9 h-9 rounded-[8px] border border-[#E5DDE1] bg-white hover:border-[#9E1E5D] text-[#171517] flex items-center justify-center"
                                >
                                  <Copy className="w-3.5 h-3.5" />
                                </button>
                                <button
                                  type="button"
                                  aria-label={`حذف ${p.title}`}
                                  onClick={() => {
                                    deleteProduct(p.id);
                                    showToast('محصول به زباله‌دان منتقل شد.', 'warning');
                                  }}
                                  className="w-9 h-9 rounded-[8px] border border-[#FCA5A5] bg-[#FEE2E2] text-[#B91C1C] flex items-center justify-center"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              </div>
                            ) : (
                              <span className="text-[11px] text-[#6D666A]">فقط مشاهده</span>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              {/* Mobile Stack Cards */}
              <div className="lg:hidden grid grid-cols-1 md:grid-cols-2 gap-3">
                {pagedProducts.map((p) => {
                  const isChecked = selectedProductIds.includes(p.id);
                  return (
                    <div
                      key={`m-${p.id}`}
                      className={`p-3.5 rounded-[12px] border space-y-3 ${
                        isChecked
                          ? 'border-[#9E1E5D] bg-[#FFF0F7]/50'
                          : 'border-[#EAE2E6] bg-[#FCFAF8]'
                      }`}
                    >
                      <div className="flex items-start gap-3">
                        <input
                          type="checkbox"
                          aria-label={`انتخاب ${p.title}`}
                          checked={isChecked}
                          onChange={(e) =>
                            setSelectedProductIds((prev) =>
                              e.target.checked
                                ? [...prev, p.id]
                                : prev.filter((id) => id !== p.id)
                            )
                          }
                          className="mt-1"
                        />
                        <img
                          src={p.thumbnail}
                          alt={p.title}
                          className="w-12 h-12 rounded-[8px] bg-white border border-[#EAE2E6] object-contain p-1 flex-shrink-0"
                        />
                        <div className="flex-1 min-w-0 space-y-1">
                          <p className="text-xs font-extrabold text-[#171517] line-clamp-2">
                            {p.title}
                          </p>
                          <div className="flex items-center justify-between text-xs">
                            <span className="font-black text-[#9E1E5D]">
                              {formatToman(p.salePrice)}
                            </span>
                            <span className="text-[#595452]">انبار: {toFa(p.stockCount)}</span>
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center justify-between gap-2 pt-2 border-t border-[#EAE2E6]">
                        {canCatalogWrite ? (
                          <>
                            <div className="flex items-center gap-1.5">
                              <button
                                type="button"
                                onClick={() => updateProductStock(p.id, p.stockCount + 1)}
                                aria-label={`افزایش موجودی ${p.title}`}
                                className="w-11 h-11 rounded-[8px] border border-[#E5DDE1] bg-white flex items-center justify-center"
                              >
                                <Plus className="w-4 h-4" />
                              </button>
                              <button
                                type="button"
                                onClick={() => updateProductStock(p.id, p.stockCount - 1)}
                                aria-label={`کاهش موجودی ${p.title}`}
                                className="w-11 h-11 rounded-[8px] border border-[#E5DDE1] bg-white flex items-center justify-center"
                              >
                                <Minus className="w-4 h-4" />
                              </button>
                            </div>
                            <button
                              type="button"
                              onClick={() => navigate(`/admin/catalog/product/${p.id}`)}
                              className="min-h-[44px] px-4 rounded-[8px] bg-[#9E1E5D] text-white text-xs font-bold"
                            >
                              ویرایش کامل
                            </button>
                          </>
                        ) : (
                          <span className="text-[11px] text-[#6D666A]">فقط مشاهده کاتالوگ</span>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>

              <AdminPagination
                page={safePage}
                pageSize={PAGE_SIZE}
                totalItems={filteredProducts.length}
                onPageChange={setPage}
              />
            </>
          )}
        </AdminPanel>
      )}

      {/* 2. Categories Tab */}
      {subTab === 'categories' && (
        <AdminPanel
          title="دسته‌بندی‌ها و همگام‌سازی شرط مخفی‌سازی خودکار"
          subtitle={`وضعیت فعلی کامنت ۲۹ (مخفی‌سازی دسته‌های با موجودی صفر): ${
            cms.rules.hideZeroStockCategories ? 'فعال' : 'غیرفعال'
          }`}
          actions={
            <div className="flex flex-wrap items-center gap-2">
              {canBulk && (
                <button
                  type="button"
                  onClick={() => setIeModalEntity('categories')}
                  className="min-h-[38px] px-3 rounded-[8px] border border-[#E5DDE1] bg-white hover:border-[#9E1E5D] text-xs font-bold inline-flex items-center gap-1.5"
                >
                  <Download className="w-3.5 h-3.5 text-[#9E1E5D]" aria-hidden="true" />
                  <span>ورودی / خروجی</span>
                </button>
              )}
              {canCatalogWrite && (
                <button
                  type="button"
                  onClick={() => navigate('/admin/catalog/category/new')}
                  className="min-h-[38px] px-3.5 rounded-[8px] bg-[#9E1E5D] hover:bg-[#83194F] text-white text-xs font-bold inline-flex items-center gap-1.5"
                >
                  <Plus className="w-4 h-4" />
                  <span>افزودن دسته‌بندی</span>
                </button>
              )}
            </div>
          }
        >
          {(canCatalogWrite || canBulk) && (
            <div className="pb-4">
              <BulkActionToolbar
                selectedCount={selectedCategoryIds.length}
                totalCount={categories.length}
                allSelected={
                  categories.length > 0 &&
                  categories.every((c) => selectedCategoryIds.includes(c.id))
                }
                onToggleSelectAll={() =>
                  setSelectedCategoryIds(
                    categories.length > 0 &&
                      categories.every((c) => selectedCategoryIds.includes(c.id))
                      ? []
                      : categories.map((c) => c.id)
                  )
                }
                onClear={() => setSelectedCategoryIds([])}
              >
                {canCatalogWrite && (
                  <>
                    <button
                      type="button"
                      onClick={() => {
                        setCategoriesBatch(
                          applyCategoryBulkPatch(categories, selectedCategoryIds, {
                            showInHomeCarousel: true,
                          })
                        );
                        showToast('دسته‌های منتخب در اسلایدر صفحه اصلی فعال شدند.', 'success');
                        setSelectedCategoryIds([]);
                      }}
                      className="min-h-[32px] px-3 rounded-[8px] bg-[#08794C] text-white font-bold"
                    >
                      نمایش در صفحه اصلی
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setCategoriesBatch(
                          applyCategoryBulkPatch(categories, selectedCategoryIds, {
                            showInHomeCarousel: false,
                          })
                        );
                        showToast('دسته‌های منتخب از کاروسل صفحه اصلی مخفی شدند.', 'info');
                        setSelectedCategoryIds([]);
                      }}
                      className="min-h-[32px] px-3 rounded-[8px] border border-[#E5DDE1] bg-white font-bold"
                    >
                      مخفی از کاروسل
                    </button>
                  </>
                )}
                {canBulk && (
                  <button
                    type="button"
                    onClick={() => setIeModalEntity('categories')}
                    className="min-h-[32px] px-3 rounded-[8px] border border-[#E5DDE1] bg-white font-bold"
                  >
                    خروجی انتخابی‌ها
                  </button>
                )}
              </BulkActionToolbar>
            </div>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {categories.map((cat: Category) => {
              const linkedCount = products.filter(
                (p) => p.categorySlug === cat.slug
              ).length;
              const isChecked = selectedCategoryIds.includes(cat.id);
              return (
                <div
                  key={cat.id}
                  className={`p-4 rounded-[12px] border space-y-3 ${
                    isChecked
                      ? 'border-[#9E1E5D] bg-[#FFF0F7]/50'
                      : 'border-[#EAE2E6] bg-[#FCFAF8]'
                  }`}
                >
                  <div className="flex items-center justify-between gap-3">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <input
                        type="checkbox"
                        aria-label={`انتخاب دسته ${cat.title}`}
                        checked={isChecked}
                        onChange={(e) =>
                          setSelectedCategoryIds((prev) =>
                            e.target.checked
                              ? [...prev, cat.id]
                              : prev.filter((id) => id !== cat.id)
                          )
                        }
                      />
                      <img
                        src={cat.image}
                        alt={cat.title}
                        className="w-10 h-10 rounded-full object-contain bg-white border border-[#EAE2E6] p-1 flex-shrink-0"
                      />
                      <div className="min-w-0">
                        <p className="text-xs font-extrabold text-[#171517] truncate">
                          {cat.title}
                        </p>
                        <p className="text-[11px] text-[#6D666A]" dir="ltr">
                          {cat.slug}
                        </p>
                      </div>
                    </div>
                    <StatusBadge
                      tone={cat.productCount === 0 ? 'danger' : 'success'}
                      label={
                        cat.productCount === 0
                          ? 'مخفی (۰ کالا)'
                          : `${toFa(cat.productCount)} کالا`
                      }
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-2">
                    <FieldLabel htmlFor={`cat-title-${cat.id}`} label="نام نمایشی">
                      <input
                        id={`cat-title-${cat.id}`}
                        type="text"
                        value={cat.title}
                        onChange={(e) => upsertCategory({ ...cat, title: e.target.value })}
                        className="w-full h-9 rounded-[8px] border border-[#E5DDE1] bg-white px-2.5 text-xs"
                      />
                    </FieldLabel>
                    <FieldLabel htmlFor={`cat-cnt-${cat.id}`} label="تعداد کالا">
                      <input
                        id={`cat-cnt-${cat.id}`}
                        type="number"
                        min={0}
                        dir="ltr"
                        value={cat.productCount}
                        onChange={(e) => {
                          upsertCategory({
                            ...cat,
                            productCount: Math.max(0, Number(e.target.value)),
                          });
                          showToast('وضعیت دسته‌بندی به‌روزرسانی شد.', 'info');
                        }}
                        className="w-full h-9 rounded-[8px] border border-[#E5DDE1] bg-white px-2.5 text-xs text-left"
                      />
                    </FieldLabel>
                  </div>

                  <div className="flex items-center justify-between gap-2 pt-2 border-t border-[#EAE2E6]">
                    <span className="text-[11px] font-bold text-[#6D666A]">
                      {toFa(cat.subCategories?.length || 0)} زیردسته ·{' '}
                      {toFa(linkedCount)} محصول متصل
                    </span>
                    {canCatalogWrite && (
                      <button
                        type="button"
                        onClick={() => navigate(`/admin/catalog/category/${cat.id}`)}
                        className="min-h-[34px] px-3 rounded-[8px] border border-[#E5DDE1] bg-white hover:border-[#9E1E5D] text-[#171517] hover:text-[#9E1E5D] text-xs font-bold inline-flex items-center gap-1"
                      >
                        <Edit3 className="w-3.5 h-3.5" />
                        <span>ویرایش کامل و زیردسته‌ها</span>
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </AdminPanel>
      )}

      {/* 3. Brands Tab */}
      {subTab === 'brands' && (
        <AdminPanel
          title="مدیریت برندهای رسمی بیوتی لند"
          subtitle="برندهای ثبت‌شده بلافاصله در نوار لوگوی صفحه اول و صفحه برندها نمایش می‌یابند"
          actions={
            <div className="flex flex-wrap items-center gap-2">
              {canBulk && (
                <button
                  type="button"
                  onClick={() => setIeModalEntity('brands')}
                  className="min-h-[38px] px-3 rounded-[8px] border border-[#E5DDE1] bg-white hover:border-[#9E1E5D] text-xs font-bold inline-flex items-center gap-1.5"
                >
                  <Download className="w-3.5 h-3.5 text-[#9E1E5D]" aria-hidden="true" />
                  <span>ورودی / خروجی</span>
                </button>
              )}
              {canCatalogWrite && (
                <button
                  type="button"
                  onClick={() => navigate('/admin/catalog/brand/new')}
                  className="min-h-[38px] px-3.5 rounded-[8px] bg-[#9E1E5D] hover:bg-[#83194F] text-white text-xs font-bold inline-flex items-center gap-1.5"
                >
                  <Plus className="w-4 h-4" />
                  <span>افزودن برند</span>
                </button>
              )}
            </div>
          }
        >
          {(canCatalogWrite || canBulk) && (
            <div className="pb-4">
              <BulkActionToolbar
                selectedCount={selectedBrandKeys.length}
                totalCount={brands.length}
                allSelected={
                  brands.length > 0 &&
                  brands.every((b) => selectedBrandKeys.includes(b.id || b.name))
                }
                onToggleSelectAll={() =>
                  setSelectedBrandKeys(
                    brands.length > 0 &&
                      brands.every((b) => selectedBrandKeys.includes(b.id || b.name))
                      ? []
                      : brands.map((b) => b.id || b.name)
                  )
                }
                onClear={() => setSelectedBrandKeys([])}
              >
                {canCatalogWrite && (
                  <>
                    <button
                      type="button"
                      onClick={() => {
                        setBrandsBatch(
                          applyBrandBulkPatch(brands, selectedBrandKeys, { isLuxury: true })
                        );
                        showToast('برندهای انتخابی به عنوان برند لوکس علامت خوردند.', 'success');
                        setSelectedBrandKeys([]);
                      }}
                      className="min-h-[32px] px-3 rounded-[8px] bg-[#9E1E5D] text-white font-bold"
                    >
                      علامت‌گذاری لوکس
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setBrandsBatch(
                          applyBrandBulkPatch(brands, selectedBrandKeys, { isLuxury: false })
                        );
                        showToast('برندهای انتخابی به حالت عادی تغییر کردند.', 'info');
                        setSelectedBrandKeys([]);
                      }}
                      className="min-h-[32px] px-3 rounded-[8px] border border-[#E5DDE1] bg-white font-bold"
                    >
                      حذف نشان لوکس
                    </button>
                  </>
                )}
                {canBulk && (
                  <button
                    type="button"
                    onClick={() => setIeModalEntity('brands')}
                    className="min-h-[32px] px-3 rounded-[8px] border border-[#E5DDE1] bg-white font-bold"
                  >
                    خروجی انتخابی‌ها
                  </button>
                )}
              </BulkActionToolbar>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {brands.map((b) => {
              const key = b.id || b.name;
              const isChecked = selectedBrandKeys.includes(key);
              return (
                <div
                  key={b.name}
                  className={`p-4 rounded-[12px] border flex items-center justify-between gap-3 ${
                    isChecked
                      ? 'border-[#9E1E5D] bg-[#FFF0F7]/50'
                      : 'border-[#EAE2E6] bg-[#FCFAF8]'
                  }`}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <input
                      type="checkbox"
                      aria-label={`انتخاب برند ${b.name}`}
                      checked={isChecked}
                      onChange={(e) =>
                        setSelectedBrandKeys((prev) =>
                          e.target.checked
                            ? [...prev, key]
                            : prev.filter((k) => k !== key)
                        )
                      }
                    />
                    <img
                      src={b.logo}
                      alt={b.name}
                      className="w-12 h-12 rounded-full bg-white border border-[#EAE2E6] object-contain p-1.5 flex-shrink-0"
                    />
                    <div className="min-w-0">
                      <p className="text-xs font-extrabold text-[#171517] truncate">
                        {b.name} ({b.nameEn})
                      </p>
                      <p className="text-[11px] text-[#6D666A]">
                        {b.country} · {toFa(b.count)} کالا
                        {b.isLuxury ? ' · لوکس' : ''}
                      </p>
                    </div>
                  </div>
                  {canCatalogWrite && (
                    <div className="flex items-center gap-1.5 flex-shrink-0">
                      <button
                        type="button"
                        aria-label={`ویرایش ${b.name}`}
                        onClick={() =>
                          navigate(`/admin/catalog/brand/${encodeURIComponent(b.name)}`)
                        }
                        className="w-9 h-9 rounded-[8px] border border-[#E5DDE1] bg-white hover:border-[#9E1E5D] flex items-center justify-center"
                      >
                        <Edit3 className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        aria-label={`حذف ${b.name}`}
                        onClick={() => {
                          deleteBrand(b.name);
                          showToast(`برند ${b.name} حذف شد.`, 'warning');
                        }}
                        className="w-9 h-9 rounded-[8px] border border-[#FCA5A5] bg-[#FEE2E2] text-[#B91C1C] flex items-center justify-center"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </AdminPanel>
      )}

      {/* 4. Blog Posts Tab */}
      {subTab === 'blog' && (
        <AdminPanel
          title="مقالات تخصصی و راهنماهای آموزشی"
          subtitle="مقالات منتشرشده هم در مجله بیوتی لند و هم در باکس آموزشی صفحه محصولات قابل اتصال هستند"
          actions={
            <div className="flex flex-wrap items-center gap-2">
              {canBulk && (
                <button
                  type="button"
                  onClick={() => setIeModalEntity('posts')}
                  className="min-h-[38px] px-3 rounded-[8px] border border-[#E5DDE1] bg-white hover:border-[#9E1E5D] text-xs font-bold inline-flex items-center gap-1.5"
                >
                  <Download className="w-3.5 h-3.5 text-[#9E1E5D]" aria-hidden="true" />
                  <span>ورودی / خروجی</span>
                </button>
              )}
              {canPostsWrite && (
                <button
                  type="button"
                  onClick={() => navigate('/admin/catalog/post/new')}
                  className="min-h-[38px] px-3.5 rounded-[8px] bg-[#9E1E5D] hover:bg-[#83194F] text-white text-xs font-bold inline-flex items-center gap-1.5"
                >
                  <Plus className="w-4 h-4" />
                  <span>انتشار مقاله جدید</span>
                </button>
              )}
            </div>
          }
        >
          {canPostsWrite && (
            <div className="pb-4">
            <BulkActionToolbar
              selectedCount={selectedPostIds.length}
              totalCount={blogPosts.length}
              allSelected={
                blogPosts.length > 0 &&
                blogPosts.every((p) => selectedPostIds.includes(p.id))
              }
              onToggleSelectAll={() =>
                setSelectedPostIds(
                  blogPosts.length > 0 &&
                    blogPosts.every((p) => selectedPostIds.includes(p.id))
                    ? []
                    : blogPosts.map((p) => p.id)
                )
              }
              onClear={() => setSelectedPostIds([])}
            >
              <input
                type="text"
                value={postBulkCategory}
                onChange={(e) => setPostBulkCategory(e.target.value)}
                placeholder="دسته جدید گروهی..."
                className="h-8 w-32 rounded-[8px] border border-[#E5DDE1] bg-white px-2.5 text-xs"
              />
              {postBulkCategory.trim() && (
                <button
                  type="button"
                  onClick={() => {
                    setPostsBatch(
                      applyPostBulkPatch(blogPosts, selectedPostIds, {
                        category: postBulkCategory.trim(),
                      })
                    );
                    showToast('دسته مقالات انتخاب‌شده به‌روزرسانی شد.', 'success');
                    setPostBulkCategory('');
                  }}
                  className="min-h-[32px] px-3 rounded-[8px] bg-[#171517] text-white font-bold"
                >
                  تغییر دسته
                </button>
              )}
              <button
                type="button"
                onClick={() => {
                  setPostsBatch(
                    applyPostBulkPatch(blogPosts, selectedPostIds, {
                      publishStatus: 'published',
                    })
                  );
                  showToast('مقالات منتخب منتشر شدند.', 'success');
                  setSelectedPostIds([]);
                }}
                className="min-h-[32px] px-3 rounded-[8px] bg-[#08794C] text-white font-bold"
              >
                انتشار گروهی
              </button>
              <button
                type="button"
                onClick={() => {
                  setPostsBatch(
                    applyPostBulkPatch(blogPosts, selectedPostIds, {
                      publishStatus: 'draft',
                    })
                  );
                  showToast('مقالات منتخب به پیش‌نویس منتقل شدند.', 'info');
                  setSelectedPostIds([]);
                }}
                className="min-h-[32px] px-3 rounded-[8px] border border-[#E5DDE1] bg-white font-bold"
              >
                پیش‌نویس
              </button>
              <button
                type="button"
                onClick={() => {
                  selectedPostIds.forEach((id) => deleteBlogPost(id));
                  logBulkAudit('posts', selectedPostIds.length, 'انتقال گروهی مقالات به زباله‌دان');
                  showToast('مقالات منتخب به زباله‌دان منتقل شدند.', 'warning');
                  setSelectedPostIds([]);
                }}
                className="min-h-[32px] px-3 rounded-[8px] bg-[#FEE2E2] text-[#B91C1C] font-bold"
              >
                انتقال به زباله‌دان
              </button>
            </BulkActionToolbar>
          </div>
          )}

          <div className="space-y-3">
            {blogPosts.map((post: BlogPost) => {
              const isChecked = selectedPostIds.includes(post.id);
              return (
                <div
                  key={post.id}
                  className={`p-4 rounded-[12px] border flex flex-wrap items-center justify-between gap-4 ${
                    isChecked
                      ? 'border-[#9E1E5D] bg-[#FFF0F7]/50'
                      : 'border-[#EAE2E6] bg-[#FCFAF8]'
                  }`}
                >
                  <div className="flex items-center gap-3 min-w-0 flex-1">
                    <input
                      type="checkbox"
                      aria-label={`انتخاب مقاله ${post.title}`}
                      checked={isChecked}
                      onChange={(e) =>
                        setSelectedPostIds((prev) =>
                          e.target.checked
                            ? [...prev, post.id]
                            : prev.filter((id) => id !== post.id)
                        )
                      }
                    />
                    <img
                      src={post.image}
                      alt={post.title}
                      className="w-16 h-12 rounded-[8px] object-cover border border-[#EAE2E6] flex-shrink-0"
                    />
                    <div className="min-w-0">
                      <p className="text-xs sm:text-sm font-extrabold text-[#171517] line-clamp-1">
                        {post.title}
                      </p>
                      <p className="text-[11px] text-[#6D666A]">
                        {post.category} · {post.author} · {post.readTime}
                        {post.publishStatus === 'draft' ? ' · پیش‌نویس' : ''}
                      </p>
                    </div>
                  </div>
                  {canPostsWrite && (
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => navigate(`/admin/catalog/post/${post.id}`)}
                        className="min-h-[36px] px-3 rounded-[8px] border border-[#E5DDE1] bg-white hover:border-[#9E1E5D] text-xs font-bold"
                      >
                        ویرایش متن و متا
                      </button>
                      <button
                        type="button"
                        aria-label={`تکثیر مقاله ${post.title}`}
                        title="تکثیر مقاله"
                        onClick={() => {
                          const cloned = duplicatePost(post.id);
                          if (cloned) showToast(`نسخه کپی مقاله ساخته شد.`, 'success');
                        }}
                        className="w-9 h-9 rounded-[8px] border border-[#E5DDE1] bg-white hover:border-[#9E1E5D] flex items-center justify-center"
                      >
                        <Copy className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        aria-label={`حذف مقاله ${post.title}`}
                        onClick={() => {
                          deleteBlogPost(post.id);
                          showToast('مقاله به زباله‌دان منتقل شد.', 'warning');
                        }}
                        className="w-9 h-9 rounded-[8px] border border-[#FCA5A5] bg-[#FEE2E2] text-[#B91C1C] flex items-center justify-center"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </AdminPanel>
      )}

      {/* Product Bulk Edit Modal */}
      <AdminModal
        isOpen={productBulkModalOpen}
        onClose={() => setProductBulkModalOpen(false)}
        title={`ویرایش گروهی ${toFa(selectedProductIds.length)} محصول`}
        subtitle="تغییرات قیمت و موجودی به صورت خودکار روی احجام و شیدهای محصولات متغیر هم اعمال می‌شوند"
        maxWidthClass="max-w-xl"
      >
        <form onSubmit={handleApplyProductBulk} className="space-y-4 text-xs">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <FieldLabel htmlFor="blk-pmode" label="نوع ویرایش قیمت">
              <select
                id="blk-pmode"
                value={bulkPriceMode}
                onChange={(e) =>
                  setBulkPriceMode(e.target.value as ProductBulkPatch['priceMode'])
                }
                className="w-full h-9 rounded-[8px] border border-[#E5DDE1] bg-[#FCFAF8] px-2.5 font-bold"
              >
                <option value="none">بدون تغییر قیمت</option>
                <option value="percent">تغییر درصدی (+/- %)</option>
                <option value="fixed_delta">تغییر مبلغ ثابت (+/- تومان)</option>
                <option value="set_discount_pct">تنظیم درصد تخفیف جدید</option>
              </select>
            </FieldLabel>
            <FieldLabel htmlFor="blk-pval" label="مقدار عدد (درصد یا تومان)">
              <input
                id="blk-pval"
                type="number"
                dir="ltr"
                disabled={bulkPriceMode === 'none'}
                value={bulkPriceDelta}
                onChange={(e) => setBulkPriceDelta(Number(e.target.value))}
                className="w-full h-9 rounded-[8px] border border-[#E5DDE1] bg-[#FCFAF8] px-3 text-left disabled:opacity-50"
              />
            </FieldLabel>

            <FieldLabel htmlFor="blk-smode" label="نوع ویرایش موجودی انبار">
              <select
                id="blk-smode"
                value={bulkStockMode}
                onChange={(e) =>
                  setBulkStockMode(e.target.value as ProductBulkPatch['stockMode'])
                }
                className="w-full h-9 rounded-[8px] border border-[#E5DDE1] bg-[#FCFAF8] px-2.5 font-bold"
              >
                <option value="none">بدون تغییر موجودی</option>
                <option value="set">تنظیم عدد ثابت برای کل/تنوع‌ها</option>
                <option value="delta">افزایش یا کاهش نسبی (+/-)</option>
              </select>
            </FieldLabel>
            <FieldLabel htmlFor="blk-sval" label="تعداد موجودی">
              <input
                id="blk-sval"
                type="number"
                dir="ltr"
                disabled={bulkStockMode === 'none'}
                value={bulkStockValue}
                onChange={(e) => setBulkStockValue(Number(e.target.value))}
                className="w-full h-9 rounded-[8px] border border-[#E5DDE1] bg-[#FCFAF8] px-3 text-left disabled:opacity-50"
              />
            </FieldLabel>

            <FieldLabel htmlFor="blk-cat" label="انتقال دسته (اختیاری)">
              <select
                id="blk-cat"
                value={bulkCatSlug}
                onChange={(e) => setBulkCatSlug(e.target.value)}
                className="w-full h-9 rounded-[8px] border border-[#E5DDE1] bg-[#FCFAF8] px-2.5"
              >
                <option value="">بدون تغییر دسته</option>
                {categories.map((c) => (
                  <option key={c.id} value={c.slug}>
                    {c.title}
                  </option>
                ))}
              </select>
            </FieldLabel>
            <FieldLabel htmlFor="blk-pub" label="وضعیت انتشار (اختیاری)">
              <select
                id="blk-pub"
                value={bulkPublishStatus}
                onChange={(e) =>
                  setBulkPublishStatus(
                    e.target.value as '' | NonNullable<Product['publishStatus']>
                  )
                }
                className="w-full h-9 rounded-[8px] border border-[#E5DDE1] bg-[#FCFAF8] px-2.5"
              >
                <option value="">بدون تغییر وضعیت</option>
                <option value="published">منتشرشده در فروشگاه</option>
                <option value="draft">پیش‌نویس (مخفی)</option>
                <option value="scheduled">زمان‌بندی‌شده</option>
              </select>
            </FieldLabel>
          </div>

          <div className="flex justify-end gap-2 pt-2 border-t border-[#EFEAEF]">
            <button
              type="button"
              onClick={() => setProductBulkModalOpen(false)}
              className="min-h-[38px] px-4 rounded-[8px] border border-[#E5DDE1] font-bold"
            >
              انصراف
            </button>
            <button
              type="submit"
              className="min-h-[38px] px-5 rounded-[8px] bg-[#9E1E5D] hover:bg-[#83194F] text-white font-bold"
            >
              اعمال تغییرات گروهی
            </button>
          </div>
        </form>
      </AdminModal>

      {ieModalEntity && canBulk && (
        <AdminImportExportModal
          isOpen
          onClose={() => setIeModalEntity(null)}
          initialEntity={ieModalEntity}
          selectedRecords={
            ieModalEntity === 'products' && selectedProductIds.length > 0
              ? products.filter((p) => selectedProductIds.includes(p.id))
              : ieModalEntity === 'categories' && selectedCategoryIds.length > 0
              ? categories.filter((c) => selectedCategoryIds.includes(c.id))
              : ieModalEntity === 'brands' && selectedBrandKeys.length > 0
              ? brands.filter((b) => selectedBrandKeys.includes(b.id || b.name))
              : ieModalEntity === 'posts' && selectedPostIds.length > 0
              ? blogPosts.filter((p) => selectedPostIds.includes(p.id))
              : undefined
          }
        />
      )}
    </div>
  );
};
