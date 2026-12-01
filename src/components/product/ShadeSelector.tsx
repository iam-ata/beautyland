import React from 'react';
import { Shade } from '@/types';

interface ShadeSelectorProps {
  shades: Shade[];
  selectedShade?: Shade;
  onSelectShade: (shade: Shade) => void;
}

export const ShadeSelector: React.FC<ShadeSelectorProps> = ({
  shades,
  selectedShade,
  onSelectShade,
}) => {
  return (
    /* Exact Inline Shade Matrix with Floating Active Tooltip Pill (Matches pdp_var_d_0 & pdp_var_m_0) */
    <div className="flex items-center gap-3 flex-wrap pt-6">
      <span className="text-xs font-medium text-[#595452] whitespace-nowrap">
        انتخاب رنگ:
      </span>

      <div className="flex items-center flex-wrap gap-2.5">
        {shades.map((shade) => {
          const isSelected = selectedShade?.id === shade.id;
          const shortName = shade.name.split('(')[0].trim() || shade.name;
          return (
            <div key={shade.id} className="relative flex-shrink-0">
              {isSelected && (
                <div className="absolute bottom-[calc(100%+7px)] left-1/2 -translate-x-1/2 whitespace-nowrap bg-white border border-[#EDE7EA] shadow-[0_4px_12px_rgba(0,0,0,0.06)] rounded-[8px] px-2.5 py-1 text-[11px] font-bold text-[#171517] pointer-events-none z-10">
                  {shortName}
                </div>
              )}
              <button
                type="button"
                onClick={() => onSelectShade(shade)}
                title={`${shade.name} (${shade.undertone})`}
                aria-label={`انتخاب رنگ ${shade.name}`}
                className={`w-8 h-8 rounded-[6px] transition-colors duration-100 ease-[var(--figma-ease-out)] block ${
                  isSelected
                    ? 'border-2 border-[#171517] p-[2px]'
                    : 'border border-black/10 hover:border-[#C03479]'
                }`}
              >
                <span
                  className="block w-full h-full rounded-[4px]"
                  style={{ backgroundColor: shade.hex }}
                />
              </button>
            </div>
          );
        })}
      </div>
    </div>
  );
};
