import { BlogPost, Category, CustomPage, Product, SeoSettings } from '@/types';
import { isEntityPublished } from '@/services/scheduler';
import { extractPlainText } from './sanitizeRichHtml';

export type AuditSeverity = 'pass' | 'warning' | 'critical';

export interface SeoAuditItem {
  id: string;
  entityType: 'page' | 'product' | 'blog' | 'category';
  entityId: string;
  label: string;
  urlPath: string;
  score: number;
  severity: AuditSeverity;
  issues: string[];
  titleLength: number;
  descLength: number;
}

export interface SeoAuditReport {
  overallScore: number;
  criticalCount: number;
  warningCount: number;
  passCount: number;
  items: SeoAuditItem[];
}

export type SeoCheckStatus = 'pass' | 'warning' | 'fail';

export interface SeoCheckItem {
  id: string;
  category: 'basic' | 'content' | 'synonyms' | 'readability';
  label: string;
  status: SeoCheckStatus;
  detail: string;
}

export interface EntitySeoInput {
  entityType: 'page' | 'product' | 'blog' | 'category';
  title: string;
  metaTitle: string;
  metaDescription: string;
  slug: string;
  contentHtml: string;
  focusKeyword: string;
  keywordSynonyms?: string[];
  cornerstone?: boolean;
  hasFeaturedImage?: boolean;
}

export interface EntitySeoAnalysis {
  seoScore: number;
  readabilityScore: number;
  combinedScore: number;
  wordCount: number;
  readingMinutes: number;
  keywordDensityPct: number;
  internalLinksCount: number;
  externalLinksCount: number;
  h2Count: number;
  h3Count: number;
  coveredSynonyms: string[];
  missingSynonyms: string[];
  checks: SeoCheckItem[];
}

const escapeRegex = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const countPhraseOccurrences = (haystackLower: string, phraseLower: string): number => {
  if (!phraseLower.trim() || !haystackLower) return 0;
  const re = new RegExp(escapeRegex(phraseLower.trim()), 'gi');
  return (haystackLower.match(re) || []).length;
};

