import React, { useEffect } from 'react';
import { X, Sparkles, Check, ArrowLeft, ArrowRight, ShoppingBag, ShieldCheck, RefreshCw } from 'lucide-react';
import { useQuizStore } from '@/stores/useQuizStore';
import { useCartStore } from '@/stores/useCartStore';
import { useStorefrontStore } from '@/stores/useStorefrontStore';
import { isEntityPublished } from '@/services/scheduler';
import { useAnimatedPresence } from '@/hooks/useAnimatedPresence';
import { formatSignedToman, formatToman } from '@/utils/formatters';

export const RoutineQuizModal: React.FC = () => {
  const { isOpen, step, answers, closeQuiz, setStep, setAnswer, resetQuiz } = useQuizStore();
  const { addItem } = useCartStore();
  const { products, cms } = useStorefrontStore();
  const { shouldRender, isExiting } = useAnimatedPresence(isOpen, 210);

  useEffect(() => {
    if (!shouldRender) return;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = '';
    };
  }, [shouldRender]);

  if (!shouldRender) return null;

  const qc = cms.quizConfig;
  const skinDefaults = [
    { id: 'oily', title: 'چرب و مستعد آکنه', desc: 'براق شدن سریع صورت و منافذ باز' },
    { id: 'dry', title: 'خشک و دهیدراته', desc: 'احساس کشیدگی و پوسته‌پوسته شدن' },
    { id: 'combination', title: 'مختلط (T-Zone چرب)', desc: 'پیشانی و بینی چرب ولی گونه‌های خشک' },
    { id: 'sensitive', title: 'حساس با التهاب و قرمزی', desc: 'واکنش سریع به تغییرات آب‌وهوا و ترکیبات' },
  ];
  const skinTypeOptions = (qc.options?.skinTypes?.length
    ? qc.options.skinTypes
    : skinDefaults.map((d) => d.title)
  ).map((title, idx) => ({
    id: skinDefaults[idx]?.id || `skin-${idx}`,
    title,
    desc: skinDefaults[idx]?.desc || '',
  }));

  const concernDefaults = [
    { id: 'hydration', title: 'آبرسانی عمقی و رفع خشکی', desc: 'احیای سد دفاعی و شفافیت پوست' },
    { id: 'pores_oil', title: 'کنترل ترشح چربی و محو منافذ', desc: 'جلوگیری از جوش‌های سرسیاه و التهابی' },
    { id: 'blemishes', title: 'رفع لک و تیرگی جای جوش', desc: 'یکدست کردن تنالیته و روشن‌کنندگی' },
    { id: 'antiaging', title: 'ضد چروک، قوام‌بخشی و لیفت', desc: 'کلاژن‌سازی و حفظ انعطاف پوست' },
  ];
  const concernOptions = (qc.options?.concerns?.length
    ? qc.options.concerns
    : concernDefaults.map((d) => d.title)
  ).map((title, idx) => ({
    id: concernDefaults[idx]?.id || `concern-${idx}`,
    title,
    desc: concernDefaults[idx]?.desc || '',
  }));

  const finishDefaults = [
    { id: 'matte_full', title: 'مات مخملی با پوشش ۲۴ ساعته', desc: 'کاور کامل بدون برق افتادن در طول روز' },
    { id: 'natural_glow', title: 'کاور طبیعی و شاداب روزمره', desc: 'بافت سبک و بدون حس سنگینی' },
    { id: 'sun_shield', title: 'فقط محافظت آفتاب و مرطوب‌کننده', desc: 'روتین مینیمال و پاک بدون لایه‌های ضخیم' },
  ];
  const finishOptions = (qc.options?.finishes?.length
    ? qc.options.finishes
    : finishDefaults.map((d) => d.title)
  ).map((title, idx) => ({
    id: finishDefaults[idx]?.id || `finish-${idx}`,
    title,
    desc: finishDefaults[idx]?.desc || '',
  }));

  // Curated 3-product bundle configured by Admin in Storefront CMS / Quiz Builder
  const publishedProducts = products.filter((p) => isEntityPublished(p));
  const recommendedBundle = cms.quizConfig.recommendedProductIds
    .map((id) => publishedProducts.find((p) => p.id === id))
    .filter((p): p is NonNullable<typeof p> => Boolean(p));

  const safeBundle =
    recommendedBundle.length > 0 ? recommendedBundle : publishedProducts.slice(0, 3);

  const discountRatio = (100 - (cms.quizConfig.bundleDiscountPct || 10)) / 100;
  const bundleOriginalTotal = safeBundle.reduce((acc, p) => acc + p.originalPrice, 0);
  const bundleSaleTotal = safeBundle.reduce((acc, p) => acc + p.salePrice, 0);
  const bundleDiscountedTotal = Math.round(bundleSaleTotal * discountRatio);
  const totalSavings = bundleOriginalTotal - bundleDiscountedTotal;

  const handleAddBundleToCart = () => {
    safeBundle.forEach((p) => {
      const selectedShade = p.shades ? p.shades[1] || p.shades[0] : undefined;
      addItem(p, 1, selectedShade);
    });
    closeQuiz();
  };

  return (
    <div className={`fixed inset-0 z-50 flex items-center justify-center p-4 ${isExiting ? 'pointer-events-none' : ''}`}>
      {/* Backdrop */}
      <div
        className={`fixed inset-0 bg-black/70 backdrop-blur-md ${
          isExiting ? 'animate-fadeOut' : 'animate-fadeIn'
        }`}
        onClick={closeQuiz}
      />

      {/* Modal Dialog */}
      <div
        className={`relative z-10 w-full max-w-2xl bg-white rounded-3xl shadow-2xl border border-border-card overflow-hidden ${
          isExiting ? 'animate-modalOut' : 'animate-modalIn'
        }`}
      >
        {/* Header */}
        <div className="p-5 border-b border-slate-100 flex items-center justify-between bg-slate-50">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-berry-10 text-berry-60 flex items-center justify-center shadow-xs">
              <Sparkles className="w-4 h-4" />
            </div>
            <div>
              <h3 className="font-bold text-sm text-slate-900">
                {qc.modalTitle || qc.title || 'کوئیز آنالیز هوشمند پوست و زیبایی'}
              </h3>
              <p className="text-xs text-slate-400">
                مرحله {step} از ۳ (تحلیل فرمولاسیون و آندرتون)
              </p>
            </div>
          </div>

          <button
            onClick={closeQuiz}
            className="p-2 rounded-xl text-slate-400 hover:text-slate-700 hover:bg-slate-200/60 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Progress Bar */}
        <div className="w-full h-1 bg-slate-100">
          <div
            className="h-full bg-berry-60 transition-all duration-300"
            style={{ width: `${(step / 3) * 100}%` }}
          />
        </div>

        {/* Content Steps */}
        <div className="p-6 md:p-8">
          {step === 1 && (
            <div className="space-y-5 animate-fadeIn">
              <div className="text-right">
                <span className="text-xs font-bold text-berry-60">گام اول</span>
                <h4 className="text-lg font-black text-slate-900 mt-1">
                  {qc.step1Title || 'نوع پوست صورت شما کدام گزینه است؟'}
                </h4>
                <p className="text-xs text-slate-500 mt-1">
                  {qc.step1Subtitle || 'پوست خود را پس از ۳۰ دقیقه از شستشوی بدون کرم ارزیابی کنید.'}
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {skinTypeOptions.map((opt) => {
                  const isSelected = answers.skinType === opt.id;
                  return (
                    <button
                      key={opt.id}
                      onClick={() => setAnswer('skinType', opt.id)}
                      className={`p-4 rounded-2xl border text-right transition-all flex flex-col justify-between ${
                        isSelected
                          ? 'border-berry-60 bg-berry-10/50 shadow-luxury'
                          : 'border-slate-200 hover:border-berry-20 hover:bg-slate-50'
                      }`}
                    >
                      <div className="flex items-center justify-between mb-2">
                        <span className="text-sm font-bold text-slate-900">
                          {opt.title}
                        </span>
                        <div
                          className={`w-5 h-5 rounded-full flex items-center justify-center border ${
                            isSelected
                              ? 'border-berry-60 bg-berry-60 text-white'
                              : 'border-slate-300'
                          }`}
                        >
                          {isSelected && <Check className="w-3.5 h-3.5" />}
                        </div>
                      </div>
                      <span className="text-xs text-slate-500">{opt.desc}</span>
                    </button>
                  );
                })}
              </div>

              <div className="flex justify-end pt-4">
                <button
                  disabled={!answers.skinType}
                  onClick={() => setStep(2)}
                  className="py-3 px-6 rounded-xl bg-berry-60 disabled:bg-slate-200 disabled:text-slate-400 text-white font-bold text-xs shadow-luxury transition-all flex items-center gap-2"
                >
                  <span>مرحله بعد</span>
                  <ArrowLeft className="w-4 h-4" />
                </button>
              </div>
            </div>
          )}

          {step === 2 && (
            <div className="space-y-5 animate-fadeIn">
              <div className="text-right">
                <span className="text-xs font-bold text-berry-60">گام دوم</span>
                <h4 className="text-lg font-black text-slate-900 mt-1">
                  {qc.step2Title || 'اصلی‌ترین هدف یا دغدغه پوستی شما در حال حاضر چیست؟'}
                </h4>
                <p className="text-xs text-slate-500 mt-1">
                  {qc.step2Subtitle || 'انتخاب ترکیب مؤثره اصلی (نیاسینامید، هیالورونیک، سرامیدها).'}
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {concernOptions.map((opt) => {
                  const isSelected = answers.primaryConcern === opt.id;
                  return (
                    <button
                      key={opt.id}
                      onClick={() => setAnswer('primaryConcern', opt.id)}
                      className={`p-4 rounded-2xl border text-right transition-all flex flex-col justify-between ${
                        isSelected
                          ? 'border-berry-60 bg-berry-10/50 shadow-luxury'
                          : 'border-slate-200 hover:border-berry-20 hover:bg-slate-50'
                      }`}
                    >
                      <div className="flex items-center justify-between mb-2">
                        <span className="text-sm font-bold text-slate-900">
                          {opt.title}
                        </span>
                        <div
                          className={`w-5 h-5 rounded-full flex items-center justify-center border ${
                            isSelected
                              ? 'border-berry-60 bg-berry-60 text-white'
                              : 'border-slate-300'
                          }`}
                        >
                          {isSelected && <Check className="w-3.5 h-3.5" />}
                        </div>
                      </div>
                      <span className="text-xs text-slate-500">{opt.desc}</span>
                    </button>
                  );
                })}
              </div>

              <div className="flex items-center justify-between pt-4">
                <button
                  onClick={() => setStep(1)}
                  className="py-2.5 px-4 rounded-xl border border-slate-300 text-slate-700 font-bold text-xs hover:bg-slate-50 transition-colors flex items-center gap-1.5"
                >
                  <ArrowRight className="w-4 h-4" />
                  <span>مرحله قبل</span>
                </button>
                <button
                  disabled={!answers.primaryConcern}
                  onClick={() => setStep(3)}
                  className="py-3 px-6 rounded-xl bg-berry-60 disabled:bg-slate-200 disabled:text-slate-400 text-white font-bold text-xs shadow-luxury transition-all flex items-center gap-2"
                >
                  <span>مرحله بعد</span>
                  <ArrowLeft className="w-4 h-4" />
                </button>
              </div>
            </div>
          )}

          {step === 3 && (
            <div className="space-y-5 animate-fadeIn">
              <div className="text-right">
                <span className="text-xs font-bold text-berry-60">گام نهایی</span>
                <h4 className="text-lg font-black text-slate-900 mt-1">
                  {qc.step3Title || 'چه فینیش و کاوری را در آرایش روزمره بیشتر ترجیح می‌دهید؟'}
                </h4>
                <p className="text-xs text-slate-500 mt-1">
                  {qc.step3Subtitle || 'تعیین بافت کرم‌پودر و محافظت آفتاب متناسب با سبک زندگی شما.'}
                </p>
              </div>

              <div className="grid grid-cols-1 gap-3">
                {finishOptions.map((opt) => {
                  const isSelected = answers.finishPreference === opt.id;
                  return (
                    <button
                      key={opt.id}
                      onClick={() => setAnswer('finishPreference', opt.id)}
                      className={`p-4 rounded-2xl border text-right transition-all flex items-center justify-between ${
                        isSelected
                          ? 'border-berry-60 bg-berry-10/50 shadow-luxury'
                          : 'border-slate-200 hover:border-berry-20 hover:bg-slate-50'
                      }`}
                    >
                      <div>
                        <div className="text-sm font-bold text-slate-900">
                          {opt.title}
                        </div>
                        <div className="text-xs text-slate-500 mt-0.5">
                          {opt.desc}
                        </div>
                      </div>
                      <div
                        className={`w-5 h-5 rounded-full flex items-center justify-center border flex-shrink-0 ${
                          isSelected
                            ? 'border-berry-60 bg-berry-60 text-white'
                            : 'border-slate-300'
                        }`}
                      >
                        {isSelected && <Check className="w-3.5 h-3.5" />}
                      </div>
                    </button>
                  );
                })}
              </div>

              <div className="flex items-center justify-between pt-4">
                <button
                  onClick={() => setStep(2)}
                  className="py-2.5 px-4 rounded-xl border border-slate-300 text-slate-700 font-bold text-xs hover:bg-slate-50 transition-colors flex items-center gap-1.5"
                >
                  <ArrowRight className="w-4 h-4" />
                  <span>مرحله قبل</span>
                </button>
                <button
                  disabled={!answers.finishPreference}
                  onClick={() => setStep(4)}
                  className="py-3 px-7 rounded-xl bg-emerald-80 hover:bg-emerald-100 disabled:bg-slate-200 disabled:text-slate-400 text-white font-black text-xs shadow-md transition-all flex items-center gap-2"
                >
                  <Sparkles className="w-4 h-4" />
                  <span>مشاهده نتیجه آنالیز و پکیج پیشنهادی</span>
                </button>
              </div>
            </div>
          )}

          {step === 4 && (
            /* Result step */
            <div className="space-y-6 animate-fadeIn text-right">
              <div className="p-4 rounded-2xl bg-emerald-10 border border-emerald-20 flex items-center justify-between">
                <div>
                  <div className="flex items-center gap-1.5 text-xs font-bold text-emerald-80">
                    <ShieldCheck className="w-4 h-4" />
                    <span>آنالیز هوشمند روتین شما تکمیل شد</span>
                  </div>
                  <h4 className="text-base font-black text-slate-900 mt-1">
                    پکیج تخصصی هماهنگ با نیازهای بیولوژیک پوست شما
                  </h4>
                </div>
                <button
                  onClick={resetQuiz}
                  className="p-2 rounded-xl text-slate-500 hover:text-slate-800 hover:bg-white transition-colors"
                  title="تکرار آزمون"
                >
                  <RefreshCw className="w-4 h-4" />
                </button>
              </div>

              {/* 3 Curated Products */}
              <div className="space-y-2.5">
                {recommendedBundle.map((product, idx) => (
                  <div
                    key={product.id}
                    className="flex items-center justify-between p-3 rounded-2xl bg-slate-50 border border-slate-200"
                  >
                    <div className="flex items-center gap-3">
                      <span className="w-6 h-6 rounded-full bg-berry-60 text-white text-xs font-bold flex items-center justify-center flex-shrink-0">
                        {idx + 1}
                      </span>
                      <img
                        src={product.thumbnail}
                        alt={product.title}
                        className="w-12 h-12 rounded-xl object-cover bg-white border border-slate-200 flex-shrink-0"
                      />
                      <div>
                        <span className="text-[10px] font-bold text-berry-60">
                          {product.brand}
                        </span>
                        <h5 className="text-xs font-bold text-slate-800 line-clamp-1">
                          {product.title}
                        </h5>
                      </div>
                    </div>

                    <div className="text-left font-bold text-xs text-slate-900 flex-shrink-0 mr-2">
                      {formatToman(product.salePrice)}
                    </div>
                  </div>
                ))}
              </div>

              {/* Price & Coupon Discount breakdown */}
              <div className="p-4 rounded-2xl bg-slate-900 text-white space-y-2">
                <div className="flex items-center justify-between text-xs text-slate-300">
                  <span>جمع عادی محصولات:</span>
                  <span className="line-through">{formatToman(bundleOriginalTotal)}</span>
                </div>
                <div className="flex items-center justify-between text-xs text-berry-20 font-bold">
                  <span>تخفیف اختصاصی پکیج کامل:</span>
                  <span>{formatSignedToman(-totalSavings)}</span>
                </div>
                <div className="flex items-center justify-between pt-2 border-t border-white/10 text-sm font-bold">
                  <span>قیمت نهایی پکیج ۳ عددی:</span>
                  <span className="text-base text-berry-20">
                    {formatToman(bundleDiscountedTotal)}
                  </span>
                </div>
              </div>

              {/* Add Bundle Action */}
              <div className="pt-2">
                <button
                  onClick={handleAddBundleToCart}
                  className="w-full py-4 rounded-2xl bg-berry-60 hover:bg-berry-70 text-white font-black text-sm shadow-luxury flex items-center justify-center gap-2 hover:scale-[1.02] transition-all"
                >
                  <ShoppingBag className="w-5 h-5" />
                  <span>افزودن هر ۳ محصول به سبد خرید با تخفیف هدیه</span>
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
