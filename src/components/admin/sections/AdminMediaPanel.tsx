import React, { useMemo, useState } from 'react';
import { Copy, Image as ImageIcon, RefreshCw, Trash2, Upload } from 'lucide-react';
import { useStorefrontStore } from '@/stores/useStorefrontStore';
import { useToastStore } from '@/stores/useToastStore';
import { toFa } from '@/utils/formatters';
import { computeMediaUsageMap } from '@/utils/mediaUsage';
import { AdminModal, AdminPanel, FieldLabel } from '../AdminPrimitives';

export const AdminMediaPanel: React.FC = () => {
  const {
    products,
    categories,
    brands,
    blogPosts,
    cms,
    customPages,
    mediaAssets,
    addMediaAsset,
    updateMediaAsset,
    deleteMediaAsset,
    replaceMediaUrlReferences,
  } = useStorefrontStore();
  const { showToast } = useToastStore();

  const [mediaFolderFilter, setMediaFolderFilter] = useState<string>('all');
  const [newMediaTitle, setNewMediaTitle] = useState('');
  const [newMediaUrl, setNewMediaUrl] = useState('');
  const [inspectUrl, setInspectUrl] = useState<string | null>(null);
  const [replaceTargetUrl, setReplaceTargetUrl] = useState<string | null>(null);
  const [replaceNewUrl, setReplaceNewUrl] = useState('');

  const usageMap = useMemo(
    () =>
      computeMediaUsageMap({
        products,
        categories,
        brands,
        blogPosts,
        cms: cms as unknown as Record<string, unknown>,
        customPages,
      }),
    [products, categories, brands, blogPosts, cms, customPages]
  );

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 1200 * 1024) {
      showToast('حداکثر حجم فایل تصویر آپلودی ۱.۲ مگابایت است.', 'warning');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        addMediaAsset({
          title: file.name.replace(/\.[^.]+$/, ''),
          url: reader.result,
          folder: 'uploads',
        });
        showToast('تصویر در کتابخانه رسانه ذخیره شد.', 'success');
      }
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  return (
    <AdminPanel
      title={`کتابخانه تصاویر و رسانه (${toFa(mediaAssets.length)} فایل)`}
      subtitle="کپی لینک تصاویر برای استفاده در اسلایدرها، برگه‌ساز، محصولات و بنرها یا آپلود فایل جدید"
      actions={
        <label className="min-h-[38px] px-3.5 rounded-[8px] bg-[#9E1E5D] hover:bg-[#83194F] text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer">
          <Upload className="w-4 h-4" />
          <span>آپلود تصویر از سیستم</span>
          <input
            type="file"
            accept="image/*"
            onChange={handleFileUpload}
            className="hidden"
          />
        </label>
      }
    >
      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap gap-1.5">
            {[
              { id: 'all', label: 'همه' },
              { id: 'banners', label: 'بنرها' },
              { id: 'products', label: 'محصولات' },
              { id: 'editorial', label: 'مقالات' },
              { id: 'brand', label: 'هویت برند' },
              { id: 'uploads', label: 'آپلودی' },
            ].map((f) => (
              <button
                key={f.id}
                type="button"
                onClick={() => setMediaFolderFilter(f.id)}
                className={`min-h-[34px] px-3 rounded-[8px] text-[11px] font-bold border ${
                  mediaFolderFilter === f.id
                    ? 'bg-[#171517] border-[#171517] text-white'
                    : 'bg-white border-[#EAE2E6] text-[#595452]'
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-2 text-xs">
            <input
              type="text"
              placeholder="عنوان تصویر..."
              value={newMediaTitle}
              onChange={(e) => setNewMediaTitle(e.target.value)}
              className="h-9 w-36 rounded-[8px] border border-[#E5DDE1] bg-[#FCFAF8] px-2.5"
            />
            <input
              type="text"
              dir="ltr"
              placeholder="/dow-assets/... یا URL"
              value={newMediaUrl}
              onChange={(e) => setNewMediaUrl(e.target.value)}
              className="h-9 w-48 rounded-[8px] border border-[#E5DDE1] bg-[#FCFAF8] px-2.5 text-left"
            />
            <button
              type="button"
              onClick={() => {
                if (!newMediaUrl.trim()) return;
                addMediaAsset({
                  title: newMediaTitle.trim() || 'تصویر جدید',
                  url: newMediaUrl.trim(),
                  folder: 'uploads',
                });
                setNewMediaTitle('');
                setNewMediaUrl('');
                showToast('نشانی تصویر به کتابخانه اضافه شد.', 'success');
              }}
              className="h-9 px-3 rounded-[8px] border border-[#E5DDE1] hover:border-[#9E1E5D] font-bold"
            >
              ثبت لینک
            </button>
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-3">
          {mediaAssets
            .filter(
              (m) => mediaFolderFilter === 'all' || m.folder === mediaFolderFilter
            )
            .map((asset) => (
              <div
                key={asset.id}
                className="rounded-[12px] border border-[#EAE2E6] bg-[#FCFAF8] p-2.5 flex flex-col justify-between gap-2 text-right"
              >
                <div className="aspect-square rounded-[8px] bg-white border border-[#EFEAEF] overflow-hidden flex items-center justify-center p-1 relative">
                  {asset.url ? (
                    <img
                      src={asset.url}
                      alt={asset.title}
                      loading="lazy"
                      className="w-full h-full object-contain"
                    />
                  ) : (
                    <ImageIcon className="w-6 h-6 text-[#6D666A]" />
                  )}
                  {(() => {
                    const refs = usageMap[asset.url] || [];
                    return (
                      <button
                        type="button"
                        onClick={() => setInspectUrl(asset.url)}
                        className={`absolute top-1.5 right-1.5 px-1.5 py-0.5 rounded text-[10px] font-extrabold border ${
                          refs.length > 0
                            ? 'bg-[#EEFDF5]/95 border-[#B6E9CE] text-[#08794C]'
                            : 'bg-white/95 border-[#E5DDE1] text-[#6D666A]'
                        }`}
                        title="مشاهده محل‌های استفاده در سایت"
                      >
                        {refs.length > 0 ? `${toFa(refs.length)} استفاده` : 'آزاد'}
                      </button>
                    );
                  })()}
                </div>
                <div className="space-y-1.5">
                  <input
                    type="text"
                    aria-label={`عنوان فایل ${asset.title}`}
                    value={asset.title}
                    onChange={(e) =>
                      updateMediaAsset(asset.id, { title: e.target.value })
                    }
                    className="w-full h-7 rounded border border-[#E5DDE1] bg-white px-2 text-[11px] font-bold text-[#171517]"
                  />
                  <input
                    type="text"
                    aria-label={`متن جایگزین (Alt) برای ${asset.title}`}
                    placeholder="متن جایگزین (Alt Text)..."
                    value={asset.altText || ''}
                    onChange={(e) =>
                      updateMediaAsset(asset.id, { altText: e.target.value })
                    }
                    className="w-full h-7 rounded border border-[#EAE2E6] bg-white px-2 text-[10px] text-[#595452]"
                  />
                </div>
                <div className="flex items-center justify-between gap-1">
                  <button
                    type="button"
                    onClick={() => {
                      navigator.clipboard?.writeText(asset.url).catch(() => {});
                      showToast(`آدرس تصویر کپی شد: ${asset.url.slice(0, 40)}`, 'info');
                    }}
                    className="flex-1 h-7 rounded bg-white border border-[#E5DDE1] hover:border-[#9E1E5D] text-[10px] font-bold inline-flex items-center justify-center gap-1"
                  >
                    <Copy className="w-3 h-3 text-[#9E1E5D]" />
                    <span>کپی</span>
                  </button>
                  <button
                    type="button"
                    aria-label={`جایگزینی آدرس ${asset.title} در کل سایت`}
                    title="جایگزینی تصویر در کل سایت"
                    onClick={() => {
                      setReplaceTargetUrl(asset.url);
                      setReplaceNewUrl(asset.url);
                    }}
                    className="w-7 h-7 rounded bg-white border border-[#E5DDE1] hover:border-[#9E1E5D] text-[#171517] flex items-center justify-center"
                  >
                    <RefreshCw className="w-3 h-3" />
                  </button>
                  <button
                    type="button"
                    aria-label={`حذف ${asset.title}`}
                    onClick={() => {
                      const refs = usageMap[asset.url] || [];
                      deleteMediaAsset(asset.id);
                      if (refs.length > 0) {
                        showToast(
                          `فایل از کتابخانه حذف شد (هشدار: این نشانی در ${toFa(refs.length)} بخش سایت هنوز ارجاع دارد).`,
                          'warning'
                        );
                      }
                    }}
                    className="w-7 h-7 rounded bg-[#FEE2E2] text-[#B91C1C] flex items-center justify-center"
                  >
                    <Trash2 className="w-3 h-3" />
                  </button>
                </div>
              </div>
            ))}
        </div>
      </div>

      <AdminModal
        isOpen={Boolean(inspectUrl)}
        onClose={() => setInspectUrl(null)}
        title="گزارش محل‌های استفاده تصویر در سایت"
        maxWidthClass="max-w-lg"
      >
        {inspectUrl && (
          <div className="space-y-3 text-xs">
            <p dir="ltr" className="p-2.5 rounded-[8px] bg-[#FCFAF8] border border-[#EAE2E6] text-left break-all">
              {inspectUrl}
            </p>
            {(usageMap[inspectUrl] || []).length === 0 ? (
              <p className="text-[#595452]">
                این تصویر در هیچ محصول، دسته، مقاله، برگه یا بخش فعالی استفاده نشده است و با اطمینان قابل حذف است.
              </p>
            ) : (
              <ul className="space-y-1.5">
                {(usageMap[inspectUrl] || []).map((u, i) => (
                  <li
                    key={`${u.kind}-${u.id}-${i}`}
                    className="p-2 rounded-[8px] bg-[#FCFAF8] border border-[#EAE2E6] font-bold text-[#171517]"
                  >
                    {u.label}
                  </li>
                ))}
              </ul>
            )}
          </div>
        )}
      </AdminModal>

      <AdminModal
        isOpen={Boolean(replaceTargetUrl)}
        onClose={() => setReplaceTargetUrl(null)}
        title="جایگزینی سراسری تصویر در کل سایت"
        subtitle="نشانی جدید جایگزین تمام ارجاعات این عکس در محصولات، دسته‌ها، برگه‌ها و ظاهر سایت می‌شود"
        maxWidthClass="max-w-lg"
      >
        {replaceTargetUrl && (
          <div className="space-y-4 text-xs">
            <FieldLabel htmlFor="rep-old" label="نشانی فعلی">
              <input
                id="rep-old"
                type="text"
                readOnly
                dir="ltr"
                value={replaceTargetUrl}
                className="w-full h-9 rounded-[8px] border border-[#EAE2E6] bg-[#F5F2F3] px-3 text-left text-[#6D666A]"
              />
            </FieldLabel>
            <FieldLabel htmlFor="rep-new" label="نشانی جایگزین جدید">
              <input
                id="rep-new"
                type="text"
                dir="ltr"
                value={replaceNewUrl}
                onChange={(e) => setReplaceNewUrl(e.target.value)}
                className="w-full h-9 rounded-[8px] border border-[#E5DDE1] bg-[#FCFAF8] px-3 text-left"
              />
            </FieldLabel>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setReplaceTargetUrl(null)}
                className="min-h-[38px] px-4 rounded-[8px] border border-[#E5DDE1] font-bold"
              >
                انصراف
              </button>
              <button
                type="button"
                onClick={() => {
                  if (!replaceNewUrl.trim() || replaceNewUrl.trim() === replaceTargetUrl) return;
                  replaceMediaUrlReferences(replaceTargetUrl, replaceNewUrl.trim());
                  showToast('نشانی تصویر در کل سایت با موفقیت جایگزین شد.', 'success');
                  setReplaceTargetUrl(null);
                }}
                className="min-h-[38px] px-4 rounded-[8px] bg-[#9E1E5D] text-white font-bold"
              >
                اعمال جایگزینی سراسری
              </button>
            </div>
          </div>
        )}
      </AdminModal>
    </AdminPanel>
  );
};
