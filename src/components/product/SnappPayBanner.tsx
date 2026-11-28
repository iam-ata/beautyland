import React from 'react';
import { formatToman } from '@/utils/formatters';
import { useStorefrontStore } from '@/stores/useStorefrontStore';

interface SnappPayBannerProps {
  salePrice: number;
}

export const SnappPayBanner: React.FC<SnappPayBannerProps> = ({ salePrice }) => {
  const { cms } = useStorefrontStore();
  const installment = Math.round(salePrice / 4);
  const amountText = formatToman(installment);
  const subtitleParts = (cms.pdpUi.snappPaySubtitleTemplate || '۴ قسط بدون کارمزد، ماهانه {amount}').split('{amount}');

  return (
    /* Exact SnappPay BNPL Widget matching pdp_var_t_0 & pdp_var_m_1 */
    <div className="pt-1 flex items-center gap-3 text-right">
      {/* Blue Square Pay! Badge (Rightmost in RTL) */}
      <div
        dir="ltr"
        className="w-11 h-11 rounded-[10px] bg-[#1890FF] text-white font-black text-xs flex items-center justify-center flex-shrink-0 font-sans tracking-tight shadow-2xs"
      >
        Pay!
      </div>
      <div className="space-y-0.5">
        <p className="text-xs font-extrabold text-[#171517]">
          {cms.pdpUi.snappPayTitle}
        </p>
        <p className="text-[11px] text-[#595452]">
          {subtitleParts[0]}
          {subtitleParts.length > 1 && (
            <strong className="font-bold text-[#171517]">{amountText}</strong>
          )}
          {subtitleParts[1] || ''}
        </p>
      </div>
    </div>
  );
};
