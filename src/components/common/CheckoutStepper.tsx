import React from 'react';
import { ShoppingCart, MapPin, Wallet } from 'lucide-react';

interface CheckoutStepperProps {
  activeStep: 1 | 2 | 3;
  onStepClick?: (step: 1 | 2) => void;
}

export const CheckoutStepper: React.FC<CheckoutStepperProps> = ({
  activeStep,
  onStepClick,
}) => {
  const step1Done = activeStep >= 1;
  const step2Active = activeStep >= 2;
  const step3Active = activeStep >= 3;

  return (
    <nav
      aria-label="مراحل تکمیل خرید"
      className="max-w-[660px] mx-auto flex items-center justify-between gap-3 sm:gap-5 px-2 pt-2 pb-1"
    >
      {/* Step 1: Cart */}
      <button
        type="button"
        onClick={() => onStepClick?.(1)}
        className="flex flex-col items-center gap-2 flex-shrink-0 group"
      >
        <span
          className={`w-12 h-12 rounded-full flex items-center justify-center transition-colors ${
            step1Done
              ? 'bg-[#E7F8F0] text-[#08794C]'
              : 'bg-[#E6E4E5] text-[#595452]'
          }`}
        >
          <ShoppingCart className="w-5 h-5 stroke-[1.75]" />
        </span>
        <span
          className={`text-xs font-bold whitespace-nowrap ${
            step1Done ? 'text-[#08794C]' : 'text-[#595452]'
          }`}
        >
          سبد خرید
        </span>
      </button>

      {/* Connector 1 -> 2 */}
      <div
        className={`flex-1 h-[2px] -mt-6 rounded-full ${
          step1Done ? 'bg-[#08794C]' : 'bg-[#DFDADD]'
        }`}
      />

      {/* Step 2: Shipping Info */}
      <div className="flex flex-col items-center gap-2 flex-shrink-0">
        <span
          className={`w-12 h-12 rounded-full flex items-center justify-center transition-colors ${
            step2Active
              ? 'bg-[#E7F8F0] text-[#08794C]'
              : 'bg-[#E6E4E5] text-[#595452]'
          }`}
        >
          <MapPin className="w-5 h-5 stroke-[1.75]" />
        </span>
        <span
          className={`text-xs whitespace-nowrap ${
            step2Active ? 'font-bold text-[#08794C]' : 'font-medium text-[#595452]'
          }`}
        >
          اطلاعات ارسال
        </span>
      </div>

      {/* Connector 2 -> 3 */}
      <div
        className={`flex-1 h-[2px] -mt-6 rounded-full ${
          step2Active ? 'bg-[#08794C]' : 'bg-[#DFDADD]'
        }`}
      />

      {/* Step 3: Payment */}
      <div className="flex flex-col items-center gap-2 flex-shrink-0">
        <span
          className={`w-12 h-12 rounded-full flex items-center justify-center transition-colors ${
            step3Active
              ? 'bg-[#E7F8F0] text-[#08794C]'
              : 'bg-[#E6E4E5] text-[#595452]'
          }`}
        >
          <Wallet className="w-5 h-5 stroke-[1.75]" />
        </span>
        <span
          className={`text-xs whitespace-nowrap ${
            step3Active ? 'font-bold text-[#08794C]' : 'font-medium text-[#595452]'
          }`}
        >
          پرداخت
        </span>
      </div>
    </nav>
  );
};
