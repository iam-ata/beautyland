import React from 'react';
import { VolumeOption } from '@/types';

interface VolumeSelectorProps {
  volumes: VolumeOption[];
  selectedVolume?: VolumeOption;
  onSelectVolume: (volume: VolumeOption) => void;
}

export const VolumeSelector: React.FC<VolumeSelectorProps> = ({
  volumes,
  selectedVolume,
  onSelectVolume,
}) => {
  return (
    /* Exact Inline Volume Pills matching Figma pdp_var_d_0 & pdp_var_m_0 */
    <div className="flex items-center gap-2.5 flex-wrap">
      <span className="text-xs font-medium text-[#595452] whitespace-nowrap">
        انتخاب حجم:
      </span>

      <div className="flex items-center flex-wrap gap-2">
        {volumes.map((vol) => {
          const isSelected = selectedVolume?.id === vol.id;
          return (
            <button
              key={vol.id}
              type="button"
              dir="ltr"
              onClick={() => onSelectVolume(vol)}
              className={`h-9 min-w-[46px] px-2.5 rounded-[8px] bg-white text-xs transition-colors duration-100 ease-[var(--figma-ease-out)] ${
                isSelected
                  ? 'border-[1.5px] border-[#171517] text-[#171517] font-bold'
                  : 'border border-[#EAE2E6] text-[#7A7477] font-medium hover:border-[#C03479]'
              }`}
            >
              {vol.size}
            </button>
          );
        })}
      </div>
    </div>
  );
};
