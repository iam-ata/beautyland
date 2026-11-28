import React, { useState } from 'react';
import { ChevronDown, ShieldCheck, Sparkles, CheckCircle2 } from 'lucide-react';

interface InciAccordionProps {
  inciTags?: string[];
  inciText?: string;
  safetyScore?: number;
}

export const InciAccordion: React.FC<InciAccordionProps> = ({
  inciTags,
  inciText,
  safetyScore = 9.8,
}) => {
  const [isOpen, setIsOpen] = useState(false);

  return (
    /* Comment 26: INCI Ingredients Accordion with safety score */
    <div className="rounded-2xl border border-slate-200/80 bg-white overflow-hidden text-right">
      {/* Active Ingredients Tag Chips */}
      <div className="p-4 border-b border-slate-100 space-y-2.5">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-emerald-80" />
            <h4 className="text-xs font-bold text-slate-900">
              ترکیبات کلیدی و مؤثر (Active Actives):
            </h4>
          </div>

          <div className="flex items-center gap-1 px-2.5 py-1 rounded-full bg-emerald-10 text-emerald-80 text-[11px] font-bold border border-emerald-20">
            <ShieldCheck className="w-3.5 h-3.5" />
            <span>شاخص سلامت فرمولاسیون: {safetyScore} از ۱۰</span>
          </div>
        </div>

        {inciTags && (
          <div className="flex flex-wrap gap-1.5 pt-1">
            {inciTags.map((tag) => (
              <span
                key={tag}
                className="px-2.5 py-1 rounded-xl text-xs font-semibold bg-emerald-10/70 text-emerald-100 border border-emerald-20 flex items-center gap-1"
              >
                <CheckCircle2 className="w-3 h-3 text-emerald-80" />
                <span>{tag}</span>
              </span>
            ))}
          </div>
        )}
      </div>

      {/* Accordion Trigger for Full INCI List */}
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="w-full p-4 flex items-center justify-between text-xs font-bold text-slate-700 hover:bg-slate-50 transition-colors"
      >
        <span>مشاهده جدول استاندارد ترکیبات شیمیایی (INCI List)</span>
        <ChevronDown
          className={`w-4 h-4 text-slate-400 transition-transform duration-200 ${
            isOpen ? 'rotate-180 text-berry-60' : ''
          }`}
        />
      </button>

      {/* Collapsible Content */}
      {isOpen && (
        <div className="p-4 bg-slate-50/70 border-t border-slate-100 text-xs text-slate-600 space-y-2 animate-fadeIn font-mono leading-relaxed" dir="ltr">
          <p className="text-[11px] font-sans text-slate-400 text-right mb-1">
            فهرست بین‌المللی نام‌گذاری اجزای آرایشی و بهداشتی مطابق با تاییدیه اتحادیه اروپا (CosIng):
          </p>
          <div className="p-3 bg-white rounded-xl border border-slate-200 text-slate-700 text-justify">
            {inciText ||
              'Aqua/Water, Glycerin, Dimethicone, Niacinamide, Sodium Hyaluronate, Tocopherol, Salicylic Acid, Phenoxyethanol.'}
          </div>
        </div>
      )}
    </div>
  );
};
