import React, { useEffect, useState } from 'react';
import { ArrowRight, ExternalLink, Save, Trash2 } from 'lucide-react';
import { useStorefrontStore } from '@/stores/useStorefrontStore';
import { useToastStore } from '@/stores/useToastStore';
import { useRouter } from '@/context/RouterContext';
import { BrandItem } from '@/types';
import { formatToman, toFa } from '@/utils/formatters';
import { AdminPanel, EmptyState, ErrorNotice, FieldLabel } from '../AdminPrimitives';
import { MediaPickerField } from './MediaPickerField';
import { RichContentEditor } from './RichContentEditor';

export const AdminBrandEditorPage: React.FC<{ brandKey: string }> = ({
  brandKey,
}) => {
  const { brands, products, upsertBrand, deleteBrand } = useStorefrontStore();
  const { showToast } = useToastStore();
  const { navigate } = useRouter();

  const isNew = brandKey === 'new';
  const decodedName = decodeURIComponent(brandKey);
  const existing = isNew ? undefined : brands.find((b) => b.name === decodedName);

  const [draft, setDraft] = useState<BrandItem>(() =>
    existing
      ? { ...existing }
      : {
          name: '',
          nameEn: '',
          country: 'فرانسه',
          logo: '/dow-assets/brand-schon.webp',
          count: 10,
          isLuxury: false,
        }
  );
  const [error, setError] = useState('');

  useEffect(() => {
    if (!isNew && existing) {
      setDraft({ ...existing });
    }
  }, [brandKey, isNew, existing]);

  if (!isNew && !existing) {
    return (
      <AdminPanel title="برند یافت نشد">
        <button
          type="button"
          onClick={() => navigate('/admin/brands')}
          className="min-h-[40px] px-4 rounded-[8px] bg-[#9E1E5D] text-white text-xs font-bold inline-flex items-center gap-1.5"
        >
          <ArrowRight className="w-4 h-4" />
          <span>بازگشت به فهرست برندها</span>
        </button>
      </AdminPanel>
    );
  }

  const brandProducts = products.filter(
    (p) =>
      p.brand.toLowerCase() === draft.name.toLowerCase() ||
      p.brandEn.toLowerCase() === draft.nameEn.toLowerCase()
  );

  const handleSave = (e?: React.SyntheticEvent) => {
    e?.preventDefault();
    if (!draft.name.trim()) {
      setError('نام فارسی برند الزامی است.');
      return;
    }
    setError('');
    upsertBrand(draft, existing?.name);
    showToast('اطلاعات برند با موفقیت ذخیره شد.', 'success');
    navigate('/admin/brands');
  };

  return (
    <form onSubmit={(e) => e.preventDefault()} className="space-y-5 min-w-0 max-w-full">
      <div className="bg-white rounded-[16px] border border-[#EAE2E6] p-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <button
            type="button"
            onClick={() => navigate('/admin/brands')}
            className="min-h-[40px] px-3.5 rounded-[8px] border border-[#E5DDE1] bg-[#FCFAF8] hover:border-[#9E1E5D] text-xs font-bold inline-flex items-center gap-1.5"
          >
            <ArrowRight className="w-4 h-4" />
            <span>بازگشت به کاتالوگ</span>
          </button>
          <h2 className="text-sm sm:text-base font-black text-[#171517] truncate">
            {isNew ? 'ثبت برند جدید در ویترین' : `مدیریت برند: ${draft.name}`}
          </h2>
        </div>

        <button
          type="button"
          onClick={() => handleSave()}
          className="min-h-[40px] px-5 rounded-[8px] bg-[#9E1E5D] hover:bg-[#83194F] text-white text-xs font-bold inline-flex items-center gap-1.5"
        >
          <Save className="w-4 h-4" />
          <span>ذخیره اطلاعات برند</span>
        </button>
      </div>

      <ErrorNotice message={error} onDismiss={() => setError('')} />

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        <div className="lg:col-span-8 space-y-5 min-w-0">
          <AdminPanel title="هویت و مشخصات رسمی برند">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
              <FieldLabel htmlFor="br-name" label="نام فارسی برند *">
                <input
                  id="br-name"
                  type="text"
                  required
                  value={draft.name}
                  onChange={(e) => setDraft({ ...draft, name: e.target.value })}
                  className="w-full h-10 rounded-[8px] border border-[#E5DDE1] bg-[#FCFAF8] px-3 font-extrabold"
                />
              </FieldLabel>

              <FieldLabel htmlFor="br-en" label="نام بین‌المللی (English)">
                <input
                  id="br-en"
                  type="text"
                  dir="ltr"
                  value={draft.nameEn}
                  onChange={(e) => setDraft({ ...draft, nameEn: e.target.value })}
                  className="w-full h-10 rounded-[8px] border border-[#E5DDE1] bg-[#FCFAF8] px-3 text-left"
                />
              </FieldLabel>

              <FieldLabel htmlFor="br-country" label="کشور مبدا">
                <input
                  id="br-country"
                  type="text"
                  value={draft.country}
                  onChange={(e) => setDraft({ ...draft, country: e.target.value })}
                  className="w-full h-10 rounded-[8px] border border-[#E5DDE1] bg-[#FCFAF8] px-3"
                />
              </FieldLabel>

              <FieldLabel htmlFor="br-count" label="تعداد محصولات نمایشی در مگامنو">
                <input
                  id="br-count"
                  type="number"
                  min={0}
                  dir="ltr"
                  value={draft.count}
                  onChange={(e) =>
                    setDraft({ ...draft, count: Math.max(0, Number(e.target.value)) })
                  }
                  className="w-full h-10 rounded-[8px] border border-[#E5DDE1] bg-[#FCFAF8] px-3 text-left"
                />
              </FieldLabel>

              <div className="sm:col-span-2 pt-1">
                <label className="inline-flex items-center gap-2 cursor-pointer font-bold">
                  <input
                    type="checkbox"
                    checked={Boolean(draft.isLuxury)}
                    onChange={(e) => setDraft({ ...draft, isLuxury: e.target.checked })}
                  />
                  <span>نمایش به عنوان برند لوکس و پرچم‌دار (Luxury Brand)</span>
                </label>
              </div>

              <div className="sm:col-span-2">
                <RichContentEditor
                  id="br-bio"
                  label="معرفی و بیوگرافی تخصصی برند (نمایش در پایین صفحه آرشیو برند)"
                  hint="خالی = متن پیش‌فرض خودکار با نام برند | پشتیبانی از تیتر، لینک و باکس CTA"
                  value={draft.bio || ''}
                  onChange={(html) => setDraft({ ...draft, bio: html })}
                  placeholder="تاریخچه برند، کشور مبدا و ضمانت اصالت محصولات این برند..."
                  minHeight={180}
                />
              </div>
            </div>
          </AdminPanel>

          <AdminPanel
            title={`محصولات ثبت‌شده با این برند (${toFa(brandProducts.length)})`}
            subtitle="با کلیک روی هر کالا می‌توانید مستقیماً وارد صفحه ویرایش آن شوید"
          >
            {brandProducts.length === 0 ? (
              <EmptyState
                title="محصولی با این برند یافت نشد"
                description="پس از اختصاص نام این برند به کالاها، فهرست محصولات اینجا نمایش داده می‌شود."
              />
            ) : (
              <div className="space-y-2.5">
                {brandProducts.map((p) => (
                  <div
                    key={p.id}
                    className="p-3 rounded-[10px] border border-[#EAE2E6] bg-[#FCFAF8] flex items-center justify-between gap-3 text-xs"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <img
                        src={p.thumbnail}
                        alt={p.title}
                        className="w-10 h-10 rounded bg-white border border-[#EFEAEF] object-contain p-1"
                      />
                      <div className="min-w-0">
                        <p className="font-bold text-[#171517] truncate">{p.title}</p>
                        <p className="text-[11px] text-[#6D666A]">
                          {formatToman(p.salePrice)} · انبار: {toFa(p.stockCount)}
                        </p>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => navigate(`/admin/catalog/product/${p.id}`)}
                      className="min-h-[34px] px-3 rounded-[8px] border border-[#E5DDE1] bg-white hover:border-[#9E1E5D] font-bold inline-flex items-center gap-1"
                    >
                      <span>ویرایش محصول</span>
                      <ExternalLink className="w-3 h-3 text-[#9E1E5D]" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </AdminPanel>
        </div>

        <aside className="lg:col-span-4 space-y-5 min-w-0">
          <AdminPanel title="لوگو و اکشن‌های برند">
            <div className="space-y-4">
              <MediaPickerField
                id="br-logo"
                label="تصویر لوگو برند"
                value={draft.logo}
                onChange={(url) => setDraft({ ...draft, logo: url })}
              />

              <button
                type="button"
                onClick={() => handleSave()}
                className="w-full min-h-[42px] rounded-[8px] bg-[#9E1E5D] hover:bg-[#83194F] text-white text-xs font-bold flex items-center justify-center gap-1.5"
              >
                <Save className="w-4 h-4" />
                <span>ثبت تغییرات برند</span>
              </button>

              {!isNew && (
                <button
                  type="button"
                  onClick={() => {
                    deleteBrand(existing!.name);
                    showToast(`برند ${existing!.name} حذف شد.`, 'warning');
                    navigate('/admin/brands');
                  }}
                  className="w-full min-h-[38px] rounded-[8px] bg-[#FEE2E2] text-[#B91C1C] text-xs font-bold inline-flex items-center justify-center gap-1.5"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>حذف برند</span>
                </button>
              )}
            </div>
          </AdminPanel>
        </aside>
      </div>
    </form>
  );
};