export const analyzeEntitySeo = (input: EntitySeoInput): EntitySeoAnalysis => {
  const checks: SeoCheckItem[] = [];
  const plainText = extractPlainText(input.contentHtml || '');
  const plainLower = plainText.toLowerCase();
  const words = plainText ? plainText.split(/\s+/).filter(Boolean) : [];
  const wordCount = words.length;
  const readingMinutes = Math.max(1, Math.ceil(wordCount / 180));

  const cleanTitle = (input.metaTitle || input.title || '').trim();
  const cleanTitleLower = cleanTitle.toLowerCase();
  const cleanDesc = (input.metaDescription || '').trim();
  const cleanDescLower = cleanDesc.toLowerCase();
  const kw = (input.focusKeyword || '').trim();
  const kwLower = kw.toLowerCase();
  const slugLower = decodeURIComponent(input.slug || '').toLowerCase();

  // Extract structural signals from HTML
  const h2Matches = (input.contentHtml || '').match(/<h2\b[^>]*>([\s\S]*?)<\/h2>/gi) || [];
  const h3Matches = (input.contentHtml || '').match(/<h3\b[^>]*>([\s\S]*?)<\/h3>/gi) || [];
  const headingTextLower = [...h2Matches, ...h3Matches]
    .map((h) => extractPlainText(h).toLowerCase())
    .join(' ');
  const h2Count = h2Matches.length;
  const h3Count = h3Matches.length;

  const hrefMatches = Array.from(
    (input.contentHtml || '').matchAll(/href=["']([^"']+)["']/gi)
  ).map((m) => m[1]);
  const internalLinksCount = hrefMatches.filter(
    (u) => u.startsWith('/') || u.includes('beautyland')
  ).length;
  const externalLinksCount = hrefMatches.filter(
    (u) => /^https?:\/\//i.test(u) && !u.includes('beautyland')
  ).length;
  const hasBodyImage = /<img\b/i.test(input.contentHtml || '');

  // Keyword density & placement
  const kwOccurrences = countPhraseOccurrences(plainLower, kwLower);
  const kwWordCount = kw ? kw.split(/\s+/).filter(Boolean).length : 0;
  const keywordDensityPct =
    wordCount > 0 && kwWordCount > 0
      ? Number((((kwOccurrences * kwWordCount) / wordCount) * 100).toFixed(1))
      : 0;

  const first100WordsLower = words.slice(0, 100).join(' ').toLowerCase();

  let seoScore = 100;

  // 1. Focus keyword defined
  if (!kw) {
    checks.push({
      id: 'kw-missing',
      category: 'basic',
      label: 'کلمه کلیدی کانونی (Focus Keyword)',
      status: 'fail',
      detail: 'هنوز کلمه کلیدی کانونی تنظیم نشده است.',
    });
    seoScore -= 18;
  } else {
    // Keyword in Title + position bonus
    if (cleanTitleLower.includes(kwLower)) {
      const idx = cleanTitleLower.indexOf(kwLower);
      const nearStart = idx <= Math.max(20, Math.floor(cleanTitle.length * 0.45));
      checks.push({
        id: 'kw-title',
        category: 'basic',
        label: 'حضور کلمه کلیدی در عنوان سئو',
        status: nearStart ? 'pass' : 'warning',
        detail: nearStart
          ? `عالی؛ کلمه «${kw}» در بخش ابتدایی عنوان دیده می‌شود.`
          : `کلمه «${kw}» در عنوان هست؛ بهتر است به ابتدای تیتر نزدیک‌تر باشد.`,
      });
      if (!nearStart) seoScore -= 3;
    } else {
      checks.push({
        id: 'kw-title',
        category: 'basic',
        label: 'حضور کلمه کلیدی در عنوان سئو',
        status: 'fail',
        detail: `کلمه کلیدی «${kw}» در عنوان سئو (Meta Title) وجود ندارد.`,
      });
      seoScore -= 12;
    }

    // Keyword in Meta Description
    if (cleanDescLower.includes(kwLower)) {
      checks.push({
        id: 'kw-desc',
        category: 'basic',
        label: 'حضور کلمه کلیدی در توضیحات متا',
        status: 'pass',
        detail: `عبارت «${kw}» به‌درستی در Meta Description به‌کار رفته است.`,
      });
    } else {
      checks.push({
        id: 'kw-desc',
        category: 'basic',
        label: 'حضور کلمه کلیدی در توضیحات متا',
        status: 'warning',
        detail: `کلمه «${kw}» در توضیحات متا نیست تا در نتایج گوگل Bold شود.`,
      });
      seoScore -= 8;
    }

    // Keyword in URL Slug
    const kwSlugCandidate = kwLower.replace(/\s+/g, '-');
    if (slugLower.includes(kwLower) || slugLower.includes(kwSlugCandidate)) {
      checks.push({
        id: 'kw-slug',
        category: 'basic',
        label: 'حضور کلمه کلیدی در نشانی (URL)',
        status: 'pass',
        detail: 'نامک صفحه (Slug) هم‌راستا با کلمه کلیدی تنظیم شده است.',
      });
    } else {
      checks.push({
        id: 'kw-slug',
        category: 'basic',
        label: 'حضور کلمه کلیدی در نشانی (URL)',
        status: 'warning',
        detail: 'پیشنهاد می‌شود کلمه کلیدی یا معادل انگلیسی آن در نامک URL باشد.',
      });
      seoScore -= 4;
    }

    // Keyword in intro (100 first words)
    if (wordCount > 0 && first100WordsLower.includes(kwLower)) {
      checks.push({
        id: 'kw-intro',
        category: 'content',
        label: 'کلمه کلیدی در پاراگراف اول',
        status: 'pass',
        detail: 'عبارت هدف در ۱۰۰ کلمه ابتدایی متن به کار رفته است.',
      });
    } else if (wordCount > 0) {
      checks.push({
        id: 'kw-intro',
        category: 'content',
        label: 'کلمه کلیدی در پاراگراف اول',
        status: 'warning',
        detail: `بهتر است کلمه «${kw}» در همان جملات آغازین صفحه بیاید.`,
      });
      seoScore -= 6;
    }

    // Keyword density (0.5% - 2.5% optimal)
    if (wordCount >= 40) {
      if (keywordDensityPct < 0.4) {
        checks.push({
          id: 'kw-density',
          category: 'content',
          label: 'تراکم کلمه کلیدی (Keyword Density)',
          status: 'warning',
          detail: `تراکم فعلی ${keywordDensityPct}٪ کم است (محدوده استاندارد ۰.۵٪ تا ۲.۵٪).`,
        });
        seoScore -= 5;
      } else if (keywordDensityPct > 3.5) {
        checks.push({
          id: 'kw-density',
          category: 'content',
          label: 'تراکم کلمه کلیدی (جلوگیری از Stuffing)',
          status: 'fail',
          detail: `تراکم ${keywordDensityPct}٪ بیش از حد است و ممکن است گوگل آن را تکراری ببیند.`,
        });
        seoScore -= 10;
      } else {
        checks.push({
          id: 'kw-density',
          category: 'content',
          label: 'تراکم متعادل کلمه کلیدی',
          status: 'pass',
          detail: `تراکم ${keywordDensityPct}٪ (${kwOccurrences} بار تکرار) در بازه طبیعی و ایده‌آل است.`,
        });
      }
    }

    // Keyword in subheadings
    if (h2Count + h3Count > 0) {
      const kwInSub = headingTextLower.includes(kwLower);
      checks.push({
        id: 'kw-headings',
        category: 'content',
        label: 'استفاده از کلمه کلیدی در زیرتیترها (H2/H3)',
        status: kwInSub ? 'pass' : 'warning',
        detail: kwInSub
          ? 'کلمه کلیدی در حداقل یکی از تیترهای فرعی متن وجود دارد.'
          : 'در یکی از زیرتیترهای H2/H3 از کلمه کلیدی یا مترادف آن استفاده کنید.',
      });
      if (!kwInSub) seoScore -= 4;
    }
  }

  // Title & Meta Description lengths
  if (!cleanTitle) {
    checks.push({
      id: 'title-len',
      category: 'basic',
      label: 'طول عنوان سئو (Meta Title)',
      status: 'fail',
      detail: 'عنوان سئو خالی است.',
    });
    seoScore -= 18;
  } else if (cleanTitle.length < 30 || cleanTitle.length > 70) {
    checks.push({
      id: 'title-len',
      category: 'basic',
      label: 'طول عنوان سئو (Meta Title)',
      status: 'warning',
      detail: `${cleanTitle.length} کاراکتر (طول بهینه در گوگل ۴۰ تا ۶۵ کاراکتر است).`,
    });
    seoScore -= 6;
  } else {
    checks.push({
      id: 'title-len',
      category: 'basic',
      label: 'طول عنوان سئو (Meta Title)',
      status: 'pass',
      detail: `طول عنوان (${cleanTitle.length} کاراکتر) بدون بریدگی در نتایج گوگل نمایش می‌یابد.`,
    });
  }

  if (!cleanDesc) {
    checks.push({
      id: 'desc-len',
      category: 'basic',
      label: 'طول توضیحات متا (Meta Description)',
      status: 'fail',
      detail: 'توضیحات متا هنوز نوشته نشده است.',
    });
    seoScore -= 16;
  } else if (cleanDesc.length < 80 || cleanDesc.length > 168) {
    checks.push({
      id: 'desc-len',
      category: 'basic',
      label: 'طول توضیحات متا (Meta Description)',
      status: 'warning',
      detail: `${cleanDesc.length} کاراکتر (مطلوب: ۱۱۰ تا ۱۶۰ کاراکتر).`,
    });
    seoScore -= 6;
  } else {
    checks.push({
      id: 'desc-len',
      category: 'basic',
      label: 'طول توضیحات متا (Meta Description)',
      status: 'pass',
      detail: `طول توضیحات متا (${cleanDesc.length} کاراکتر) استاندارد است.`,
    });
  }

  // Synonyms Coverage (Yoast / RankMath semantic SEO)
  const cleanSynonyms = (input.keywordSynonyms || [])
    .map((s) => s.trim())
    .filter(Boolean);
  const fullCorpusLower = `${cleanTitleLower} ${cleanDescLower} ${plainLower}`;
  const coveredSynonyms = cleanSynonyms.filter((syn) =>
    fullCorpusLower.includes(syn.toLowerCase())
  );
  const missingSynonyms = cleanSynonyms.filter(
    (syn) => !fullCorpusLower.includes(syn.toLowerCase())
  );

  if (cleanSynonyms.length === 0) {
    checks.push({
      id: 'syn-empty',
      category: 'synonyms',
      label: 'مترادف‌ها و کلمات کلیدی مرتبط (LSI)',
      status: 'warning',
      detail: 'حداقل ۱ تا ۳ مترادف یا عبارت مرتبط به سبک Yoast/RankMath اضافه کنید.',
    });
    seoScore -= 4;
  } else if (missingSynonyms.length === 0) {
    checks.push({
      id: 'syn-coverage',
      category: 'synonyms',
      label: 'پوشش مترادف‌های کلیدی در متن',
      status: 'pass',
      detail: `هر ${cleanSynonyms.length} مترادف ثبت‌شده به‌طور طبیعی در محتوا یا متا پوشش داده شده‌اند.`,
    });
  } else {
    checks.push({
      id: 'syn-coverage',
      category: 'synonyms',
      label: 'پوشش مترادف‌های کلیدی در متن',
      status: 'warning',
      detail: `${coveredSynonyms.length} از ${cleanSynonyms.length} مترادف در متن استفاده شده (عبارت‌های غایب: ${missingSynonyms.join('، ')}).`,
    });
    seoScore -= 5;
  }

  // Content Depth + Links + Media
  const minWordFloor = input.cornerstone
    ? 600
    : input.entityType === 'blog'
    ? 300
    : input.entityType === 'product'
    ? 100
    : 80;

  if (wordCount >= minWordFloor) {
    checks.push({
      id: 'word-count',
      category: 'content',
      label: input.cornerstone ? 'عمق محتوای ستون فقرات (Cornerstone)' : 'عمق محتوای متنی',
      status: 'pass',
      detail: `${wordCount} کلمه تولید شده که حداقل پوشش موضوعی (${minWordFloor} کلمه) را تامین می‌کند.`,
    });
  } else {
    checks.push({
      id: 'word-count',
      category: 'content',
      label: input.cornerstone ? 'عمق محتوای ستون فقرات (Cornerstone)' : 'عمق محتوای متنی',
      status: wordCount === 0 ? 'fail' : 'warning',
      detail: `${wordCount} کلمه ثبت شده؛ برای پوشش کامل موضوع حداقل ${minWordFloor} کلمه توصیه می‌شود.`,
    });
    seoScore -= wordCount === 0 ? 12 : 6;
  }

  if (internalLinksCount > 0) {
    checks.push({
      id: 'internal-links',
      category: 'content',
      label: 'لینک‌سازی داخلی (Internal Linking)',
      status: 'pass',
      detail: `${internalLinksCount} لینک داخلی به محصولات یا دسته‌بندی‌های فروشگاه وجود دارد.`,
    });
  } else {
    checks.push({
      id: 'internal-links',
      category: 'content',
      label: 'لینک‌سازی داخلی (Internal Linking)',
      status: 'warning',
      detail: 'هنوز لینک داخلی یا باکس CTA به صفحات فروشگاه در متن درج نشده است.',
    });
    seoScore -= 5;
  }

  if (input.hasFeaturedImage || hasBodyImage) {
    checks.push({
      id: 'media-check',
      category: 'content',
      label: 'تصاویر و رسانه صفحه',
      status: 'pass',
      detail: 'تصویر شاخص یا تصویر داخل محتوا تنظیم شده است.',
    });
  } else {
    checks.push({
      id: 'media-check',
      category: 'content',
      label: 'تصاویر و رسانه صفحه',
      status: 'fail',
      detail: 'هیچ تصویری برای صفحه تنظیم نشده است.',
    });
    seoScore -= 8;
  }

  // Readability checks (Clean scannability indicators)
  let readabilityScore = 100;
  if (wordCount > 120 && h2Count + h3Count === 0) {
    checks.push({
      id: 'read-headings',
      category: 'readability',
      label: 'سلسله‌مراتب زیرتیترها (H2 / H3)',
      status: 'warning',
      detail: 'برای متن‌های بیش از ۱۲۰ کلمه از زیرتیتر H2 یا H3 جهت اسکن‌پذیری استفاده کنید.',
    });
    readabilityScore -= 18;
  } else if (h2Count + h3Count > 0) {
    checks.push({
      id: 'read-headings',
      category: 'readability',
      label: 'سلسله‌مراتب زیرتیترها (H2 / H3)',
      status: 'pass',
      detail: `${h2Count + h3Count} زیرتیتر ساختارمند در متن وجود دارد.`,
    });
  }

  const pBlocks = (input.contentHtml || '').match(/<p\b[^>]*>([\s\S]*?)<\/p>/gi) || [];
  const longParagraphExists = pBlocks.some(
    (p) => extractPlainText(p).split(/\s+/).filter(Boolean).length > 120
  );
  if (longParagraphExists) {
    checks.push({
      id: 'read-para',
      category: 'readability',
      label: 'طول پاراگراف‌ها',
      status: 'warning',
      detail: 'یک یا چند پاراگراف بیش از ۱۲۰ کلمه هستند؛ آن‌ها را به بخش‌های کوتاه‌تر بشکنید.',
    });
    readabilityScore -= 15;
  } else if (wordCount > 20) {
    checks.push({
      id: 'read-para',
      category: 'readability',
      label: 'طول پاراگراف‌ها',
      status: 'pass',
      detail: 'طول پاراگراف‌ها استاندارد و خوانا است.',
    });
  }

  const sentences = plainText.split(/[.!؟?\n]+/).filter((s) => s.trim().length > 0);
  const avgWordsPerSentence = sentences.length > 0 ? wordCount / sentences.length : 0;
  if (avgWordsPerSentence > 28) {
    checks.push({
      id: 'read-sent',
      category: 'readability',
      label: 'روانی و کوتاهی جملات',
      status: 'warning',
      detail: `میانگین طول جملات (${Math.round(avgWordsPerSentence)} کلمه) کمی طولانی است.`,
    });
    readabilityScore -= 12;
  } else if (wordCount > 20) {
    checks.push({
      id: 'read-sent',
      category: 'readability',
      label: 'روانی و کوتاهی جملات',
      status: 'pass',
      detail: 'طول جملات متعادل و برای کاربر وب خوش‌خوان است.',
    });
  }

  const finalSeo = Math.max(0, Math.min(100, seoScore));
  const finalReadability = Math.max(0, Math.min(100, readabilityScore));
  const combinedScore = Math.round(finalSeo * 0.75 + finalReadability * 0.25);

  return {
    seoScore: finalSeo,
    readabilityScore: finalReadability,
    combinedScore,
    wordCount,
    readingMinutes,
    keywordDensityPct,
    internalLinksCount,
    externalLinksCount,
    h2Count,
    h3Count,
    coveredSynonyms,
    missingSynonyms,
    checks,
  };
};

