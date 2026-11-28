import React, { useEffect, useState } from 'react';
import { ArrowLeft, Clock, HelpCircle, List, Minus, PhoneCall, Plus, ShieldCheck } from 'lucide-react';
import { CustomPage, FaqItem, PageBlock } from '@/types';
import { useStorefrontStore } from '@/stores/useStorefrontStore';
import { useRouter } from '@/context/RouterContext';
import { ProductCard } from '@/components/shop/ProductCard';
import { RichContentRenderer } from '@/components/common/RichContentRenderer';
import { DynamicFormRenderer } from '@/components/common/DynamicFormRenderer';
import { SmartLink } from '@/components/common/SmartLink';
import { isEntityPublished } from '@/services/scheduler';
import { formatToman, toFa } from '@/utils/formatters';

const LiveCountdownBar: React.FC<{ targetIso?: string }> = ({ targetIso }) => {
  const [nowMs, setNowMs] = useState(Date.now());
  useEffect(() => {
    const id = setInterval(() => setNowMs(Date.now()), 1000);
    return () => clearInterval(id);
  }, []);

  const targetMs = targetIso ? new Date(targetIso).getTime() : Date.now() + 3600 * 1000;
  const diff = Math.max(0, Number.isFinite(targetMs) ? targetMs - nowMs : 0);
  const days = Math.floor(diff / 86400000);
  const hours = Math.floor((diff % 86400000) / 3600000);
  const mins = Math.floor((diff % 3600000) / 60000);
  const secs = Math.floor((diff % 60000) / 1000);

  return (
    <div className="inline-flex items-center gap-2 text-xs font-black">
      <Clock className="w-4 h-4 text-[#9E1E5D]" aria-hidden="true" />
      <span dir="ltr">
        {toFa(days)}d : {toFa(hours)}h : {toFa(mins)}m : {toFa(secs)}s
      </span>
    </div>
  );
};

