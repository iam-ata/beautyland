import React from 'react';
import { CheckSquare, X } from 'lucide-react';
import { toFa } from '@/utils/formatters';

export const BulkActionToolbar: React.FC<{
  selectedCount: number;
  totalCount: number;
  allSelected: boolean;
  onToggleSelectAll: () => void;
  onClear: () => void;
  children?: React.ReactNode;
}> = ({
  selectedCount,
  totalCount,
  allSelected,
  onToggleSelectAll,
  onClear,
  children,
}) => (
  <div className="p-3 rounded-[12px] border border-[#EAE2E6] bg-[#FCFAF8] flex flex-wrap items-center justify-between gap-2.5 text-xs">
    <div className="flex items-center gap-2.5 flex-wrap">
      <button
        type="button"
        onClick={onToggleSelectAll}
        className="min-h-[32px] px-3 rounded-[8px] border border-[#E5DDE1] bg-white hover:border-[#9E1E5D] text-[#171517] font-bold inline-flex items-center gap-1.5"
      >
        <CheckSquare className="w-3.5 h-3.5 text-[#9E1E5D]" aria-hidden="true" />
        <span>
          {allSelected ? 'لغو انتخاب همه' : `انتخاب همه (${toFa(totalCount)})`}
        </span>
      </button>

      {selectedCount > 0 && (
        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#FFF0F7] border border-[#F7B9D8] text-[#9E1E5D] font-extrabold">
          <span>{toFa(selectedCount)} مورد انتخاب‌شده</span>
          <button
            type="button"
            aria-label="پاک کردن انتخاب"
            onClick={onClear}
            className="hover:text-[#171517]"
          >
            <X className="w-3 h-3" aria-hidden="true" />
          </button>
        </span>
      )}
    </div>

    {selectedCount > 0 && (
      <div className="flex flex-wrap items-center gap-2">{children}</div>
    )}
  </div>
);
