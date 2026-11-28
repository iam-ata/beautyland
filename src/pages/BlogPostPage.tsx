import React, { useEffect, useMemo, useState } from 'react';
import { ArrowLeft, ArrowRight, Minus, Plus } from 'lucide-react';
import { useStorefrontStore } from '@/stores/useStorefrontStore';
import { useRouter } from '@/context/RouterContext';
import { extractHeadingsAndPrepareHtml } from '@/utils/sanitizeRichHtml';
import { RichContentRenderer } from '@/components/common/RichContentRenderer';
import { NotFoundPage } from '@/pages/NotFoundPage';
import { isEntityPublished } from '@/services/scheduler';
import { useAuthStore } from '@/stores/useAuthStore';
import { toFa } from '@/utils/formatters';

export const BlogPostPage: React.FC = () => {
  const { blogPosts, cms } = useStorefrontStore();
  const { isAdmin } = useAuthStore();
  const blogCfg = cms.blogPage;
  const { path, navigate } = useRouter();
  const slug = path.replace('/blog/', '').split('?')[0];
  const rawPost = blogPosts.find((p) => p.slug === slug);
  const post = rawPost && (isEntityPublished(rawPost) || isAdmin) ? rawPost : undefined;

  const [tocOpen, setTocOpen] = useState(true);
  const [relatedOffset, setRelatedOffset] = useState(0);

  useEffect(() => {
    if (post?.id) {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }, [post?.id]);

  const legacyTocSections = [
    { id: 'sec-1', title: 'آشنایی با ساختار عطر؛ نت‌های بویایی چه هستند؟' },
    { id: 'sec-2', title: 'خانواده‌های بویایی در دنیای عطرها' },
    { id: 'sec-3', title: 'تفاوت ادوپرفیوم و ادوتویلت' },
    { id: 'sec-4', title: 'چطور عطر مناسب خود را انتخاب کنیم؟' },
  ];

  const hasRichBody = Boolean(post?.bodyHtml && post.bodyHtml.trim().length > 0);
  const { preparedHtml, headings } = useMemo(
    () => extractHeadingsAndPrepareHtml(post?.bodyHtml || ''),
    [post?.bodyHtml]
  );

  if (!post) {
    return (
      <NotFoundPage
        customTitle="مقاله مورد نظر یافت نشد"
        customMessage="این مقاله حذف شده یا نشانی آن تغییر یافته است. می‌توانید سایر مقالات تخصصی مجله زیبایی را مطالعه کنید."
      />
    );
  }

  const tocItems = hasRichBody
    ? headings.map((h) => ({ id: h.id, title: h.text, level: h.level }))
    : legacyTocSections.map((s) => ({ ...s, level: 'h2' as const }));

  const relatedPool = blogPosts.filter((p) => p.id !== post.id && isEntityPublished(p));
  const visibleRelated = Array.from({ length: Math.min(3, relatedPool.length) }, (_, i) => {
    return relatedPool[(relatedOffset + i) % relatedPool.length];
  });

  const scrollToHeading = (id: string) => {
    const el = document.getElementById(id);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  return (
    /* Exact Single Post Layout matching High fidelity - single post - Desktop / Tablet / Mobile */
    <div className="min-h-screen bg-[#FCFAF8] pb-16 pt-8 text-right">
      {/* Centered Header with Subtle Right Flourish */}
      <div className="figma-container relative">
        <svg
          aria-hidden="true"
          className="hidden sm:block absolute right-10 top-0 w-10 h-10 text-[#9A9497]/70 pointer-events-none"
          viewBox="0 0 40 40"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.4"
        >
          <path d="M8 14c7-1 13-5 16-10" strokeLinecap="round" />
          <path d="M6 21c12 1 22 0 28-6" strokeLinecap="round" />
          <path d="M10 29c8-2 15-1 21 5" strokeLinecap="round" />
        </svg>

        <div className="max-w-[780px] mx-auto text-center space-y-3 pb-7 sm:pb-9">
          <span className="inline-block px-3.5 py-1 rounded-full bg-[#D3FBEA] text-[#08794C] text-xs font-bold">
            {post.category}
          </span>
          <h1 className="text-lg sm:text-2xl lg:text-[26px] font-black text-[#171517] leading-[1.65]">
            {post.title}
          </h1>
          <p className="text-xs text-[#8E878A]">{post.date}</p>
        </div>
      </div>

      {/* Full-Bleed Edge-to-Edge Hero Cover Photo */}
      <div className="w-full overflow-hidden bg-white">
        <img
          src={post.image}
          alt={post.title}
          className="w-full h-[240px] sm:h-[360px] lg:h-[440px] object-cover"
        />
      </div>

      <div className="figma-container space-y-12 pt-8 sm:pt-12">
        {/* Two-Column Body on Desktop (lg: TOC RIGHT cols 1..4 | Abstract+Body LEFT cols 5..12); Mobile places Abstract BEFORE TOC */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Soft Pink Summary Box ("چکیده") -> Mobile: 1st, Desktop: Row 1 LEFT col 5..12 */}
          <div className="lg:col-start-5 lg:col-span-8 lg:row-start-1 bg-[#FDF2F8] border border-[#FBCFE8] rounded-[16px] p-5 sm:p-6 space-y-2">
            <h2 className="text-xs sm:text-sm font-extrabold text-[#171517]">
              چکیده
            </h2>
            <p className="text-xs sm:text-[13px] text-[#3C3836] leading-[2]">
              {post.excerpt}
            </p>
          </div>

          {/* Sticky Collapsible TOC Card -> Mobile: 2nd (below Abstract), Desktop: Sticky RIGHT col 1..4 */}
          <aside className="lg:col-start-1 lg:col-span-4 lg:row-start-1 lg:row-span-2 bg-[#F6F5F6] rounded-[16px] border border-[#EFEAEF] p-5 space-y-3 lg:sticky lg:top-24">
            <button
              type="button"
              onClick={() => setTocOpen((o) => !o)}
              className="w-full flex items-center justify-between gap-2 text-right"
            >
              <span className="text-xs sm:text-sm font-extrabold text-[#171517]">
                {blogCfg?.singlePostTocTitle || 'آنچه در این مقاله می‌خوانید'}
              </span>
              {tocOpen ? (
                <Minus className="w-4 h-4 text-[#171517]" />
              ) : (
                <Plus className="w-4 h-4 text-[#171517]" />
              )}
            </button>

            {tocOpen && (
              <ol className="space-y-3 pt-2 text-xs text-[#08794C] font-bold">
                {tocItems.length > 0 ? (
                  tocItems.map((sec, idx) => (
                    <li
                      key={sec.id}
                      className={sec.level === 'h3' ? 'pr-3 text-[11px]' : ''}
                    >
                      <button
                        type="button"
                        onClick={() => scrollToHeading(sec.id)}
                        className="hover:text-[#C03479] text-right transition-colors leading-relaxed flex items-start gap-1.5"
                      >
                        <span className="font-mono">{toFa(idx + 1)}.</span>
                        <span>{sec.title}</span>
                      </button>
                    </li>
                  ))
                ) : (
                  <li className="text-[#6D666A]">خلاصه و بدنه کامل مقاله</li>
                )}
              </ol>
            )}
          </aside>

          {/* Main Reading Content & Bottom Tags -> Mobile: 3rd, Desktop: Row 2 LEFT col 5..12 */}
          <article className="lg:col-start-5 lg:col-span-8 lg:row-start-2 space-y-7">
            {hasRichBody ? (
              <div className="bg-white rounded-[16px] border border-[#EFEAEF] p-5 sm:p-7">
                <RichContentRenderer
                  content={post.bodyHtml || ''}
                  preparedHtml={preparedHtml}
                />
              </div>
            ) : (
              legacyTocSections.map((sec, idx) => (
                <div key={sec.id} id={sec.id} className="space-y-2.5 scroll-mt-24">
                  <h2 className="text-base sm:text-lg font-extrabold text-[#171517]">
                    {toFa(idx + 1)}. {sec.title}
                  </h2>
                  <p className="text-xs sm:text-[14px] text-[#595452] leading-[2.1]">
                    {post.content[idx] ||
                      'انتخاب آگاهانه محصولات متناسب با ساختار پوست و شرایط استفاده روزانه، کلید حفظ سلامت، طراوت و ماندگاری اثر محصولات زیبایی است. پیش از افزودن هر محصول جدید به برنامه خود، ترکیبات مؤثره و سازگاری آن را با نیاز فعلی پوست یا مو بررسی نمایید.'}
                  </p>
                </div>
              ))
            )}

            {/* Bottom Article Tags */}
            <div className="pt-6 border-t border-dashed border-[#DFD8DC] flex items-center flex-wrap gap-2">
              <span className="text-xs font-bold text-[#7A7477] ml-2">
                برچسب‌ها:
              </span>
              {post.tags.map((tag) => (
                <button
                  key={tag}
                  type="button"
                  onClick={() => navigate('/blog')}
                  className="px-3.5 py-1 rounded-full bg-[#D3FBEA] text-[#08794C] text-xs font-bold hover:bg-[#b8f4d9] transition-colors"
                >
                  {tag}
                </button>
              ))}
            </div>
          </article>
        </div>

        {/* Continue Reading Section */}
        <section className="pt-10 border-t border-[#EAE2E6] space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <h2 className="section-title-accent text-base sm:text-xl font-extrabold text-[#171517]">
              <span>{blogCfg?.singlePostContinueTitle || 'به مطالعه کردن'}</span>
              <span className="text-[#C03479]">
                {blogCfg?.singlePostContinueAccent || 'ادامه دهید'}
              </span>
            </h2>

            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => navigate('/blog')}
                className="text-xs font-bold text-[#595452] hover:text-[#C03479] inline-flex items-center gap-1"
              >
                <span>مشاهده وبلاگ</span>
                <ArrowLeft className="w-3.5 h-3.5" />
              </button>

              <span className="h-4 w-px bg-[#DFD8DC]" />

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() =>
                    setRelatedOffset((prev) =>
                      relatedPool.length ? (prev - 1 + relatedPool.length) % relatedPool.length : 0
                    )
                  }
                  aria-label="مقاله قبلی"
                  className="w-9 h-9 rounded-[10px] bg-[#FCEEF4] hover:bg-[#FAD6E7] text-[#C03479] flex items-center justify-center transition-colors"
                >
                  <ArrowRight className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() =>
                    setRelatedOffset((prev) =>
                      relatedPool.length ? (prev + 1) % relatedPool.length : 0
                    )
                  }
                  aria-label="مقاله بعدی"
                  className="w-9 h-9 rounded-[10px] bg-[#E24F97] hover:bg-[#C03479] text-white flex items-center justify-center transition-colors"
                >
                  <ArrowLeft className="w-4 h-4" />
                </button>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            {visibleRelated.map((item) => (
              <article
                key={item.id}
                onClick={() => navigate(`/blog/${item.slug}`)}
                className="group bg-white rounded-[16px] overflow-hidden cursor-pointer flex flex-col justify-between border border-[#EFEAEF] hover:shadow-md transition-all"
              >
                <div className="p-5 flex flex-col items-start flex-1 min-h-[195px]">
                  <span className="inline-block px-3 py-1 rounded-[20px] bg-[#D3FBEA] text-[#08794C] text-xs font-bold">
                    {item.category}
                  </span>
                  <h3 className="text-sm font-extrabold text-[#171517] group-hover:text-[#A02362] leading-[1.7] my-3 line-clamp-2">
                    {item.title}
                  </h3>
                  <span className="mt-auto inline-flex items-center gap-1.5 text-xs font-extrabold text-[#A02362]">
                    <span>مطالعه کنید</span>
                    <ArrowLeft className="w-3.5 h-3.5" />
                  </span>
                </div>
                <img
                  src={item.image}
                  alt={item.title}
                  loading="lazy"
                  decoding="async"
                  className="w-full h-[190px] object-cover"
                />
              </article>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
};
