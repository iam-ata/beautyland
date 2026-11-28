import React, { useEffect, useState } from 'react';
import { ArrowRight, ExternalLink, Plus, Save, Trash2 } from 'lucide-react';
import { useStorefrontStore } from '@/stores/useStorefrontStore';
import { useToastStore } from '@/stores/useToastStore';
import { useRouter } from '@/context/RouterContext';
import { Category, SubCategory } from '@/types';
import { toFa } from '@/utils/formatters';
import { AdminPanel, ErrorNotice, FieldLabel, StatusBadge } from '../AdminPrimitives';
import { MediaPickerField } from './MediaPickerField';
import { RichContentEditor } from './RichContentEditor';
import { SeoAnalyzerBox } from './SeoAnalyzerBox';

const createBlankCategory = (): Category => ({
  id: `cat-${Date.now()}`,
  slug: `category-${Date.now()}`,
  title: '',
  titleEn: '',
  iconName: 'Sparkles',
  image: '/dow-assets/category-skin.png',
  color: '#9E1E5D',
  tileBg: '#FFF0F7',
  badgeText: 'جدید',
  shortDesc: '',
  productCount: 5,
  subCategories: [],
});

export const AdminCategoryEditorPage: React.FC<{ categoryId: string }> = ({
  categoryId,
}) => {
  const { categories, cms, seo, upsertCategory, deleteCategory } = useStorefrontStore();
  const { showToast } = useToastStore();
  const { navigate } = useRouter();

  const isNew = categoryId === 'new';
  const existing = isNew ? undefined : categories.find((c) => c.id === categoryId);

  const [draft, setDraft] = useState<Category>(() =>
    existing
      ? { ...existing, subCategories: existing.subCategories || [] }
      : createBlankCategory()
  );
  const [error, setError] = useState('');

  useEffect(() => {
    if (!isNew && existing) {
      setDraft({ ...existing, subCategories: existing.subCategories || [] });
    }
  }, [categoryId, isNew, existing]);

  if (!isNew && !existing) {
    return (
      <AdminPanel title="دسته‌بندی یافت نشد">
        <button
          type="button"
          onClick={() => navigate('/admin/categories')}
          className="min-h-[40px] px-4 rounded-[8px] bg-[#9E1E5D] text-white text-xs font-bold inline-flex items-center gap-1.5"
        >
          <ArrowRight className="w-4 h-4" />
          <span>بازگشت به فهرست دسته‌ها</span>
        </button>
      </AdminPanel>
    );
  }

  const handleSave = (e?: React.SyntheticEvent) => {
    e?.preventDefault();
    if (!draft.title.trim() || !draft.slug.trim()) {
      setError('نام فارسی دسته و نامک انگلیسی (Slug) الزامی هستند.');
      return;
    }
    setError('');
    upsertCategory(draft);
    showToast('اطلاعات دسته‌بندی و زیردسته‌ها ذخیره شد.', 'success');
    navigate('/admin/categories');
  };

  const addSubCategory = () => {
    const newSub: SubCategory = {
      id: `sub-${Date.now()}`,
      slug: `sub-${Date.now()}`,
      title: 'زیردسته جدید',
      titleEn: 'New Subcategory',
      productCount: 4,
    };
    setDraft({
      ...draft,
      subCategories: [...draft.subCategories, newSub],
    });
  };

  return (
    <form onSubmit={(e) => e.preventDefault()} className="space-y-5 min-w-0 max-w-full">
      <div className="bg-white rounded-[16px] border border-[#EAE2E6] p-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <button
            type="button"
            onClick={() => navigate('/admin/categories')}
            className="min-h-[40px] px-3.5 rounded-[8px] border border-[#E5DDE1] bg-[#FCFAF8] hover:border-[#9E1E5D] text-xs font-bold inline-flex items-center gap-1.5"
          >
            <ArrowRight className="w-4 h-4" />
            <span>بازگشت به کاتالوگ</span>
          </button>
          <div className="min-w-0">
            <h2 className="text-sm sm:text-base font-black text-[#171517] truncate">
              {isNew
                ? 'ساخت دسته‌بندی جدید'
                : `ویرایش جامع دسته و زیردسته‌ها: ${draft.title}`}
            </h2>
            <p className="text-[11px] text-[#6D666A]" dir="ltr">
              /shop?category={draft.slug}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {!isNew && (
            <button
              type="button"
              onClick={() => navigate(`/shop?category=${draft.slug}`)}
              className="min-h-[40px] px-3.5 rounded-[8px] border border-[#E5DDE1] text-xs font-bold inline-flex items-center gap-1.5"
            >
              <span>مشاهده آرشیو در سایت</span>
              <ExternalLink className="w-3.5 h-3.5 text-[#9E1E5D]" />
            </button>
          )}
          <button
            type="button"
            onClick={() => handleSave()}
            className="min-h-[40px] px-5 rounded-[8px] bg-[#9E1E5D] hover:bg-[#83194F] text-white text-xs font-bold inline-flex items-center gap-1.5"
          >
            <Save className="w-4 h-4" />
            <span>ذخیره دسته‌بندی</span>
          </button>
        </div>
      </div>

      <ErrorNotice message={error} onDismiss={() => setError('')} />

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Main Content (8 cols) */}
        <div className="lg:col-span-8 space-y-5 min-w-0">
          <AdminPanel title="مشخصات نمایشی، رنگ‌بندی و توضیحات دسته‌بندی">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
              <FieldLabel htmlFor="ce-title" label="نام فارسی دسته‌بندی *">
                <input
                  id="ce-title"
                  type="text"
                  required
                  value={draft.title}
                  onChange={(e) => setDraft({ ...draft, title: e.target.value })}
                  className="w-full h-10 rounded-[8px] border border-[#E5DDE1] bg-[#FCFAF8] px-3 font-extrabold"
                />
              </FieldLabel>

              <FieldLabel htmlFor="ce-en" label="نام لاتین (Title En)">
                <input
                  id="ce-en"
                  type="text"
                  dir="ltr"
                  value={draft.titleEn}
                  onChange={(e) => setDraft({ ...draft, titleEn: e.target.value })}
                  className="w-full h-10 rounded-[8px] border border-[#E5DDE1] bg-[#FCFAF8] px-3 text-left"
                />
              </FieldLabel>

              <FieldLabel htmlFor="ce-slug" label="نامک URL (Slug) *">
                <input
                  id="ce-slug"
                  type="text"
                  dir="ltr"
                  required
                  value={draft.slug}
                  onChange={(e) =>
                    setDraft({
                      ...draft,
                      slug: e.target.value.replace(/\s+/g, '-').toLowerCase(),
                    })
                  }
                  className="w-full h-10 rounded-[8px] border border-[#E5DDE1] bg-[#FCFAF8] px-3 text-left"
                />
              </FieldLabel>

              <FieldLabel htmlFor="ce-badge" label="برچسب کوچک کارت (مثلاً: جدید / پرفروش)">
                <input
                  id="ce-badge"
                  type="text"
                  value={draft.badgeText || ''}
                  onChange={(e) => setDraft({ ...draft, badgeText: e.target.value })}
                  className="w-full h-10 rounded-[8px] border border-[#E5DDE1] bg-[#FCFAF8] px-3"
                />
              </FieldLabel>

              <div className="sm:col-span-2">
                <FieldLabel htmlFor="ce-desc" label="توضیح کوتاه زیرعنوان در آرشیو و مگامنو">
                  <textarea
                    id="ce-desc"
                    rows={2}
                    value={draft.shortDesc || ''}
                    onChange={(e) => setDraft({ ...draft, shortDesc: e.target.value })}
                    className="w-full rounded-[8px] border border-[#E5DDE1] bg-[#FCFAF8] p-3"
                  />
                </FieldLabel>
              </div>

              <div className="sm:col-span-2">
                <RichContentEditor
                  id="ce-rich-desc"
                  label="توضیحات جامع سئو و معرفی دسته‌بندی (نمایش در انتهای صفحه فروشگاه)"
                  hint="در صفحه آرشیو این دسته‌بندی با دکمه بیشتر/بستن نمایش داده می‌شود و در تحلیل سئو لحاظ می‌گردد"
                  value={draft.descriptionHtml || draft.shortDesc || ''}
                  onChange={(html) => setDraft({ ...draft, descriptionHtml: html })}
                  minHeight={210}
                />
              </div>

              <FieldLabel htmlFor="ce-color" label="رنگ تاکیدی کارت">
                <div className="flex gap-2">
                  <input
                    id="ce-color"
                    type="color"
                    value={draft.color || '#9E1E5D'}
                    onChange={(e) => setDraft({ ...draft, color: e.target.value })}
                    className="w-10 h-10 rounded border border-[#E5DDE1] bg-white p-1"
                  />
                  <input
                    type="text"
                    dir="ltr"
                    value={draft.color || ''}
                    onChange={(e) => setDraft({ ...draft, color: e.target.value })}
                    className="flex-1 h-10 rounded-[8px] border border-[#E5DDE1] bg-[#FCFAF8] px-3"
                  />
                </div>
              </FieldLabel>

              <FieldLabel htmlFor="ce-tile" label="رنگ پس‌زمینه کاشی موبایل (Tile Bg)">
                <div className="flex gap-2">
                  <input
                    id="ce-tile"
                    type="color"
                    value={draft.tileBg || '#FFF0F7'}
                    onChange={(e) => setDraft({ ...draft, tileBg: e.target.value })}
                    className="w-10 h-10 rounded border border-[#E5DDE1] bg-white p-1"
                  />
                  <input
                    type="text"
                    dir="ltr"
                    value={draft.tileBg || ''}
                    onChange={(e) => setDraft({ ...draft, tileBg: e.target.value })}
                    className="flex-1 h-10 rounded-[8px] border border-[#E5DDE1] bg-[#FCFAF8] px-3"
                  />
                </div>
              </FieldLabel>
            </div>
          </AdminPanel>

          {/* Subcategories Full Editor */}
          <AdminPanel
            title={`زیردسته‌های مگامنو و فیلتر فروشگاه (${toFa(draft.subCategories.length)})`}
            subtitle="تمامی زیردسته‌های تعریف‌شده در اینجا بلافاصله در مگامنوی دسکتاپ، دراور موبایل و سایدبار فیلتر نمایش می‌یابند"
            actions={
              <button
                type="button"
                onClick={addSubCategory}
                className="min-h-[36px] px-3 rounded-[8px] bg-[#9E1E5D] text-white text-xs font-bold inline-flex items-center gap-1"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>افزودن زیردسته</span>
              </button>
            }
          >
            <div className="space-y-3">
              {draft.subCategories.map((sub, i) => (
                <div
                  key={sub.id}
                  className="p-3.5 rounded-[12px] border border-[#EAE2E6] bg-[#FCFAF8] grid grid-cols-1 sm:grid-cols-12 gap-2.5 items-center text-xs"
                >
                  <input
                    type="text"
                    aria-label="عنوان فارسی زیردسته"
                    placeholder="عنوان فارسی"
                    value={sub.title}
                    onChange={(e) =>
                      setDraft({
                        ...draft,
                        subCategories: draft.subCategories.map((x, idx) =>
                          idx === i ? { ...x, title: e.target.value } : x
                        ),
                      })
                    }
                    className="sm:col-span-3 h-9 rounded-[8px] border border-[#E5DDE1] bg-white px-2.5 font-bold"
                  />
                  <input
                    type="text"
                    dir="ltr"
                    aria-label="عنوان انگلیسی زیردسته"
                    placeholder="Title En"
                    value={sub.titleEn}
                    onChange={(e) =>
                      setDraft({
                        ...draft,
                        subCategories: draft.subCategories.map((x, idx) =>
                          idx === i ? { ...x, titleEn: e.target.value } : x
                        ),
                      })
                    }
                    className="sm:col-span-3 h-9 rounded-[8px] border border-[#E5DDE1] bg-white px-2.5 text-left"
                  />
                  <input
                    type="text"
                    dir="ltr"
                    aria-label="اسلاگ زیردسته"
                    placeholder="slug"
                    value={sub.slug}
                    onChange={(e) =>
                      setDraft({
                        ...draft,
                        subCategories: draft.subCategories.map((x, idx) =>
                          idx === i ? { ...x, slug: e.target.value } : x
                        ),
                      })
                    }
                    className="sm:col-span-3 h-9 rounded-[8px] border border-[#E5DDE1] bg-white px-2.5 text-left"
                  />
                  <input
                    type="number"
                    min={0}
                    dir="ltr"
                    aria-label="تعداد کالا"
                    value={sub.productCount}
                    onChange={(e) =>
                      setDraft({
                        ...draft,
                        subCategories: draft.subCategories.map((x, idx) =>
                          idx === i
                            ? { ...x, productCount: Math.max(0, Number(e.target.value)) }
                            : x
                        ),
                      })
                    }
                    className="sm:col-span-2 h-9 rounded-[8px] border border-[#E5DDE1] bg-white px-2 text-left"
                  />
                  <button
                    type="button"
                    aria-label={`حذف ${sub.title}`}
                    onClick={() =>
                      setDraft({
                        ...draft,
                        subCategories: draft.subCategories.filter((_, idx) => idx !== i),
                      })
                    }
                    className="sm:col-span-1 w-9 h-9 rounded-[8px] bg-[#FEE2E2] text-[#B91C1C] flex items-center justify-center justify-self-end"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
            </div>
          </AdminPanel>

          <SeoAnalyzerBox
            idPrefix="ce-seo"
            panelTitle="سئو اختصاصی صفحه دسته‌بندی (Yoast & Rank Math)"
            panelSubtitle="تنظیم کلمه کلیدی، مترادف‌ها، پیش‌نمایش گوگل و Meta Tags صفحه /shop?category=..."
            entityType="category"
            title={draft.title}
            slug={draft.slug}
            urlPathPrefix="/shop?category="
            contentHtml={draft.descriptionHtml || draft.shortDesc || ''}
            hasFeaturedImage={Boolean(draft.coverImage || draft.image)}
            metaTitle={draft.metaTitle || ''}
            metaDescription={draft.metaDescription || ''}
            focusKeyword={draft.focusKeyword || ''}
            keywordSynonyms={draft.keywordSynonyms || []}
            cornerstone={Boolean(draft.cornerstone)}
            canonicalUrl={draft.canonicalUrl || ''}
            seoRobots={draft.seoRobots || 'index,follow'}
            ogTitle={draft.ogTitle || ''}
            ogDescription={draft.ogDescription || ''}
            baseDomain={seo.baseDomain}
            fallbackDescription={draft.shortDesc || ''}
            onChange={(patch) =>
              setDraft({
                ...draft,
                ...patch,
              })
            }
          />
        </div>

        {/* Sidebar (4 cols) */}
        <aside className="lg:col-span-4 space-y-5 min-w-0">
          <AdminPanel title="موجودی دسته و وضعیت نمایش">
            <div className="space-y-4 text-xs">
              <div className="flex items-center justify-between">
                <span className="text-[#595452]">وضعیت در مگامنو:</span>
                <StatusBadge
                  tone={draft.productCount > 0 ? 'success' : 'danger'}
                  label={
                    draft.productCount === 0 && cms.rules.hideZeroStockCategories
                      ? 'مخفی (موجودی ۰)'
                      : `فعال (${toFa(draft.productCount)} کالا)`
                  }
                />
              </div>
              <FieldLabel
                htmlFor="ce-count"
                label="تعداد اقلام دسته (۰ = مخفی در صورت فعال‌بودن قانون)"
              >
                <input
                  id="ce-count"
                  type="number"
                  min={0}
                  dir="ltr"
                  value={draft.productCount}
                  onChange={(e) =>
                    setDraft({
                      ...draft,
                      productCount: Math.max(0, Number(e.target.value)),
                    })
                  }
                  className="w-full h-10 rounded-[8px] border border-[#E5DDE1] bg-[#FCFAF8] px-3 text-left"
                />
              </FieldLabel>

              <label className="flex items-center gap-2 cursor-pointer font-bold pt-1">
                <input
                  type="checkbox"
                  checked={draft.showInHomeCarousel !== false}
                  onChange={(e) =>
                    setDraft({
                      ...draft,
                      showInHomeCarousel: e.target.checked,
                    })
                  }
                />
                <span>نمایش در کاروسل دایره‌ای دسته‌ها در صفحه اول</span>
              </label>

              <button
                type="button"
                onClick={() => handleSave()}
                className="w-full min-h-[42px] rounded-[8px] bg-[#9E1E5D] hover:bg-[#83194F] text-white font-bold flex items-center justify-center gap-1.5"
              >
                <Save className="w-4 h-4" />
                <span>ذخیره تغییرات دسته‌بندی</span>
              </button>

              {!isNew && categories.length > 1 && (
                <button
                  type="button"
                  onClick={() => {
                    deleteCategory(draft.id);
                    showToast('دسته‌بندی حذف شد.', 'warning');
                    navigate('/admin/categories');
                  }}
                  className="w-full min-h-[38px] rounded-[8px] bg-[#FEE2E2] text-[#B91C1C] font-bold"
                >
                  حذف این دسته‌بندی
                </button>
              )}
            </div>
          </AdminPanel>

          <AdminPanel title="تصاویر دسته در ویترین و هدر فروشگاه">
            <div className="space-y-4">
              <MediaPickerField
                id="ce-icon-img"
                label="آیکون خطی دایره صفحه اول (SVG/PNG)"
                value={draft.iconImg || ''}
                onChange={(url) => setDraft({ ...draft, iconImg: url })}
              />
              <MediaPickerField
                id="ce-img"
                label="تصویر دایره‌ای (مگامنو و پیش‌فرض دسته)"
                value={draft.image}
                onChange={(url) => setDraft({ ...draft, image: url })}
              />
              <MediaPickerField
                id="ce-cover"
                label="تصویر بنر کاور هدر صفحه آرشیو دسته"
                value={draft.coverImage || ''}
                onChange={(url) => setDraft({ ...draft, coverImage: url })}
              />
            </div>
          </AdminPanel>
        </aside>
      </div>
    </form>
  );
};
