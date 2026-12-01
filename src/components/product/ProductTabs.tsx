import React, { useState } from 'react';
import { Plus, Minus, User } from 'lucide-react';
import { Product } from '@/types';
import { useStorefrontStore } from '@/stores/useStorefrontStore';
import { useToastStore } from '@/stores/useToastStore';
import { RichContentRenderer } from '@/components/common/RichContentRenderer';
import { toFa } from '@/utils/formatters';

interface ProductTabsProps {
  product: Product;
}

export const ProductTabs: React.FC<ProductTabsProps> = ({ product }) => {
  const {
    reviews,
    addReview,
    productQuestions,
    addProductQuestion,
    cms,
  } = useStorefrontStore();
  const [activeTab, setActiveTab] = useState<'specs' | 'desc' | 'reviews' | 'qa' | 'faq'>('desc');
  const [visibleReviewsCount, setVisibleReviewsCount] = useState(2);
  const [openFaq, setOpenFaq] = useState<number | null>(0);
  const [reviewerName, setReviewerName] = useState('');
  const [reviewText, setReviewText] = useState('');
  const [qaAuthor, setQaAuthor] = useState('');
  const [qaQuestion, setQaQuestion] = useState('');
  const { showToast } = useToastStore();

  const productQas = productQuestions.filter(
    (q) => q.status === 'approved' && q.productId === product.id
  );

  const specificReviews = reviews.filter(
    (r) => r.status === 'approved' && r.productId === product.id
  );
  const fallbackReviews = reviews.filter(
    (r) => r.status === 'approved' && r.productId !== product.id
  );
  const productReviews =
    specificReviews.length >= 3
      ? specificReviews
      : [...specificReviews, ...fallbackReviews].slice(0, Math.max(3, specificReviews.length));

  const specsRows = [
    { key: 'نوع محصول', value: product.title },
    { key: 'برند سازنده', value: `${product.brand} (${product.brandEn})` },
    {
      key: 'مناسب نوع پوست',
      value: product.skinTypes?.join('، ') || 'انواع پوست',
    },
    {
      key: 'ترکیبات شاخص (INCI)',
      value: product.inciTags?.join('، ') || 'عصاره‌های گیاهی و ویتامین E',
    },
    {
      key: 'تاریخ انقضا',
      value: product.expiryLabel || cms.commercePages?.defaultExpiryLabel || '۱۴۰۶/۰۳',
    },
    {
      key: 'اصالت کالا',
      value:
        cms.commercePages?.originGuaranteeLabel ||
        'تضمین ۱۰۰٪ اورجینال با هولوگرام شرکتی',
    },
  ];

  const faqs = cms.commercePages?.pdpFaqs?.length
    ? cms.commercePages.pdpFaqs
    : [
        {
          id: 'pfaq-1',
          question: 'چگونه از اورجینال بودن این محصول مطمئن شوم؟',
          answer:
            'تمامی محصولات عرضه شده در بیوتی لند دارای ضمانت اصالت کالا، بارکد قابل استعلام و هولوگرام شرکتی معتبر هستند.',
        },
      ];

  const handleReviewSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!reviewerName.trim() || !reviewText.trim()) return;
    const autoApprove = Boolean(cms.siteSettings?.autoApproveReviews);
    addReview({
      id: `rev-${Date.now()}`,
      productId: product.id,
      author: reviewerName.trim(),
      rating: 5,
      date: 'لحظاتی پیش',
      comment: reviewText.trim(),
      isBuyerVerified: false,
      status: autoApprove ? 'approved' : 'pending',
    });
    showToast(
      autoApprove
        ? 'دیدگاه شما ثبت و منتشر شد.'
        : 'دیدگاه شما ثبت شد و پس از تایید مدیر نمایش داده می‌شود.',
      'success'
    );
    setReviewerName('');
    setReviewText('');
  };

  const handleQaSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!qaAuthor.trim() || !qaQuestion.trim()) return;
    addProductQuestion({
      productId: product.id,
      author: qaAuthor.trim(),
      question: qaQuestion.trim(),
    });
    showToast('پرسش شما ثبت شد و پس از پاسخ کارشناس نمایش داده می‌شود.', 'success');
    setQaAuthor('');
    setQaQuestion('');
  };

  const tabs: { id: 'specs' | 'desc' | 'reviews' | 'qa' | 'faq'; label: string }[] = [
    { id: 'specs', label: cms.pdpUi.tabsLabels.specs || 'مشخصات محصول' },
    { id: 'desc', label: cms.pdpUi.tabsLabels.desc || 'توضیحات محصول' },
    {
      id: 'reviews',
      label: `${cms.pdpUi.tabsLabels.reviews || 'نظرات کاربران'} (${toFa(
        product.reviewCount || productReviews.length
      )})`,
    },
    { id: 'qa', label: `پرسش و پاسخ (${toFa(productQas.length)})` },
    { id: 'faq', label: cms.pdpUi.tabsLabels.faq || 'سوالات متداول' },
  ];

  return (
    /* Single White Rounded Card Container matching pdp_var_d_0, pdp_var_d_1, pdp_var_m_1 */
    <section className="bg-white rounded-[20px] border border-[#EDE7EA] overflow-hidden text-right">
      <div className="border-b border-[#EFEAEF] flex items-center justify-start md:justify-center gap-6 md:gap-10 px-5 sm:px-8 overflow-x-auto no-scrollbar overscroll-x-contain">
        {tabs.map((tab) => {
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`relative py-4 text-xs sm:text-sm font-bold whitespace-nowrap transition-colors ${
                isActive
                  ? 'text-[#C03479]'
                  : 'text-[#7A7477] hover:text-[#171517]'
              }`}
            >
              <span>{tab.label}</span>
              {isActive && (
                <span className="absolute bottom-0 inset-x-0 h-[2.5px] bg-[#C03479] rounded-full" />
              )}
            </button>
          );
        })}
      </div>

      <div className="p-5 sm:p-8">
        {/* Tab 1: Specifications */}
        {activeTab === 'specs' && (
          <div className="space-y-2.5 figma-state-in">
            {specsRows.map((row) => (
              <div key={row.key}>
                {/* Mobile Single Pill Card (pdp_var_m_1) */}
                <div className="sm:hidden bg-[#F5F4F5] rounded-[10px] px-4 py-3.5 flex items-center justify-between gap-3 text-xs">
                  <span className="text-[#7A7477] font-medium flex-shrink-0">
                    {row.key}:
                  </span>
                  <span className="font-bold text-[#171517] text-left">
                    {row.value}
                  </span>
                </div>

                {/* Desktop & Tablet Split Gray Pills */}
                <div className="hidden sm:grid sm:grid-cols-12 gap-3 items-stretch">
                  <div className="sm:col-span-4 lg:col-span-3 bg-[#F5F4F5] rounded-[10px] px-4 py-3.5 text-xs font-medium text-[#6D666A] flex items-center">
                    {row.key}
                  </div>
                  <div className="sm:col-span-8 lg:col-span-9 bg-[#F5F4F5] rounded-[10px] px-4 py-3.5 text-xs sm:text-[13px] font-bold text-[#171517] flex items-center">
                    {row.value}
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Tab 2: Description & Clinical Images (pdp_simple_d_1 & pdp_var_t_1) */}
        {activeTab === 'desc' && (
          <div className="space-y-6 figma-state-in">
            <div className="space-y-3">
              <h3 className="text-base sm:text-lg font-extrabold text-[#171517]">
                معرفی {product.title}
              </h3>
              <RichContentRenderer
                content={product.description}
                className="text-xs sm:text-sm text-[#595452] leading-[2]"
              />
            </div>

            <div className="rounded-[16px] overflow-hidden bg-[#F5F4F5] max-h-[360px]">
              <img
                src={cms.pdpUi.descDetailImage1 || '/dow-assets/sun-detail-front.webp'}
                alt={product.title}
                loading="lazy"
                decoding="async"
                className="w-full h-[220px] sm:h-[320px] object-cover"
              />
            </div>

            <div className="space-y-2.5">
              <h4 className="text-sm sm:text-base font-extrabold text-[#171517]">
                ویژگی‌ها و مزایای کلیدی
              </h4>
              <ul className="space-y-1.5 text-xs sm:text-[13px] text-[#595452] list-disc pr-5 leading-[2]">
                {(cms.pdpUi.descHighlights.length
                  ? cms.pdpUi.descHighlights
                  : [
                      'بافت سبک، جذب سریع و بدون ایجاد حس چربی یا سنگینی',
                      'مناسب برای استفاده منظم در روتین صبح و شب',
                      'تست‌شده توسط متخصصان پوست و فاقد ترکیبات حساسیت‌زا',
                    ]
                ).map((item, idx) => (
                  <li key={idx}>{item}</li>
                ))}
                {(product.inciTags || []).map((tag) => (
                  <li key={tag}>حاوی ترکیب مؤثر {tag}</li>
                ))}
              </ul>
            </div>

            <div className="rounded-[16px] overflow-hidden bg-[#F5F4F5] max-h-[340px]">
              <img
                src={cms.pdpUi.descDetailImage2 || '/dow-assets/sun-detail-label.webp'}
                alt={`${product.title} جزئیات`}
                loading="lazy"
                decoding="async"
                className="w-full h-[220px] sm:h-[300px] object-cover"
              />
            </div>
          </div>
        )}

        {/* Tab 3: Customer Reviews + Admin Reply + Add Review Form (Matches pdp_var_d_1) */}
        {activeTab === 'reviews' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start figma-state-in">
            {/* Right Column: Reviews List */}
            <div className="lg:col-span-8 space-y-6">
              <div className="space-y-6">
                {productReviews.slice(0, visibleReviewsCount).map((rev) => (
                  <div key={rev.id} className="space-y-3">
                    {/* Customer Comment Header + Body */}
                    <div className="flex items-center justify-between gap-3">
                      <div className="flex items-center gap-2.5">
                        <span className="w-9 h-9 rounded-full bg-[#EFECEE] text-[#595452] flex items-center justify-center flex-shrink-0">
                          <User className="w-4 h-4 stroke-[1.75]" />
                        </span>
                        <span className="text-xs sm:text-[13px] font-extrabold text-[#171517]">
                          {rev.author}
                        </span>
                      </div>
                      <span className="text-[11px] text-[#8E878A]">{rev.date}</span>
                    </div>

                    <p className="text-xs sm:text-[13px] text-[#46413F] leading-[1.95] pr-11">
                      {rev.comment}
                    </p>

                    {/* Genuine Admin Response Card Only When Set */}
                    {Boolean(rev.adminReply?.trim()) && (
                      <div className="mr-5 sm:mr-11 bg-[#F5F4F5] rounded-[14px] p-4 space-y-2.5">
                        <div className="flex items-center justify-between gap-3">
                          <div className="flex items-center gap-2.5">
                            <span className="w-8 h-8 rounded-full bg-[#8B0B43] text-white flex items-center justify-center flex-shrink-0">
                              <User className="w-4 h-4 stroke-[1.8]" />
                            </span>
                            <span className="text-xs font-extrabold text-[#8B0B43]">
                              مدیریت فروشگاه
                            </span>
                          </div>
                          <span className="text-[11px] text-[#8E878A]">{rev.date}</span>
                        </div>
                        <p className="text-xs text-[#46413F] leading-[1.9] pr-10">
                          {rev.adminReply}
                        </p>
                      </div>
                    )}
                  </div>
                ))}
              </div>

              {visibleReviewsCount < productReviews.length && (
                <button
                  type="button"
                  onClick={() => setVisibleReviewsCount(productReviews.length)}
                  className="w-full h-11 rounded-[10px] border border-[#C03479] text-[#C03479] hover:bg-[#FFF0F7] text-xs font-bold flex items-center justify-center gap-2 transition-colors"
                >
                  <span>مشاهده نظرات بیشتر</span>
                  <Plus className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

            {/* Left Column: Flat Borderless Review Form (Matching pdp_var_d_1) */}
            <form onSubmit={handleReviewSubmit} className="lg:col-span-4 space-y-3.5">
              <div>
                <h3 className="text-sm font-extrabold text-[#171517]">افزودن دیدگاه</h3>
                <p className="text-xs text-[#7A7477] mt-1">
                  دیدگاه خود را برای این محصول بنویسید.
                </p>
              </div>

              <input
                type="text"
                required
                value={reviewerName}
                onChange={(e) => setReviewerName(e.target.value)}
                placeholder="نام و نام خانوادگی"
                className="w-full h-11 rounded-[10px] bg-[#EFEFEF] border border-transparent focus:border-[#C03479] focus:bg-white outline-none px-4 text-xs text-[#171517] transition-colors"
              />

              <textarea
                required
                rows={5}
                value={reviewText}
                onChange={(e) => setReviewText(e.target.value)}
                placeholder="دیدگاه شما"
                className="w-full h-[170px] rounded-[10px] bg-[#EFEFEF] border border-transparent focus:border-[#C03479] focus:bg-white outline-none p-4 text-xs text-[#171517] resize-none transition-colors"
              />

              <button
                type="submit"
                className="w-full h-11 rounded-[10px] bg-[#E24F97] hover:bg-[#C03479] text-white text-xs sm:text-sm font-bold transition-colors"
              >
                ثبت دیدگاه شما
              </button>
            </form>
          </div>
        )}

        {/* Tab 4: Customer Q&A */}
        {activeTab === 'qa' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start figma-state-in">
            <div className="lg:col-span-8 space-y-4">
              {productQas.length === 0 ? (
                <div className="p-6 rounded-[14px] bg-[#FAF7F8] text-xs text-[#6D666A] text-center">
                  هنوز پرسشی برای این محصول ثبت نشده است. اولین سوال خود را بپرسید!
                </div>
              ) : (
                productQas.map((qa) => (
                  <div
                    key={qa.id}
                    className="rounded-[14px] border border-[#EFEAEF] bg-[#FCFAF8] p-4 space-y-3 text-xs"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <strong className="text-[#171517] font-extrabold">
                        پرسش از {qa.author}
                      </strong>
                      <span className="text-[11px] text-[#8E878A]">{qa.createdAt}</span>
                    </div>
                    <p className="text-[#171517] leading-relaxed font-medium">{qa.question}</p>
                    {qa.answer && (
                      <div className="rounded-[10px] bg-[#EEFDF5] border border-[#B6E9CE] p-3.5 space-y-1">
                        <strong className="text-[#08794C] block">پاسخ کارشناس بیوتی لند:</strong>
                        <p className="text-[#171517] leading-relaxed">{qa.answer}</p>
                      </div>
                    )}
                  </div>
                ))
              )}
            </div>

            <form onSubmit={handleQaSubmit} className="lg:col-span-4 space-y-3.5">
              <div>
                <h3 className="text-sm font-extrabold text-[#171517]">پرسش درباره محصول</h3>
                <p className="text-xs text-[#7A7477] mt-1">
                  پاسخ تخصصی تیم ما روی صفحه محصول منتشر خواهد شد.
                </p>
              </div>
              <input
                type="text"
                required
                value={qaAuthor}
                onChange={(e) => setQaAuthor(e.target.value)}
                placeholder="نام شما"
                className="w-full h-11 rounded-[10px] bg-[#EFEFEF] border border-transparent focus:border-[#C03479] focus:bg-white outline-none px-4 text-xs"
              />
              <textarea
                required
                rows={4}
                value={qaQuestion}
                onChange={(e) => setQaQuestion(e.target.value)}
                placeholder="سوال خود را بنویسید (مثلاً سازگاری با پوست چرب، ترکیبات و...)"
                className="w-full rounded-[10px] bg-[#EFEFEF] border border-transparent focus:border-[#C03479] focus:bg-white outline-none p-4 text-xs resize-none"
              />
              <button
                type="submit"
                className="w-full h-11 rounded-[10px] bg-[#9E1E5D] hover:bg-[#83194F] text-white text-xs sm:text-sm font-bold transition-colors"
              >
                ارسال پرسش
              </button>
            </form>
          </div>
        )}

        {/* Tab 5: FAQ Accordion */}
        {activeTab === 'faq' && (
          <div className="space-y-3 max-w-3xl mx-auto figma-state-in">
            {faqs.map((faq, idx) => {
              const isOpen = openFaq === idx;
              return (
                <div
                  key={faq.id}
                  className={`rounded-[12px] border transition-colors ${
                    isOpen
                      ? 'bg-[#EBFBF4] border-[#189865]'
                      : 'bg-[#F6F5F6] border-transparent'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => setOpenFaq(isOpen ? null : idx)}
                    className="w-full px-5 py-3.5 flex items-center justify-between gap-3 text-right text-xs sm:text-sm font-bold text-[#171517]"
                  >
                    <span>{faq.question}</span>
                    {isOpen ? (
                      <Minus className="w-4 h-4 text-[#08794C] flex-shrink-0" />
                    ) : (
                      <Plus className="w-4 h-4 text-[#595452] flex-shrink-0" />
                    )}
                  </button>
                  {isOpen && (
                    <div className="px-5 pb-4 pt-2 border-t border-dashed border-[#08794C]/30 text-xs text-[#3C3836] leading-relaxed">
                      {faq.answer}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
};