const scoreSeoEntry = (
  id: string,
  entityType: 'page' | 'product' | 'blog' | 'category',
  entityId: string,
  label: string,
  urlPath: string,
  metaTitle: string,
  metaDescription: string,
  focusKeyword: string,
  hasImage: boolean,
  robots?: string,
  keywordSynonyms?: string[]
): SeoAuditItem => {
  const issues: string[] = [];
  let score = 100;

  const cleanTitle = metaTitle.trim();
  const cleanDesc = metaDescription.trim();
  const kw = focusKeyword.trim().toLowerCase();

  if (!cleanTitle) {
    issues.push('عنوان سئو (Title Tag) خالی است.');
    score -= 35;
  } else if (cleanTitle.length < 25) {
    issues.push(`عنوان کوتاه است (${cleanTitle.length} کاراکتر؛ هدف ۴۰ تا ۶۵ کاراکتر).`);
    score -= 15;
  } else if (cleanTitle.length > 70) {
    issues.push(`عنوان طولانی است و در گوگل بریده می‌شود (${cleanTitle.length} کاراکتر).`);
    score -= 12;
  }

  if (!cleanDesc) {
    issues.push('توضیحات متا (Meta Description) ثبت نشده است.');
    score -= 30;
  } else if (cleanDesc.length < 75) {
    issues.push(`توضیحات متا کوتاه است (${cleanDesc.length} کاراکتر؛ هدف ۱۱۰ تا ۱۶۰ کاراکتر).`);
    score -= 12;
  } else if (cleanDesc.length > 168) {
    issues.push(`توضیحات متا بیش از حد طولانی است (${cleanDesc.length} کاراکتر).`);
    score -= 10;
  }

  if (kw) {
    const inTitle = cleanTitle.toLowerCase().includes(kw);
    const inDesc = cleanDesc.toLowerCase().includes(kw);
    if (!inTitle) {
      issues.push(`کلمه کلیدی کانونی «${focusKeyword}» در عنوان صفحه دیده نمی‌شود.`);
      score -= 10;
    }
    if (!inDesc) {
      issues.push(`کلمه کلیدی «${focusKeyword}» در توضیحات متا نیامده است.`);
      score -= 8;
    }
  } else {
    issues.push('کلمه کلیدی کانونی (Focus Keyword) هنوز تعیین نشده است.');
    score -= 8;
  }

  if (!keywordSynonyms || keywordSynonyms.length === 0) {
    issues.push('مترادف‌های کلیدی (Keyword Synonyms) هنوز ثبت نشده است.');
    score -= 4;
  }

  if (!hasImage) {
    issues.push('تصویر شاخص یا تصویر Open Graph تنظیم نشده است.');
    score -= 12;
  }

  if (robots && robots.startsWith('noindex') && urlPath !== '/login' && urlPath !== '/cart') {
    issues.push('برچسب noindex فعال است و این صفحه در نتایج گوگل ایندکس نمی‌شود.');
  }

  const finalScore = Math.max(0, Math.min(100, score));
  const severity: AuditSeverity =
    finalScore < 65 ? 'critical' : finalScore < 88 ? 'warning' : 'pass';

  return {
    id,
    entityType,
    entityId,
    label,
    urlPath,
    score: finalScore,
    severity,
    issues,
    titleLength: cleanTitle.length,
    descLength: cleanDesc.length,
  };
};

