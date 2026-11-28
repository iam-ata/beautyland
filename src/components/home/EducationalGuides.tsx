import React, { useRef } from 'react';
import { ArrowLeft, ArrowRight } from 'lucide-react';
import { useStorefrontStore } from '@/stores/useStorefrontStore';
import { useRouter } from '@/context/RouterContext';
import { SmartLink } from '@/components/common/SmartLink';
import { isEntityPublished } from '@/services/scheduler';

export const EducationalGuides: React.FC = () => {
  const { blogPosts, cms } = useStorefrontStore();
  const { navigate } = useRouter();
  const scrollRef = useRef<HTMLDivElement>(null);
  const secCfg = cms.homeSections.find((s) => s.id === 'blog');

  const posts = blogPosts
    .filter((b) => isEntityPublished(b))
    .slice(0, secCfg?.itemLimit || 3);

  const slideOne = (dir: 'prev' | 'next') => {
    if (!scrollRef.current) return;
    scrollRef.current.scrollBy({
      left: dir === 'next' ? -360 : 360,
      behavior: 'smooth',
    });
  };

  return (
    <section
      id="blog"
      className="figma-container pt-16 md:pt-24 pb-4 text-right"
    >
      {/* Header matching main-titles.png & 09_brands_blog.jpg */}
      <div className="flex items-center justify-between gap-4 pb-6">
        <h2 className="section-title-accent text-lg sm:text-[22px] font-extrabold text-[#171517]">
          {secCfg?.titleOverride ? (
            <span>{secCfg.titleOverride}</span>
          ) : (
            <>
              <span>مطالب آموزشی</span>
              <span className="text-[#C03479]">بیوتی‌لند</span>
            </>
          )}
        </h2>

        <div className="flex items-center gap-4 md:gap-8">
          <div className="hidden sm:flex items-center gap-2.5">
            <button
              type="button"
              onClick={() => slideOne('prev')}
              className="w-11 h-11 md:w-[50px] md:h-[50px] rounded-[8px] bg-[#FFF0F7] text-[#C03479] hover:bg-[#A02362] hover:text-white flex items-center justify-center transition-colors"
              aria-label="مقاله قبلی"
            >
              <ArrowRight className="w-5 h-5 stroke-[1.9]" />
            </button>
            <button
              type="button"
              onClick={() => slideOne('next')}
              className="w-11 h-11 md:w-[50px] md:h-[50px] rounded-[8px] bg-[#FFF0F7] text-[#C03479] hover:bg-[#A02362] hover:text-white flex items-center justify-center transition-colors"
              aria-label="مقاله بعدی"
            >
              <ArrowLeft className="w-5 h-5 stroke-[1.9]" />
            </button>
          </div>

          <SmartLink
            to={secCfg?.ctaLink || '/blog'}
            openInNewTab={secCfg?.ctaNewTab}
            className="inline-flex items-center gap-2 text-xs sm:text-[14px] font-bold text-[#595452] hover:text-[#A02362] transition-colors"
          >
            <span>{secCfg?.ctaText || 'مشاهده وبلاگ'}</span>
            <ArrowLeft className="w-4 h-4" />
          </SmartLink>
        </div>
      </div>

      {/* 3 Blog Cards Grid on Desktop, 2-Card Carousel on Tablet, 1.3-Card Carousel on Mobile */}
      <div
        ref={scrollRef}
        className="flex lg:grid lg:grid-cols-3 gap-4 md:gap-5 lg:gap-6 overflow-x-auto lg:overflow-visible no-scrollbar snap-x snap-mandatory -mx-4 px-4 lg:mx-0 lg:px-0 pb-2"
      >
        {posts.map((post) => (
          <article
            key={post.id}
            onClick={() => navigate(`/blog/${post.slug}`)}
            className="flex-none w-[74%] sm:w-[calc((100%-17px)/2)] lg:w-auto snap-start group bg-white rounded-[14px] overflow-hidden cursor-pointer flex flex-col justify-between transition-shadow hover:shadow-[0_14px_32px_rgba(23,21,23,0.08)]"
          >
            {/* Top Copy Block */}
            <div className="p-4 sm:p-6 flex flex-col items-start flex-1 min-h-[185px] md:min-h-[270px]">
              <span className="inline-block px-3 py-1 rounded-[20px] bg-[#D3FBEA] text-[#245D49] text-[11px] sm:text-[13px] font-medium">
                {post.category}
              </span>

              <h3 className="text-sm sm:text-base lg:text-[18px] font-extrabold text-[#171517] group-hover:text-[#A02362] leading-[1.7] my-3 transition-colors line-clamp-2">
                {post.title}
              </h3>

              <p className="hidden sm:block text-xs sm:text-[13px] text-[#595452] leading-[1.85] line-clamp-3">
                {post.excerpt}
              </p>

              <span className="mt-auto pt-3 inline-flex items-center gap-2 text-xs sm:text-sm font-extrabold text-[#A02362]">
                <span>مطالعه کنید</span>
                <ArrowLeft className="w-4 h-4 group-hover:-translate-x-1 transition-transform" />
              </span>
            </div>

            {/* Bottom Image */}
            <img
              src={post.image}
              alt={post.title}
              loading="lazy"
              decoding="async"
              className="w-full h-[174px] sm:h-[225px] lg:h-[260px] object-cover group-hover:scale-105 transition-transform duration-500"
            />
          </article>
        ))}
      </div>
    </section>
  );
};
