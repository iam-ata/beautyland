import React, { useMemo, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Download,
  FileSpreadsheet,
  Upload,
} from 'lucide-react';
import { useStorefrontStore } from '@/stores/useStorefrontStore';
import { useOpsActivityStore } from '@/stores/useOpsActivityStore';
import { useAuthStore } from '@/stores/useAuthStore';
import { useToastStore } from '@/stores/useToastStore';
import { ApiError, apiRequest, isApiEnabled } from '@/services/apiClient';
import { mapApiProduct, mapApiProductToPayload } from '@/services/apiMappers';
import {
  ENTITY_LABELS,
  EntityExportKind,
  ImportConflictMode,
  applyEntityImport,
  exportEntityDataset,
  getEntitySampleTemplate,
  previewEntityImport,
} from '@/services/entityExportImport';
import {
  AdminOrder,
  BlogPost,
  BrandItem,
  Category,
  CouponRule,
  ManagedUser,
  Product,
} from '@/types';
import { toFa } from '@/utils/formatters';
import { normalizeMobileNumber } from '@/utils/storefrontHelpers';
import { AdminModal, FieldLabel, StatusBadge } from './AdminPrimitives';

const triggerDownload = (content: string, filename: string, mime: string) => {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
};

export const AdminImportExportWorkbench: React.FC<{
  initialEntity?: EntityExportKind;
  selectedRecords?: unknown[];
  lockEntity?: boolean;
  onComplete?: () => void;
}> = ({
  initialEntity = 'products',
  selectedRecords,
  lockEntity = false,
  onComplete,
}) => {
  const {
    products,
    categories,
    blogPosts,
    brands,
    coupons,
    orders,
    customerNotes,
    managedUsers,
    formSubmissions,
    setProductsBatch,
    setCategoriesBatch,
    setPostsBatch,
    setBrandsBatch,
    setCouponsBatch,
    setOrdersBatch,
    upsertCustomerNote,
    upsertManagedUser,
  } = useStorefrontStore();
  const { recordAudit } = useOpsActivityStore();
  const { user } = useAuthStore();
  const { showToast } = useToastStore();

  const [entity, setEntity] = useState<EntityExportKind>(initialEntity);
  const [modeTab, setModeTab] = useState<'export' | 'import'>('export');
  const [exportFormat, setExportFormat] = useState<'csv' | 'json'>('csv');
  const [useSelectedOnly, setUseSelectedOnly] = useState(
    Boolean(selectedRecords?.length)
  );
  const [importFormat, setImportFormat] = useState<'csv' | 'json'>('csv');
  const [conflictMode, setConflictMode] =
    useState<ImportConflictMode>('update_matching');
  const [rawImportText, setRawImportText] = useState('');
  const [importing, setImporting] = useState(false);
  const [serverErrors, setServerErrors] = useState<string[]>([]);
  const remote = isApiEnabled();

  const datasetByKind = useMemo((): unknown[] => {
    switch (entity) {
      case 'products':
        return products;
      case 'categories':
        return categories;
      case 'posts':
        return blogPosts;
      case 'brands':
        return brands;
      case 'coupons':
        return coupons;
      case 'orders':
        return orders;
      case 'form_submissions':
        return formSubmissions;
      case 'customers': {
        const custUsers = managedUsers.filter((u) => u.kind === 'customer');
        const byMobile = new Map<string, Record<string, unknown>>();
        custUsers.forEach((cu) => {
          const crm = customerNotes.find((n) => n.mobile === cu.mobile);
          byMobile.set(cu.mobile, {
            id: cu.id,
            name: cu.name,
            mobile: cu.mobile,
            email: cu.email,
            skinType: crm?.skinType || '',
            tags: crm?.tags || [],
            note: crm?.note || cu.notes || '',
            status: cu.status,
          });
        });
        orders.forEach((ord) => {
          if (!byMobile.has(ord.mobile)) {
            const crm = customerNotes.find((n) => n.mobile === ord.mobile);
            byMobile.set(ord.mobile, {
              id: `cust-${ord.mobile}`,
              name: ord.customerName,
              mobile: ord.mobile,
              email: ord.email || '',
              skinType: crm?.skinType || '',
              tags: crm?.tags || [],
              note: crm?.note || '',
              status: 'active',
            });
          }
        });
        return Array.from(byMobile.values());
      }
      default:
        return [];
    }
  }, [
    entity,
    products,
    categories,
    blogPosts,
    brands,
    coupons,
    orders,
    customerNotes,
    managedUsers,
    formSubmissions,
  ]);

  const activeExportRecords =
    useSelectedOnly && selectedRecords?.length && entity === initialEntity
      ? selectedRecords
      : datasetByKind;

  const preview = useMemo(() => {
    if (!rawImportText.trim()) return null;
    return previewEntityImport(entity, importFormat, rawImportText, {
      conflictMode,
      existingRecords: datasetByKind,
    });
  }, [entity, importFormat, rawImportText, conflictMode, datasetByKind]);

  const handleExportDownload = () => {
    const output = exportEntityDataset(entity, exportFormat, activeExportRecords);
    const ext = exportFormat === 'csv' ? 'csv' : 'json';
    const mime =
      exportFormat === 'csv'
        ? 'text/csv;charset=utf-8'
        : 'application/json;charset=utf-8';
    triggerDownload(output, `beautyland-${entity}-${Date.now()}.${ext}`, mime);
    recordAudit({
      actorId: user?.id || 'adm-1',
      actorName: user?.name || 'مدیر سیستم',
      actorRole: 'admin',
      action: 'export',
      targetType: entity,
      targetId: `${activeExportRecords.length}`,
      summary: `خروجی ${exportFormat.toUpperCase()} از ${ENTITY_LABELS[entity]} (${toFa(
        activeExportRecords.length
      )} ردیف)`,
    });
    showToast(
      `فایل ${exportFormat.toUpperCase()} با ${toFa(activeExportRecords.length)} ردیف دانلود شد.`,
      'success'
    );
  };

  const handleSampleDownload = () => {
    const sample = getEntitySampleTemplate(entity);
    triggerDownload(
      sample,
      `beautyland-sample-${entity}.csv`,
      'text/csv;charset=utf-8'
    );
    showToast('فایل نمونه CSV با ساختار استاندارد دانلود شد.', 'info');
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.name.toLowerCase().endsWith('.json')) {
      setImportFormat('json');
    } else {
      setImportFormat('csv');
    }
    const reader = new FileReader();
    reader.onload = () => {
      setRawImportText(String(reader.result || ''));
    };
    reader.readAsText(file, 'utf-8');
  };

  const handleCommitImport = async () => {
    if (!preview || preview.validRows.length === 0) {
      showToast('هیچ ردیف معتبری برای ورود وجود ندارد.', 'warning');
      return;
    }

    if (remote) {
      if (entity !== 'products' || preview.validRows.length > 50) {
        showToast('ورود اطلاعات از سرور برای حداکثر ۵۰ محصول در هر فایل فعال است.', 'warning');
        return;
      }
      const failures: string[] = [];
      let written = 0;
      setImporting(true);
      setServerErrors([]);
      let current = products;
      try {
        for (const row of preview.validRows) {
          const merged = applyEntityImport('products', current, { ...preview, validRows: [row] }, conflictMode);
          const candidate = merged.find(product => !current.includes(product));
          if (!candidate) continue;
          const category = categories.find(item => item.slug === candidate.categorySlug);
          const brand = brands.find(item => item.name === candidate.brand);
          try {
            if (!category || !Number(category.id)) throw new Error('دسته‌بندی محصول در سرور پیدا نشد.');
            const existing = current.find(product => product.id === candidate.id);
            const path = existing ? `/admin/products/${encodeURIComponent(existing.id)}` : '/admin/products';
            const saved = mapApiProduct(await apiRequest<Record<string, unknown>>(path, {
              method: existing ? 'PUT' : 'POST',
              body: mapApiProductToPayload(candidate, Number(category.id), Number(brand?.id) || null),
            }));
            current = existing ? current.map(product => product.id === existing.id ? saved : product) : [saved, ...current];
            written += 1;
          } catch (cause) {
            const detail = cause instanceof ApiError || cause instanceof Error ? cause.message : 'ذخیره محصول انجام نشد.';
            failures.push(`${toFa(row.rowIndex)} · ${row.matchKey} · ${detail}`);
          }
        }
        await useStorefrontStore.getState().hydrateAdminFromApi();
        setServerErrors(failures);
        showToast(`${toFa(written)} محصول ذخیره شد. ${toFa(failures.length)} ردیف ناموفق.`, failures.length ? 'warning' : 'success');
        if (!failures.length) onComplete?.();
      } finally {
        setImporting(false);
      }
      return;
    }

    if (entity === 'customers') {
      const merged = applyEntityImport<Record<string, unknown>>(
        'customers',
        datasetByKind as Record<string, unknown>[],
        preview,
        conflictMode
      );
      merged.forEach((row) => {
        const mob =
          normalizeMobileNumber(String(row.mobile || '')) ||
          String(row.mobile || '').trim();
        if (!mob) return;
        const existingUser = managedUsers.find(
          (u) =>
            u.kind === 'customer' &&
            (normalizeMobileNumber(u.mobile) || u.mobile) === mob
        );
        const custUser: ManagedUser = {
          id: existingUser?.id || String(row.id || `cust-${mob}`),
          name: String(row.name || existingUser?.name || 'مشتری'),
          mobile: existingUser?.mobile || mob,
          email: String(row.email || existingUser?.email || ''),
          username: existingUser?.username || mob,
          passcode: existingUser?.passcode || '',
          roleId: '',
          kind: 'customer',
          status: row.status === 'suspended' ? 'suspended' : 'active',
          createdAt: existingUser?.createdAt || 'امروز',
          notes: String(row.note || ''),
        };
        upsertManagedUser(custUser);
        upsertCustomerNote({
          mobile: mob,
          skinType: String(row.skinType || ''),
          tags: Array.isArray(row.tags) ? (row.tags as string[]) : [],
          note: String(row.note || ''),
        });
      });
    } else if (entity === 'products') {
      setProductsBatch(
        applyEntityImport<Product>(
          'products',
          products,
          preview,
          conflictMode
        )
      );
    } else if (entity === 'categories') {
      setCategoriesBatch(
        applyEntityImport<Category>(
          'categories',
          categories,
          preview,
          conflictMode
        )
      );
    } else if (entity === 'posts') {
      setPostsBatch(
        applyEntityImport<BlogPost>(
          'posts',
          blogPosts,
          preview,
          conflictMode
        )
      );
    } else if (entity === 'brands') {
      setBrandsBatch(
        applyEntityImport<BrandItem>(
          'brands',
          brands,
          preview,
          conflictMode
        )
      );
    } else if (entity === 'coupons') {
      setCouponsBatch(
        applyEntityImport<CouponRule>(
          'coupons',
          coupons,
          preview,
          conflictMode
        )
      );
    } else if (entity === 'orders') {
      setOrdersBatch(
        applyEntityImport<AdminOrder>(
          'orders',
          orders,
          preview,
          conflictMode
        )
      );
    }

    recordAudit({
      actorId: user?.id || 'adm-1',
      actorName: user?.name || 'مدیر سیستم',
      actorRole: 'admin',
      action: 'import',
      targetType: entity,
      targetId: `${preview.validRows.length}`,
      summary: `ورود ${importFormat.toUpperCase()} برای ${ENTITY_LABELS[entity]}: ${toFa(
        preview.newCount
      )} جدید و ${toFa(preview.matchedCount)} هم‌کلید`,
    });

    showToast(
      `ورود اطلاعات تکمیل شد (${toFa(preview.newCount)} جدید، ${toFa(
        preview.matchedCount
      )} به‌روزرسانی).`,
      'success'
    );
    setRawImportText('');
    onComplete?.();
  };

  return (
    <div className="space-y-4 text-xs">
      <div className="flex flex-wrap items-center justify-between gap-3">
        {!lockEntity ? (
          <FieldLabel htmlFor="ie-entity" label="انتخاب بخش اطلاعاتی">
            <select
              id="ie-entity"
              value={entity}
              onChange={(e) => {
                setEntity(e.target.value as EntityExportKind);
                setRawImportText('');
              }}
              className="h-9 min-w-[210px] rounded-[8px] border border-[#E5DDE1] bg-[#FCFAF8] px-3 font-bold"
            >
              {(Object.keys(ENTITY_LABELS) as EntityExportKind[]).map((k) => (
                <option key={k} value={k}>
                  {ENTITY_LABELS[k]}
                </option>
              ))}
            </select>
          </FieldLabel>
        ) : (
          <strong className="text-sm font-black text-[#171517]">
            موضوع: {ENTITY_LABELS[entity]}
          </strong>
        )}

        <div className="flex gap-1.5">
          <button
            type="button"
            onClick={() => setModeTab('export')}
            className={`min-h-[36px] px-3.5 rounded-[8px] border font-bold inline-flex items-center gap-1.5 ${
              modeTab === 'export'
                ? 'bg-[#9E1E5D] border-[#9E1E5D] text-white'
                : 'bg-white border-[#E5DDE1] text-[#595452]'
            }`}
          >
            <Download className="w-3.5 h-3.5" aria-hidden="true" />
            <span>خروجی (Export)</span>
          </button>
          <button
            type="button"
            onClick={() => setModeTab('import')}
            className={`min-h-[36px] px-3.5 rounded-[8px] border font-bold inline-flex items-center gap-1.5 ${
              modeTab === 'import'
                ? 'bg-[#9E1E5D] border-[#9E1E5D] text-white'
                : 'bg-white border-[#E5DDE1] text-[#595452]'
            }`}
          >
            <Upload className="w-3.5 h-3.5" aria-hidden="true" />
            <span>ورودی (Import)</span>
          </button>
        </div>
      </div>

      {modeTab === 'export' ? (
        <div className="p-4 rounded-[12px] border border-[#EAE2E6] bg-[#FCFAF8] space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <FieldLabel htmlFor="exp-fmt" label="فرمت خروجی استاندارد">
              <select
                id="exp-fmt"
                value={exportFormat}
                onChange={(e) => setExportFormat(e.target.value as 'csv' | 'json')}
                className="w-full h-9 rounded-[8px] border border-[#E5DDE1] bg-white px-3 font-bold"
              >
                <option value="csv">CSV اکسل فارسی (با UTF-8 BOM)</option>
                <option value="json">JSON کامل سیستم</option>
              </select>
            </FieldLabel>
            <div className="flex items-end">
              <button
                type="button"
                onClick={handleSampleDownload}
                className="w-full h-9 rounded-[8px] border border-[#E5DDE1] bg-white hover:border-[#9E1E5D] text-[#595452] font-bold inline-flex items-center justify-center gap-1.5"
              >
                <FileSpreadsheet className="w-4 h-4 text-[#08794C]" aria-hidden="true" />
                <span>دانلود فایل نمونه خام CSV</span>
              </button>
            </div>
          </div>

          {selectedRecords && selectedRecords.length > 0 && entity === initialEntity && (
            <label className="inline-flex items-center gap-2 font-bold text-[#171517] cursor-pointer">
              <input
                type="checkbox"
                checked={useSelectedOnly}
                onChange={(e) => setUseSelectedOnly(e.target.checked)}
              />
              <span>
                خروجی فقط از موارد انتخاب‌شده ({toFa(selectedRecords.length)} مورد) به جای کل لیست ({toFa(datasetByKind.length)} مورد)
              </span>
            </label>
          )}

          <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-[#EAE2E6]">
            <span className="text-[#595452]">
              آماده خروجی: <strong className="text-[#171517]">{toFa(activeExportRecords.length)}</strong> ردیف
            </span>
            <button
              type="button"
              onClick={handleExportDownload}
              className="min-h-[40px] px-5 rounded-[8px] bg-[#9E1E5D] hover:bg-[#83194F] text-white font-bold inline-flex items-center gap-1.5"
            >
              <Download className="w-4 h-4" aria-hidden="true" />
              <span>دانلود فایل خروجی</span>
            </button>
          </div>
        </div>
      ) : (
        <div className="p-4 rounded-[12px] border border-[#EAE2E6] bg-[#FCFAF8] space-y-4">
          {entity === 'form_submissions' ? (
            <p className="text-xs text-[#B91C1C] font-bold">
              بخش پاسخ فرم‌ها فقط از خروجی (Export) پشتیبانی می‌کند.
            </p>
          ) : (
            <>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <FieldLabel htmlFor="imp-fmt" label="فرمت فایل ورودی">
                  <select
                    id="imp-fmt"
                    value={importFormat}
                    onChange={(e) => setImportFormat(e.target.value as 'csv' | 'json')}
                    className="w-full h-9 rounded-[8px] border border-[#E5DDE1] bg-white px-2.5 font-bold"
                  >
                    <option value="csv">CSV اکسل</option>
                    <option value="json">JSON</option>
                  </select>
                </FieldLabel>
                <FieldLabel htmlFor="imp-conf" label="رفتار با موارد هم‌کلید">
                  <select
                    id="imp-conf"
                    value={conflictMode}
                    onChange={(e) =>
                      setConflictMode(e.target.value as ImportConflictMode)
                    }
                    className="w-full h-9 rounded-[8px] border border-[#E5DDE1] bg-white px-2.5 font-bold"
                  >
                    <option value="update_matching">به‌روزرسانی هم‌کلیدها</option>
                    <option value="skip_duplicates">رد کردن تکراری‌ها</option>
                    <option value="insert_new">افزودن رونوشت جدید</option>
                  </select>
                </FieldLabel>
                <FieldLabel htmlFor="imp-file" label="بارگذاری فایل (.csv / .json)">
                  <input
                    id="imp-file"
                    type="file"
                    accept=".csv,.json,.txt"
                    onChange={handleFileUpload}
                    className="w-full text-[11px] file:ml-2 file:py-1.5 file:px-3 file:rounded file:border-0 file:bg-[#FFF0F7] file:text-[#9E1E5D] file:font-bold"
                  />
                </FieldLabel>
              </div>

              <FieldLabel htmlFor="imp-raw" label="یا جای‌گذاری مستقیم متن CSV / JSON:">
                <textarea
                  id="imp-raw"
                  rows={5}
                  dir="ltr"
                  value={rawImportText}
                  onChange={(e) => setRawImportText(e.target.value)}
                  placeholder="slug,title,salePrice..."
                  className="w-full rounded-[8px] border border-[#E5DDE1] bg-white p-3 text-xs text-left"
                />
              </FieldLabel>

              {preview && (
                <div className="p-3.5 rounded-[10px] bg-white border border-[#EAE2E6] space-y-2.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <StatusBadge
                      tone={preview.errors.length === 0 ? 'success' : 'warning'}
                      label={
                        preview.errors.length === 0
                          ? `اعتبارسنجی موفق (${toFa(preview.validRows.length)} ردیف معتبر)`
                          : `${toFa(preview.errors.length)} خطا شناسایی شد`
                      }
                    />
                    <span className="text-[11px] text-[#595452]">
                      هم‌کلید قابل به‌روزرسانی: {toFa(preview.matchedCount)} · رکورد جدید:{' '}
                      {toFa(preview.newCount)}
                    </span>
                  </div>

                  {preview.errors.length > 0 && (
                    <ul className="space-y-1 text-[11px] text-[#B91C1C]">
                      {preview.errors.slice(0, 5).map((err, i) => (
                        <li key={i} className="flex items-center gap-1.5">
                          <AlertCircle className="w-3.5 h-3.5 flex-shrink-0" aria-hidden="true" />
                          <span>
                            ردیف {toFa(err.rowIndex)}: {err.message}
                          </span>
                        </li>
                      ))}
                    </ul>
                  )}

                  {serverErrors.length > 0 && (
                    <ul aria-label="ردیف‌های ذخیره‌نشده" className="space-y-1 break-words text-xs text-[#B91C1C]">
                      {serverErrors.map(error => <li key={error}>{error}</li>)}
                    </ul>
                  )}

                  {preview.validRows.length > 0 && (
                    <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-[#F2ECEF]">
                      <span className="inline-flex items-center gap-1.5 text-[11px] text-[#08794C] font-bold">
                        <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>{remote
                          ? entity === 'products' ? 'با تایید، هر ردیف جداگانه در سرور ذخیره می‌شود.' : 'ورود این نوع داده هنوز از سرور پشتیبانی نمی‌شود.'
                          : 'ستون‌ها آماده اعمال در پیش‌نمایش هستند.'}</span>
                      </span>
                      <button
                        type="button"
                        onClick={handleCommitImport}
                        disabled={importing || (remote && entity !== 'products')}
                        className="min-h-[38px] px-4 rounded-[8px] bg-[#08794C] hover:bg-[#06603C] text-white font-bold"
                      >
                        {importing ? 'در حال ذخیره در سرور…' : `تایید و اعمال نهایی (${toFa(preview.validRows.length)})`}
                      </button>
                    </div>
                  )}
                </div>
              )}
            </>
          )}
        </div>
      )}
    </div>
  );
};

export const AdminImportExportModal: React.FC<{
  isOpen: boolean;
  onClose: () => void;
  initialEntity: EntityExportKind;
  selectedRecords?: unknown[];
}> = ({ isOpen, onClose, initialEntity, selectedRecords }) => (
  <AdminModal
    isOpen={isOpen}
    onClose={onClose}
    title={`ورودی / خروجی ${ENTITY_LABELS[initialEntity]}`}
    subtitle="خروجی اکسل با پشتیبانی کامل حروف فارسی (UTF-8 BOM) و اعتبارسنجی پیش‌نمایش قبل از ثبت"
    maxWidthClass="max-w-3xl"
  >
    <AdminImportExportWorkbench
      initialEntity={initialEntity}
      selectedRecords={selectedRecords}
      lockEntity
      onComplete={onClose}
    />
  </AdminModal>
);