export const auditSeoSite = (
  seo: SeoSettings,
  products: Product[],
  blogPosts: BlogPost[],
  customPages: CustomPage[] = [],
  categories: Category[] = []
): SeoAuditReport => {
  const items: SeoAuditItem[] = [];

  for (const page of seo.pages) {
    items.push(
      scoreSeoEntry(
        `page:${page.path}`,
        'page',
        page.path,
        page.label,
        page.path,
        page.title,
        page.description,
        page.focusKeyword,
        Boolean(page.ogImage || seo.defaultOgImage),
        page.robots,
        page.keywordSynonyms
      )
    );
  }

  for (const cat of categories) {
    if (cat.productCount <= 0) continue;
    const title = cat.metaTitle || `خرید محصولات ${cat.title} | ${seo.organizationName}`;
    const desc =
      cat.metaDescription ||
      cat.shortDesc ||
      `مشاهده و خرید بهترین محصولات ${cat.title} با ضمانت اصالت در بیوتی لند`;
    items.push(
      scoreSeoEntry(
        `category:${cat.id}`,
        'category',
        cat.id,
        `دسته: ${cat.title}`,
        `/shop?category=${cat.slug}`,
        title,
        desc,
        cat.focusKeyword || cat.title,
        Boolean(cat.coverImage || cat.image),
        cat.seoRobots,
        cat.keywordSynonyms
      )
    );
  }

  for (const cp of customPages) {
    if (cp.status !== 'published') continue;
    const prefix = cp.routeMode === 'routine' ? '/routine/' : '/page/';
    items.push(
      scoreSeoEntry(
        `custompage:${cp.id}`,
        'page',
        cp.id,
        `برگه: ${cp.title}`,
        `${prefix}${cp.slug}`,
        cp.metaTitle || cp.title,
        cp.metaDescription || cp.subtitle || '',
        cp.focusKeyword || '',
        cp.blocks.some((b) => Boolean(b.imageUrl)) || Boolean(seo.defaultOgImage),
        cp.seoRobots || 'index,follow',
        cp.keywordSynonyms
      )
    );
  }

  for (const p of products) {
    const title = p.metaTitle || `${p.title} | ${p.brand}`;
    const desc = p.metaDescription || p.shortDescription || extractPlainText(p.description);
    const kw = p.focusKeyword || p.brand;
    items.push(
      scoreSeoEntry(
        `product:${p.id}`,
        'product',
        p.id,
        p.title,
        `/product/${p.slug}`,
        title,
        desc,
        kw,
        Boolean(p.thumbnail || p.images[0]),
        p.seoRobots,
        p.keywordSynonyms
      )
    );
  }

  for (const post of blogPosts) {
    const title = post.metaTitle || post.title;
    const desc = post.metaDescription || post.excerpt;
    const kw = post.focusKeyword || post.tags[0] || post.category;
    items.push(
      scoreSeoEntry(
        `blog:${post.id}`,
        'blog',
        post.id,
        post.title,
        `/blog/${post.slug}`,
        title,
        desc,
        kw,
        Boolean(post.image),
        post.seoRobots || 'index,follow',
        post.keywordSynonyms
      )
    );
  }

  const criticalCount = items.filter((i) => i.severity === 'critical').length;
  const warningCount = items.filter((i) => i.severity === 'warning').length;
  const passCount = items.filter((i) => i.severity === 'pass').length;
  const overallScore =
    items.length > 0
      ? Math.round(items.reduce((acc, item) => acc + item.score, 0) / items.length)
      : 100;

  return {
    overallScore,
    criticalCount,
    warningCount,
    passCount,
    items,
  };
};

