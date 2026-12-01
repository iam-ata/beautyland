import React, { useState } from 'react';
import { List, Plus, Minus, PhoneCall, HelpCircle } from 'lucide-react';
import { useStorefrontStore } from '@/stores/useStorefrontStore';
import { scrollToFigmaTarget } from '@/utils/storefrontMotion';
import { ProductCard } from '@/components/shop/ProductCard';
import { useRouter } from '@/context/RouterContext';
import { PageTemplateRenderer } from '@/components/cms/PageTemplateRenderer';
import { NotFoundPage } from '@/pages/NotFoundPage';
import { isEntityPublished } from '@/services/scheduler';
import { useAuthStore } from '@/stores/useAuthStore';

export const RoutinePage: React.FC = () => {
  const { products, cms, customPages } = useStorefrontStore();
  const { isAdmin } = useAuthStore();
  const { path, navigate } = useRouter();
  const [activeStepIdx, setActiveStepIdx] = useState(0);
  const [showAllProducts, setShowAllProducts] = useState(false);
  const [openFaq, setOpenFaq] = useState<number | null>(1);

  const slug = path.replace('/routine', '').replace('/', '') || 'skin';

  const customRoutinePage = customPages.find(
    (p) => p.slug === slug && p.routeMode === 'routine' && (isEntityPublished(p) || isAdmin)
  );

  if (customRoutinePage) {
    return (
      <div className="min-h-screen bg-[#FCFAF8] pt-5 sm:pt-7 text-right pb-14">
        <div className="figma-container">
          <PageTemplateRenderer page={customRoutinePage} />
        </div>
      </div>
    );
  }

  const matchedRoutine = cms.routineDetailPages?.find((r) => r.slug === slug);

  if (!matchedRoutine) {
    return (
      <NotFoundPage
        customTitle="صفحه روتین مورد نظر یافت نشد"
        customMessage="روتین انتخاب‌شده در سایت ثبت نشده است. می‌توانید روتین پوست، مو یا آرایش را بررسی کنید."
      />
    );
  }

  const currentMeta = {
    title: matchedRoutine.title || 'روتین مراقبت از پوست',
    subtitle:
      matchedRoutine.subtitle ||
      'با یک برنامه مراقبتی منظم، پوست خود را پاک‌سازی، آبرسانی و تقویت کنید و از آن در برابر عوامل آسیب‌زا محافظت کنید.',
  };

  const steps = matchedRoutine?.steps?.length
    ? matchedRoutine.steps
    : [
        {
          num: '۰۱',
          title: 'پاک‌سازی پوست',
          filterKey: 'skincare',
          desc: 'شستشوی عمیق منافذ بدون ایجاد خشکی یا کشیدگی پوست با شوینده‌های ملایم.',
        },
        {
          num: '۰۲',
          title: 'تقویت و تغذیه پوست',
          filterKey: 'haircare',
          desc: 'استفاده از تونرها و سرم‌های تخصصی حاوی نیاسینامید و هیالورونیک اسید.',
        },
        {
          num: '۰۳',
          title: 'آبرسانی و مرطوب‌کنندگی',
          filterKey: 'face-makeup',
          desc: 'قفل کردن رطوبت در لایه‌های پوست و بازگرداندن نرمی و لطافت طبیعی.',
        },
        {
          num: '۰۴',
          title: 'محافظت از پوست',
          filterKey: 'sunscreen',
          desc: 'ایجاد سد محافظتی در برابر اشعه‌های مضر UVA/UVB و آلودگی‌های محیطی.',
        },
      ];

  const activeFilterKey = steps[activeStepIdx]?.filterKey;

  const stepProducts = (() => {
    const published = products.filter((p) => isEntityPublished(p));
    const filtered = activeFilterKey
      ? published.filter((p) => p.categorySlug === activeFilterKey)
      : [];
    const shift = activeStepIdx * 4;
    const rotated = [...published.slice(shift), ...published.slice(0, shift)];
    const uniqueFill = rotated.filter((p) => !filtered.some((f) => f.id === p.id));
    const pool = [...filtered, ...uniqueFill];
    return showAllProducts ? pool.slice(0, 16) : pool.slice(0, 12);
  })();

  const usageSections = matchedRoutine?.usageSections?.length
    ? matchedRoutine.usageSections
    : [
        {
          title: 'پاک‌سازی پوست',
          text: 'ابتدا در روتین صبح و شب، پوست صورت را با میسلار واتر یا ژل شستشوی متناسب با نوع پوست خود شستشو دهید تا آلودگی‌ها، چربی اضافه و باقی‌مانده محصولات آرایشی به‌طور کامل پاک شوند.',
        },
        {
          title: 'تونر و آماده‌سازی پوست',
          text: 'پس از خشک کردن ملایم پوست، با پد یا کف دست تونر فاقد الکل را روی صورت بزنید تا pH طبیعی پوست متعادل شده و جذب سرم‌ها و مرطوب‌کننده بعدی به حداکثر برسد.',
        },
        {
          title: 'تقویت و تغذیه پوست',
          text: 'چند قطره سرم فعال متناسب با نیاز پوست (مانند ویتامین C در صبح یا نیاسینامید و هیالورونیک اسید در شب) را روی پوست نیمه‌مرطوب ماساژ دهید.',
        },
        {
          title: 'آبرسانی و مرطوب‌کنندگی',
          text: 'در این مرحله با استفاده از کرم یا ژل-کرم مرطوب‌کننده، رطوبت لایه‌های عمقی پوست را تثبیت کنید تا سد دفاعی پوست تقویت شود.',
        },
        {
          title: 'محافظت از پوست',
          text: 'در روتین روزانه و حداقل ۱۵ دقیقه پیش از خروج از منزل، ضدآفتاب با طیف گسترده و SPF مناسب را به مقدار دو بند انگشت روی صورت و گردن استفاده کنید.',
        },
      ];

  const faqs = matchedRoutine?.faqs?.length
    ? matchedRoutine.faqs
    : [
        {
          q: 'ترتیب صحیح استفاده از محصولات مراقبت از پوست چگونه است؟',
          a: 'به‌طور معمول ابتدا پوست را با شوینده مناسب تمیز کنید، سپس از تونر و سرم استفاده کنید و در ادامه مرطوب‌کننده بزنید. در روتین صبح، ضدآفتاب باید آخرین مرحله مراقبت از پوست باشد.',
        },
        {
          q: 'هر چند وقت یک‌بار باید روتین پوستی خود را انجام دهم؟',
          a: 'روتین پایه شامل شستشو، مرطوب‌کننده و ضدآفتاب به‌صورت روزانه در نوبت صبح و شب انجام می‌شود.',
        },
      ];

  const scrollToUsagePlan = () => {
    const el = document.getElementById('routine-usage-plan');
    if (el) {
      scrollToFigmaTarget(el, 64);
    }
  };

  return (
    <div className="min-h-screen bg-[#FCFAF8] pt-5 sm:pt-7 text-right">
      <div className="figma-container space-y-8 pb-14">
        {/* Unboxed Header (Matching High fidelity - routine page.png) */}
        <div className="space-y-3">
          <nav className="flex items-center gap-1.5 text-xs text-[#8E878A]">
            <button
              type="button"
              onClick={() => navigate('/')}
              className="hover:text-[#C03479]"
            >
              خانه
            </button>
            <span>‹</span>
            <span className="text-[#171517] font-bold">{currentMeta.title}</span>
          </nav>

          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-start gap-3 sm:gap-4">
              <img
                src="/dow-assets/routine-hero-icon.png"
                alt=""
                className="w-12 h-12 sm:w-14 sm:h-14 object-contain flex-shrink-0"
              />
              <div className="space-y-1">
                <h1 className="text-lg sm:text-[22px] font-black text-[#171517]">
                  {currentMeta.title}
                </h1>
                <p className="text-xs sm:text-[13px] text-[#595452] leading-relaxed">
                  {currentMeta.subtitle}
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={scrollToUsagePlan}
              className="self-start sm:self-center inline-flex items-center gap-2 text-[#C03479] hover:text-[#9E1E5D] text-xs sm:text-sm font-bold whitespace-nowrap transition-colors"
            >
              <List className="w-4 h-4" />
              <span>برنامه استفاده</span>
            </button>
          </div>
        </div>

        {/* 4 Interactive Step Cards with Visible Horizontal Dashed Connector on Desktop */}
        <div className="relative">
          <div
            aria-hidden="true"
            className="hidden lg:block absolute top-1/2 inset-x-10 border-t border-dashed border-[#DED4D8] pointer-events-none"
          />

          <div className="relative z-10 grid grid-cols-2 lg:flex lg:items-center lg:justify-between gap-3.5 sm:gap-5">
            {steps.map((step, idx) => {
              const isActive = activeStepIdx === idx;
              const numDisplay = String(idx + 1).padStart(2, '0');
              return (
                <button
                  key={step.num || idx}
                  type="button"
                  onClick={() => setActiveStepIdx(idx)}
                  className={`relative overflow-hidden lg:w-[205px] h-[146px] rounded-[16px] pt-5 pb-9 px-4 text-center border transition-all flex flex-col items-center justify-center gap-2.5 ${
                    isActive
                      ? 'bg-white border-[#C03479] shadow-[0_8px_24px_rgba(192,52,121,0.1)]'
                      : 'bg-[#F8F6F7] border-[#F0EAEF] hover:bg-white hover:border-[#C03479]/50'
                  }`}
                >
                  <img
                    src={`/dow-assets/routine-step-${(idx % 4) + 1}.png`}
                    alt=""
                    className="w-11 h-11 object-contain mx-auto"
                  />
                  <span className="text-xs sm:text-sm font-extrabold text-[#171517]">
                    {step.title}
                  </span>
                  <span
                    dir="ltr"
                    className={`absolute -bottom-2.5 left-1/2 -translate-x-1/2 text-[28px] font-black leading-none font-mono select-none ${
                      isActive ? 'text-[#C03479]' : 'text-[#9E979A]'
                    }`}
                  >
                    {numDisplay}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Step Products 4-Column Grid */}
        <div className="space-y-7 pt-1">
          <div key={activeStepIdx} className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3.5 sm:gap-5 figma-state-in">
            {stepProducts.map((product) => (
              <ProductCard key={`${activeStepIdx}-${product.id}`} product={product} />
            ))}
          </div>

          <div className="flex justify-center pt-1">
            <button
              type="button"
              onClick={() => setShowAllProducts((p) => !p)}
              className="px-7 h-10 rounded-[10px] bg-[#E24F97] hover:bg-[#C03479] text-white text-xs sm:text-sm font-bold transition-colors"
            >
              {showAllProducts ? 'نمایش کمتر −' : 'مشاهده بیشتر +'}
            </button>
          </div>
        </div>
      </div>

      {/* Full-Bleed Soft Gray Usage Plan Band with Green Accent Bars & Dashed Separators */}
      <section id="routine-usage-plan" className="bg-[#F5F4F5] py-12 sm:py-16">
        <div className="figma-container space-y-4">
          <h2 className="text-base sm:text-xl font-black text-[#171517]">
            برنامه استفاده از محصولات {currentMeta.title}
          </h2>

          <div className="divide-y divide-dashed divide-[#DED7DB]">
            {usageSections.map((sec) => (
              <div key={sec.title} className="py-5 space-y-2.5">
                <h3 className="text-sm font-extrabold text-[#171517] flex items-center gap-2">
                  <span className="w-[3px] h-4 bg-[#0C915B] rounded-full inline-block" />
                  <span>{sec.title}</span>
                </h3>
                <p className="text-xs sm:text-[13px] text-[#595452] leading-[2.05]">
                  {sec.text}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Bottom Split FAQ Section with Green Chat-Help Icon & Contact Link */}
      <section className="bg-white py-14 sm:py-16">
        <div className="figma-container grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          <div className="lg:col-span-4 space-y-3">
            <HelpCircle className="w-7 h-7 text-[#0C915B] stroke-[1.7]" />
            <h2 className="text-base sm:text-xl font-black text-[#171517]">
              پرسش‌های متداول
            </h2>
            <p className="text-xs text-[#7A7477] leading-[1.95] max-w-xs">
              اگر سوال شما بین پرسش‌ها نیست، می‌توانید با تیم پشتیبانی تماس بگیرید.
            </p>
            <button
              type="button"
              onClick={() => navigate('/contact')}
              className="inline-flex items-center gap-1.5 text-xs font-extrabold text-[#0C915B] hover:underline pt-1"
            >
              <PhoneCall className="w-4 h-4" />
              <span>تماس با ما</span>
            </button>
          </div>

          <div className="lg:col-span-8 space-y-3">
            {faqs.map((faq, idx) => {
              const isOpen = openFaq === idx;
              return (
                <div
                  key={`${idx}-${faq.q}`}
                  className={`rounded-[12px] border transition-colors ${
                    isOpen
                      ? 'bg-[#E7F8F0] border-[#189865]'
                      : 'bg-white border-[#EFEAEF]'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => setOpenFaq(isOpen ? null : idx)}
                    aria-expanded={isOpen}
                    className="w-full px-5 py-4 flex items-center justify-between gap-3 text-right text-xs sm:text-sm font-bold text-[#171517]"
                  >
                    <span>{faq.q}</span>
                    {isOpen ? (
                      <Minus className="w-4 h-4 text-[#171517] flex-shrink-0" />
                    ) : (
                      <Plus className="w-4 h-4 text-[#171517] flex-shrink-0" />
                    )}
                  </button>
                  <div aria-hidden={!isOpen} className={`grid transition-[grid-template-rows,opacity] duration-300 ease-[var(--figma-ease-out)] ${isOpen ? 'grid-rows-[1fr] opacity-100' : 'grid-rows-[0fr] opacity-0'}`}>
                    <div className="min-h-0 overflow-hidden">
                      <p className="px-5 pb-4 text-xs leading-[1.95] text-[#3C3836]">{faq.a}</p>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>
    </div>
  );
};
