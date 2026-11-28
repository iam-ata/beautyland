import React, { useMemo, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Copy,
  Download,
  ExternalLink,
  Inbox,
  Plus,
  Trash2,
} from 'lucide-react';
import { useStorefrontStore } from '@/stores/useStorefrontStore';
import { useToastStore } from '@/stores/useToastStore';
import { useRouter } from '@/context/RouterContext';
import {
  CustomFormDefinition,
  CustomFormField,
  CustomFormFieldType,
  FormSubmission,
} from '@/types';
import { serializeCsvRows } from '@/services/csvCodec';
import { toFa } from '@/utils/formatters';
import {
  AdminPanel,
  EmptyState,
  FieldLabel,
  StatusBadge,
} from '../AdminPrimitives';

const FIELD_TYPES: { id: CustomFormFieldType; label: string }[] = [
  { id: 'text', label: 'متن کوتاه (Text)' },
  { id: 'tel', label: 'شماره تماس (Tel)' },
  { id: 'email', label: 'ایمیل (Email)' },
  { id: 'number', label: 'عدد (Number)' },
  { id: 'textarea', label: 'متن بلند (Textarea)' },
  { id: 'select', label: 'منوی کشویی (Select)' },
  { id: 'radio', label: 'انتخاب تکی (Radio)' },
  { id: 'checkbox', label: 'تیک تایید (Checkbox)' },
  { id: 'date', label: 'تاریخ (Date)' },
  { id: 'url', label: 'نشانی وب (URL)' },
];

