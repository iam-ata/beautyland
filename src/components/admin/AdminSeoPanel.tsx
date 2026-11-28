import React, { useMemo, useState } from 'react';
import {
  CheckCircle2,
  Download,
  ExternalLink,
  Plus,
  Search,
  Trash2,
} from 'lucide-react';
import { useStorefrontStore } from '@/stores/useStorefrontStore';
import { useToastStore } from '@/stores/useToastStore';
import { useRouter } from '@/context/RouterContext';
import {
  auditSeoSite,
  buildRobotsTxt,
  generateSitemapXml,
  SeoAuditItem,
} from '@/utils/seo';
import { paragraphsToRichHtml } from '@/utils/sanitizeRichHtml';
import { downloadTextFile, toFa } from '@/utils/formatters';
import {
  AdminPanel,
  EmptyState,
  FieldLabel,
  StatusBadge,
  ToggleSwitch,
} from './AdminPrimitives';
import { SeoAnalyzerBox, SeoPatch } from './editors/SeoAnalyzerBox';

export type SeoTab = 'audit' | 'editor' | 'technical';

interface AdminSeoPanelProps {
  view?: SeoTab;
}

export const AdminSeoPanel: React.FC<AdminSeoPanelProps> = ({
  view = 'audit',
}) => {
  const {
    seo,
    products,
    categories,
    blogPosts,
    customPages,
    updateSeo,
    upsertSeoPage,
    upsertCategory,
    upsertCustomPage,
    upsertProduct,
    upsertBlogPost,
    upsertRedirect,
    deleteRedirect,
  } = useStorefrontStore();
  const { showToast } = useToastStore();
  const { navigate, queryParams } = useRouter();

  const subTab = view;
  const [auditFilter, setAuditFilter] = useState<'all' | 'critical' | 'warning' | 'pass'>(
    'all'
  );
  const [auditQuery, setAuditQuery] = useState('');

  // Selected entity for Meta/SERP Editor
  const refFromUrl = queryParams.get('ref');
  const [selectedRef, setSelectedRef] = useState<string>(refFromUrl || 'page:/');
  const [newRedFrom, setNewRedFrom] = useState('');
  const [newRedTo, setNewRedTo] = useState('/shop');

  React.useEffect(() => {
    if (refFromUrl && refFromUrl !== selectedRef) {
      setSelectedRef(refFromUrl);
    }
  }, [refFromUrl]);

  const auditReport = useMemo(
    () => auditSeoSite(seo, products, blogPosts, customPages, categories),
    [seo, products, blogPosts, customPages, categories]
  );

  const filteredAudit = useMemo(() => {
    const q = auditQuery.trim().toLowerCase();
    return auditReport.items.filter((item) => {
      if (auditFilter !== 'all' && item.severity !== auditFilter) return false;
      if (q && !`${item.label} ${item.urlPath}`.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [auditReport.items, auditFilter, auditQuery]);

  const jumpToEdit = (item: SeoAuditItem) => {
    setSelectedRef(item.id);
    navigate(`/admin/seo/meta?ref=${encodeURIComponent(item.id)}`);
  };

  // Resolve currently edited SEO target (page / category / custompage / product / blog)
  const colonIdx = selectedRef.indexOf(':');
  const entityKind = colonIdx >= 0 ? selectedRef.slice(0, colonIdx) : selectedRef;
  const entityKey = colonIdx >= 0 ? selectedRef.slice(colonIdx + 1) : '';
  const activePage =
    entityKind === 'page' ? seo.pages.find((p) => p.path === entityKey) : undefined;
  const activeCategory =
    entityKind === 'category' ? categories.find((c) => c.id === entityKey) : undefined;
  const activeCustomPage =
    entityKind === 'custompage' ? customPages.find((cp) => cp.id === entityKey) : undefined;
  const activeProduct =
    entityKind === 'product' ? products.find((p) => p.id === entityKey) : undefined;
  const activePost =
    entityKind === 'blog' ? blogPosts.find((b) => b.id === entityKey) : undefined;

  const baseDomainClean = seo.baseDomain.replace(/\/+$/, '');

  const currentMeta = useMemo(() => {
    if (activePage) {
      return {
        label: activePage.label,
        entityType: 'page' as const,
        path: activePage.path,
        slug: activePage.path === '/' ? '' : activePage.path.replace(/^\//, ''),
        urlPathPrefix: activePage.path === '/' ? '' : '/',
        pageTitle: activePage.label,
        metaTitle: activePage.title,
        metaDescription: activePage.description,
        focusKeyword: activePage.focusKeyword,
        keywordSynonyms: activePage.keywordSynonyms || [],
        cornerstone: Boolean(activePage.cornerstone),
        canonicalUrl: activePage.canonical,
        seoRobots: activePage.robots,
        ogTitle: activePage.ogTitle || '',
        ogDescription: activePage.ogDescription || '',
        contentHtml: activePage.description || '',
        hasFeaturedImage: Boolean(activePage.ogImage || seo.defaultOgImage),
        fallbackDescription: activePage.description,
      };
    }
    if (activeCategory) {
      return {
        label: `دسته: ${activeCategory.title}`,
        entityType: 'category' as const,
        path: `/shop?category=${activeCategory.slug}`,
        slug: activeCategory.slug,
        urlPathPrefix: '/shop?category=',
        pageTitle: activeCategory.title,
        metaTitle: activeCategory.metaTitle || '',
        metaDescription: activeCategory.metaDescription || '',
        focusKeyword: activeCategory.focusKeyword || activeCategory.title,
        keywordSynonyms: activeCategory.keywordSynonyms || [],
        cornerstone: Boolean(activeCategory.cornerstone),
        canonicalUrl: activeCategory.canonicalUrl || '',
        seoRobots: activeCategory.seoRobots || 'index,follow',
        ogTitle: activeCategory.ogTitle || '',
        ogDescription: activeCategory.ogDescription || '',
        contentHtml: activeCategory.descriptionHtml || activeCategory.shortDesc || '',
        hasFeaturedImage: Boolean(activeCategory.coverImage || activeCategory.image),
        fallbackDescription: activeCategory.shortDesc || '',
      };
    }
    if (activeCustomPage) {
      const prefix =
        activeCustomPage.routeMode === 'routine' ? '/routine/' : '/page/';
      const combinedBlocks = activeCustomPage.blocks
        .map((b) => [b.title ? `<h2>${b.title}</h2>` : '', b.subtitle || '', b.body || ''].join('\n'))
        .join('\n');
      return {
        label: `برگه: ${activeCustomPage.title}`,
        entityType: 'page' as const,
        path: `${prefix}${activeCustomPage.slug}`,
        slug: activeCustomPage.slug,
        urlPathPrefix: prefix,
        pageTitle: activeCustomPage.title,
        metaTitle: activeCustomPage.metaTitle || '',
        metaDescription: activeCustomPage.metaDescription || '',
        focusKeyword: activeCustomPage.focusKeyword || '',
        keywordSynonyms: activeCustomPage.keywordSynonyms || [],
        cornerstone: Boolean(activeCustomPage.cornerstone),
        canonicalUrl: activeCustomPage.canonicalUrl || '',
        seoRobots: activeCustomPage.seoRobots || 'index,follow',
        ogTitle: '',
        ogDescription: '',
        contentHtml: combinedBlocks,
        hasFeaturedImage: activeCustomPage.blocks.some((b) => Boolean(b.imageUrl)),
        fallbackDescription: activeCustomPage.subtitle || '',
      };
    }
    if (activeProduct) {
      return {
        label: activeProduct.title,
        entityType: 'product' as const,
        path: `/product/${activeProduct.slug}`,
        slug: activeProduct.slug,
        urlPathPrefix: '/product/',
        pageTitle: activeProduct.title,
        metaTitle: activeProduct.metaTitle || '',
        metaDescription: activeProduct.metaDescription || '',
        focusKeyword: activeProduct.focusKeyword || activeProduct.brand,
        keywordSynonyms: activeProduct.keywordSynonyms || [],
        cornerstone: Boolean(activeProduct.cornerstone),
        canonicalUrl: activeProduct.canonicalUrl || '',
        seoRobots: activeProduct.seoRobots || 'index,follow',
        ogTitle: activeProduct.ogTitle || '',
        ogDescription: activeProduct.ogDescription || '',
        contentHtml: activeProduct.description || '',
        hasFeaturedImage: Boolean(activeProduct.thumbnail || activeProduct.images?.[0]),
        fallbackDescription: activeProduct.shortDescription || activeProduct.description,
      };
    }
    if (activePost) {
      return {
        label: activePost.title,
        entityType: 'blog' as const,
        path: `/blog/${activePost.slug}`,
        slug: activePost.slug,
        urlPathPrefix: '/blog/',
        pageTitle: activePost.title,
        metaTitle: activePost.metaTitle || '',
        metaDescription: activePost.metaDescription || '',
        focusKeyword: activePost.focusKeyword || activePost.category,
        keywordSynonyms: activePost.keywordSynonyms || [],
        cornerstone: Boolean(activePost.cornerstone),
        canonicalUrl: activePost.canonicalUrl || '',
        seoRobots: activePost.seoRobots || 'index,follow',
        ogTitle: activePost.ogTitle || '',
        ogDescription: activePost.ogDescription || '',
        contentHtml: activePost.bodyHtml || paragraphsToRichHtml(activePost.content || []),
        hasFeaturedImage: Boolean(activePost.image),
        fallbackDescription: activePost.excerpt || '',
      };
    }
    return null;
  }, [activePage, activeCategory, activeCustomPage, activeProduct, activePost, seo.defaultOgImage]);

  const patchActiveMeta = (updates: SeoPatch) => {
    if (activePage) {
      upsertSeoPage({
        ...activePage,
        title: updates.metaTitle ?? activePage.title,
        description: updates.metaDescription ?? activePage.description,
        focusKeyword: updates.focusKeyword ?? activePage.focusKeyword,
        keywordSynonyms: updates.keywordSynonyms ?? activePage.keywordSynonyms,
        cornerstone: updates.cornerstone ?? activePage.cornerstone,
        canonical: updates.canonicalUrl ?? activePage.canonical,
        robots: updates.seoRobots ?? activePage.robots,
        ogTitle: updates.ogTitle ?? activePage.ogTitle,
        ogDescription: updates.ogDescription ?? activePage.ogDescription,
      });
    } else if (activeCategory) {
      upsertCategory({
        ...activeCategory,
        ...updates,
      });
    } else if (activeCustomPage) {
      upsertCustomPage({
        ...activeCustomPage,
        metaTitle: updates.metaTitle ?? activeCustomPage.metaTitle,
        metaDescription: updates.metaDescription ?? activeCustomPage.metaDescription,
        focusKeyword: updates.focusKeyword ?? activeCustomPage.focusKeyword,
        keywordSynonyms: updates.keywordSynonyms ?? activeCustomPage.keywordSynonyms,
        cornerstone: updates.cornerstone ?? activeCustomPage.cornerstone,
        canonicalUrl: updates.canonicalUrl ?? activeCustomPage.canonicalUrl,
        seoRobots: updates.seoRobots ?? activeCustomPage.seoRobots,
        updatedAt: 'هم‌اکنون',
      });
    } else if (activeProduct) {
      upsertProduct({
        ...activeProduct,
        ...updates,
      });
    } else if (activePost) {
      upsertBlogPost({
        ...activePost,
        ...updates,
      });
    }
  };

  const robotsPreview = useMemo(() => buildRobotsTxt(seo), [seo]);
  const sitemapXml = useMemo(
    () => generateSitemapXml(seo, products, categories, blogPosts, customPages),
    [seo, products, categories, blogPosts, customPages]
  );

  return (
    <div className="space-y-5">
      {/* Tab 1: Live Site SEO Audit */}
      {subTab === 'audit' && (
        <div className="space-y-5">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-3.5">
            <div className="p-4 rounded-[14px] bg-white border border-[#EAE2E6] space-y-1">
              <span className="text-[11px] font-bold text-[#6D666A]">امتیاز کل سئو سایت</span>
              <p className="text-2xl font-black text-[#171517]">
                {toFa(auditReport.overallScore)} از ۱۰۰
              </p>
              <span className="text-[11px] text-[#595452]">
                محاسبه‌شده از {toFa(auditReport.items.length)} URL واقعی
              </span>
            </div>
            <button
              type="button"
              onClick={() => setAuditFilter('pass')}
              className="p-4 rounded-[14px] bg-[#EEFDF5] border border-[#B6E9CE] text-right space-y-1"
            >
              <span className="text-[11px] font-bold text-[#08794C]">صفحات استاندارد</span>
              <p className="text-2xl font-black text-[#08794C]">
                {toFa(auditReport.passCount)}
              </p>
              <span className="text-[11px] text-[#035A30]">عنوان و متای بهینه</span>
            </button>
            <button
              type="button"
              onClick={() => setAuditFilter('warning')}
              className="p-4 rounded-[14px] bg-[#FEF3C7] border border-[#FCD34D] text-right space-y-1"
            >
              <span className="text-[11px] font-bold text-[#92400E]">نیازمند بهبود</span>
              <p className="text-2xl font-black text-[#92400E]">
                {toFa(auditReport.warningCount)}
              </p>
              <span className="text-[11px] text-[#92400E]">هشدار طول عنوان/کلیدواژه</span>
            </button>
            <button
              type="button"
              onClick={() => setAuditFilter('critical')}
              className="p-4 rounded-[14px] bg-[#FEE2E2] border border-[#FCA5A5] text-right space-y-1"
            >
              <span className="text-[11px] font-bold text-[#B91C1C]">اشکال بحرانی</span>
              <p className="text-2xl font-black text-[#B91C1C]">
                {toFa(auditReport.criticalCount)}
              </p>
              <span className="text-[11px] text-[#B91C1C]">نیاز به اصلاح فوری</span>
            </button>
          </div>

          <AdminPanel
            title="نتایج بررسی زنده URLهای سایت، محصولات و بلاگ"
            subtitle="روی «اصلاح متا» کلیک کنید تا مستقیماً به ویرایشگر صفحه منتقل شوید"
          >
            <div className="flex flex-wrap items-center gap-3 pb-4">
              <div className="flex-1 min-w-[200px] relative">
                <Search
                  className="w-4 h-4 text-[#6D666A] absolute right-3 top-1/2 -translate-y-1/2"
                  aria-hidden="true"
                />
                <input
                  type="search"
                  aria-label="جستجوی URL در گزارش سئو"
                  placeholder="فیلتر بر اساس عنوان یا نشانی صفحه..."
                  value={auditQuery}
                  onChange={(e) => setAuditQuery(e.target.value)}
                  className="w-full h-10 rounded-[8px] border border-[#E5DDE1] bg-[#FCFAF8] pr-9 pl-3 text-xs"
                />
              </div>

              {(['all', 'critical', 'warning', 'pass'] as const).map((f) => (
                <button
                  key={f}
                  type="button"
                  onClick={() => setAuditFilter(f)}
                  className={`min-h-[38px] px-3 rounded-[8px] text-xs font-bold border ${
                    auditFilter === f
                      ? 'bg-[#171517] text-white border-[#171517]'
                      : 'bg-white text-[#595452] border-[#E5DDE1]'
                  }`}
                >
                  {f === 'all'
                    ? 'همه'
                    : f === 'critical'
                    ? 'بحرانی'
                    : f === 'warning'
                    ? 'هشدار'
                    : 'سالم'}
                </button>
              ))}
            </div>

            {filteredAudit.length === 0 ? (
              <EmptyState
                title="موردی با این فیلتر یافت نشد"
                description="برای مشاهده تمام صفحات، فیلتر را روی «همه» بگذارید."
                actionLabel="نمایش همه"
                onAction={() => {
                  setAuditFilter('all');
                  setAuditQuery('');
                }}
              />
            ) : (
              <div className="space-y-3">
                {filteredAudit.map((item) => (
                  <div
                    key={item.id}
                    className="p-4 rounded-[12px] border border-[#EAE2E6] bg-[#FCFAF8] flex flex-wrap items-start justify-between gap-4"
                  >
                    <div className="space-y-1.5 flex-1 min-w-[240px]">
                      <div className="flex items-center gap-2 flex-wrap">
                        <StatusBadge
                          tone={
                            item.severity === 'critical'
                              ? 'danger'
                              : item.severity === 'warning'
                              ? 'warning'
                              : 'success'
                          }
                          label={`امتیاز ${toFa(item.score)}`}
                        />
                        <strong className="text-xs sm:text-sm font-extrabold text-[#171517]">
                          {item.label}
                        </strong>
                      </div>
                      <p className="text-[11px] text-[#6D666A]" dir="ltr">
                        {item.urlPath} · Title: {toFa(item.titleLength)} · Desc:{' '}
                        {toFa(item.descLength)}
                      </p>
                      {item.issues.length > 0 ? (
                        <ul className="list-disc pr-5 text-[11px] text-[#595452] space-y-0.5 pt-1">
                          {item.issues.map((iss, idx) => (
                            <li key={idx}>{iss}</li>
                          ))}
                        </ul>
                      ) : (
                        <p className="text-[11px] font-bold text-[#08794C] flex items-center gap-1 pt-0.5">
                          <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>تمام شاخص‌های سئو داخلی این صفحه استاندارد است.</span>
                        </p>
                      )}
                    </div>

                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => navigate(item.urlPath)}
                        className="min-h-[36px] px-3 rounded-[8px] border border-[#E5DDE1] bg-white text-xs font-bold inline-flex items-center gap-1"
                      >
                        <span>مشاهده</span>
                        <ExternalLink className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => jumpToEdit(item)}
                        className="min-h-[36px] px-3.5 rounded-[8px] bg-[#9E1E5D] text-white text-xs font-bold"
                      >
                        اصلاح متا
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </AdminPanel>
        </div>
      )}

      {/* Tab 2: Live Meta & Google SERP Snippet Editor */}
      {subTab === 'editor' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          <AdminPanel
            className="lg:col-span-5"
            title="انتخاب صفحه، محصول یا مقاله"
            subtitle="تغییرات مستقیماً روی تگ‌های head زنده سایت اعمال می‌شوند"
          >
            <div className="space-y-4">
              <FieldLabel htmlFor="seo-target-sel" label="مسیر هدف برای ویرایش سئو">
                <select
                  id="seo-target-sel"
                  value={selectedRef}
                  onChange={(e) => setSelectedRef(e.target.value)}
                  className="w-full h-11 rounded-[8px] border border-[#E5DDE1] bg-[#FCFAF8] px-3 text-xs font-bold"
                >
                  <optgroup label="صفحات اصلی فروشگاه">
                    {seo.pages.map((p) => (
                      <option key={p.path} value={`page:${p.path}`}>
                        {p.label} ({p.path})
                      </option>
                    ))}
                  </optgroup>
                  <optgroup label="دسته‌بندی‌های فروشگاه">
                    {categories.map((c) => (
                      <option key={c.id} value={`category:${c.id}`}>
                        دسته: {c.title}
                      </option>
                    ))}
                  </optgroup>
                  <optgroup label="برگه‌های اختصاصی">
                    {customPages.map((cp) => (
                      <option key={cp.id} value={`custompage:${cp.id}`}>
                        برگه: {cp.title}
                      </option>
                    ))}
                  </optgroup>
                  <optgroup label="صفحات محصول">
                    {products.map((p) => (
                      <option key={p.id} value={`product:${p.id}`}>
                        محصول: {p.title}
                      </option>
                    ))}
                  </optgroup>
                  <optgroup label="مقالات وبلاگ">
                    {blogPosts.map((b) => (
                      <option key={b.id} value={`blog:${b.id}`}>
                        مقاله: {b.title}
                      </option>
                    ))}
                  </optgroup>
                </select>
              </FieldLabel>

              {currentMeta && (
                <div className="p-4 rounded-[12px] bg-white border border-[#EAE2E6] space-y-2">
                  <span className="text-[11px] font-bold text-[#6D666A]">
                    مسیر هدف فعال در سایت
                  </span>
                  <div className="space-y-1 pt-1">
                    <p dir="ltr" className="text-[11px] text-[#08794C] truncate text-right">
                      {currentMeta.canonicalUrl || `${baseDomainClean}${currentMeta.path}`}
                    </p>
                    <p className="text-sm sm:text-base font-bold text-[#0C4A8A] leading-snug line-clamp-2">
                      {currentMeta.metaTitle || currentMeta.pageTitle || 'عنوان تنظیم نشده'}
                    </p>
                    <p className="text-xs text-[#595452] leading-relaxed line-clamp-2">
                      {currentMeta.metaDescription ||
                        currentMeta.fallbackDescription ||
                        'توضیحات متا برای این صفحه وارد نشده است.'}
                    </p>
                  </div>
                </div>
              )}
            </div>
          </AdminPanel>

          <AdminPanel
            className="lg:col-span-7"
            title={currentMeta ? `تحلیلگر و ویرایش متاداده: ${currentMeta.label}` : 'ویرایش متا'}
            actions={
              currentMeta && (
                <button
                  type="button"
                  onClick={() => {
                    showToast('متاتگ‌های سئو با موفقیت در head زنده اعمال شد.', 'success');
                  }}
                  className="min-h-[36px] px-4 rounded-[8px] bg-[#9E1E5D] text-white text-xs font-bold"
                >
                  تایید و همگام‌سازی
                </button>
              )
            }
          >
            {currentMeta ? (
              <SeoAnalyzerBox
                idPrefix={`seo-central-${selectedRef}`}
                wrapInPanel={false}
                entityType={currentMeta.entityType}
                title={currentMeta.pageTitle}
                slug={currentMeta.slug}
                urlPathPrefix={currentMeta.urlPathPrefix}
                contentHtml={currentMeta.contentHtml}
                hasFeaturedImage={currentMeta.hasFeaturedImage}
                metaTitle={currentMeta.metaTitle}
                metaDescription={currentMeta.metaDescription}
                focusKeyword={currentMeta.focusKeyword}
                keywordSynonyms={currentMeta.keywordSynonyms}
                cornerstone={currentMeta.cornerstone}
                canonicalUrl={currentMeta.canonicalUrl}
                seoRobots={currentMeta.seoRobots}
                ogTitle={currentMeta.ogTitle}
                ogDescription={currentMeta.ogDescription}
                baseDomain={baseDomainClean}
                fallbackDescription={currentMeta.fallbackDescription}
                onChange={patchActiveMeta}
              />
            ) : (
              <EmptyState
                title="موردی انتخاب نشده"
                description="از فهرست سمت راست یک مسیر انتخاب کنید."
              />
            )}
          </AdminPanel>
        </div>
      )}

      {/* Tab 3: Technical SEO (JSON-LD Schema, AI Crawlers, Robots, Sitemap, 301 Redirects) */}
      {subTab === 'technical' && (
        <div className="space-y-5">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
            <AdminPanel
              className="lg:col-span-6"
              title="مدیریت اسکیمای ساختاریافته (Schema JSON-LD)"
              subtitle="اسکیماهای تاییدشده گوگل به‌صورت زنده در تگ اسکریپت صفحات تزریق می‌شوند"
            >
              <div className="space-y-2">
                <ToggleSwitch
                  id="sc-org"
                  label="اسکیما Organization (اطلاعات رسمی بیوتی لند)"
                  checked={seo.schemaEnabled.organization}
                  onChange={(val) =>
                    updateSeo((prev) => ({
                      ...prev,
                      schemaEnabled: { ...prev.schemaEnabled, organization: val },
                    }))
                  }
                />
                <ToggleSwitch
                  id="sc-prod"
                  label="اسکیما Product + Offer (قیمت ریالی و موجودی انبار)"
                  checked={seo.schemaEnabled.productOffer}
                  onChange={(val) =>
                    updateSeo((prev) => ({
                      ...prev,
                      schemaEnabled: { ...prev.schemaEnabled, productOffer: val },
                    }))
                  }
                />
                <ToggleSwitch
                  id="sc-art"
                  label="اسکیما Article (مقالات تخصصی وبلاگ)"
                  checked={seo.schemaEnabled.article}
                  onChange={(val) =>
                    updateSeo((prev) => ({
                      ...prev,
                      schemaEnabled: { ...prev.schemaEnabled, article: val },
                    }))
                  }
                />
                <ToggleSwitch
                  id="sc-bread"
                  label="اسکیما BreadcrumbList (مسیر راهنمای صفحات)"
                  checked={seo.schemaEnabled.breadcrumb}
                  onChange={(val) =>
                    updateSeo((prev) => ({
                      ...prev,
                      schemaEnabled: { ...prev.schemaEnabled, breadcrumb: val },
                    }))
                  }
                />
              </div>
            </AdminPanel>

            <AdminPanel
              className="lg:col-span-6"
              title="نقشه سایت (Sitemap.xml) و دسترسی ربات‌های AI"
              subtitle="کنترل خزنده‌های هوش مصنوعی و دانلود مستقیم فایل‌های فنی سئو"
              actions={
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      downloadTextFile('sitemap.xml', sitemapXml, 'application/xml');
                      showToast('فایل sitemap.xml تولید و دانلود شد.', 'success');
                    }}
                    className="min-h-[36px] px-3 rounded-[8px] bg-[#9E1E5D] text-white text-xs font-bold inline-flex items-center gap-1"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>sitemap.xml</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      downloadTextFile('robots.txt', robotsPreview, 'text/plain');
                      showToast('فایل robots.txt دانلود شد.', 'success');
                    }}
                    className="min-h-[36px] px-3 rounded-[8px] border border-[#E5DDE1] bg-white text-xs font-bold inline-flex items-center gap-1"
                  >
                    <Download className="w-3.5 h-3.5 text-[#08794C]" />
                    <span>robots.txt</span>
                  </button>
                </div>
              }
            >
              <div className="space-y-4">
                <div className="grid grid-cols-2 gap-3 text-xs">
                  {(
                    [
                      ['gptBot', 'اجازه به GPTBot (OpenAI)'],
                      ['googleExtended', 'اجازه به Google-Extended'],
                      ['claudeBot', 'اجازه به ClaudeBot'],
                      ['perplexityBot', 'اجازه به PerplexityBot'],
                    ] as const
                  ).map(([key, label]) => (
                    <label
                      key={key}
                      className="p-2.5 rounded-[8px] border border-[#EAE2E6] bg-[#FCFAF8] flex items-center gap-2 cursor-pointer font-bold"
                    >
                      <input
                        type="checkbox"
                        checked={seo.aiCrawlers[key]}
                        onChange={(e) =>
                          updateSeo((prev) => ({
                            ...prev,
                            aiCrawlers: { ...prev.aiCrawlers, [key]: e.target.checked },
                          }))
                        }
                      />
                      <span>{label}</span>
                    </label>
                  ))}
                </div>

                <div>
                  <span className="block text-[11px] font-bold text-[#6D666A] mb-1.5">
                    پیش‌نمایش زنده robots.txt تولیدشده:
                  </span>
                  <pre
                    dir="ltr"
                    className="p-3 rounded-[10px] bg-[#FCFAF8] border border-[#EAE2E6] text-[11px] text-left overflow-x-auto max-h-40 text-[#171517]"
                  >
                    {robotsPreview}
                  </pre>
                </div>
              </div>
            </AdminPanel>
          </div>

          <AdminPanel
            title="مدیریت ریدایرکت‌های ۳۰۱ زنده سایت"
            subtitle="تغییرمسیرهای فعال بلافاصله روی مسیرهای ورودی فروشگاه عمل می‌کنند (مثال: /perfumes ← /shop?category=fragrance)"
            actions={
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => navigate('/admin/seo/404')}
                  className="min-h-[34px] px-3 rounded-[8px] border border-[#E5DDE1] bg-white hover:border-[#9E1E5D] text-xs font-bold"
                >
                  پایش خطاهای ۴۰۴
                </button>
                <button
                  type="button"
                  onClick={() => navigate('/admin/seo/scripts')}
                  className="min-h-[34px] px-3 rounded-[8px] border border-[#E5DDE1] bg-white hover:border-[#9E1E5D] text-xs font-bold"
                >
                  اسکریپت‌ها و پیکسل
                </button>
              </div>
            }
          >
            <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 pb-4">
              <input
                type="text"
                dir="ltr"
                aria-label="مسیر مبدا ریدایرکت"
                placeholder="/old-path"
                value={newRedFrom}
                onChange={(e) => setNewRedFrom(e.target.value)}
                className="sm:col-span-5 h-10 rounded-[8px] border border-[#E5DDE1] bg-[#FCFAF8] px-3 text-xs text-left"
              />
              <input
                type="text"
                dir="ltr"
                aria-label="مسیر مقصد ریدایرکت"
                placeholder="/shop?category=skincare"
                value={newRedTo}
                onChange={(e) => setNewRedTo(e.target.value)}
                className="sm:col-span-5 h-10 rounded-[8px] border border-[#E5DDE1] bg-[#FCFAF8] px-3 text-xs text-left"
              />
              <button
                type="button"
                onClick={() => {
                  const cleanFrom = newRedFrom.trim();
                  const cleanTo = newRedTo.trim();
                  if (!cleanFrom.startsWith('/') || !cleanTo.startsWith('/')) {
                    showToast('هر دو مسیر باید با / شروع شوند.', 'warning');
                    return;
                  }
                  upsertRedirect({
                    id: `red-${Date.now()}`,
                    from: cleanFrom,
                    to: cleanTo,
                    active: true,
                  });
                  setNewRedFrom('');
                  showToast('قانون ریدایرکت ۳۰۱ اضافه و فعال شد.', 'success');
                }}
                className="sm:col-span-2 min-h-[40px] rounded-[8px] bg-[#9E1E5D] text-white text-xs font-bold inline-flex items-center justify-center gap-1"
              >
                <Plus className="w-4 h-4" />
                <span>افزودن</span>
              </button>
            </div>

            <div className="space-y-2">
              {seo.redirects.map((r) => (
                <div
                  key={r.id}
                  className="p-3 rounded-[10px] border border-[#EAE2E6] bg-[#FCFAF8] flex flex-wrap items-center justify-between gap-3 text-xs"
                >
                  <div className="flex items-center gap-2" dir="ltr">
                    <span className="font-bold text-[#171517]">{r.from}</span>
                    <span className="text-[#9E1E5D]">→</span>
                    <span className="text-[#08794C]">{r.to}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => upsertRedirect({ ...r, active: !r.active })}
                      className={`px-3 py-1 rounded-[8px] text-[11px] font-bold border ${
                        r.active
                          ? 'bg-[#EEFDF5] border-[#B6E9CE] text-[#08794C]'
                          : 'bg-white border-[#E5DDE1] text-[#595452]'
                      }`}
                    >
                      {r.active ? 'فعال (301)' : 'غیرفعال'}
                    </button>
                    <button
                      type="button"
                      aria-label={`حذف ریدایرکت ${r.from}`}
                      onClick={() => deleteRedirect(r.id)}
                      className="w-8 h-8 rounded-[8px] bg-[#FEE2E2] text-[#B91C1C] flex items-center justify-center"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </AdminPanel>
        </div>
      )}
    </div>
  );
};
