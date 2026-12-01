import React from 'react';
import { useToastStore } from '@/stores/useToastStore';

export const ToastContainer: React.FC = () => {
  const { toasts, dismissToast } = useToastStore();

  if (toasts.length === 0) return null;

  return (
    /* Floating Toast matching FILE SAMPLES/figma/add to cart popup & add to bookmark */
    <div
      className="fixed bottom-16 md:bottom-10 left-1/2 -translate-x-1/2 z-[60] flex flex-col items-center gap-2.5 pointer-events-none w-full max-w-[456px] px-4"
      aria-live="polite"
    >
      {toasts.map((toast) => {
        const variantClass =
          toast.presentation === 'cart'
            ? 'min-h-[106px] rounded-[24px] bg-[#F0FFF8] border-[#1E9E61] text-[#08794C]'
            : toast.presentation === 'wishlist'
            ? 'min-h-[82px] rounded-[24px] bg-[#EFF8FB] border-[#2A9AFF] text-[#004281]'
            : toast.type === 'success'
            ? 'bg-[#EBFBF4] border-[#189865] text-[#08794C]'
            : toast.type === 'info'
            ? 'bg-[#EEF7FD] border-[#2896DC] text-[#0D5B94]'
            : 'bg-[#FAF3EB] border-[#B6783A] text-[#6B4117]';

        return (
          <div
            key={toast.id}
            data-toast={toast.presentation || toast.type}
            onClick={() => dismissToast(toast.id)}
            className={`w-full border px-5 py-3.5 text-center flex flex-col items-center justify-center ${toast.presentation ? '' : 'rounded-[14px] shadow-[0_12px_30px_rgba(0,0,0,0.08)]'} ${
              toast.isExiting
                ? 'pointer-events-none animate-toastOutDown'
                : 'pointer-events-auto cursor-pointer animate-toastInUp'
            } ${variantClass}`}
          >
            <p className="text-xs sm:text-[15px] font-bold leading-relaxed">
              {toast.message}
            </p>
            {toast.subtitle && toast.type === 'success' && (
              <p className="text-[11px] sm:text-[13px] font-medium text-[#3C3836] mt-3 leading-relaxed">
                {toast.subtitle}
              </p>
            )}
          </div>
        );
      })}
    </div>
  );
};
