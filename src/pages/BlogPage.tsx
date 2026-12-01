import React, { useState, useMemo } from 'react';
import { Search, X, ArrowLeft, ArrowUpDown, ChevronDown, Check } from 'lucide-react';
import { useStorefrontStore } from '@/stores/useStorefrontStore';
import { isEntityPublished } from '@/services/scheduler';
import { Pagination } from '@/components/shop/Pagination';
import { useRouter } from '@/context/RouterContext';
import { toFa } from '@/utils/formatters';

type BlogSortOption = 'newest' | 'popular' | 'most-viewed' | 'quickest';

const SORT_LABELS: { id: BlogSortOption; label: string }[] = [
  { id: 'most-viewed', label: 'پربازدیدترین‌ها' },
  { id: 'newest', label: 'جدیدترین مقالات' },
  { id: 'popular', label: 'محبوب‌ترین‌ها' },
  { id: 'quickest', label: 'کوتاه‌ترین زمان مطالعه' },
];

export const BlogPage: React.FC = () => {
  const { blogPosts, cms } = useStorefrontStore();
  const blogCfg = cms.blogPage;
  const { navigate, queryParams } = useRouter();
  const [searchQuery, setSearchQuery] = useState('');
  const [sortOption, setSortOption] = useState<BlogSortOption>('most-viewed');
  const [sortOpen, setSortOpen] = useState(false);
  const [activeGuideIdx, setActiveGuideIdx] = useState(1);
  const [currentPage, setCurrentPage] = useState(1);

  const blogCategories = blogCfg.blogCategories?.length
    ? blogCfg.blogCategories
    : [
        { id: 'makeup', label: 'آرایش و زیبایی', terms: ['زیبایی', 'آرایش'], image: '/dow-assets/category-cover-makeup.webp' },
        { id: 'trends', label: 'ترندهای زیبایی', terms: ['ترند', 'زیبایی', 'پوست'], image: '/dow-assets/hero.webp' },
        { id: 'perfume', label: 'عطر و ادکلن', terms: ['عطر', 'ادکلن', 'زیبایی'], image: '/dow-assets/article-perfume.webp' },
        { id: 'hair', label: 'مراقبت از مو', terms: ['مو'], image: '/dow-assets/blog-hair.webp' },
        { id: 'hygiene', label: 'سلامت و بهداشت', terms: ['بهداشت', 'ضدآفتاب', 'سلامت'], image: '/dow-assets/category-cover-body.webp' },
        { id: 'skincare', label: 'مراقبت از پوست', terms: ['پوست'], image: '/dow-assets/article-skin.webp' },
      ];
  const selectedCategory = blogCategories.find((category) => category.id === queryParams.get('category')) || null;
  const selectedTag = queryParams.get('tag');


  const allArchivePosts = useMemo(() => {
    const base = blogPosts.filter((p) => isEntityPublished(p));
    const extended = [
      ...base,
      ...base.map((p, i) => ({
        ...p,
        id: `${p.id}-copy-${i}`,
        slug: p.slug,
      })),
      ...(base[0] ? [{ ...base[0], id: `${base[0].id}-tail` }] : []),
    ];

    let list = extended;
    if (searchQuery.trim()) {
      const q = searchQuery.trim().toLowerCase();
      list = list.filter(
        (p) =>
          p.title.toLowerCase().includes(q) ||
          p.excerpt.toLowerCase().includes(q) ||
          p.category.toLowerCase().includes(q)
      );
    }
    if (selectedCategory) {
      list = list.filter((p) =>
        selectedCategory.terms.some(
          (term) =>
            p.category.includes(term) ||
            p.title.includes(term) ||
            p.tags.some((t) => t.includes(term))
        )
      );
    }
    if (selectedTag) {
      list = list.filter((p) => p.tags.includes(selectedTag));
    }

    if (sortOption === 'newest') {
      list = [...list].reverse();
    } else if (sortOption === 'quickest') {
      list = [...list].sort((a, b) => (a.readTime || '8').localeCompare(b.readTime || '8'));
    }

    return list;
  }, [searchQuery, selectedCategory, selectedTag, sortOption, blogPosts]);

  const itemsPerPage = Math.max(1, Number(cms.siteSettings?.postsPerPage) || 9);
  const totalPages = Math.max(1, Math.ceil(allArchivePosts.length / itemsPerPage));
  const pagedPosts = allArchivePosts.slice(
    (currentPage - 1) * itemsPerPage,
    currentPage * itemsPerPage
  );

  const publishedBlogPosts = blogPosts.filter((p) => isEntityPublished(p));

  // Featured 3-Card Layout matching High fidelity - weblog - Desktop.png (1 tall right + 2 horizontal left)
  const featuredMainSource =
    publishedBlogPosts.find((p) => p.slug === blogCfg?.featuredMainPostSlug) ||
    publishedBlogPosts[1] ||
    publishedBlogPosts[0];
  const featuredMain = {
    ...featuredMainSource,
    title: blogCfg?.featuredMainPostTitle || 'روتین پوستی روزانه؛ از کجا شروع کنیم؟',
    excerpt:
      blogCfg?.featuredMainPostExcerpt ||
      'با مراحل اصلی مراقبت از پوست آشنا شوید و یک روتین ساده و مؤثر متناسب با نیاز پوست خود بسازید.',
    category: featuredMainSource?.category || 'مراقبت از پوست',
    image: blogCfg?.featuredMainImage || '/dow-assets/blog-water.webp',
  };

  const featuredSide = [
    {
      ...(publishedBlogPosts[2] || publishedBlogPosts[0]),
      title: 'آشنایی با ترکیبات مؤثر در محصولات مراقبت از پوست',
      excerpt:
        'از هیالورونیک اسید تا نیاسینامید؛ کاربرد ترکیبات محبوب محصولات پوستی را بهتر بشناسید.',
      category: 'مراقبت از پوست',
      readTime: '۸ دقیقه مطالعه',
      image: '/dow-assets/blog-water.webp',
    },
    {
      ...(publishedBlogPosts[3] || publishedBlogPosts[0]),
      title: 'چگونه موهایی سالم، درخشان و قوی داشته باشیم؟',
      excerpt:
        'با اصول مراقبت از مو، انتخاب محصولات مناسب و عادت‌هایی که به حفظ سلامت مو کمک می‌کنند آشنا شوید.',
      category: 'مراقبت از مو',
      readTime: '۷ دقیقه مطالعه',
      image: '/dow-assets/blog-hair.webp',
    },
  ];

  const choiceItems = useMemo(() => {
    const defaults = [
      {
        id: 'cl-1',
        title: 'راهنمای انتخاب محصولات مراقبت از پوست',
        desc: 'چگونه محصولات متناسب با نوع پوست و نیازهای آن را انتخاب کنیم؟',
        slug: 'skincare-routine',
      },
      {
        id: 'cl-2',
        title: 'راهنمای انتخاب عطر و ادکلن',
        desc: 'با شناخت رایحه‌ها، ماندگاری و سلیقه شخصی، عطر مناسب خود را پیدا کنید.',
        slug: 'perfume-longevity',
      },
      {
        id: 'cl-3',
        title: 'راهنمای انتخاب لوازم آرایشی',
        desc: 'محصولات آرایشی مناسب رنگ پوست، نوع پوست و سبک آرایش خود را بشناسید.',
        slug: 'summer-fragrance-guide',
      },
      {
        id: 'cl-4',
        title: 'راهنمای انتخاب محصولات مراقبت از مو',
        desc: 'با توجه به جنس، وضعیت و نیاز موهای خود محصولات مناسب را انتخاب کنید.',
        slug: 'hair-care-guide',
      },
    ];
    if (!blogCfg?.choiceLinks?.length) return defaults;
    return defaults.map((def, idx) => {
      const custom = blogCfg.choiceLinks[idx];
      return custom
        ? {
            id: custom.id || def.id,
            title: custom.title || def.title,
            desc: custom.desc || def.desc,
            slug: custom.slug || def.slug,
          }
        : def;
    });
  }, [blogCfg]);

  const isArchiveMode = Boolean(selectedCategory || selectedTag);
  const currentSortLabel =
    SORT_LABELS.find((s) => s.id === sortOption)?.label || 'پربازدیدترین‌ها';

  return (
    <div className="min-h-screen bg-[#FCFAF8] pb-16 text-right">
      {isArchiveMode ? (
        /* Category/Tag Archive Header (Matching posts archive - Desktop / Tablet / Mobile) */
        <div className="figma-glass sticky top-[58px] z-30 md:top-[64px]" data-blog-glass>
        <div className="figma-container space-y-4 pb-4 pt-6">
          <nav className="flex items-center gap-1.5 text-xs text-[#8E878A]">
            <button
              type="button"
              onClick={() => navigate('/')}
              className="hover:text-[#C03479]"
            >
              خانه
            </button>
            <span>‹</span>
            <button
              type="button"
              onClick={() => {
                navigate('/blog');
              }}
              className="hover:text-[#C03479]"
            >
              وبلاگ
            </button>
            <span>‹</span>
            <span className="text-[#171517] font-bold">
              دسته {selectedCategory?.label || selectedTag}
            </span>
          </nav>

          <div className="flex flex-wrap items-center justify-between gap-4">
            <h1 className="text-lg sm:text-2xl font-black text-[#171517]">
              دسته {selectedCategory?.label || selectedTag}
            </h1>

            <div className="flex items-center gap-4 text-xs relative">
              <span className="text-[#595452] font-bold">
                {toFa(allArchivePosts.length)} مقاله
              </span>

              <button
                type="button"
                onClick={() => setSortOpen((o) => !o)}
                className="inline-flex items-center gap-2 px-4 h-10 rounded-[10px] border border-[#C03479] bg-white text-[#C03479] font-bold hover:bg-[#FFF5FA] transition-colors"
              >
                <span>مرتب‌سازی بر اساس</span>
                <ArrowUpDown className="w-3.5 h-3.5" />
              </button>

              {sortOpen && (
                <div className="absolute left-0 top-12 z-40 w-52 bg-white rounded-[14px] border border-[#EFEAEF] shadow-[0_14px_34px_rgba(23,21,23,0.1)] p-2 space-y-1">
                  {SORT_LABELS.map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => {
                        setSortOption(opt.id);
                        setSortOpen(false);
                        setCurrentPage(1);
                      }}
                      className={`w-full px-3 py-2 rounded-lg text-xs text-right flex items-center justify-between transition-colors ${
                        sortOption === opt.id
                          ? 'bg-[#E7F8F0] text-[#08794C] font-bold'
                          : 'text-[#171517] hover:bg-[#FAF7F8]'
                      }`}
                    >
                      <span>{opt.label}</span>
                      {sortOption === opt.id && <Check className="w-3.5 h-3.5" />}
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Active Filters Chips Bar (Matching posts archive - Desktop.png) */}
          <div className="flex flex-wrap items-center gap-2 pt-1 text-xs">
            <span className="text-[#595452] font-medium ml-1">فیلترهای فعال:</span>
            <button
              type="button"
              onClick={() => setSortOption('newest')}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#D3FBEA] text-[#08794C] font-bold"
            >
              <X className="w-3 h-3" />
              <span>{currentSortLabel}</span>
            </button>
            <button
              type="button"
              onClick={() => {
                navigate('/blog');
                setSearchQuery('');
                setCurrentPage(1);
              }}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#FBE5EA] text-[#D83A52] font-bold"
            >
              <X className="w-3 h-3" />
              <span>حذف همه فیلترها</span>
            </button>
          </div>
        </div>
        </div>
      ) : (
        /* Main Weblog Hero + Dual-Concave Curved Ribbon + Featured + Choice Guide */
        <>
          <section className="figma-container pt-6 sm:pt-8 pb-8 sm:pb-10 relative">
            <div className="max-w-[840px] mx-auto relative">
              {/* Floating Decorative Lotus & Leaf Seal Badges Anchored to Hero Width */}
              <img
                src="/dow-assets/blog-lotus.png"
                alt=""
                aria-hidden="true"
                className="w-11 sm:w-14 h-auto object-contain absolute left-1 sm:left-0 top-6 sm:top-5 pointer-events-none select-none"
              />
              <img
                src="/dow-assets/blog-leaf.png"
                alt=""
                aria-hidden="true"
                className="w-12 sm:w-16 h-auto object-contain absolute right-1 sm:right-0 top-3 sm:top-20 pointer-events-none select-none"
              />

              <div className="max-w-[620px] mx-auto text-center space-y-4">
                <nav className="flex items-center justify-center gap-1.5 text-xs text-[#8E878A]">
                  <button
                    type="button"
                    onClick={() => navigate('/')}
                    className="hover:text-[#C03479]"
                  >
                    خانه
                  </button>
                  <span>‹</span>
                  <span className="text-[#171517] font-bold">وبلاگ</span>
                </nav>

                <h1 className="text-xl sm:text-[28px] font-black text-[#171517] leading-[1.5]">
                  {blogCfg?.heroTitle || 'تازه‌ترین دانستنی‌ها در'}{' '}
                  <span className="text-[#C03479]">
                    {blogCfg?.heroAccent || 'دنیای زیبایی'}
                  </span>
                </h1>

                <p className="text-xs sm:text-[13px] text-[#595452] leading-[1.9]">
                  {blogCfg?.heroSubtitle ||
                    'با جدیدترین مطالب آموزشی، راهنمای انتخاب محصولات آرایشی و بهداشتی و دنیای عطر و ادکلن همراه شوید و با آگاهی بیشتر از زیبایی و سلامت خود مراقبت کنید.'}
                </p>

                {/* Inline Bordered Search Input matching weblog_d_0.png */}
                <div className="max-w-[490px] mx-auto pt-2">
                  <div className="flex items-center h-12 rounded-[12px] bg-[#FCFAF8] border border-[#E5DDE1] focus-within:border-[#C03479] px-3.5 transition-colors">
                    <Search className="w-4 h-4 text-[#595452] ml-2.5 flex-shrink-0" />
                    <input
                      type="text"
                      value={searchQuery}
                      onChange={(e) => {
                        setSearchQuery(e.target.value);
                        setCurrentPage(1);
                      }}
                      placeholder={
                        blogCfg?.searchPlaceholder || 'دنبال چه مطلب آموزشی میگردی؟'
                      }
                      className="w-full bg-transparent text-xs text-[#171517] placeholder:text-[#8E878A] outline-none"
                    />
                    <button
                      type="button"
                      onClick={() => setSearchQuery('')}
                      aria-label="پاک کردن جستجو"
                      className="w-6 h-6 rounded-full bg-[#EFEAED] hover:bg-[#E2DCE0] flex items-center justify-center text-[#171517] flex-shrink-0 transition-colors"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </section>

          {/* Dual-Concave Waisted Magenta Category Ribbon matching weblog_d_0.png & weblog_m_0.png */}
          <section className="relative w-full bg-[#BC266E] text-white py-14 sm:py-16 overflow-hidden">
            {/* Top concave cream scoop */}
            <svg
              aria-hidden="true"
              viewBox="0 0 1440 52"
              preserveAspectRatio="none"
              className="absolute top-0 inset-x-0 w-full h-7 sm:h-11 pointer-events-none"
            >
              <path d="M0,0 Q720,52 1440,0 L1440,0 L0,0 Z" fill="#FCFAF8" />
            </svg>

            <div className="relative z-10 max-w-[1160px] mx-auto px-4 md:px-8 space-y-7 text-center">
              <div className="inline-block -rotate-2 border border-white/80 rounded-[6px] px-4 py-1 text-xs font-bold tracking-tight">
                • دسته‌بندی مطالب •
              </div>

              <div className="flex items-start justify-start sm:justify-center gap-5 sm:gap-9 overflow-x-auto no-scrollbar pb-1">
                {blogCategories.map((cat) => (
                  <button
                    key={`${cat.id}-${cat.label}`}
                    type="button"
                    onClick={() => {
                      setCurrentPage(1);
                      navigate(`/blog?category=${encodeURIComponent(cat.id)}`);
                    }}
                    className="flex flex-col items-center gap-2.5 group flex-shrink-0 w-[86px]"
                  >
                    <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-full overflow-hidden border-[2.5px] border-white group-hover:scale-105 transition-transform duration-100 ease-[var(--figma-ease-out)] bg-white/15 shadow-sm">
                      <img
                        src={cat.image}
                        alt={cat.label}
                        loading="lazy"
                        decoding="async"
                        className="w-full h-full object-cover"
                      />
                    </div>
                    <span className="text-[11px] sm:text-xs font-bold text-white whitespace-nowrap">
                      {cat.label}
                    </span>
                  </button>
                ))}
              </div>
            </div>

            {/* Bottom concave cream scoop */}
            <svg
              aria-hidden="true"
              viewBox="0 0 1440 52"
              preserveAspectRatio="none"
              className="absolute bottom-0 inset-x-0 w-full h-7 sm:h-11 pointer-events-none"
            >
              <path d="M0,52 Q720,0 1440,52 L1440,52 L0,52 Z" fill="#FCFAF8" />
            </svg>
          </section>

          {/* Featured Articles Section: Centered Heading + Tall Right Card + 2 Spacious Left Horizontal Cards */}
          <section className="figma-container pt-10 sm:pt-12 space-y-8">
            <div className="text-center max-w-[600px] mx-auto space-y-2">
              <h2 className="section-title-accent inline-flex text-lg sm:text-[22px] font-black text-[#171517]">
                <span>{blogCfg?.featuredHeadingMain || 'مقالات'}</span>
                <span className="text-[#C03479]">
                  {blogCfg?.featuredHeadingAccent || 'منتخب و پربازدید'}
                </span>
              </h2>
              <p className="text-xs text-[#595452]">
                {blogCfg?.featuredHeadingSubtitle ||
                  'محبوب‌ترین و کاربردی‌ترین مطالب وبلاگ را بخوانید و با تازه‌ترین نکات دنیای زیبایی و مراقبت آشنا شوید.'}
              </p>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
              {/* Featured Main Vertical Card (RIGHT on desktop: lg:col-span-5) */}
              <article
                onClick={() => navigate(`/blog/${featuredMain.slug}`)}
                className="lg:col-span-5 bg-white rounded-[18px] overflow-hidden border border-[#EFEAEF] hover:border-[#C03479]/50 p-5 cursor-pointer flex flex-col justify-between gap-4 group transition-all shadow-[0_6px_22px_rgba(23,21,23,0.03)]"
              >
                <div className="space-y-2 text-right">
                  <h3 className="text-sm sm:text-base font-extrabold text-[#171517] group-hover:text-[#C03479] leading-relaxed">
                    {featuredMain.title}
                  </h3>
                  <p className="text-xs text-[#595452] leading-[1.85] line-clamp-2">
                    {featuredMain.excerpt}
                  </p>
                </div>

                <div className="h-[220px] sm:h-[250px] rounded-[14px] overflow-hidden">
                  <img
                    src={featuredMain.image}
                    alt={featuredMain.title}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                  />
                </div>

                <div className="flex items-center justify-between gap-2 text-xs">
                  <span className="inline-block px-3 py-1 rounded-[20px] bg-[#D3FBEA] text-[#08794C] font-bold">
                    {featuredMain.category}
                  </span>
                  <span className="text-[11px] text-[#7A7477]">۸ دقیقه مطالعه</span>
                </div>
              </article>

              {/* 2 Equal-Height Horizontal Spacious Cards (LEFT on desktop: lg:col-span-7) — Image RIGHT, Text LEFT */}
              <div className="lg:col-span-7 grid grid-rows-2 gap-5">
                {featuredSide.map((art, i) => (
                  <article
                    key={i}
                    onClick={() => navigate(`/blog/${art.slug}`)}
                    className="bg-white rounded-[18px] border border-[#EFEAEF] hover:border-[#C03479]/50 p-4 sm:p-5 flex flex-col sm:flex-row items-stretch gap-5 cursor-pointer group transition-all shadow-[0_6px_22px_rgba(23,21,23,0.03)]"
                  >
                    <div className="w-full sm:w-52 h-44 sm:h-[184px] rounded-[14px] overflow-hidden flex-shrink-0">
                      <img
                        src={art.image}
                        alt={art.title}
                        loading="lazy"
                        decoding="async"
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                      />
                    </div>

                    <div className="flex-1 flex flex-col justify-center space-y-2.5 text-right">
                      <div className="flex items-center justify-between gap-2 text-xs">
                        <span className="inline-block px-3 py-1 rounded-[20px] bg-[#D3FBEA] text-[#08794C] font-bold">
                          {art.category}
                        </span>
                        <span className="text-[11px] text-[#7A7477]">{art.readTime}</span>
                      </div>

                      <h3 className="text-sm sm:text-base font-extrabold text-[#171517] group-hover:text-[#C03479] leading-relaxed">
                        {art.title}
                      </h3>

                      <p className="text-xs text-[#595452] leading-[1.85] line-clamp-2">
                        {art.excerpt}
                      </p>
                    </div>
                  </article>
                ))}
              </div>
            </div>
          </section>

          {/* Choice Guide Section ("انتخاب آگاهانه، خرید مطمئن") Unboxed directly on #FCFAF8 matching weblog_d_1..2.png */}
          <section className="figma-container pt-16 sm:pt-20">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
              {/* Bento Collage Mosaic (RIGHT column on Desktop: lg:col-span-5 lg:order-1) */}
              <div className="lg:col-span-5 lg:order-1 flex justify-center">
                <img
                  src={blogCfg.choiceImage || "/dow-assets/blog-choice-collage.png"}
                  alt="راهنمای انتخاب محصولات زیبایی"
                  loading="lazy"
                  decoding="async"
                  className="w-full max-w-[490px] h-auto object-contain select-none"
                />
              </div>

              {/* Guide Interactive List (LEFT column on Desktop: lg:col-span-7 lg:order-2) */}
              <div className="lg:col-span-7 lg:order-2 space-y-6">
                <div className="space-y-2">
                  <h2 className="text-lg sm:text-2xl font-black text-[#171517]">
                    {blogCfg?.choiceTitle || 'انتخاب آگاهانه،'}{' '}
                    <span className="text-[#C03479]">
                      {blogCfg?.choiceAccent || 'خرید مطمئن'}
                    </span>
                  </h2>
                  <p className="text-xs sm:text-[13px] text-[#595452] leading-[1.9]">
                    {blogCfg?.choiceSubtitle ||
                      'قبل از خرید محصولات آرایشی، بهداشتی و عطر، اطلاعات لازم را کسب کنید و با شناخت بهتر نیازهای خود، انتخاب هوشمندانه‌تری داشته باشید.'}
                  </p>
                </div>

                <div className="divide-y divide-[#EAE2E6]">
                  {choiceItems.map((guide, idx) => {
                    const isHighlighted = activeGuideIdx === idx;
                    return (
                      <button
                        key={guide.id}
                        type="button"
                        onMouseEnter={() => setActiveGuideIdx(idx)}
                        onClick={() => {
                          setActiveGuideIdx(idx);
                          const category = ['skincare', 'perfume', 'makeup', 'hair'][idx];
                          const terms = blogCategories.find((item) => item.id === category)?.terms || [];
                          const exact = publishedBlogPosts.find((post) => post.slug === guide.slug);
                          const related = publishedBlogPosts.find((post) => terms.some((term) => post.category.includes(term)));
                          const target = exact || related;
                          navigate(target ? '/blog/' + target.slug : '/blog?category=' + category);
                        }}
                        className={`w-full px-4 py-4 flex items-center justify-between gap-4 text-right rounded-[12px] transition-colors ${
                          isHighlighted ? 'bg-[#E7F8F0]' : 'hover:bg-[#FAF6F8]'
                        }`}
                      >
                        <div className="flex items-center gap-3.5 min-w-0">
                          <img
                            src={`/dow-assets/blog-guide-${(idx % 4) + 1}.png`}
                            alt=""
                            className="w-11 h-11 object-contain flex-shrink-0"
                          />
                          <div className="space-y-1 min-w-0">
                            <span className="block text-xs sm:text-sm font-extrabold text-[#171517]">
                              {guide.title}
                            </span>
                            <span className="block text-[11px] sm:text-xs text-[#595452] truncate">
                              {guide.desc}
                            </span>
                          </div>
                        </div>

                        <ArrowLeft
                          className={`w-4 h-4 flex-shrink-0 transition-transform ${
                            isHighlighted ? 'text-[#08794C] -translate-x-1' : 'text-[#595452]'
                          }`}
                        />
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          </section>
        </>
      )}

      {/* All Articles Grid (Soft Gray Band when in Weblog mode matching weblog_d_2.png) */}
      <section
        id="blog-archive-top"
        className={`mt-14 ${isArchiveMode ? '' : 'bg-[#F5F4F5] py-12 sm:py-14'}`}
      >
        <div className="figma-container space-y-6">
          {!isArchiveMode && (
            <div className="flex flex-wrap items-center justify-between gap-4">
              <h2 className="section-title-accent text-lg sm:text-[22px] font-black text-[#171517]">
                <span>{blogCfg?.allPostsHeadingMain || 'همه مقاله‌ها'}</span>
                <span className="text-[#C03479]">
                  {blogCfg?.allPostsHeadingAccent || 'بیوتی‌لند'}
                </span>
              </h2>

              <div className="relative">
                <button
                  type="button"
                  onClick={() => setSortOpen((o) => !o)}
                  className="hidden sm:inline-flex items-center gap-2 text-xs font-bold text-[#595452] hover:text-[#C03479] bg-white px-3.5 h-9 rounded-[10px] border border-[#E5DDE1]"
                >
                  <ArrowUpDown className="w-3.5 h-3.5 text-[#C03479]" />
                  <span>{currentSortLabel}</span>
                  <ChevronDown className="w-3.5 h-3.5" />
                </button>

                {sortOpen && (
                  <div className="absolute left-0 top-11 z-40 w-48 bg-white rounded-[12px] border border-[#EFEAEF] shadow-lg p-1.5 space-y-0.5">
                    {SORT_LABELS.map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => {
                          setSortOption(opt.id);
                          setSortOpen(false);
                        }}
                        className={`w-full px-3 py-2 rounded-lg text-xs text-right flex items-center justify-between ${
                          sortOption === opt.id
                            ? 'bg-[#E7F8F0] text-[#08794C] font-bold'
                            : 'text-[#171517] hover:bg-[#FAF7F8]'
                        }`}
                      >
                        <span>{opt.label}</span>
                        {sortOption === opt.id && <Check className="w-3.5 h-3.5" />}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          {pagedPosts.length === 0 ? (
            <div className="p-12 text-center bg-white rounded-2xl border border-[#EFEAEF] space-y-3">
              <p className="text-sm font-bold text-[#171517]">
                مقاله‌ای مطابق جستجوی شما یافت نشد.
              </p>
              <button
                type="button"
                onClick={() => {
                  setSearchQuery('');
                  navigate('/blog');
                }}
                className="px-5 py-2 rounded-lg bg-[#C03479] text-white text-xs font-bold"
              >
                نمایش همه مقالات
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5 md:gap-6">
              {pagedPosts.map((post) => (
                <article
                  key={post.id}
                  onClick={() => navigate(`/blog/${post.slug}`)}
                  className="group bg-white rounded-[16px] overflow-hidden cursor-pointer flex flex-col justify-between transition-shadow hover:shadow-[0_14px_32px_rgba(23,21,23,0.08)] border border-[#EFEAEF]"
                >
                  <div className="p-5 sm:p-6 flex flex-col items-start flex-1 min-h-[215px]">
                    <span className="inline-block px-3.5 py-1 rounded-[20px] bg-[#D3FBEA] text-[#08794C] text-xs font-bold">
                      {post.category}
                    </span>

                    <h3 className="text-sm sm:text-base font-extrabold text-[#171517] group-hover:text-[#A02362] leading-[1.7] my-3 transition-colors line-clamp-2">
                      {post.title}
                    </h3>

                    <p className="text-xs text-[#595452] leading-[1.85] line-clamp-2">
                      {post.excerpt}
                    </p>

                    <span className="mt-auto pt-4 inline-flex items-center gap-2 text-xs font-extrabold text-[#A02362]">
                      <span>مطالعه کنید</span>
                      <ArrowLeft className="w-4 h-4 group-hover:-translate-x-1 transition-transform" />
                    </span>
                  </div>

                  <img
                    src={post.image}
                    alt={post.title}
                    loading="lazy"
                    decoding="async"
                    className="w-full h-[210px] sm:h-[235px] object-cover group-hover:scale-105 transition-transform duration-500"
                  />
                </article>
              ))}
            </div>
          )}

          <Pagination
            currentPage={currentPage}
            totalPages={totalPages}
            onPageChange={setCurrentPage}
            scrollTargetId="blog-archive-top"
          />
        </div>
      </section>
    </div>
  );
};
