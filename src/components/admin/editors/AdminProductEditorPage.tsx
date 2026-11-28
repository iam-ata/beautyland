import React, { useEffect, useState } from 'react';
import {
  ArrowRight,
  ExternalLink,
  History,
  Image as ImageIcon,
  Plus,
  Save,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { useAuthStore } from '@/stores/useAuthStore';
import { useStorefrontStore } from '@/stores/useStorefrontStore';
import { useToastStore } from '@/stores/useToastStore';
import { useRouter } from '@/context/RouterContext';
import { captureEntityRevision } from '@/services/revisions';
import { Product, Shade, VolumeOption } from '@/types';
import { formatSignedToman, formatToman, toFa } from '@/utils/formatters';
import { AdminPanel, ErrorNotice, FieldLabel, StatusBadge } from '../AdminPrimitives';
import { PublishScheduleFields } from '../PublishScheduleFields';
import { RevisionsModal } from '../RevisionsModal';
import { MediaPickerField } from './MediaPickerField';
import { RichContentEditor } from './RichContentEditor';
import { SeoAnalyzerBox } from './SeoAnalyzerBox';

const SKIN_TYPE_OPTIONS = ['چرب', 'خشک', 'مختلط', 'حساس', 'انواع پوست'] as const;
const FRAGRANCE_NOTE_OPTIONS = ['خنک', 'گرم', 'تلخ', 'شیرین', 'ملایم'] as const;

const createBlankProduct = (defaultCategorySlug: string, defaultBrand: string): Product => ({
  id: `prod-${Date.now()}`,
  slug: `new-product-${Date.now()}`,
  title: '',
  titleEn: '',
  brand: defaultBrand,
  brandEn: defaultBrand,
  categorySlug: defaultCategorySlug,
  subCategorySlug: 'foundation',
  rating: 5,
  reviewCount: 0,
  inStock: true,
  stockCount: 15,
  isFeatured: false,
  isFlashDeal: false,
  discountPercent: 0,
  originalPrice: 1500000,
  salePrice: 1500000,
  cogs: 930000,
  images: ['/dow-assets/product-cream.webp'],
  thumbnail: '/dow-assets/product-cream.webp',
  description: '',
  shortDescription: '',
  routineSteps: ['پاک‌سازی ملایم پوست', 'استفاده در روتین صبح و شب'],
  inciTags: ['هیالورونیک اسید', 'ویتامین E'],
  inciText: '',
  safetyScore: 9.5,
  expiryLabel: '',
  skinTypes: ['انواع پوست'],
  fragranceNotes: [],
  isVariable: false,
  shades: [],
  volumes: [],
  metaTitle: '',
  metaDescription: '',
  focusKeyword: '',
  canonicalUrl: '',
  seoRobots: 'index,follow',
});

interface AdminProductEditorPageProps {
  productId: string; // 'new' or product.id
}

export const AdminProductEditorPage: React.FC<AdminProductEditorPageProps> = ({
  productId,
}) => {
  const { user } = useAuthStore();
  const {
    products,
    categories,
    brands,
    mediaAssets,
    seo,
    upsertProduct,
    deleteProduct,
  } = useStorefrontStore();
  const { showToast } = useToastStore();
  const { navigate } = useRouter();
  const [revisionsOpen, setRevisionsOpen] = useState(false);

  const isNew = productId === 'new';
  const existing = isNew ? undefined : products.find((p) => p.id === productId);

  const [draft, setDraft] = useState<Product>(() =>
    existing
      ? {
          ...existing,
          images: existing.images?.length ? existing.images : [existing.thumbnail],
          routineSteps: existing.routineSteps || [],
          inciTags: existing.inciTags || [],
          skinTypes: existing.skinTypes || [],
          fragranceNotes: existing.fragranceNotes || [],
          shades: existing.shades || [],
          volumes: existing.volumes || [],
        }
      : createBlankProduct(
          categories[0]?.slug || 'face-makeup',
          brands[0]?.name || 'لورآل'
        )
  );
  const [error, setError] = useState('');
  const [newInciTag, setNewInciTag] = useState('');
  const [newRoutineStep, setNewRoutineStep] = useState('');
  const [newGalleryUrl, setNewGalleryUrl] = useState('');

  useEffect(() => {
    if (!isNew && existing) {
      setDraft({
        ...existing,
        images: existing.images?.length ? existing.images : [existing.thumbnail],
        routineSteps: existing.routineSteps || [],
        inciTags: existing.inciTags || [],
        skinTypes: existing.skinTypes || [],
        fragranceNotes: existing.fragranceNotes || [],
        shades: existing.shades || [],
        volumes: existing.volumes || [],
      });
    }
  }, [productId, isNew, existing]);

  if (!isNew && !existing) {
    return (
      <AdminPanel
        title="محصول یافت نشد"
        subtitle="ممکن است این محصول حذف شده باشد."
      >
        <button
          type="button"
          onClick={() => navigate('/admin/products')}
          className="min-h-[42px] px-4 rounded-[8px] bg-[#9E1E5D] text-white text-xs font-bold inline-flex items-center gap-2"
        >
          <ArrowRight className="w-4 h-4" />
          <span>بازگشت به فهرست محصولات</span>
        </button>
      </AdminPanel>
    );
  }

  const cogs = draft.cogs ?? Math.round(draft.salePrice * 0.62);
  const unitProfit = draft.salePrice - cogs;
  const marginPct =
    draft.salePrice > 0 ? Math.round((unitProfit / draft.salePrice) * 100) : 0;
  const discountPct =
    draft.originalPrice > draft.salePrice
      ? Math.round(((draft.originalPrice - draft.salePrice) / draft.originalPrice) * 100)
      : 0;

  const selectedCategory = categories.find((c) => c.slug === draft.categorySlug);
  const subCategories = selectedCategory?.subCategories || [];

  const handleGenerateSlug = () => {
    const source = draft.titleEn.trim() || draft.title.trim();
    if (!source) return;
    const slug = source
      .toLowerCase()
      .replace(/[^a-z0-9\s-]/g, '')
      .trim()
      .replace(/\s+/g, '-');
    if (slug) {
      setDraft({ ...draft, slug });
    }
  };

  const handleSave = (e?: React.SyntheticEvent) => {
    e?.preventDefault();
    if (!draft.title.trim() || !draft.slug.trim()) {
      setError('عنوان فارسی محصول و نامک یکتا (Slug) الزامی هستند.');
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }
    if (draft.salePrice <= 0) {
      setError('قیمت فروش باید بزرگتر از صفر باشد.');
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }
    setError('');
    const updatedProduct: Product = {
      ...draft,
      discountPercent: discountPct > 0 ? discountPct : undefined,
      images: draft.images.length > 0 ? draft.images : [draft.thumbnail],
    };
    captureEntityRevision({
      entityKind: 'product',
      entityId: updatedProduct.id,
      title: updatedProduct.title,
      snapshot: updatedProduct,
      previousSnapshot: existing,
      savedBy: user?.name || 'مدیر سیستم',
    });
    upsertProduct(updatedProduct);
    showToast(
      isNew ? 'محصول جدید ساخته شد و در ویترین منتشر گردید.' : 'تغییرات محصول ذخیره و منتشر شد.',
      'success'
    );
    navigate('/admin/products');
  };

  const addShadeRow = () => {
    const newShade: Shade = {
      id: `sh-${Date.now()}`,
      code: '#150',
      name: 'شید جدید',
      hex: '#DFB695',
      undertone: 'طبیعی',
      stock: 10,
    };
    setDraft({
      ...draft,
      isVariable: true,
      shades: [...(draft.shades || []), newShade],
    });
  };

  const addVolumeRow = () => {
    const newVol: VolumeOption = {
      id: `vol-${Date.now()}`,
      size: '50ml',
      price: draft.salePrice,
      stock: 10,
    };
    setDraft({
      ...draft,
      isVariable: true,
      volumes: [...(draft.volumes || []), newVol],
    });
  };

  const toggleSkinType = (val: (typeof SKIN_TYPE_OPTIONS)[number]) => {
    const cur = draft.skinTypes || [];
    setDraft({
      ...draft,
      skinTypes: cur.includes(val) ? cur.filter((x) => x !== val) : [...cur, val],
    });
  };

  const toggleFragranceNote = (val: (typeof FRAGRANCE_NOTE_OPTIONS)[number]) => {
    const cur = draft.fragranceNotes || [];
    setDraft({
      ...draft,
      fragranceNotes: cur.includes(val) ? cur.filter((x) => x !== val) : [...cur, val],
    });
  };

  const baseDomain = seo.baseDomain.replace(/\/+$/, '');

  return (
    <form onSubmit={(e) => e.preventDefault()} className="space-y-5 min-w-0 max-w-full">
      {/* Top Action Strip */}
      <div className="bg-white rounded-[16px] border border-[#EAE2E6] p-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <button
            type="button"
            onClick={() => navigate('/admin/products')}
            className="min-h-[40px] px-3.5 rounded-[8px] border border-[#E5DDE1] bg-[#FCFAF8] hover:border-[#9E1E5D] text-xs font-bold inline-flex items-center gap-1.5"
          >
            <ArrowRight className="w-4 h-4" aria-hidden="true" />
            <span>بازگشت به فهرست محصولات</span>
          </button>
          <div className="min-w-0">
            <h2 className="text-sm sm:text-base font-black text-[#171517] truncate">
              {isNew ? 'افزودن محصول جدید به کاتالوگ' : `ویرایش کامل: ${draft.title}`}
            </h2>
            <p className="text-[11px] text-[#6D666A] truncate" dir="ltr">
              /product/{draft.slug}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {!isNew && (
            <>
              <button
                type="button"
                onClick={() => setRevisionsOpen(true)}
                className="min-h-[40px] px-3.5 rounded-[8px] border border-[#E5DDE1] bg-white hover:border-[#9E1E5D] text-xs font-bold inline-flex items-center gap-1.5"
              >
                <History className="w-3.5 h-3.5 text-[#9E1E5D]" />
                <span>تاریخچه نسخه‌ها</span>
              </button>
              <button
                type="button"
                onClick={() => navigate(`/product/${draft.slug}`)}
                className="min-h-[40px] px-3.5 rounded-[8px] border border-[#E5DDE1] bg-white hover:border-[#9E1E5D] text-xs font-bold inline-flex items-center gap-1.5"
              >
                <span>مشاهده در فروشگاه</span>
                <ExternalLink className="w-3.5 h-3.5 text-[#9E1E5D]" />
              </button>
            </>
          )}
          <button
            type="button"
            onClick={() => handleSave()}
            className="min-h-[40px] px-5 rounded-[8px] bg-[#9E1E5D] hover:bg-[#83194F] text-white text-xs font-bold inline-flex items-center gap-1.5 shadow-xs"
          >
            <Save className="w-4 h-4" />
            <span>ذخیره و انتشار در فروشگاه</span>
          </button>
        </div>
      </div>

      <ErrorNotice message={error} onDismiss={() => setError('')} />

      {/* Main Two-Column WooCommerce Workspace */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Right Column (8 cols): Full Product Details */}
        <div className="lg:col-span-8 space-y-5 min-w-0">
          {/* Section 1: Title, Slug & Long/Short Descriptions */}
          <AdminPanel
            title="۱. عنوان، نامک و توضیحات تخصصی محصول"
            subtitle="متون نمایشی در صفحه محصول، کارت جستجو و پیش‌نمایش سبد خرید"
          >
            <div className="space-y-4">
              <FieldLabel htmlFor="pe-title" label="عنوان فارسی محصول *">
                <input
                  id="pe-title"
                  type="text"
                  required
                  value={draft.title}
                  onChange={(e) => setDraft({ ...draft, title: e.target.value })}
                  placeholder="مثال: سرم ترمیم‌کننده ویتامین C و هیالورونیک اسید"
                  className="w-full h-11 rounded-[8px] border border-[#E5DDE1] bg-[#FCFAF8] px-3.5 text-sm font-extrabold text-[#171517]"
                />
              </FieldLabel>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <FieldLabel htmlFor="pe-en" label="عنوان لاتین (Title En)">
                  <input
                    id="pe-en"
                    type="text"
                    dir="ltr"
                    value={draft.titleEn}
                    onChange={(e) => setDraft({ ...draft, titleEn: e.target.value })}
                    className="w-full h-10 rounded-[8px] border border-[#E5DDE1] bg-[#FCFAF8] px-3 text-xs text-left"
                  />
                </FieldLabel>

                <FieldLabel
                  htmlFor="pe-slug"
                  label="نامک یکتا در آدرس (Slug) *"
                  hint="حروف انگلیسی و خط تیره"
                >
                  <div className="flex gap-2">
                    <input
                      id="pe-slug"
                      type="text"
                      required
                      dir="ltr"
                      value={draft.slug}
                      onChange={(e) =>
                        setDraft({
                          ...draft,
                          slug: e.target.value.replace(/\s+/g, '-').toLowerCase(),
                        })
                      }
                      className="flex-1 h-10 rounded-[8px] border border-[#E5DDE1] bg-[#FCFAF8] px-3 text-xs text-left"
                    />
                    <button
                      type="button"
                      onClick={handleGenerateSlug}
                      className="h-10 px-3 rounded-[8px] border border-[#E5DDE1] bg-white hover:border-[#9E1E5D] text-[11px] font-bold whitespace-nowrap"
                    >
                      تولید خودکار
                    </button>
                  </div>
                </FieldLabel>
              </div>

              <FieldLabel
                htmlFor="pe-short"
                label="معرفی کوتاه (نمایش زیر عنوان و در سبد خرید)"
              >
                <input
                  id="pe-short"
                  type="text"
                  value={draft.shortDescription}
                  onChange={(e) =>
                    setDraft({ ...draft, shortDescription: e.target.value })
                  }
                  className="w-full h-10 rounded-[8px] border border-[#E5DDE1] bg-[#FCFAF8] px-3 text-xs"
                />
              </FieldLabel>

              <RichContentEditor
                id="pe-desc"
                label="توضیحات جامع و تخصصی محصول (ویرایشگر حرفه‌ای + HTML + باکس CTA)"
                hint="متن معرفی محصول، روش مصرف، ترکیبات کلیدی و بنر مشاوره/خرید اختصاصی"
                value={draft.description}
                onChange={(html) => setDraft({ ...draft, description: html })}
                minHeight={240}
              />
            </div>
          </AdminPanel>

          {/* Section 2: Pricing, COGS Margin & Inventory */}
          <AdminPanel
            title="۲. قیمت‌گذاری، سود خالص (COGS) و موجودی انبار"
            subtitle="تمامی محاسبات سود و تخفیف به‌صورت زنده در ویترین و حسابداری اعمال می‌شوند"
          >
            <div className="space-y-4">
              {/* Live Profit Metrics Strip */}
              <div className="grid grid-cols-3 gap-3 p-3.5 rounded-[12px] bg-[#FCFAF8] border border-[#EAE2E6] text-xs">
                <div>
                  <span className="block text-[11px] text-[#6D666A]">تخفیف نمایشی</span>
                  <strong className="text-sm font-black text-[#9E1E5D]">
                    {toFa(discountPct)}٪
                  </strong>
                </div>
                <div>
                  <span className="block text-[11px] text-[#6D666A]">سود ناخالص هر عدد</span>
                  <strong
                    className={`text-sm font-black ${
                      unitProfit >= 0 ? 'text-[#035A30]' : 'text-[#B91C1C]'
                    }`}
                  >
                    {formatSignedToman(unitProfit)}
                  </strong>
                </div>
                <div>
                  <span className="block text-[11px] text-[#6D666A]">حاشیه سود محصول</span>
                  <strong className="text-sm font-black text-[#171517]">
                    {toFa(marginPct)}٪
                  </strong>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                <FieldLabel
                  htmlFor="pe-sale"
                  label="قیمت فروش نهایی (تومان) *"
                  hint={formatToman(draft.salePrice)}
                >
                  <input
                    id="pe-sale"
                    type="number"
                    min={1000}
                    dir="ltr"
                    value={draft.salePrice}
                    onChange={(e) =>
                      setDraft({
                        ...draft,
                        salePrice: Math.max(0, Number(e.target.value)),
                      })
                    }
                    className="w-full h-10 rounded-[8px] border border-[#E5DDE1] bg-[#FCFAF8] px-3 text-xs text-left"
                  />
                </FieldLabel>

                <FieldLabel
                  htmlFor="pe-orig"
                  label="قیمت قبل از تخفیف (خط‌خورده)"
                  hint={formatToman(draft.originalPrice)}
                >
                  <input
                    id="pe-orig"
                    type="number"
                    min={0}
                    dir="ltr"
                    value={draft.originalPrice}
                    onChange={(e) =>
                      setDraft({
                        ...draft,
                        originalPrice: Math.max(0, Number(e.target.value)),
                      })
                    }
                    className="w-full h-10 rounded-[8px] border border-[#E5DDE1] bg-[#FCFAF8] px-3 text-xs text-left"
                  />
                </FieldLabel>

                <FieldLabel
                  htmlFor="pe-cogs"
                  label="بهای تمام‌شده خرید / COGS"
                  hint={formatToman(cogs)}
                >
                  <input
                    id="pe-cogs"
                    type="number"
                    min={0}
                    dir="ltr"
                    value={cogs}
                    onChange={(e) =>
                      setDraft({
                        ...draft,
                        cogs: Math.max(0, Number(e.target.value)),
                      })
                    }
                    className="w-full h-10 rounded-[8px] border border-[#E5DDE1] bg-[#FCFAF8] px-3 text-xs text-left"
                  />
                </FieldLabel>

                <FieldLabel htmlFor="pe-stock" label="تعداد موجودی انبار">
                  <input
                    id="pe-stock"
                    type="number"
                    min={0}
                    dir="ltr"
                    value={draft.stockCount}
                    onChange={(e) =>
                      setDraft({
                        ...draft,
                        stockCount: Math.max(0, Number(e.target.value)),
                        inStock: Number(e.target.value) > 0,
                      })
                    }
                    className="w-full h-10 rounded-[8px] border border-[#E5DDE1] bg-[#FCFAF8] px-3 text-xs text-left"
                  />
                </FieldLabel>

                <FieldLabel htmlFor="pe-safety" label="امتیاز سلامت فرمول (از ۱۰)">
                  <input
                    id="pe-safety"
                    type="number"
                    min={1}
                    max={10}
                    step={0.1}
                    dir="ltr"
                    value={draft.safetyScore ?? 9.5}
                    onChange={(e) =>
                      setDraft({
                        ...draft,
                        safetyScore: Math.min(10, Math.max(1, Number(e.target.value))),
                      })
                    }
                    className="w-full h-10 rounded-[8px] border border-[#E5DDE1] bg-[#FCFAF8] px-3 text-xs text-left"
                  />
                </FieldLabel>

                <FieldLabel
                  htmlFor="pe-expiry"
                  label="تاریخ انقضای محصول (نمایش در جدول مشخصات)"
                  hint="خالی = تاریخ پیش‌فرض تنظیمات"
                >
                  <input
                    id="pe-expiry"
                    type="text"
                    placeholder="مثلاً: ۱۴۰۶/۰۹"
                    value={draft.expiryLabel || ''}
                    onChange={(e) =>
                      setDraft({ ...draft, expiryLabel: e.target.value })
                    }
                    className="w-full h-10 rounded-[8px] border border-[#E5DDE1] bg-[#FCFAF8] px-3 text-xs"
                  />
                </FieldLabel>
              </div>
            </div>
          </AdminPanel>

          {/* Section 3: Gallery Images */}
          <AdminPanel
            title={`۳. گالری تصاویر محصول (${toFa(draft.images.length)} تصویر)`}
            subtitle="تصویر اضافه کنید، از کتابخانه رسانه بردارید یا تصویر شاخص را عوض کنید (در لایت‌باکس صفحه محصول نمایش می‌یابد)"
          >
            <div className="space-y-4">
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                {draft.images.map((imgUrl, idx) => {
                  const isMain = imgUrl === draft.thumbnail;
                  return (
                    <div
                      key={`${imgUrl}-${idx}`}
                      className={`p-2.5 rounded-[12px] border space-y-2 ${
                        isMain
                          ? 'border-[#9E1E5D] bg-[#FFF0F7]'
                          : 'border-[#EAE2E6] bg-[#FCFAF8]'
                      }`}
                    >
                      <div className="aspect-square rounded-[8px] bg-white border border-[#EFEAEF] overflow-hidden flex items-center justify-center p-1">
                        {imgUrl ? (
                          <img
                            src={imgUrl}
                            alt={`تصویر ${idx + 1}`}
                            className="max-w-full max-h-full object-contain"
                          />
                        ) : (
                          <ImageIcon className="w-6 h-6 text-[#6D666A]" />
                        )}
                      </div>
                      <div className="flex items-center justify-between gap-1 text-[10px]">
                        <button
                          type="button"
                          onClick={() => setDraft({ ...draft, thumbnail: imgUrl })}
                          className={`flex-1 h-7 rounded font-bold border ${
                            isMain
                              ? 'bg-[#9E1E5D] border-[#9E1E5D] text-white'
                              : 'bg-white border-[#E5DDE1] text-[#171517]'
                          }`}
                        >
                          {isMain ? 'تصویر اصلی' : 'اصلی شود'}
                        </button>
                        {idx > 0 && (
                          <button
                            type="button"
                            aria-label="جابه جایی تصویر به راست"
                            onClick={() => {
                              const next = [...draft.images];
                              [next[idx - 1], next[idx]] = [next[idx], next[idx - 1]];
                              setDraft({ ...draft, images: next });
                            }}
                            className="w-6 h-7 rounded border border-[#E5DDE1] bg-white text-[#595452] font-bold"
                          >
                            →
                          </button>
                        )}
                        {idx < draft.images.length - 1 && (
                          <button
                            type="button"
                            aria-label="جابه جایی تصویر به چپ"
                            onClick={() => {
                              const next = [...draft.images];
                              [next[idx], next[idx + 1]] = [next[idx + 1], next[idx]];
                              setDraft({ ...draft, images: next });
                            }}
                            className="w-6 h-7 rounded border border-[#E5DDE1] bg-white text-[#595452] font-bold"
                          >
                            ←
                          </button>
                        )}
                        {draft.images.length > 1 && (
                          <button
                            type="button"
                            aria-label="حذف تصویر از گالری"
                            onClick={() => {
                              const next = draft.images.filter((_, i) => i !== idx);
                              setDraft({
                                ...draft,
                                images: next,
                                thumbnail: isMain ? next[0] || '' : draft.thumbnail,
                              });
                            }}
                            className="w-7 h-7 rounded bg-[#FEE2E2] text-[#B91C1C] flex items-center justify-center"
                          >
                            <Trash2 className="w-3 h-3" />
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>

              <div className="flex flex-wrap gap-2 text-xs">
                <input
                  type="text"
                  dir="ltr"
                  placeholder="آدرس تصویر برای افزودن به گالری..."
                  value={newGalleryUrl}
                  onChange={(e) => setNewGalleryUrl(e.target.value)}
                  className="flex-1 min-w-[180px] h-9 rounded-[8px] border border-[#E5DDE1] bg-[#FCFAF8] px-3 text-left"
                />
                <select
                  aria-label="افزودن از کتابخانه رسانه به گالری"
                  value=""
                  onChange={(e) => {
                    if (!e.target.value) return;
                    setDraft({
                      ...draft,
                      images: [...draft.images, e.target.value],
                    });
                  }}
                  className="h-9 rounded-[8px] border border-[#E5DDE1] bg-white px-2.5 text-[11px] font-bold"
                >
                  <option value="">+ افزودن از رسانه...</option>
                  {mediaAssets.map((m) => (
                    <option key={m.id} value={m.url}>
                      {m.title}
                    </option>
                  ))}
                </select>
                <button
                  type="button"
                  onClick={() => {
                    const clean = newGalleryUrl.trim();
                    if (!clean) return;
                    setDraft({
                      ...draft,
                      images: [...draft.images, clean],
                      thumbnail: draft.thumbnail || clean,
                    });
                    setNewGalleryUrl('');
                  }}
                  className="h-9 px-3.5 rounded-[8px] border border-[#E5DDE1] bg-white hover:border-[#9E1E5D] font-bold"
                >
                  افزودن به گالری
                </button>
              </div>
            </div>
          </AdminPanel>

          {/* Section 4: Variants (Shades & Volumes) */}
          <AdminPanel
            title={`۴. ماتریس شیدهای رنگی (${toFa(draft.shades?.length || 0)}) و احجام عطر (${toFa(draft.volumes?.length || 0)})`}
            subtitle="با تعریف شید یا حجم، انتخاب گزینه در صفحه محصول اجباری می‌شود و قیمت/موجودی هر گزینه جداگانه کنترل می‌گردد"
          >
            <div className="space-y-6">
              {/* Shades */}
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <h3 className="text-xs font-black text-[#171517]">شیدهای رنگی و آندرتون</h3>
                  <button
                    type="button"
                    onClick={addShadeRow}
                    className="min-h-[34px] px-3 rounded-[8px] bg-[#FFF0F7] border border-[#F7B9D8] text-[#9E1E5D] text-xs font-bold inline-flex items-center gap-1"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>افزودن شید</span>
                  </button>
                </div>

                {(draft.shades || []).length === 0 ? (
                  <p className="text-xs text-[#6D666A] py-2">
                    شیدی ثبت نشده است (مناسب کرم‌پودر، کانسیلر، رژ لب و پنکیک).
                  </p>
                ) : (
                  <div className="space-y-2.5">
                    {(draft.shades || []).map((sh, i) => (
                      <div
                        key={sh.id}
                        className="p-3 rounded-[10px] border border-[#EAE2E6] bg-[#FCFAF8] grid grid-cols-1 sm:grid-cols-12 gap-2.5 items-center text-xs"
                      >
                        <div className="sm:col-span-3 flex items-center gap-2">
                          <input
                            type="color"
                            aria-label="رنگ شید"
                            value={sh.hex}
                            onChange={(e) =>
                              setDraft({
                                ...draft,
                                shades: draft.shades?.map((s, idx) =>
                                  idx === i ? { ...s, hex: e.target.value } : s
                                ),
                              })
                            }
                            className="w-8 h-8 rounded-full border border-[#E5DDE1] cursor-pointer flex-shrink-0"
                          />
                          <input
                            type="text"
                            dir="ltr"
                            aria-label="کد شید"
                            value={sh.code}
                            onChange={(e) =>
                              setDraft({
                                ...draft,
                                shades: draft.shades?.map((s, idx) =>
                                  idx === i ? { ...s, code: e.target.value } : s
                                ),
                              })
                            }
                            className="w-full h-8 rounded border border-[#E5DDE1] bg-white px-2 text-left"
                          />
                        </div>
                        <input
                          type="text"
                          aria-label="نام شید"
                          value={sh.name}
                          onChange={(e) =>
                            setDraft({
                              ...draft,
                              shades: draft.shades?.map((s, idx) =>
                                idx === i ? { ...s, name: e.target.value } : s
                              ),
                            })
                          }
                          className="sm:col-span-4 h-8 rounded border border-[#E5DDE1] bg-white px-2.5"
                        />
                        <select
                          aria-label="آندرتون پوست"
                          value={sh.undertone}
                          onChange={(e) =>
                            setDraft({
                              ...draft,
                              shades: draft.shades?.map((s, idx) =>
                                idx === i
                                  ? {
                                      ...s,
                                      undertone: e.target.value as 'سرد' | 'طبیعی' | 'گرم',
                                    }
                                  : s
                              ),
                            })
                          }
                          className="sm:col-span-2 h-8 rounded border border-[#E5DDE1] bg-white px-2"
                        >
                          <option value="سرد">سرد (Cool)</option>
                          <option value="طبیعی">طبیعی</option>
                          <option value="گرم">گرم (Warm)</option>
                        </select>
                        <input
                          type="number"
                          min={0}
                          dir="ltr"
                          aria-label="موجودی شید"
                          value={sh.stock}
                          onChange={(e) =>
                            setDraft({
                              ...draft,
                              shades: draft.shades?.map((s, idx) =>
                                idx === i
                                  ? { ...s, stock: Math.max(0, Number(e.target.value)) }
                                  : s
                              ),
                            })
                          }
                          className="sm:col-span-2 h-8 rounded border border-[#E5DDE1] bg-white px-2 text-left"
                        />
                        <button
                          type="button"
                          aria-label={`حذف شید ${sh.name}`}
                          onClick={() =>
                            setDraft({
                              ...draft,
                              shades: draft.shades?.filter((_, idx) => idx !== i),
                            })
                          }
                          className="sm:col-span-1 w-8 h-8 rounded bg-[#FEE2E2] text-[#B91C1C] flex items-center justify-center justify-self-end"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Volumes */}
              <div className="pt-4 border-t border-[#F2ECEF] space-y-3">
                <div className="flex items-center justify-between">
                  <h3 className="text-xs font-black text-[#171517]">
                    گزینه‌های حجم عطر و میل (Volumes)
                  </h3>
                  <button
                    type="button"
                    onClick={addVolumeRow}
                    className="min-h-[34px] px-3 rounded-[8px] border border-[#E5DDE1] bg-white hover:border-[#9E1E5D] text-xs font-bold inline-flex items-center gap-1"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>افزودن حجم</span>
                  </button>
                </div>

                {(draft.volumes || []).map((vol, i) => (
                  <div
                    key={vol.id}
                    className="p-3 rounded-[10px] border border-[#EAE2E6] bg-[#FCFAF8] grid grid-cols-1 sm:grid-cols-12 gap-2.5 items-center text-xs"
                  >
                    <input
                      type="text"
                      dir="ltr"
                      aria-label="حجم"
                      value={vol.size}
                      onChange={(e) =>
                        setDraft({
                          ...draft,
                          volumes: draft.volumes?.map((v, idx) =>
                            idx === i ? { ...v, size: e.target.value } : v
                          ),
                        })
                      }
                      className="sm:col-span-4 h-8 rounded border border-[#E5DDE1] bg-white px-2.5 text-left"
                    />
                    <input
                      type="number"
                      min={0}
                      dir="ltr"
                      aria-label="قیمت حجم"
                      value={vol.price}
                      onChange={(e) =>
                        setDraft({
                          ...draft,
                          volumes: draft.volumes?.map((v, idx) =>
                            idx === i
                              ? { ...v, price: Math.max(0, Number(e.target.value)) }
                              : v
                          ),
                        })
                      }
                      className="sm:col-span-4 h-8 rounded border border-[#E5DDE1] bg-white px-2.5 text-left"
                    />
                    <input
                      type="number"
                      min={0}
                      dir="ltr"
                      aria-label="موجودی حجم"
                      value={vol.stock}
                      onChange={(e) =>
                        setDraft({
                          ...draft,
                          volumes: draft.volumes?.map((v, idx) =>
                            idx === i
                              ? { ...v, stock: Math.max(0, Number(e.target.value)) }
                              : v
                          ),
                        })
                      }
                      className="sm:col-span-3 h-8 rounded border border-[#E5DDE1] bg-white px-2.5 text-left"
                    />
                    <button
                      type="button"
                      aria-label={`حذف حجم ${vol.size}`}
                      onClick={() =>
                        setDraft({
                          ...draft,
                          volumes: draft.volumes?.filter((_, idx) => idx !== i),
                        })
                      }
                      className="sm:col-span-1 w-8 h-8 rounded bg-[#FEE2E2] text-[#B91C1C] flex items-center justify-center justify-self-end"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          </AdminPanel>

          {/* Section 5: Skin Types, Fragrance Notes, Routine Steps & INCI */}
          <AdminPanel
            title="۵. مشخصات تخصصی پوست، رایحه، نحوه مصرف و فرمولاسیون INCI"
            subtitle="این برچسب‌ها مستقیماً در فیلترهای هوشمند فروشگاه و تب INCI صفحه محصول استفاده می‌شوند"
          >
            <div className="space-y-5 text-xs">
              {/* Skin types */}
              <div className="space-y-2">
                <span className="block font-bold text-[#171517]">
                  تیپ پوستی مناسب (برای فیلتر محصولات مراقبتی)
                </span>
                <div className="flex flex-wrap gap-2">
                  {SKIN_TYPE_OPTIONS.map((st) => {
                    const active = (draft.skinTypes || []).includes(st);
                    return (
                      <button
                        key={st}
                        type="button"
                        aria-pressed={active}
                        onClick={() => toggleSkinType(st)}
                        className={`min-h-[34px] px-3 rounded-[8px] border font-bold transition-colors ${
                          active
                            ? 'bg-[#EEFDF5] border-[#08794C] text-[#035A30]'
                            : 'bg-[#FCFAF8] border-[#E5DDE1] text-[#595452]'
                        }`}
                      >
                        {st}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Fragrance notes */}
              <div className="space-y-2">
                <span className="block font-bold text-[#171517]">
                  طبع و نت رایحه (ویژه دسته عطر و ادکلن)
                </span>
                <div className="flex flex-wrap gap-2">
                  {FRAGRANCE_NOTE_OPTIONS.map((note) => {
                    const active = (draft.fragranceNotes || []).includes(note);
                    return (
                      <button
                        key={note}
                        type="button"
                        aria-pressed={active}
                        onClick={() => toggleFragranceNote(note)}
                        className={`min-h-[34px] px-3 rounded-[8px] border font-bold transition-colors ${
                          active
                            ? 'bg-[#FFF0F7] border-[#9E1E5D] text-[#9E1E5D]'
                            : 'bg-[#FCFAF8] border-[#E5DDE1] text-[#595452]'
                        }`}
                      >
                        {note}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Routine steps */}
              <div className="space-y-2">
                <span className="block font-bold text-[#171517]">
                  مراحل پیشنهادی استفاده (Routine Steps)
                </span>
                <div className="space-y-2">
                  {(draft.routineSteps || []).map((step, i) => (
                    <div key={i} className="flex items-center gap-2">
                      <span className="w-6 h-6 rounded bg-[#FCFAF8] border border-[#E5DDE1] text-[11px] font-bold flex items-center justify-center flex-shrink-0">
                        {toFa(i + 1)}
                      </span>
                      <input
                        type="text"
                        aria-label={`مرحله مصرف ${i + 1}`}
                        value={step}
                        onChange={(e) =>
                          setDraft({
                            ...draft,
                            routineSteps: (draft.routineSteps || []).map((x, idx) =>
                              idx === i ? e.target.value : x
                            ),
                          })
                        }
                        className="flex-1 h-9 rounded-[8px] border border-[#E5DDE1] bg-[#FCFAF8] px-3"
                      />
                      <button
                        type="button"
                        aria-label="حذف مرحله"
                        onClick={() =>
                          setDraft({
                            ...draft,
                            routineSteps: (draft.routineSteps || []).filter(
                              (_, idx) => idx !== i
                            ),
                          })
                        }
                        className="w-9 h-9 rounded-[8px] bg-[#FEE2E2] text-[#B91C1C] flex items-center justify-center"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={newRoutineStep}
                    onChange={(e) => setNewRoutineStep(e.target.value)}
                    placeholder="افزودن مرحله مصرف جدید..."
                    className="flex-1 h-9 rounded-[8px] border border-[#E5DDE1] bg-[#FCFAF8] px-3"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      if (!newRoutineStep.trim()) return;
                      setDraft({
                        ...draft,
                        routineSteps: [
                          ...(draft.routineSteps || []),
                          newRoutineStep.trim(),
                        ],
                      });
                      setNewRoutineStep('');
                    }}
                    className="h-9 px-3.5 rounded-[8px] border border-[#E5DDE1] bg-white hover:border-[#9E1E5D] font-bold"
                  >
                    افزودن مرحله
                  </button>
                </div>
              </div>

              {/* Active INCI tags */}
              <div className="space-y-2">
                <span className="block font-bold text-[#171517]">
                  تگ ترکیبات فعال (INCI Highlights)
                </span>
                <div className="flex flex-wrap gap-2">
                  {(draft.inciTags || []).map((tag) => (
                    <span
                      key={tag}
                      className="inline-flex items-center gap-1.5 px-3 py-1 rounded-[8px] bg-[#FFF0F7] border border-[#F7B9D8] text-[#9E1E5D] font-bold"
                    >
                      <span>{tag}</span>
                      <button
                        type="button"
                        aria-label={`حذف ${tag}`}
                        onClick={() =>
                          setDraft({
                            ...draft,
                            inciTags: draft.inciTags?.filter((t) => t !== tag),
                          })
                        }
                        className="hover:text-[#171517]"
                      >
                        ×
                      </button>
                    </span>
                  ))}
                </div>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={newInciTag}
                    onChange={(e) => setNewInciTag(e.target.value)}
                    placeholder="مثال: نیاسینامید ۴٪"
                    className="flex-1 h-9 rounded-[8px] border border-[#E5DDE1] bg-[#FCFAF8] px-3"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      const clean = newInciTag.trim();
                      if (!clean) return;
                      setDraft({
                        ...draft,
                        inciTags: [...(draft.inciTags || []), clean],
                      });
                      setNewInciTag('');
                    }}
                    className="h-9 px-3.5 rounded-[8px] border border-[#E5DDE1] bg-white hover:border-[#9E1E5D] font-bold"
                  >
                    افزودن ترکیب
                  </button>
                </div>
              </div>

              <FieldLabel htmlFor="pe-inci-raw" label="لیست کامل فرمولاسیون استاندارد (INCI)">
                <textarea
                  id="pe-inci-raw"
                  dir="ltr"
                  rows={3}
                  value={draft.inciText || ''}
                  onChange={(e) => setDraft({ ...draft, inciText: e.target.value })}
                  className="w-full rounded-[8px] border border-[#E5DDE1] bg-[#FCFAF8] p-3 text-xs text-left"
                />
              </FieldLabel>
            </div>
          </AdminPanel>

          {/* Section 6: Product SEO & Yoast / Rank Math Live Analyzer */}
          <SeoAnalyzerBox
            idPrefix="pe-seo"
            panelTitle="۶. سئو اختصاصی محصول و تحلیلگر Yoast / Rank Math"
            panelSubtitle="تنظیمات سئو، مترادف‌های کلمه کلیدی، محتوای ستونی، SERP موبایل/دسکتاپ و Open Graph"
            entityType="product"
            title={draft.title}
            slug={draft.slug}
            urlPathPrefix="/product/"
            contentHtml={draft.description}
            hasFeaturedImage={Boolean(draft.thumbnail || draft.images?.[0])}
            metaTitle={draft.metaTitle || ''}
            metaDescription={draft.metaDescription || ''}
            focusKeyword={draft.focusKeyword || ''}
            keywordSynonyms={draft.keywordSynonyms || []}
            cornerstone={Boolean(draft.cornerstone)}
            canonicalUrl={draft.canonicalUrl || ''}
            seoRobots={draft.seoRobots || 'index,follow'}
            ogTitle={draft.ogTitle || ''}
            ogDescription={draft.ogDescription || ''}
            baseDomain={baseDomain}
            fallbackDescription={draft.shortDescription || draft.description}
            onChange={(patch) =>
              setDraft({
                ...draft,
                ...patch,
              })
            }
          />
        </div>

        {/* Left Sticky Sidebar (4 cols): Publish, Thumbnail, Category & Brand */}
        <aside className="lg:col-span-4 space-y-5 lg:sticky lg:top-20 min-w-0">
          <AdminPanel title="انتشار و وضعیت فروش">
            <div className="space-y-3.5 text-xs">
              <div className="flex items-center justify-between">
                <span className="text-[#595452]">وضعیت انبار:</span>
                <StatusBadge
                  tone={
                    draft.stockCount <= 0
                      ? 'danger'
                      : draft.stockCount <= 5
                      ? 'warning'
                      : 'success'
                  }
                  label={
                    draft.stockCount <= 0
                      ? 'ناموجود'
                      : draft.stockCount <= 5
                      ? `موجودی محدود (${toFa(draft.stockCount)})`
                      : `موجود (${toFa(draft.stockCount)} عدد)`
                  }
                />
              </div>

              <div className="space-y-2.5 pt-2 border-t border-[#F2ECEF] font-bold">
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={Boolean(draft.isFlashDeal)}
                    onChange={(e) =>
                      setDraft({ ...draft, isFlashDeal: e.target.checked })
                    }
                  />
                  <span>نمایش در پیشنهادات شگفت‌انگیز</span>
                </label>

                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={Boolean(draft.isFeatured)}
                    onChange={(e) =>
                      setDraft({ ...draft, isFeatured: e.target.checked })
                    }
                  />
                  <span>محصول ویژه (Featured)</span>
                </label>

                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={draft.isVariable}
                    onChange={(e) =>
                      setDraft({ ...draft, isVariable: e.target.checked })
                    }
                  />
                  <span>قفل خرید تا انتخاب شید/حجم (متغیر)</span>
                </label>
              </div>

              <div className="pt-2">
                <PublishScheduleFields
                  idPrefix="pe-sched"
                  compact
                  value={draft}
                  onChange={(patch) => setDraft({ ...draft, ...patch })}
                />
              </div>

              <div className="pt-3 border-t border-[#F2ECEF] flex flex-col gap-2">
                <button
                  type="button"
                  onClick={() => handleSave()}
                  className="w-full min-h-[42px] rounded-[8px] bg-[#9E1E5D] hover:bg-[#83194F] text-white font-bold flex items-center justify-center gap-1.5"
                >
                  <Save className="w-4 h-4" />
                  <span>ذخیره و انتشار در فروشگاه</span>
                </button>
                <button
                  type="button"
                  onClick={() => navigate('/admin/products')}
                  className="w-full min-h-[38px] rounded-[8px] border border-[#E5DDE1] text-[#595452] font-bold"
                >
                  انصراف و بازگشت
                </button>
                {!isNew && (
                  <button
                    type="button"
                    onClick={() => {
                      deleteProduct(draft.id);
                      showToast(`محصول «${draft.title}» حذف شد.`, 'warning');
                      navigate('/admin/products');
                    }}
                    className="w-full min-h-[38px] rounded-[8px] bg-[#FEE2E2] text-[#B91C1C] font-bold inline-flex items-center justify-center gap-1.5"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>حذف دائمی محصول</span>
                  </button>
                )}
              </div>
            </div>
          </AdminPanel>

          <AdminPanel title="دسته‌بندی و زیردسته">
            <div className="space-y-3">
              <FieldLabel htmlFor="pe-cat" label="دسته‌بندی اصلی">
                <select
                  id="pe-cat"
                  value={draft.categorySlug}
                  onChange={(e) => {
                    const nextCat = categories.find((c) => c.slug === e.target.value);
                    setDraft({
                      ...draft,
                      categorySlug: e.target.value,
                      subCategorySlug: nextCat?.subCategories[0]?.slug || '',
                    });
                  }}
                  className="w-full h-10 rounded-[8px] border border-[#E5DDE1] bg-[#FCFAF8] px-3 text-xs font-bold"
                >
                  {categories.map((c) => (
                    <option key={c.id} value={c.slug}>
                      {c.title}
                    </option>
                  ))}
                </select>
              </FieldLabel>

              <FieldLabel htmlFor="pe-subcat" label="زیردسته تخصصی">
                <select
                  id="pe-subcat"
                  value={draft.subCategorySlug}
                  onChange={(e) =>
                    setDraft({ ...draft, subCategorySlug: e.target.value })
                  }
                  className="w-full h-10 rounded-[8px] border border-[#E5DDE1] bg-[#FCFAF8] px-3 text-xs"
                >
                  {subCategories.length === 0 ? (
                    <option value="">بدون زیردسته</option>
                  ) : (
                    subCategories.map((sub) => (
                      <option key={sub.id} value={sub.slug}>
                        {sub.title}
                      </option>
                    ))
                  )}
                </select>
              </FieldLabel>
            </div>
          </AdminPanel>

          <AdminPanel title="برند سازنده">
            <div className="space-y-3">
              <FieldLabel htmlFor="pe-brand-pick" label="انتخاب سریع از برندهای ثبت‌شده">
                <select
                  id="pe-brand-pick"
                  value=""
                  onChange={(e) => {
                    const b = brands.find((item) => item.name === e.target.value);
                    if (b) {
                      setDraft({ ...draft, brand: b.name, brandEn: b.nameEn });
                    }
                  }}
                  className="w-full h-9 rounded-[8px] border border-[#E5DDE1] bg-white px-2.5 text-xs font-bold"
                >
                  <option value="">انتخاب برند...</option>
                  {brands.map((b) => (
                    <option key={b.name} value={b.name}>
                      {b.name} ({b.nameEn})
                    </option>
                  ))}
                </select>
              </FieldLabel>

              <FieldLabel htmlFor="pe-brand" label="نام فارسی برند">
                <input
                  id="pe-brand"
                  type="text"
                  value={draft.brand}
                  onChange={(e) => setDraft({ ...draft, brand: e.target.value })}
                  className="w-full h-9 rounded-[8px] border border-[#E5DDE1] bg-[#FCFAF8] px-3 text-xs font-bold"
                />
              </FieldLabel>

              <FieldLabel htmlFor="pe-brand-en" label="نام لاتین برند">
                <input
                  id="pe-brand-en"
                  type="text"
                  dir="ltr"
                  value={draft.brandEn}
                  onChange={(e) => setDraft({ ...draft, brandEn: e.target.value })}
                  className="w-full h-9 rounded-[8px] border border-[#E5DDE1] bg-[#FCFAF8] px-3 text-xs text-left"
                />
              </FieldLabel>
            </div>
          </AdminPanel>

          <AdminPanel title="تصویر شاخص محصول">
            <MediaPickerField
              id="pe-thumb"
              label="تصویر اصلی کارت و ویترین"
              value={draft.thumbnail}
              onChange={(url) =>
                setDraft({
                  ...draft,
                  thumbnail: url,
                  images: url ? [url, ...draft.images.filter((x) => x !== url)] : draft.images,
                })
              }
            />
          </AdminPanel>
        </aside>
      </div>

      {!isNew && (
        <RevisionsModal
          isOpen={revisionsOpen}
          onClose={() => setRevisionsOpen(false)}
          entityKind="product"
          entityId={draft.id}
          entityTitle={draft.title}
          currentSnapshot={draft}
          onRestore={(restored) => {
            const p = restored as Product;
            setDraft(p);
            upsertProduct(p);
          }}
        />
      )}
    </form>
  );
};
