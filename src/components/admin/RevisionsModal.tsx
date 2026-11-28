import React, { useMemo, useState } from 'react';
import { History, RotateCcw, Save, Trash2 } from 'lucide-react';
import { RevisionEntityKind } from '@/types';
import { useAuthStore } from '@/stores/useAuthStore';
import { useOpsActivityStore } from '@/stores/useOpsActivityStore';
import { useToastStore } from '@/stores/useToastStore';
import {
  captureEntityRevision,
  cloneRevisionSnapshot,
  REVISION_FIELD_LABELS,
  summarizeRevisionDiff,
} from '@/services/revisions';
import { toFa } from '@/utils/formatters';
import { AdminModal, EmptyState, StatusBadge } from './AdminPrimitives';

interface RevisionsModalProps {
  isOpen: boolean;
  onClose: () => void;
  entityKind: RevisionEntityKind;
  entityId: string;
  entityTitle: string;
  currentSnapshot: unknown;
  onRestore: (restoredSnapshot: unknown) => void;
}

export const RevisionsModal: React.FC<RevisionsModalProps> = ({
  isOpen,
  onClose,
  entityKind,
  entityId,
  entityTitle,
  currentSnapshot,
  onRestore,
}) => {
  const { user } = useAuthStore();
  const { revisions, clearRevisionsForTarget, recordAudit } = useOpsActivityStore();
  const { showToast } = useToastStore();
  const [expandedRevId, setExpandedRevId] = useState<string | null>(null);

  const targetRevisions = useMemo(
    () =>
      revisions.filter(
        (r) => r.entityKind === entityKind && r.entityId === entityId
      ),
    [revisions, entityKind, entityId]
  );

  const handleSaveManualCheckpoint = () => {
    const res = captureEntityRevision({
      entityKind,
      entityId,
      title: entityTitle,
      snapshot: currentSnapshot,
      savedBy: user?.name || 'مدیر سیستم',
      customSummary: 'ذخیره دستی نقطه بازگشت (Checkpoint)',
    });
    if (!res) {
      showToast('وضعیت فعلی دقیقاً با آخرین نسخه ذخیره‌شده یکسان است.', 'info');
    } else {
      showToast('نسخه پشتیبان دستی در تاریخچه ثبت شد.', 'success');
    }
  };

  const handleRestoreClick = (revId: string, snapshot: unknown, savedAt: string) => {
    // Always preserve current live state as a safety backup before restoring
    captureEntityRevision({
      entityKind,
      entityId,
      title: entityTitle,
      snapshot: currentSnapshot,
      savedBy: user?.name || 'مدیر سیستم',
      customSummary: `پشتیبان خودکار پیش از بازگردانی نسخه (${savedAt})`,
    });

    const restored = cloneRevisionSnapshot(snapshot);
    onRestore(restored);
    recordAudit({
      actorId: user?.id || 'adm-1',
      actorName: user?.name || 'مدیر سیستم',
      actorRole: 'مدیر پنل',
      action: 'restore',
      targetType: entityKind,
      targetId: entityId,
      summary: `بازگردانی نسخه تاریخچه «${entityTitle}» (ثبت‌شده در ${savedAt})`,
    });
    showToast(`نسخه ثبت‌شده در ${savedAt} با موفقیت بازگردانی شد.`, 'success');
    onClose();
  };

  return (
    <AdminModal
      isOpen={isOpen}
      onClose={onClose}
      title={`تاریخچه نسخه‌ها (Revisions): ${entityTitle}`}
      maxWidthClass="max-w-2xl"
    >
      <div className="space-y-4 text-xs">
        <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-[#EAE2E6]">
          <span className="text-[#595452]">
            نگهداری خودکار تا ۱۰ نسخه آخر برای این بخش ({toFa(targetRevisions.length)} نسخه موجود)
          </span>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={handleSaveManualCheckpoint}
              className="min-h-[34px] px-3 rounded-[8px] bg-[#9E1E5D] hover:bg-[#83194F] text-white font-bold inline-flex items-center gap-1.5"
            >
              <Save className="w-3.5 h-3.5" />
              <span>ثبت نسخه دستی همین الان</span>
            </button>
            {targetRevisions.length > 0 && (
              <button
                type="button"
                onClick={() => {
                  clearRevisionsForTarget(entityKind, entityId);
                  showToast('تاریخچه نسخه‌های این مورد پاک شد.', 'info');
                }}
                className="min-h-[34px] px-3 rounded-[8px] border border-[#FCA5A5] bg-[#FEF2F2] text-[#B91C1C] font-bold inline-flex items-center gap-1"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>پاک کردن تاریخچه</span>
              </button>
            )}
          </div>
        </div>

        {targetRevisions.length === 0 ? (
          <EmptyState
            title="هنوز نسخه‌ای ثبت نشده است"
            description="با هر بار ذخیره ویرایش‌ها یا زدن دکمه ثبت دستی، نسخه‌ها برای بازیابی یک‌کلیکه اینجا ذخیره می‌شوند."
          />
        ) : (
          <div className="space-y-2.5 max-h-[60vh] overflow-y-auto pr-1">
            {targetRevisions.map((rev, idx) => {
              const diffFromLive = summarizeRevisionDiff(rev.snapshot, currentSnapshot);
              const isIdenticalToLive = diffFromLive.changedKeys.length === 0;
              const isExpanded = expandedRevId === rev.id;

              return (
                <div
                  key={rev.id}
                  className="p-3.5 rounded-[12px] border border-[#EAE2E6] bg-[#FCFAF8] space-y-2.5"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="space-y-1 min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <History className="w-3.5 h-3.5 text-[#9E1E5D]" />
                        <strong className="font-black text-[#171517]">
                          نسخه #{toFa(targetRevisions.length - idx)}
                        </strong>
                        <StatusBadge
                          tone={isIdenticalToLive ? 'success' : 'info'}
                          label={isIdenticalToLive ? 'منطبق با حالت فعلی' : `${toFa(diffFromLive.changedKeys.length)} تفاوت با الان`}
                        />
                        <span className="text-[11px] text-[#6D666A]">{rev.savedAt}</span>
                      </div>
                      <p className="text-[11px] text-[#595452]">
                        {rev.summary} · توسط <strong className="text-[#171517]">{rev.savedBy}</strong>
                      </p>
                    </div>

                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() =>
                          setExpandedRevId(isExpanded ? null : rev.id)
                        }
                        className="min-h-[32px] px-2.5 rounded-[7px] border border-[#E5DDE1] bg-white text-[11px] font-bold hover:border-[#9E1E5D]"
                      >
                        {isExpanded ? 'بستن جزئیات' : 'مشاهده تغییرات'}
                      </button>

                      <button
                        type="button"
                        onClick={() =>
                          handleRestoreClick(rev.id, rev.snapshot, rev.savedAt)
                        }
                        className="min-h-[32px] px-3 rounded-[7px] bg-[#EEFDF5] border border-[#B6E9CE] hover:bg-[#D0FFE8] text-[#08794C] text-[11px] font-extrabold inline-flex items-center gap-1"
                      >
                        <RotateCcw className="w-3.5 h-3.5" />
                        <span>بازگردانی</span>
                      </button>
                    </div>
                  </div>

                  {isExpanded && (
                    <div className="p-2.5 rounded-[8px] bg-white border border-[#EFEAEF] space-y-2">
                      {diffFromLive.changedKeys.length > 0 && (
                        <div className="flex flex-wrap gap-1.5">
                          <span className="text-[11px] font-bold text-[#171517]">
                            فیلدهای متفاوت با نسخه فعلی:
                          </span>
                          {diffFromLive.changedKeys.map((k) => (
                            <span
                              key={k}
                              className="px-2 py-0.5 rounded bg-[#FFF0F7] text-[#9E1E5D] text-[10px] font-bold"
                            >
                              {REVISION_FIELD_LABELS[k] || k}
                            </span>
                          ))}
                        </div>
                      )}
                      <pre
                        dir="ltr"
                        className="text-[11px] bg-[#171517] text-[#F4F2F3] p-2.5 rounded-[8px] overflow-x-auto max-h-40 text-left"
                      >
                        {JSON.stringify(rev.snapshot, null, 2)}
                      </pre>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>
    </AdminModal>
  );
};
