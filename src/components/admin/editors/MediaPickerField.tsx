import React from 'react';
import { Image as ImageIcon, Upload } from 'lucide-react';
import { useStorefrontStore } from '@/stores/useStorefrontStore';
import { useToastStore } from '@/stores/useToastStore';
import { FieldLabel } from '../AdminPrimitives';

interface MediaPickerFieldProps {
  id: string;
  label: string;
  value: string;
  onChange: (nextUrl: string) => void;
  previewAspect?: 'square' | 'wide';
  hint?: string;
}

export const MediaPickerField: React.FC<MediaPickerFieldProps> = ({
  id,
  label,
  value,
  onChange,
  previewAspect = 'square',
  hint,
}) => {
  const { mediaAssets, addMediaAsset } = useStorefrontStore();
  const { showToast } = useToastStore();

  const handleUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 1200 * 1024) {
      showToast('حداکثر حجم تصویر آپلودی ۱.۲ مگابایت است.', 'warning');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        onChange(reader.result);
        addMediaAsset({
          title: file.name.replace(/\.[^.]+$/, ''),
          url: reader.result,
          folder: 'uploads',
        });
        showToast('تصویر آپلود شد و به کتابخانه رسانه افزوده شد.', 'success');
      }
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  return (
    <div className="space-y-2.5">
      <FieldLabel htmlFor={id} label={label} hint={hint}>
        <div
          className={`w-full rounded-[10px] border border-[#EAE2E6] bg-[#FCFAF8] overflow-hidden flex items-center justify-center p-2 mb-2 ${
            previewAspect === 'wide' ? 'h-36' : 'h-40'
          }`}
        >
          {value ? (
            <img
              src={value}
              alt={label}
              className="max-w-full max-h-full object-contain"
            />
          ) : (
            <div className="flex flex-col items-center gap-1 text-[#6D666A] text-xs">
              <ImageIcon className="w-6 h-6" aria-hidden="true" />
              <span>تصویری انتخاب نشده</span>
            </div>
          )}
        </div>

        <input
          id={id}
          type="text"
          dir="ltr"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder="/dow-assets/... یا آدرس تصویر"
          className="w-full h-9 rounded-[8px] border border-[#E5DDE1] bg-[#FCFAF8] px-3 text-xs text-left mb-2"
        />

        <div className="flex items-center gap-2">
          <select
            aria-label={`انتخاب ${label} از کتابخانه رسانه`}
            value=""
            onChange={(e) => {
              if (e.target.value) onChange(e.target.value);
            }}
            className="flex-1 min-w-0 h-9 rounded-[8px] border border-[#E5DDE1] bg-white px-2 text-[11px] font-bold"
          >
            <option value="">انتخاب از کتابخانه رسانه...</option>
            {mediaAssets.map((m) => (
              <option key={m.id} value={m.url}>
                {m.title}
              </option>
            ))}
          </select>

          <label className="min-h-[36px] px-3 rounded-[8px] border border-[#E5DDE1] bg-white hover:border-[#9E1E5D] text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer flex-shrink-0">
            <Upload className="w-3.5 h-3.5 text-[#9E1E5D]" aria-hidden="true" />
            <span>آپلود</span>
            <input
              type="file"
              accept="image/*"
              onChange={handleUpload}
              className="hidden"
            />
          </label>
        </div>
      </FieldLabel>
    </div>
  );
};
