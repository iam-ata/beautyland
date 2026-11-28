import React from 'react';
import { CalendarClock } from 'lucide-react';
import {
  formatTehranReadable,
  fromTehranInputString,
  getPublishBadgeState,
  SchedulableEntity,
  toTehranInputString,
} from '@/services/scheduler';
import { FieldLabel, StatusBadge } from './AdminPrimitives';

interface PublishScheduleFieldsProps {
  value: SchedulableEntity;
  onChange: (patch: {
    publishStatus: 'published' | 'draft' | 'scheduled';
    publishAt?: string;
    unpublishAt?: string;
  }) => void;
  idPrefix: string;
  compact?: boolean;
}

export const PublishScheduleFields: React.FC<PublishScheduleFieldsProps> = ({
  value,
  onChange,
  idPrefix,
  compact = false,
}) => {
  const status = value.publishStatus ?? value.status ?? 'published';
  const badge = getPublishBadgeState({ ...value, publishStatus: status });

  const handleStatusChange = (nextStatus: 'published' | 'draft' | 'scheduled') => {
    onChange({
      publishStatus: nextStatus,
      publishAt: value.publishAt,
      unpublishAt: value.unpublishAt,
    });
  };

  return (
    <div className="p-3.5 rounded-[12px] border border-[#EAE2E6] bg-[#FCFAF8] space-y-3 text-xs">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <CalendarClock className="w-4 h-4 text-[#9E1E5D]" aria-hidden="true" />
          <strong className="font-extrabold text-[#171517]">
            وضعیت و زمان‌بندی انتشار (تهران +۰۳:۳۰)
          </strong>
        </div>
        <StatusBadge tone={badge.tone} label={badge.label} />
      </div>

      <div className={compact ? 'grid grid-cols-1 gap-3' : 'grid grid-cols-1 sm:grid-cols-3 gap-3'}>
        <FieldLabel htmlFor={`${idPrefix}-pub-status`} label="وضعیت انتشار">
          <select
            id={`${idPrefix}-pub-status`}
            value={status}
            onChange={(e) =>
              handleStatusChange(e.target.value as 'published' | 'draft' | 'scheduled')
            }
            className="w-full h-9 rounded-[8px] border border-[#E5DDE1] bg-white px-2.5 font-bold"
          >
            <option value="published">منتشرشده (فعال در سایت)</option>
            <option value="draft">پیش‌نویس (مخفی از کاربران)</option>
            <option value="scheduled">زمان‌بندی‌شده</option>
          </select>
        </FieldLabel>

        <FieldLabel
          htmlFor={`${idPrefix}-pub-at`}
          label="شروع نمایش خودکار"
          hint={value.publishAt ? formatTehranReadable(value.publishAt) : 'بدون محدودیت شروع'}
        >
          <input
            id={`${idPrefix}-pub-at`}
            type="datetime-local"
            dir="ltr"
            value={toTehranInputString(value.publishAt)}
            onChange={(e) => {
              const iso = fromTehranInputString(e.target.value);
              onChange({
                publishStatus: iso ? 'scheduled' : status,
                publishAt: iso,
                unpublishAt: value.unpublishAt,
              });
            }}
            className="w-full h-9 rounded-[8px] border border-[#E5DDE1] bg-white px-2.5 text-left"
          />
        </FieldLabel>

        <FieldLabel
          htmlFor={`${idPrefix}-unpub-at`}
          label="توقف / انقضای خودکار"
          hint={value.unpublishAt ? formatTehranReadable(value.unpublishAt) : 'بدون تاریخ انقضا'}
        >
          <input
            id={`${idPrefix}-unpub-at`}
            type="datetime-local"
            dir="ltr"
            value={toTehranInputString(value.unpublishAt)}
            onChange={(e) => {
              const iso = fromTehranInputString(e.target.value);
              onChange({
                publishStatus: status,
                publishAt: value.publishAt,
                unpublishAt: iso,
              });
            }}
            className="w-full h-9 rounded-[8px] border border-[#E5DDE1] bg-white px-2.5 text-left"
          />
        </FieldLabel>
      </div>
    </div>
  );
};