export const AdminFormsPanel: React.FC = () => {
  const {
    customForms,
    formSubmissions,
    webhooks,
    upsertCustomForm,
    duplicateCustomForm,
    deleteCustomForm,
    updateFormSubmissionStatus,
    deleteFormSubmission,
  } = useStorefrontStore();
  const { showToast } = useToastStore();
  const { navigate, queryParams } = useRouter();

  const urlFormSlug = queryParams.get('form');
  const initialForm =
    (urlFormSlug && customForms.find((f) => f.slug === urlFormSlug)) ||
    customForms[0];

  const [selectedFormId, setSelectedFormId] = useState<string>(initialForm?.id || '');
  const [rightMode, setRightMode] = useState<'designer' | 'submissions'>('designer');
  const [subFilter, setSubFilter] = useState<'all' | FormSubmission['status']>('all');

  const activeForm: CustomFormDefinition | undefined =
    customForms.find((f) => f.id === selectedFormId) || customForms[0];

  const activeSubmissions = useMemo(() => {
    if (!activeForm) return [];
    return formSubmissions.filter(
      (s) =>
        (s.formId === activeForm.id || s.formSlug === activeForm.slug) &&
        (subFilter === 'all' || s.status === subFilter)
    );
  }, [activeForm, formSubmissions, subFilter]);

  const handleCreateForm = () => {
    const seq = customForms.length + 1;
    const slug = `custom-form-${seq}`;
    const created: CustomFormDefinition = {
      id: `frm-${Date.now()}`,
      slug,
      title: `فرم جدید شماره ${toFa(seq)}`,
      description: 'توضیح کوتاه بالای فرم',
      status: 'active',
      submitLabel: 'ثبت و ارسال',
      successMessage: 'اطلاعات شما با موفقیت ثبت شد.',
      fields: [
        {
          id: `fld-${Date.now()}-1`,
          name: 'fullName',
          label: 'نام و نام خانوادگی',
          type: 'text',
          required: true,
          width: 'half',
        },
        {
          id: `fld-${Date.now()}-2`,
          name: 'mobile',
          label: 'شماره تماس',
          type: 'tel',
          required: true,
          width: 'half',
        },
      ],
      createdAt: 'امروز',
      updatedAt: 'امروز',
    };
    upsertCustomForm(created);
    setSelectedFormId(created.id);
    setRightMode('designer');
    showToast(`فرم «${created.title}» ساخته شد.`, 'success');
  };

  const updateField = (fldId: string, patch: Partial<CustomFormField>) => {
    if (!activeForm) return;
    upsertCustomForm({
      ...activeForm,
      updatedAt: 'هم‌اکنون',
      fields: activeForm.fields.map((f) => (f.id === fldId ? { ...f, ...patch } : f)),
    });
  };

  const moveField = (idx: number, dir: 'up' | 'down') => {
    if (!activeForm) return;
    const targetIdx = dir === 'up' ? idx - 1 : idx + 1;
    if (targetIdx < 0 || targetIdx >= activeForm.fields.length) return;
    const next = [...activeForm.fields];
    [next[idx], next[targetIdx]] = [next[targetIdx], next[idx]];
    upsertCustomForm({ ...activeForm, fields: next, updatedAt: 'هم‌اکنون' });
  };

  const exportSubmissions = (fmt: 'csv' | 'json') => {
    if (!activeForm) return;
    let content = '';
    let mime = 'application/json;charset=utf-8';
    let filename = `form-${activeForm.slug}-submissions.json`;

    if (fmt === 'json') {
      content = JSON.stringify(activeSubmissions, null, 2);
    } else {
      const dynamicFieldNames = activeForm.fields.map((f) => f.name);
      const headers = ['id', 'status', 'createdAt', 'adminNote', ...dynamicFieldNames];
      const rows = activeSubmissions.map((sub) => [
        sub.id,
        sub.status,
        sub.createdAt,
        sub.adminNote || '',
        ...dynamicFieldNames.map((fn) => sub.data?.[fn] ?? ''),
      ]);
      content = serializeCsvRows(headers, rows);
      mime = 'text/csv;charset=utf-8';
      filename = `form-${activeForm.slug}-submissions.csv`;
    }

    const blob = new Blob([content], { type: mime });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    a.click();
    URL.revokeObjectURL(url);
    showToast(`خروجی ${fmt.toUpperCase()} پاسخ‌های فرم دانلود شد.`, 'success');
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
      <AdminPanel
        className="lg:col-span-4"
        title="فرم‌ساز اختصاصی بیوتی لند"
        subtitle="فیلدها را بسازید و با [form:slug] یا لینک /form/... استفاده کنید"
        actions={
          <button
            type="button"
            onClick={handleCreateForm}
            className="min-h-[36px] px-3 rounded-[8px] bg-[#9E1E5D] hover:bg-[#83194F] text-white text-xs font-bold inline-flex items-center gap-1"
          >
            <Plus className="w-3.5 h-3.5" aria-hidden="true" />
            <span>فرم جدید</span>
          </button>
        }
      >
        <div className="space-y-2.5">
          {customForms.map((frm) => {
            const selected = activeForm?.id === frm.id;
            const totalSubs = formSubmissions.filter(
              (s) => s.formId === frm.id || s.formSlug === frm.slug
            ).length;
            return (
              <div
                key={frm.id}
                className={`p-3 rounded-[12px] border transition-colors ${
                  selected
                    ? 'bg-[#FFF0F7] border-[#9E1E5D]'
                    : 'bg-[#FCFAF8] border-[#EAE2E6] hover:border-[#9E1E5D]/50'
                }`}
              >
                <button
                  type="button"
                  onClick={() => setSelectedFormId(frm.id)}
                  className="w-full text-right space-y-1.5"
                >
                  <div className="flex items-center justify-between gap-2">
                    <strong className="text-xs font-extrabold text-[#171517]">
                      {frm.title}
                    </strong>
                    <StatusBadge
                      tone={frm.status === 'active' ? 'success' : 'neutral'}
                      label={frm.status === 'active' ? 'فعال' : 'متوقف'}
                    />
                  </div>
                  <div className="flex items-center justify-between text-[11px] text-[#6D666A]">
                    <span>{toFa(totalSubs)} پاسخ دریافت‌شده</span>
                    <span dir="ltr">/form/{frm.slug}</span>
                  </div>
                </button>

                <div className="pt-2 mt-2 border-t border-[#EFEAEF] flex items-center justify-between text-[11px]">
                  <button
                    type="button"
                    onClick={() => navigate(`/form/${frm.slug}`)}
                    className="inline-flex items-center gap-1 text-[#9E1E5D] font-bold hover:underline"
                  >
                    <span>مشاهده فرم</span>
                    <ExternalLink className="w-3 h-3" aria-hidden="true" />
                  </button>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        const cloned = duplicateCustomForm(frm.id);
                        if (cloned) {
                          setSelectedFormId(cloned.id);
                          showToast('فرم کپی شد.', 'success');
                        }
                      }}
                      className="text-[#171517] hover:text-[#9E1E5D] font-bold"
                    >
                      تکثیر
                    </button>
                    {frm.slug !== 'contact' && (
                      <button
                        type="button"
                        onClick={() => {
                          deleteCustomForm(frm.id);
                          showToast('فرم به زباله‌دان منتقل شد.', 'warning');
                        }}
                        className="text-[#B91C1C] font-bold hover:underline"
                      >
                        حذف
                      </button>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </AdminPanel>

      <AdminPanel
        className="lg:col-span-8"
        title={activeForm ? activeForm.title : 'مدیریت فرم'}
        subtitle={
          activeForm
            ? `شورت‌کد جای‌گذاری در متن و برگه‌ها: [form:${activeForm.slug}]`
            : 'یک فرم انتخاب کنید'
        }
        actions={
          activeForm && (
            <div className="flex flex-wrap gap-1.5">
              <button
                type="button"
                onClick={() => setRightMode('designer')}
                className={`min-h-[34px] px-3 rounded-[8px] border text-xs font-bold ${
                  rightMode === 'designer'
                    ? 'bg-[#9E1E5D] border-[#9E1E5D] text-white'
                    : 'bg-white border-[#E5DDE1] text-[#595452]'
                }`}
              >
                طراحی فیلدها
              </button>
              <button
                type="button"
                onClick={() => setRightMode('submissions')}
                className={`min-h-[34px] px-3 rounded-[8px] border text-xs font-bold inline-flex items-center gap-1.5 ${
                  rightMode === 'submissions'
                    ? 'bg-[#9E1E5D] border-[#9E1E5D] text-white'
                    : 'bg-white border-[#E5DDE1] text-[#595452]'
                }`}
              >
                <Inbox className="w-3.5 h-3.5" aria-hidden="true" />
                <span>صندوق پاسخ‌ها ({toFa(activeSubmissions.length)})</span>
              </button>
            </div>
          )
        }
      >
        {!activeForm ? (
          <EmptyState title="فرمی انتخاب نشده" description="از ستون راست فرم انتخاب کنید." />
        ) : rightMode === 'designer' ? (
          <div className="space-y-5 text-xs">
            <div className="p-4 rounded-[12px] border border-[#EAE2E6] bg-[#FCFAF8] grid grid-cols-1 sm:grid-cols-12 gap-3">
              <div className="sm:col-span-5">
                <FieldLabel htmlFor="frm-title" label="عنوان فرم">
                  <input
                    id="frm-title"
                    type="text"
                    value={activeForm.title}
                    onChange={(e) =>
                      upsertCustomForm({ ...activeForm, title: e.target.value })
                    }
                    className="w-full h-9 rounded-[8px] border border-[#E5DDE1] bg-white px-3 font-bold"
                  />
                </FieldLabel>
              </div>
              <div className="sm:col-span-4">
                <FieldLabel htmlFor="frm-slug" label="نامک فرم (انگلیسی)">
                  <input
                    id="frm-slug"
                    type="text"
                    dir="ltr"
                    disabled={activeForm.slug === 'contact'}
                    value={activeForm.slug}
                    onChange={(e) =>
                      upsertCustomForm({
                        ...activeForm,
                        slug: e.target.value.replace(/[^a-zA-Z0-9_-]/g, '').toLowerCase(),
                      })
                    }
                    className="w-full h-9 rounded-[8px] border border-[#E5DDE1] bg-white px-3 text-left disabled:opacity-60"
                  />
                </FieldLabel>
              </div>
              <div className="sm:col-span-3">
                <FieldLabel htmlFor="frm-status" label="وضعیت">
                  <select
                    id="frm-status"
                    value={activeForm.status}
                    onChange={(e) =>
                      upsertCustomForm({
                        ...activeForm,
                        status: e.target.value as 'active' | 'paused',
                      })
                    }
                    className="w-full h-9 rounded-[8px] border border-[#E5DDE1] bg-white px-2.5 font-bold"
                  >
                    <option value="active">فعال در سایت</option>
                    <option value="paused">متوقف</option>
                  </select>
                </FieldLabel>
              </div>

              <div className="sm:col-span-6">
                <FieldLabel htmlFor="frm-submit" label="متن دکمه ارسال">
                  <input
                    id="frm-submit"
                    type="text"
                    value={activeForm.submitLabel}
                    onChange={(e) =>
                      upsertCustomForm({ ...activeForm, submitLabel: e.target.value })
                    }
                    className="w-full h-9 rounded-[8px] border border-[#E5DDE1] bg-white px-3"
                  />
                </FieldLabel>
              </div>
              <div className="sm:col-span-6">
                <FieldLabel htmlFor="frm-success" label="پیام پس از ثبت موفق">
                  <input
                    id="frm-success"
                    type="text"
                    value={activeForm.successMessage}
                    onChange={(e) =>
                      upsertCustomForm({ ...activeForm, successMessage: e.target.value })
                    }
                    className="w-full h-9 rounded-[8px] border border-[#E5DDE1] bg-white px-3"
                  />
                </FieldLabel>
              </div>
              <div className="sm:col-span-8">
                <FieldLabel htmlFor="frm-redir" label="لینک ریدایرکت پس از ثبت (اختیاری)">
                  <input
                    id="frm-redir"
                    type="text"
                    dir="ltr"
                    value={activeForm.redirectUrl || ''}
                    onChange={(e) =>
                      upsertCustomForm({ ...activeForm, redirectUrl: e.target.value })
                    }
                    placeholder="/shop"
                    className="w-full h-9 rounded-[8px] border border-[#E5DDE1] bg-white px-3 text-left"
                  />
                </FieldLabel>
              </div>
              <div className="sm:col-span-4 flex items-end pb-2">
                <label className="inline-flex items-center gap-2 font-bold cursor-pointer">
                  <input
                    type="checkbox"
                    checked={Boolean(activeForm.redirectNewTab)}
                    onChange={(e) =>
                      upsertCustomForm({
                        ...activeForm,
                        redirectNewTab: e.target.checked,
                      })
                    }
                  />
                  <span>باز کردن مقصد در تب جدید</span>
                </label>
              </div>
            </div>

            {webhooks.length > 0 && (
              <div className="p-3 rounded-[10px] border border-[#EAE2E6] bg-[#FCFAF8] space-y-1.5">
                <strong className="block text-[#171517]">وب‌هوک‌های فعال متصل به این فرم:</strong>
                <div className="flex flex-wrap gap-3">
                  {webhooks.map((wh) => {
                    const checked = (activeForm.webhookIds || []).includes(wh.id);
                    return (
                      <label key={wh.id} className="inline-flex items-center gap-1.5 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={(e) => {
                            const prev = activeForm.webhookIds || [];
                            upsertCustomForm({
                              ...activeForm,
                              webhookIds: e.target.checked
                                ? [...prev, wh.id]
                                : prev.filter((id) => id !== wh.id),
                            });
                          }}
                        />
                        <span>{wh.name}</span>
                      </label>
                    );
                  })}
                </div>
              </div>
            )}

            <div className="space-y-2.5">
              <div className="flex items-center justify-between">
                <h3 className="font-extrabold text-[#171517]">
                  فیلدهای فرم ({toFa(activeForm.fields.length)})
                </h3>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={async () => {
                      await navigator.clipboard?.writeText(`[form:${activeForm.slug}]`);
                      showToast(`شورت‌کد [form:${activeForm.slug}] کپی شد.`, 'info');
                    }}
                    className="min-h-[32px] px-3 rounded-[8px] border border-[#E5DDE1] bg-white font-bold inline-flex items-center gap-1"
                  >
                    <Copy className="w-3.5 h-3.5 text-[#9E1E5D]" aria-hidden="true" />
                    <span>کپی شورت‌کد</span>
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      upsertCustomForm({
                        ...activeForm,
                        fields: [
                          ...activeForm.fields,
                          {
                            id: `fld-${Date.now()}`,
                            name: `field_${activeForm.fields.length + 1}`,
                            label: 'فیلد جدید',
                            type: 'text',
                            required: false,
                            width: 'half',
                          },
                        ],
                      })
                    }
                    className="min-h-[32px] px-3 rounded-[8px] bg-[#9E1E5D] text-white font-bold"
                  >
                    + افزودن فیلد
                  </button>
                </div>
              </div>

              {activeForm.fields.map((fld, idx) => (
                <div
                  key={fld.id}
                  className="p-3.5 rounded-[12px] border border-[#EAE2E6] bg-white space-y-2.5"
                >
                  <div className="flex items-center justify-between gap-2 pb-2 border-b border-[#F2ECEF]">
                    <span className="font-extrabold text-[#171517]">
                      {toFa(idx + 1)}. {fld.label}
                    </span>
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        disabled={idx === 0}
                        onClick={() => moveField(idx, 'up')}
                        className="w-7 h-7 rounded border border-[#E5DDE1] disabled:opacity-40 flex items-center justify-center"
                        aria-label="بالا"
                      >
                        <ArrowUp className="w-3.5 h-3.5" aria-hidden="true" />
                      </button>
                      <button
                        type="button"
                        disabled={idx === activeForm.fields.length - 1}
                        onClick={() => moveField(idx, 'down')}
                        className="w-7 h-7 rounded border border-[#E5DDE1] disabled:opacity-40 flex items-center justify-center"
                        aria-label="پایین"
                      >
                        <ArrowDown className="w-3.5 h-3.5" aria-hidden="true" />
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          upsertCustomForm({
                            ...activeForm,
                            fields: activeForm.fields.filter((f) => f.id !== fld.id),
                          })
                        }
                        className="w-7 h-7 rounded bg-[#FEE2E2] text-[#B91C1C] flex items-center justify-center"
                        aria-label="حذف فیلد"
                      >
                        <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                      </button>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5">
                    <input
                      type="text"
                      aria-label="برچسب فیلد"
                      value={fld.label}
                      onChange={(e) => updateField(fld.id, { label: e.target.value })}
                      placeholder="برچسب فیلد"
                      className="sm:col-span-4 h-8 rounded border border-[#E5DDE1] bg-[#FCFAF8] px-2.5 font-bold"
                    />
                    <input
                      type="text"
                      dir="ltr"
                      aria-label="کلید انگلیسی فیلد"
                      value={fld.name}
                      onChange={(e) =>
                        updateField(fld.id, {
                          name: e.target.value.replace(/[^a-zA-Z0-9_]/g, ''),
                        })
                      }
                      placeholder="fieldKey"
                      className="sm:col-span-3 h-8 rounded border border-[#E5DDE1] bg-[#FCFAF8] px-2.5 text-left"
                    />
                    <select
                      aria-label="نوع فیلد"
                      value={fld.type}
                      onChange={(e) =>
                        updateField(fld.id, { type: e.target.value as CustomFormFieldType })
                      }
                      className="sm:col-span-3 h-8 rounded border border-[#E5DDE1] bg-[#FCFAF8] px-2"
                    >
                      {FIELD_TYPES.map((ft) => (
                        <option key={ft.id} value={ft.id}>
                          {ft.label}
                        </option>
                      ))}
                    </select>
                    <select
                      aria-label="عرض فیلد"
                      value={fld.width || 'full'}
                      onChange={(e) =>
                        updateField(fld.id, { width: e.target.value as 'full' | 'half' })
                      }
                      className="sm:col-span-2 h-8 rounded border border-[#E5DDE1] bg-[#FCFAF8] px-2"
                    >
                      <option value="half">نصف سطر</option>
                      <option value="full">تمام‌عرض</option>
                    </select>

                    {(fld.type === 'select' || fld.type === 'radio') && (
                      <input
                        type="text"
                        value={(fld.options || []).join('، ')}
                        onChange={(e) =>
                          updateField(fld.id, {
                            options: e.target.value
                              .split(/[،,]/)
                              .map((s) => s.trim())
                              .filter(Boolean),
                          })
                        }
                        placeholder="گزینه‌ها را با ویرگول جدا کنید: گزینه اول، گزینه دوم"
                        className="sm:col-span-8 h-8 rounded border border-[#E5DDE1] bg-[#FCFAF8] px-2.5"
                      />
                    )}
                    <label className="sm:col-span-4 inline-flex items-center gap-1.5 font-bold cursor-pointer">
                      <input
                        type="checkbox"
                        checked={Boolean(fld.required)}
                        onChange={(e) =>
                          updateField(fld.id, { required: e.target.checked })
                        }
                      />
                      <span>پر کردن این فیلد الزامی است</span>
                    </label>
                  </div>
                </div>
              ))}
            </div>
          </div>
        ) : (
          <div className="space-y-4 text-xs">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex gap-1.5">
                {(
                  [
                    { id: 'all', label: 'همه' },
                    { id: 'unread', label: 'جدید' },
                    { id: 'in_progress', label: 'در دست بررسی' },
                    { id: 'resolved', label: 'پاسخ‌داده‌شده' },
                  ] as const
                ).map((st) => (
                  <button
                    key={st.id}
                    type="button"
                    onClick={() => setSubFilter(st.id)}
                    className={`min-h-[32px] px-3 rounded-[8px] border font-bold ${
                      subFilter === st.id
                        ? 'bg-[#9E1E5D] border-[#9E1E5D] text-white'
                        : 'bg-white border-[#E5DDE1] text-[#595452]'
                    }`}
                  >
                    {st.label}
                  </button>
                ))}
              </div>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => exportSubmissions('csv')}
                  className="min-h-[34px] px-3 rounded-[8px] border border-[#E5DDE1] bg-white hover:border-[#9E1E5D] font-bold inline-flex items-center gap-1.5"
                >
                  <Download className="w-3.5 h-3.5 text-[#08794C]" aria-hidden="true" />
                  <span>خروجی CSV اکسل</span>
                </button>
                <button
                  type="button"
                  onClick={() => exportSubmissions('json')}
                  className="min-h-[34px] px-3 rounded-[8px] border border-[#E5DDE1] bg-white hover:border-[#9E1E5D] font-bold"
                >
                  خروجی JSON
                </button>
              </div>
            </div>

            {activeSubmissions.length === 0 ? (
              <EmptyState
                title="پاسخی برای این فرم ثبت نشده"
                description="پس از ارسال فرم توسط بازدیدکنندگان در سایت، اطلاعات اینجا نمایش داده می‌شود."
              />
            ) : (
              <div className="space-y-3">
                {activeSubmissions.map((sub) => (
                  <div
                    key={sub.id}
                    className="p-4 rounded-[12px] border border-[#EAE2E6] bg-[#FCFAF8] space-y-2.5"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <StatusBadge
                        tone={
                          sub.status === 'resolved'
                            ? 'success'
                            : sub.status === 'in_progress'
                            ? 'warning'
                            : 'brand'
                        }
                        label={
                          sub.status === 'resolved'
                            ? 'پاسخ‌داده‌شده'
                            : sub.status === 'in_progress'
                            ? 'در حال پیگیری'
                            : 'جدید'
                        }
                      />
                      <span className="text-[11px] text-[#6D666A]">{sub.createdAt}</span>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 bg-white p-3 rounded-[8px] border border-[#EFEAEF]">
                      {Object.entries(sub.data || {}).map(([k, v]) => {
                        const fieldLabel =
                          activeForm.fields.find((f) => f.name === k)?.label || k;
                        return (
                          <div key={k} className="space-y-0.5">
                            <span className="text-[10px] text-[#6D666A] block">{fieldLabel}:</span>
                            <strong className="text-[#171517] break-words">
                              {typeof v === 'boolean' ? (v ? 'بله' : 'خیر') : String(v || '-')}
                            </strong>
                          </div>
                        );
                      })}
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <select
                        aria-label="تغییر وضعیت پاسخ"
                        value={sub.status}
                        onChange={(e) =>
                          updateFormSubmissionStatus(
                            sub.id,
                            e.target.value as FormSubmission['status']
                          )
                        }
                        className="h-8 rounded-[8px] border border-[#E5DDE1] bg-white px-2.5 font-bold"
                      >
                        <option value="unread">جدید</option>
                        <option value="in_progress">در دست بررسی</option>
                        <option value="resolved">تکمیل و پاسخ‌داده‌شده</option>
                      </select>
                      <button
                        type="button"
                        onClick={() => deleteFormSubmission(sub.id)}
                        className="min-h-[30px] px-3 rounded-[8px] bg-[#FEE2E2] text-[#B91C1C] font-bold"
                      >
                        حذف پاسخ
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </AdminPanel>
    </div>
  );
};