export const buildRobotsTxt = (seo: SeoSettings): string => {
  const base = seo.baseDomain.replace(/\/+$/, '');
  const lines: string[] = [
    '# Beauty Land Technical SEO & AI Crawler Policy',
    `Sitemap: ${base}/sitemap.xml`,
    '',
  ];

  const crawlers: [string, boolean][] = [
    ['GPTBot', seo.aiCrawlers.gptBot],
    ['Google-Extended', seo.aiCrawlers.googleExtended],
    ['ClaudeBot', seo.aiCrawlers.claudeBot],
    ['PerplexityBot', seo.aiCrawlers.perplexityBot],
  ];

  for (const [agent, allowed] of crawlers) {
    lines.push(`User-agent: ${agent}`);
    lines.push(allowed ? 'Allow: /' : 'Disallow: /');
    lines.push('');
  }

  lines.push('User-agent: *');
  lines.push('Allow: /');
  lines.push('Disallow: /admin');
  lines.push('Disallow: /checkout');
  lines.push('Disallow: /profile');
  return lines.join('\n');
};

export const generateSitemapXml = (
  seo: SeoSettings,
  products: Product[],
  categories: Category[],
  blogPosts: BlogPost[],
  customPages: CustomPage[] = []
): string => {
  const base = seo.baseDomain.replace(/\/+$/, '');
  const today = new Date().toISOString().slice(0, 10);

  const escapeXml = (val: string) =>
    val.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

  const urls: { loc: string; priority: string; changefreq: string }[] = [];

  for (const page of seo.pages) {
    if (page.robots.startsWith('noindex')) continue;
    urls.push({
      loc: `${base}${page.path === '/' ? '' : page.path}`,
      priority: page.path === '/' ? '1.0' : '0.8',
      changefreq: page.path === '/shop' ? 'daily' : 'weekly',
    });
  }

  for (const cat of categories) {
    if (!isEntityPublished(cat) || cat.productCount <= 0 || cat.seoRobots?.startsWith('noindex')) continue;
    urls.push({
      loc: `${base}/shop?category=${encodeURIComponent(cat.slug)}`,
      priority: '0.8',
      changefreq: 'daily',
    });
  }

  for (const p of products) {
    if (!isEntityPublished(p) || p.seoRobots?.startsWith('noindex')) continue;
    urls.push({
      loc: `${base}/product/${p.slug}`,
      priority: '0.9',
      changefreq: 'daily',
    });
  }

  for (const post of blogPosts) {
    if (!isEntityPublished(post) || post.seoRobots?.startsWith('noindex')) continue;
    urls.push({
      loc: `${base}/blog/${post.slug}`,
      priority: '0.7',
      changefreq: 'monthly',
    });
  }

  for (const cp of customPages) {
    if (!isEntityPublished(cp) || cp.seoRobots?.startsWith('noindex')) continue;
    const prefix = cp.routeMode === 'routine' ? '/routine/' : '/page/';
    urls.push({
      loc: `${base}${prefix}${cp.slug}`,
      priority: '0.6',
      changefreq: 'monthly',
    });
  }

  const rows = urls
    .map(
      (u) =>
        `  <url>\n    <loc>${escapeXml(u.loc)}</loc>\n    <lastmod>${today}</lastmod>\n    <changefreq>${u.changefreq}</changefreq>\n    <priority>${u.priority}</priority>\n  </url>`
    )
    .join('\n');

  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${rows}\n</urlset>`;
};
