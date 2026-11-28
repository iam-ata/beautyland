import React, { useState } from 'react';
import { CheckCircle2, Send } from 'lucide-react';
import { useStorefrontStore } from '@/stores/useStorefrontStore';
import { useToastStore } from '@/stores/useToastStore';
import { useRouter } from '@/context/RouterContext';
import { isExternalHttpUrl, isNonSpaProtocolUrl, resolveLinkProps } from '@/utils/links';
import { FormSubmission } from '@/types';

export const DynamicFormRenderer: React.FC<{
  formSlug: string;
  compact?: boolean;
  className?: string;
  onSubmitted?: (sub: FormSubmission) => void;
}> = ({ formSlug, compact = false, className = '', onSubmitted }) => {
  const { customForms, submitCustomForm } = useStorefrontStore();
  const { showToast } = useToastStore();
  const { navigate } = useRouter();

  const form = customForms.find((f) => f.slug === formSlug);
  const [values, setValues] = useState<Record<string, string | boolean>>({});
  const [submittedMsg, setSubmittedMsg] = useState<string | null>(null);

  if (!form || form.status !== 'active') {
    return null;
  }

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const created = submitCustomForm(form.slug, values);
    if (!created) return;

    setSubmittedMsg(form.successMessage || 'فرم شما با موفقیت ثبت شد.');
    setValues({});
    showToast(form.successMessage || 'فرم شما با موفقیت ثبت شد.', 'success');
    onSubmitted?.(created);

    if (form.redirectUrl?.trim()) {
      const link = resolveLinkProps(form.redirectUrl, form.redirectNewTab);
      if (link.href !== '#' && typeof window !== 'undefined') {
        if (link.opensNewTab) {
          window.open(link.href, '_blank', 'noopener,noreferrer');
        } else if (isExternalHttpUrl(link.href) || isNonSpaProtocolUrl(link.href)) {
          window.location.href = link.href;
        } else {
          navigate(link.href);
        }
      }
    }
  };

  if (submittedMsg) {
    return (
      <div
        className={`rounded-[16px] border border-[#B6E9CE] bg-[#EEFDF5] p-5 text-center space-y-2.5 text-xs ${className}`}
      >
        <CheckCircle2 className="w-8 h-8 text-[#08794C] mx-auto" aria-hidden="true" />
        <p className="font-extrabold text-[#035A30] text-sm">{submittedMsg}</p>
        <button
          type="button"
          onClick={() => setSubmittedMsg(null)}
          className="px-4 py-1.5 rounded-[8px] bg-white border border-[#B6E9CE] text-[#08794C] font-bold"
        >
          ارسال فرم جدید
        </button>
      </div>
    );
  }

  return (
    <form
      onSubmit={handleSubmit}
      className={`rounded-[18px] border border-[#EAE2E6] bg-white ${
        compact ? 'p-4' : 'p-5 sm:p-7'
      } space-y-4 text-right ${className}`}
    >
      {!compact && (
        <div className="space-y-1">
          <h3 className="text-base font-black text-[#171517]">{form.title}</h3>
          {form.description && (
            <p className="text-xs text-[#595452] leading-relaxed">{form.description}</p>
          )}
        </div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 text-xs">
        {form.fields.map((fld) => {
          const val = values[fld.name];
          const colSpan = fld.width === 'half' ? 'sm:col-span-1' : 'sm:col-span-2';

          if (fld.type === 'checkbox') {
            return (
              <label
                key={fld.id}
                className={`${colSpan} flex items-center gap-2 font-bold text-[#171517] cursor-pointer py-1`}
              >
                <input
                  type="checkbox"
                  required={Boolean(fld.required)}
                  checked={Boolean(val)}
                  onChange={(e) =>
                    setValues((prev) => ({ ...prev, [fld.name]: e.target.checked }))
                  }
                />
                <span>
                  {fld.label}
                  {fld.required && <span className="text-[#DC2626] mr-1">*</span>}
                </span>
              </label>
            );
          }

          if (fld.type === 'radio') {
            return (
              <div key={fld.id} className={`${colSpan} space-y-1.5`}>
                <span className="block font-bold text-[#171517]">
                  {fld.label}
                  {fld.required && <span className="text-[#DC2626] mr-1">*</span>}
                </span>
                <div className="flex flex-wrap gap-3">
                  {(fld.options || []).map((opt) => (
                    <label
                      key={opt}
                      className="inline-flex items-center gap-1.5 cursor-pointer"
                    >
                      <input
                        type="radio"
                        name={fld.name}
                        required={Boolean(fld.required)}
                        checked={val === opt}
                        onChange={() =>
                          setValues((prev) => ({ ...prev, [fld.name]: opt }))
                        }
                      />
                      <span>{opt}</span>
                    </label>
                  ))}
                </div>
              </div>
            );
          }

          return (
            <div key={fld.id} className={`${colSpan} space-y-1.5`}>
              <label
                htmlFor={`dyn-${form.slug}-${fld.id}`}
                className="block font-bold text-[#171517]"
              >
                {fld.label}
                {fld.required && <span className="text-[#DC2626] mr-1">*</span>}
              </label>

              {fld.type === 'textarea' ? (
                <textarea
                  id={`dyn-${form.slug}-${fld.id}`}
                  rows={3}
                  required={Boolean(fld.required)}
                  placeholder={fld.placeholder}
                  value={String(val || '')}
                  onChange={(e) =>
                    setValues((prev) => ({ ...prev, [fld.name]: e.target.value }))
                  }
                  className="w-full rounded-[10px] bg-[#FAF7F8] border border-[#E5DDE1] focus:border-[#9E1E5D] focus:bg-white p-3 outline-none"
                />
              ) : fld.type === 'select' ? (
                <select
                  id={`dyn-${form.slug}-${fld.id}`}
                  required={Boolean(fld.required)}
                  value={String(val || '')}
                  onChange={(e) =>
                    setValues((prev) => ({ ...prev, [fld.name]: e.target.value }))
                  }
                  className="w-full h-10 rounded-[10px] bg-[#FAF7F8] border border-[#E5DDE1] focus:border-[#9E1E5D] focus:bg-white px-3 outline-none"
                >
                  <option value="">انتخاب کنید...</option>
                  {(fld.options || []).map((opt) => (
                    <option key={opt} value={opt}>
                      {opt}
                    </option>
                  ))}
                </select>
              ) : (
                <input
                  id={`dyn-${form.slug}-${fld.id}`}
                  type={fld.type}
                  dir={fld.type === 'tel' || fld.type === 'email' || fld.type === 'url' ? 'ltr' : 'rtl'}
                  required={Boolean(fld.required)}
                  placeholder={fld.placeholder}
                  value={String(val || '')}
                  onChange={(e) =>
                    setValues((prev) => ({ ...prev, [fld.name]: e.target.value }))
                  }
                  className="w-full h-10 rounded-[10px] bg-[#FAF7F8] border border-[#E5DDE1] focus:border-[#9E1E5D] focus:bg-white px-3 outline-none"
                />
              )}
            </div>
          );
        })}
      </div>

      <button
        type="submit"
        className="min-h-[42px] px-6 rounded-[10px] bg-[#9E1E5D] hover:bg-[#83194F] text-white text-xs sm:text-sm font-bold inline-flex items-center gap-2 transition-colors"
      >
        <Send className="w-4 h-4" aria-hidden="true" />
        <span>{form.submitLabel || 'ارسال فرم'}</span>
      </button>
    </form>
  );
};
