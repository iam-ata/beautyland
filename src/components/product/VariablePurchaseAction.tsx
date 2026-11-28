import React, { useEffect, useState } from 'react';
import { Plus, Minus } from 'lucide-react';
import { Product, Shade, VolumeOption } from '@/types';
import { useCartStore } from '@/stores/useCartStore';
import { useStorefrontStore } from '@/stores/useStorefrontStore';
import { toFa } from '@/utils/formatters';
import { getEffectiveStockCount } from '@/utils/storefrontHelpers';

interface VariablePurchaseActionProps {
  product: Product;
  selectedShade?: Shade;
  selectedVolume?: VolumeOption;
  onRequestSelectOption: () => void;
}

export const VariablePurchaseAction: React.FC<VariablePurchaseActionProps> = ({
  product,
  selectedShade,
  selectedVolume,
  onRequestSelectOption,
}) => {
  const [quantity, setQuantity] = useState(1);
  const { addItem } = useCartStore();
  const { cms } = useStorefrontStore();

  // Variable without required selections -> Dark #2B0314 CTA + disabled qty
  // Simple OR selected variable -> Berry #9E1E5D CTA + active qty
  const isLocked =
    cms.rules.lockVariablePurchaseUntilSelected &&
    Boolean(product.isVariable) &&
    ((Boolean(product.shades?.length) && !selectedShade) ||
      (Boolean(product.volumes?.length) && !selectedVolume));

  const effectiveStock = getEffectiveStockCount(product, selectedShade, selectedVolume);
  const isOutOfStock =
    !product.inStock ||
    product.stockCount <= 0 ||
    (!isLocked && effectiveStock <= 0);

  useEffect(() => {
    if (effectiveStock > 0 && quantity > effectiveStock) {
      setQuantity(effectiveStock);
    } else if (quantity < 1) {
      setQuantity(1);
    }
  }, [effectiveStock, quantity]);

  const handleActionClick = () => {
    if (isLocked) {
      onRequestSelectOption();
      return;
    }
    if (isOutOfStock) return;
    addItem(product, quantity, selectedShade, selectedVolume);
  };

  return (
    <div className="flex flex-col lg:flex-row items-stretch gap-3 pt-1">
      {/* Quantity Stepper (Full width stacked on Mobile/Tablet; 130px compact on Desktop) */}
      <div
        className={`h-11 w-full lg:w-[130px] flex-shrink-0 rounded-[10px] border bg-white flex items-center justify-between px-3 transition-opacity ${
          isLocked || isOutOfStock
            ? 'border-[#EAE2E6] opacity-55 cursor-not-allowed'
            : 'border-[#E5DDE1]'
        }`}
      >
        <button
          type="button"
          disabled={isLocked || isOutOfStock || quantity >= effectiveStock}
          onClick={() => setQuantity((q) => Math.min(Math.max(1, effectiveStock), q + 1))}
          className="w-7 h-7 flex items-center justify-center text-[#171517] hover:text-[#C03479] disabled:opacity-40 disabled:cursor-not-allowed"
          aria-label="افزایش تعداد"
        >
          <Plus className="w-3.5 h-3.5" />
        </button>
        <span className="text-sm font-bold text-[#171517] text-center min-w-[20px]">
          {toFa(quantity)}
        </span>
        <button
          type="button"
          disabled={isLocked || isOutOfStock || quantity <= 1}
          onClick={() => setQuantity((q) => Math.max(1, q - 1))}
          className="w-7 h-7 flex items-center justify-center text-[#171517] hover:text-[#C03479] disabled:opacity-40 disabled:cursor-not-allowed"
          aria-label="کاهش تعداد"
        >
          <Minus className="w-3.5 h-3.5" />
        </button>
      </div>

      {/* Main CTA Button */}
      <button
        type="button"
        disabled={isOutOfStock}
        onClick={handleActionClick}
        className={`h-11 min-h-[44px] w-full lg:w-auto lg:flex-1 rounded-[10px] text-white text-xs sm:text-sm font-bold transition-colors flex items-center justify-center disabled:opacity-60 disabled:cursor-not-allowed ${
          isOutOfStock
            ? 'bg-[#7A7477]'
            : isLocked
            ? 'bg-[#2B0314] hover:bg-[#3B081F]'
            : 'bg-[#9E1E5D] hover:bg-[#83194F]'
        }`}
      >
        {isOutOfStock
          ? 'ناموجود در انبار'
          : isLocked
          ? cms.pdpUi.variableLockedCta
          : cms.pdpUi.addToCartCta}
      </button>
    </div>
  );
};