export const PageBlocksRenderer: React.FC<{
  page: CustomPage;
  blocks: PageBlock[];
}> = ({ page, blocks }) => {
  const { navigate } = useRouter();
  const { products, reviews } = useStorefrontStore();
  const [openFaqIds, setOpenFaqIds] = useState<Record<string, boolean>>({});
  const publishedProducts = products.filter((p) => isEntityPublished(p));

  return (
    <div className="space-y-6">
      {blocks.map((block) => {
        if (block.type === 'hero') {
          const isBrand = block.tone !== 'emerald' && block.tone !== 'neutral';
          const isEmerald = block.tone === 'emerald';
          return (
            <section
              key={block.id}
              className={`rounded-[18px] p-6 sm:p-9 border space-y-4 ${
                isBrand
                  ? 'bg-[#9E1E5D] text-white border-[#83194F]'
                  : isEmerald
                  ? 'bg-[#EEFDF5] text-[#035A30] border-[#B6E9CE]'
                  : 'bg-white text-[#171517] border-[#EAE2E6]'
              }`}
            >
              {block.title && (
                <h2 className="text-lg sm:text-2xl font-black leading-snug">
                  {block.title}
                </h2>
              )}
              {block.subtitle && (
                <p
                  className={`text-xs sm:text-sm leading-relaxed max-w-2xl ${
                    isBrand ? 'text-[#FFF0F7]/90' : 'text-[#595452]'
                  }`}
                >
                  {block.subtitle}
                </p>
              )}
              {block.ctaText && (
                <div>
                  <SmartLink
                    to={block.ctaLink || '/shop'}
                    openInNewTab={block.ctaNewTab}
                    className={`min-h-[42px] px-5 rounded-[8px] text-xs font-bold inline-flex items-center gap-2 transition-colors ${
                      isBrand
                        ? 'bg-white text-[#9E1E5D] hover:bg-[#FFF0F7]'
                        : 'bg-[#9E1E5D] text-white hover:bg-[#83194F]'
                    }`}
                  >
                    <span>{block.ctaText}</span>
                    <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
                  </SmartLink>
                </div>
              )}
            </section>
          );
        }

        if (block.type === 'callout') {
          const toneClass =
            block.tone === 'emerald'
              ? 'bg-[#EEFDF5] border-[#B6E9CE] text-[#035A30]'
              : block.tone === 'brand'
              ? 'bg-[#FFF0F7] border-[#F7B9D8] text-[#9E1E5D]'
              : 'bg-white border-[#EAE2E6] text-[#171517]';
          return (
            <section
              key={block.id}
              className={`rounded-[14px] border p-5 space-y-2 ${toneClass}`}
            >
              {block.title && (
                <h2 className="text-sm sm:text-base font-extrabold">{block.title}</h2>
              )}
              {block.body && (
                <p className="text-xs sm:text-[13px] leading-[1.95] text-[#171517]">
                  {block.body}
                </p>
              )}
            </section>
          );
        }

        if (block.type === 'richtext') {
          return (
            <section
              key={block.id}
              className="bg-white rounded-[16px] border border-[#EAE2E6] p-5 sm:p-7 space-y-3"
            >
              {block.title && (
                <h2 className="text-base sm:text-lg font-extrabold text-[#171517]">
                  {block.title}
                </h2>
              )}
              {block.body && (
                <RichContentRenderer
                  content={block.body}
                  className="text-xs sm:text-sm text-[#595452] leading-[2.1]"
                />
              )}
            </section>
          );
        }

        if (block.type === 'split') {
          return (
            <section
              key={block.id}
              className="bg-white rounded-[16px] border border-[#EAE2E6] p-5 sm:p-7 grid grid-cols-1 md:grid-cols-12 gap-6 items-center"
            >
              <div className="md:col-span-7 space-y-3">
                {block.title && (
                  <h2 className="text-base sm:text-lg font-extrabold text-[#171517]">
                    {block.title}
                  </h2>
                )}
                {block.body && (
                  <p className="text-xs sm:text-sm text-[#595452] leading-[2] whitespace-pre-line">
                    {block.body}
                  </p>
                )}
                {block.ctaText && (
                  <SmartLink
                    to={block.ctaLink || '/shop'}
                    openInNewTab={block.ctaNewTab}
                    className="min-h-[40px] px-4 rounded-[8px] bg-[#9E1E5D] hover:bg-[#83194F] text-white text-xs font-bold inline-flex items-center gap-1.5"
                  >
                    <span>{block.ctaText}</span>
                    <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
                  </SmartLink>
                )}
              </div>
              {block.imageUrl && (
                <div className="md:col-span-5 rounded-[12px] overflow-hidden border border-[#EFEAEF] bg-[#FCFAF8] aspect-[4/3]">
                  <img
                    src={block.imageUrl}
                    alt={block.title || page.title}
                    className="w-full h-full object-cover"
                  />
                </div>
              )}
            </section>
          );
        }

        if (block.type === 'faq') {
          return (
            <section key={block.id} className="space-y-3">
              {block.title && (
                <h2 className="text-base sm:text-lg font-extrabold text-[#171517]">
                  {block.title}
                </h2>
              )}
              <div className="space-y-2.5">
                {(block.faqs || []).map((faq: FaqItem) => {
                  const isOpen = Boolean(openFaqIds[faq.id]);
                  return (
                    <div
                      key={faq.id}
                      className={`rounded-xl border transition-colors ${
                        isOpen
                          ? 'bg-[#EEFDF5] border-[#08794C]'
                          : 'bg-white border-[#E5DDE1]'
                      }`}
                    >
                      <button
                        type="button"
                        aria-expanded={isOpen}
                        onClick={() =>
                          setOpenFaqIds((prev) => ({
                            ...prev,
                            [faq.id]: !isOpen,
                          }))
                        }
                        className="w-full px-4 py-3.5 flex items-center justify-between gap-3 text-right text-xs sm:text-sm font-bold text-[#171517]"
                      >
                        <span>{faq.question}</span>
                        {isOpen ? (
                          <Minus className="w-4 h-4 text-[#08794C] flex-shrink-0" />
                        ) : (
                          <Plus className="w-4 h-4 text-[#595452] flex-shrink-0" />
                        )}
                      </button>
                      {isOpen && (
                        <div className="px-4 pb-4 pt-2 border-t border-dashed border-[#08794C]/30 text-xs sm:text-[13px] text-[#171517] leading-relaxed">
                          {faq.answer}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </section>
          );
        }

        if (block.type === 'cta') {
          return (
            <section
              key={block.id}
              className="bg-[#171517] text-white rounded-[16px] p-6 sm:p-8 flex flex-wrap items-center justify-between gap-4"
            >
              <div className="space-y-1">
                {block.title && (
                  <h2 className="text-base sm:text-lg font-black">{block.title}</h2>
                )}
                {block.body && (
                  <p className="text-xs text-white/80 leading-relaxed">{block.body}</p>
                )}
              </div>
              {block.ctaText && (
                <SmartLink
                  to={block.ctaLink || '/shop'}
                  openInNewTab={block.ctaNewTab}
                  className="min-h-[44px] px-6 rounded-[8px] bg-[#9E1E5D] hover:bg-[#83194F] text-white text-xs sm:text-sm font-bold flex items-center gap-2"
                >
                  <span>{block.ctaText}</span>
                  <ArrowLeft className="w-4 h-4" aria-hidden="true" />
                </SmartLink>
              )}
            </section>
          );
        }

        if (block.type === 'productGrid' || block.type === 'pickedProducts') {
          const items =
            block.type === 'pickedProducts' && block.productIds?.length
              ? publishedProducts.filter((p) => block.productIds?.includes(p.id))
              : (block.categorySlug
                  ? publishedProducts.filter((p) => p.categorySlug === block.categorySlug)
                  : publishedProducts
                ).slice(0, 4);
          return (
            <section key={block.id} className="space-y-4">
              {block.title && (
                <h2 className="text-base sm:text-lg font-extrabold text-[#171517]">
                  {block.title}
                </h2>
              )}
              <div className="grid grid-cols-2 md:grid-cols-4 gap-3 sm:gap-5">
                {items.map((p) => (
                  <ProductCard key={p.id} product={p} />
                ))}
              </div>
            </section>
          );
        }

        if (block.type === 'comparisonTable') {
          const picked = (
            block.productIds?.length
              ? publishedProducts.filter((p) => block.productIds?.includes(p.id))
              : publishedProducts.slice(0, 3)
          ).slice(0, 4);
          return (
            <section
              key={block.id}
              className="bg-white rounded-[16px] border border-[#EAE2E6] p-5 space-y-4 overflow-x-auto"
            >
              {block.title && (
                <h2 className="text-base sm:text-lg font-extrabold text-[#171517]">
                  {block.title}
                </h2>
              )}
              <table className="w-full text-right text-xs border-collapse min-w-[540px]">
                <thead>
                  <tr className="border-b border-[#EAE2E6]">
                    <th className="py-2.5 px-3 font-extrabold text-[#595452]">ویژگی</th>
                    {picked.map((p) => (
                      <th key={p.id} className="py-2.5 px-3 font-black text-[#171517]">
                        {p.title}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#F2ECEF]">
                  <tr>
                    <td className="py-2.5 px-3 font-bold text-[#595452]">برند</td>
                    {picked.map((p) => (
                      <td key={p.id} className="py-2.5 px-3">{p.brand}</td>
                    ))}
                  </tr>
                  <tr>
                    <td className="py-2.5 px-3 font-bold text-[#595452]">قیمت</td>
                    {picked.map((p) => (
                      <td key={p.id} className="py-2.5 px-3 font-extrabold text-[#9E1E5D]">
                        {formatToman(p.salePrice)}
                      </td>
                    ))}
                  </tr>
                  <tr>
                    <td className="py-2.5 px-3 font-bold text-[#595452]">امتیاز فرمول</td>
                    {picked.map((p) => (
                      <td key={p.id} className="py-2.5 px-3">
                        {p.safetyScore ? `${toFa(p.safetyScore)} از ۱۰` : 'ثبت نشده'}
                      </td>
                    ))}
                  </tr>
                  <tr>
                    <td className="py-2.5 px-3 font-bold text-[#595452]">تیپ پوست</td>
                    {picked.map((p) => (
                      <td key={p.id} className="py-2.5 px-3">
                        {p.skinTypes?.join('، ') || 'عمومی'}
                      </td>
                    ))}
                  </tr>
                </tbody>
              </table>
            </section>
          );
        }

        if (block.type === 'videoEmbed') {
          return (
            <section
              key={block.id}
              className="bg-white rounded-[16px] border border-[#EAE2E6] p-5 sm:p-6 space-y-3"
            >
              {block.title && (
                <h2 className="text-base font-extrabold text-[#171517]">{block.title}</h2>
              )}
              {block.videoUrl ? (
                <video
                  src={block.videoUrl}
                  controls
                  playsInline
                  className="w-full max-h-[460px] rounded-[12px] bg-black"
                />
              ) : (
                <p className="text-xs text-[#6D666A]">نشانی ویدیو در پنل مدیریت ثبت نشده است.</p>
              )}
            </section>
          );
        }

        if (block.type === 'countdown') {
          return (
            <section
              key={block.id}
              className="rounded-[16px] border border-[#F7B9D8] bg-[#FFF0F7] p-5 sm:p-7 flex flex-wrap items-center justify-between gap-4"
            >
              <div className="space-y-1">
                {block.title && (
                  <h2 className="text-base sm:text-lg font-black text-[#171517]">
                    {block.title}
                  </h2>
                )}
                {block.subtitle && (
                  <p className="text-xs text-[#595452]">{block.subtitle}</p>
                )}
                <LiveCountdownBar targetIso={block.countdownTarget} />
              </div>
              {block.ctaText && (
                <SmartLink
                  to={block.ctaLink || '/shop'}
                  openInNewTab={block.ctaNewTab}
                  className="min-h-[42px] px-5 rounded-[8px] bg-[#9E1E5D] hover:bg-[#83194F] text-white text-xs font-bold inline-flex items-center gap-1.5"
                >
                  <span>{block.ctaText}</span>
                  <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
                </SmartLink>
              )}
            </section>
          );
        }

        if (block.type === 'reviewsStrip') {
          const topReviews = reviews
            .filter((r) => r.status === 'approved')
            .slice(0, 3);
          return (
            <section key={block.id} className="space-y-3">
              {block.title && (
                <h2 className="text-base font-extrabold text-[#171517]">{block.title}</h2>
              )}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {topReviews.map((rv) => (
                  <div
                    key={rv.id}
                    className="p-4 rounded-[14px] bg-white border border-[#EAE2E6] space-y-2 text-xs"
                  >
                    <div className="flex items-center justify-between">
                      <strong className="text-[#171517]">{rv.author}</strong>
                      <span className="text-[#08794C] font-bold">{toFa(rv.rating)} / ۵</span>
                    </div>
                    <p className="text-[#595452] leading-relaxed">{rv.comment}</p>
                  </div>
                ))}
              </div>
            </section>
          );
        }

        if (block.type === 'form') {
          return (
            <section key={block.id} className="space-y-2">
              {block.title && (
                <h2 className="text-base font-extrabold text-[#171517]">{block.title}</h2>
              )}
              <DynamicFormRenderer formSlug={block.formSlug || 'contact'} />
            </section>
          );
        }

        return null;
      })}
    </div>
  );
};

export const PageTemplateRenderer: React.FC<{ page: CustomPage }> = ({ page }) => {
  const { products, reviews } = useStorefrontStore();
  const { navigate } = useRouter();
  const [activeStepIdx, setActiveStepIdx] = useState(0);
  const [openFaq, setOpenFaq] = useState<number | null>(0);
  const publishedProducts = products.filter((p) => isEntityPublished(p));

  if (page.template === 'routine' && page.templateData?.routine) {
    const { steps, usageSections, faqs } = page.templateData.routine;
    const activeFilterKey = steps[activeStepIdx]?.filterKey;
    const stepProducts = (
      activeFilterKey
        ? publishedProducts.filter((p) => p.categorySlug === activeFilterKey)
        : publishedProducts
    ).slice(0, 8);

    return (
      <div className="space-y-10">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[#EFEAEF] pb-5">
          <div className="flex items-start gap-3">
            <img
              src="/dow-assets/routine-hero-icon.png"
              alt=""
              className="w-12 h-12 object-contain flex-shrink-0"
            />
            <div>
              <h1 className="text-lg sm:text-2xl font-black text-[#171517]">{page.title}</h1>
              {page.subtitle && (
                <p className="text-xs sm:text-sm text-[#595452] mt-1 leading-relaxed">
                  {page.subtitle}
                </p>
              )}
            </div>
          </div>
          <a
            href="#custom-routine-usage"
            className="inline-flex items-center gap-1.5 text-xs font-bold text-[#C03479]"
          >
            <List className="w-4 h-4" />
            <span>برنامه استفاده</span>
          </a>
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {steps.map((step, idx) => {
            const isActive = activeStepIdx === idx;
            return (
              <button
                key={`${step.num}-${idx}`}
                type="button"
                onClick={() => setActiveStepIdx(idx)}
                className={`rounded-[16px] p-4 border text-center space-y-2 transition-all ${
                  isActive
                    ? 'bg-white border-[#C03479] shadow-sm'
                    : 'bg-[#F8F6F7] border-[#F0EAEF]'
                }`}
              >
                <span className="text-xs font-black text-[#C03479] block">
                  {step.num || toFa(idx + 1)}
                </span>
                <strong className="block text-xs sm:text-sm font-extrabold text-[#171517]">
                  {step.title}
                </strong>
                <span className="block text-[11px] text-[#595452]">{step.desc}</span>
              </button>
            );
          })}
        </div>

        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {stepProducts.map((p) => (
            <ProductCard key={`${activeStepIdx}-${p.id}`} product={p} />
          ))}
        </div>

        {usageSections.length > 0 && (
          <section
            id="custom-routine-usage"
            className="bg-[#F5F4F5] rounded-[18px] p-6 sm:p-8 space-y-4"
          >
            <h2 className="text-base sm:text-xl font-black text-[#171517]">
              برنامه استفاده {page.title}
            </h2>
            <div className="divide-y divide-dashed divide-[#DED7DB]">
              {usageSections.map((sec) => (
                <div key={sec.title} className="py-4 space-y-1.5">
                  <h3 className="text-sm font-extrabold text-[#171517] flex items-center gap-2">
                    <span className="w-[3px] h-4 bg-[#0C915B] rounded-full" />
                    <span>{sec.title}</span>
                  </h3>
                  <p className="text-xs sm:text-[13px] text-[#595452] leading-[2]">
                    {sec.text}
                  </p>
                </div>
              ))}
            </div>
          </section>
        )}

        {faqs.length > 0 && (
          <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            <div className="lg:col-span-4 space-y-2">
              <HelpCircle className="w-6 h-6 text-[#0C915B]" />
              <h2 className="text-base font-black text-[#171517]">پرسش‌های متداول</h2>
              <button
                type="button"
                onClick={() => navigate('/contact')}
                className="inline-flex items-center gap-1.5 text-xs font-bold text-[#0C915B]"
              >
                <PhoneCall className="w-4 h-4" />
                <span>ارتباط با مشاوران</span>
              </button>
            </div>
            <div className="lg:col-span-8 space-y-2.5">
              {faqs.map((f, idx) => (
                <div
                  key={`${idx}-${f.q}`}
                  className={`rounded-[12px] border ${
                    openFaq === idx
                      ? 'bg-[#E7F8F0] border-[#189865]'
                      : 'bg-white border-[#EFEAEF]'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => setOpenFaq(openFaq === idx ? null : idx)}
                    className="w-full px-4 py-3.5 flex items-center justify-between text-right text-xs font-bold"
                  >
                    <span>{f.q}</span>
                    {openFaq === idx ? <Minus className="w-4 h-4" /> : <Plus className="w-4 h-4" />}
                  </button>
                  {openFaq === idx && (
                    <div className="px-4 pb-3.5 text-xs text-[#3C3836] leading-relaxed">
                      {f.a}
                    </div>
                  )}
                </div>
              ))}
            </div>
          </section>
        )}

        {page.blocks.length > 0 && <PageBlocksRenderer page={page} blocks={page.blocks} />}
      </div>
    );
  }

  if (page.template === 'campaign' && page.templateData?.campaign) {
    const cmp = page.templateData.campaign;
    const cmpProducts = (
      cmp.productIds?.length
        ? publishedProducts.filter((p) => cmp.productIds?.includes(p.id))
        : cmp.categorySlug
        ? publishedProducts.filter((p) => p.categorySlug === cmp.categorySlug)
        : publishedProducts
    ).slice(0, 8);
    const campaignBlocks: PageBlock[] = [
      {
        id: 'cmp-hero',
        type: 'hero',
        title: cmp.heroTitle,
        subtitle: cmp.heroSubtitle,
        ctaText: cmp.ctaText,
        ctaLink: cmp.ctaLink,
        ctaNewTab: cmp.ctaNewTab,
        tone: 'brand',
      },
      {
        id: 'cmp-cd',
        type: 'countdown',
        title: cmp.badge || 'فرصت محدود جشنواره',
        countdownTarget: cmp.countdownTarget,
      },
      ...(cmp.faqs?.length
        ? [{ id: 'cmp-faq', type: 'faq' as const, title: 'قوانین و سوالات جشنواره', faqs: cmp.faqs }]
        : []),
    ];

    return (
      <div className="space-y-8">
        <PageBlocksRenderer page={page} blocks={campaignBlocks.slice(0, 2)} />
        <section className="space-y-4">
          <h2 className="text-base sm:text-xl font-black text-[#171517]">
            منتخب محصولات جشنواره ({toFa(cmpProducts.length)} کالا)
          </h2>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            {cmpProducts.map((p) => (
              <ProductCard key={p.id} product={p} />
            ))}
          </div>
        </section>
        {campaignBlocks.length > 2 && (
          <PageBlocksRenderer page={page} blocks={campaignBlocks.slice(2)} />
        )}
        {page.blocks.length > 0 && <PageBlocksRenderer page={page} blocks={page.blocks} />}
      </div>
    );
  }

  if (page.template === 'original' && page.templateData?.original) {
    const orig = page.templateData.original;
    return (
      <div className="space-y-8">
        <section className="rounded-[20px] bg-[#171517] text-white p-6 sm:p-10 grid grid-cols-1 md:grid-cols-12 gap-6 items-center">
          <div className="md:col-span-7 space-y-3">
            <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[#FFD0E7]">
              <ShieldCheck className="w-4 h-4" />
              <span>{orig.rotatingBadgeText}</span>
            </span>
            <h1 className="text-xl sm:text-3xl font-black">{orig.heroTitle}</h1>
            <p className="text-xs sm:text-sm text-white/80 leading-relaxed">{orig.heroSubtitle}</p>
            <button
              type="button"
              onClick={() => navigate('/shop')}
              className="min-h-[42px] px-5 rounded-[8px] bg-[#9E1E5D] text-white text-xs font-bold"
            >
              {orig.heroCta}
            </button>
          </div>
          {orig.heroImage && (
            <div className="md:col-span-5">
              <img
                src={orig.heroImage}
                alt={orig.heroTitle}
                className="w-full max-h-[260px] object-contain mx-auto"
              />
            </div>
          )}
        </section>

        <section className="rounded-[16px] bg-[#EEFDF5] border border-[#B6E9CE] p-6 space-y-2">
          <h2 className="text-base font-black text-[#035A30]">{orig.bannerTitle}</h2>
          <p className="text-xs sm:text-sm text-[#171517] leading-relaxed">{orig.bannerBody}</p>
        </section>

        {orig.shelves.map((shelf) => {
          const shelfItems = publishedProducts
            .filter((p) => p.categorySlug === shelf.categorySlug)
            .slice(0, 4);
          return (
            <section key={shelf.id} className="space-y-4">
              <div className="flex items-center justify-between border-b border-[#EFEAEF] pb-2">
                <h2 className="text-base sm:text-lg font-black text-[#171517]">{shelf.title}</h2>
                <span className="text-xs text-[#6D666A]">{shelf.subtitleEn}</span>
              </div>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                {shelfItems.map((p) => (
                  <ProductCard key={p.id} product={p} />
                ))}
              </div>
            </section>
          );
        })}

        {page.blocks.length > 0 && <PageBlocksRenderer page={page} blocks={page.blocks} />}
      </div>
    );
  }

  if (page.template === 'about' && page.templateData?.about) {
    const ab = page.templateData.about;
    return (
      <div className="space-y-8">
        <section className="bg-white rounded-[20px] border border-[#EAE2E6] p-6 sm:p-10 grid grid-cols-1 md:grid-cols-12 gap-6 items-center">
          <div className="md:col-span-7 space-y-3">
            <span className="text-xs font-bold text-[#9E1E5D]">{ab.kicker}</span>
            <h1 className="text-xl sm:text-3xl font-black text-[#171517]">{page.title}</h1>
            <p className="text-xs sm:text-sm text-[#595452] leading-relaxed">{ab.subheadline}</p>
            <h2 className="text-base font-extrabold text-[#171517] pt-3">{ab.storyTitle}</h2>
            <p className="text-xs sm:text-sm text-[#595452] leading-[2]">{ab.storyBody}</p>
          </div>
          {ab.portraitImage && (
            <div className="md:col-span-5">
              <img
                src={ab.portraitImage}
                alt={page.title}
                className="w-full rounded-[16px] object-cover"
              />
            </div>
          )}
        </section>

        <section className="bg-white rounded-[20px] border border-[#EAE2E6] p-6 sm:p-10 grid grid-cols-1 md:grid-cols-12 gap-6 items-center">
          {ab.missionImage && (
            <div className="md:col-span-5">
              <img
                src={ab.missionImage}
                alt={ab.missionTitle}
                className="w-full rounded-[16px] object-contain"
              />
            </div>
          )}
          <div className="md:col-span-7 space-y-3">
            <h2 className="text-lg font-black text-[#171517]">{ab.missionTitle}</h2>
            <p className="text-xs sm:text-sm text-[#595452] leading-[2]">{ab.missionBody}</p>
          </div>
        </section>

        {ab.stats.length > 0 && (
          <section className="rounded-[18px] bg-[#9E1E5D] text-white p-6 grid grid-cols-2 sm:grid-cols-4 gap-4 text-center">
            {ab.stats.map((st, i) => (
              <div key={i} className="space-y-1">
                <strong dir="ltr" className="text-2xl font-black block">
                  {st.prefix || ''}
                  {toFa(st.value)}
                  {st.suffix || ''}
                </strong>
                <span className="text-xs text-[#FFF0F7]">{st.label}</span>
              </div>
            ))}
          </section>
        )}

        {page.blocks.length > 0 && <PageBlocksRenderer page={page} blocks={page.blocks} />}
      </div>
    );
  }

  return <PageBlocksRenderer page={page} blocks={page.blocks} />;
};
