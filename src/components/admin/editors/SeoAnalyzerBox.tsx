import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  Award,
  BookOpen,
  CheckCircle2,
  ChevronDown,
  Globe,
  Link2,
  Monitor,
  Plus,
  Share2,
  Smartphone,
  Sparkles,
  Tag,
  Target,
  X,
  XCircle,
} from 'lucide-react';
import { toFa } from '@/utils/formatters';

export type SeoRobotsOption = 'index,follow' | 'noindex,follow' | 'noindex,nofollow';
import { extractPlainText } from '@/utils/sanitizeRichHtml';
import { analyzeEntitySeo, SeoCheckItem } from '@/utils/seo';
import { AdminPanel, FieldLabel } from '../AdminPrimitives';

export interface SeoPatch {
  metaTitle?: string;
  metaDescription?: string;
  focusKeyword?: string;
  keywordSynonyms?: string[];
  cornerstone?: boolean;
  canonicalUrl?: string;
  seoRobots?: SeoRobotsOption;
  ogTitle?: string;
  ogDescription?: string;
}

export interface SeoAnalyzerBoxProps {
  idPrefix?: string;
  entityType: 'page' | 'product' | 'blog' | 'category';
  title: string;
  slug: string;
  urlPathPrefix?: string;
  contentHtml: string;
  hasFeaturedImage?: boolean;
  metaTitle: string;
  metaDescription: string;
  focusKeyword: string;
  keywordSynonyms?: string[];
  cornerstone?: boolean;
  canonicalUrl?: string;
  seoRobots?: SeoRobotsOption;
  ogTitle?: string;
  ogDescription?: string;
  baseDomain: string;
  panelTitle?: string;
  panelSubtitle?: string;
  fallbackDescription?: string;
  wrapInPanel?: boolean;
  onChange: (patch: SeoPatch) => void;
}

const getScoreTone = (score: number) => {
  if (score >= 80) {
    return {
      label: 'عالی (سبز Yoast)',
      bg: 'bg-[#EEFDF5]',
      border: 'border-[#B6E9CE]',
      text: 'text-[#035A30]',
      bar: 'bg-[#059669]',
    };
  }
  if (score >= 55) {
    return {
      label: 'نیاز به بهبود',
      bg: 'bg-[#FFFBEB]',
      border: 'border-[#FDE68A]',
      text: 'text-[#78350F]',
      bar: 'bg-[#D97706]',
    };
  }
  return {
    label: 'ضعیف / نیازمند اصلاح',
    bg: 'bg-[#FEF2F2]',
    border: 'border-[#FCA5A5]',
    text: 'text-[#991B1B]',
    bar: 'bg-[#DC2626]',
  };
};

const CATEGORY_LABELS: Record<'all' | SeoCheckItem['category'], string> = {
  all: 'همه موارد',
  basic: 'سئو پایه',
  content: 'محتوا و تیترها',
  synonyms: 'مترادف‌های کلیدی',
  readability: 'خوانایی متن',
};

export const SeoAnalyzerBox: React.FC<SeoAnalyzerBoxProps> = ({
  idPrefix = 'seo',
  entityType,
  title,
  slug,
  urlPathPrefix = '/',
  contentHtml,
  hasFeaturedImage = false,
  metaTitle,
  metaDescription,
  focusKeyword,
  keywordSynonyms = [],
  cornerstone = false,
  canonicalUrl = '',
  seoRobots = 'index,follow',
  ogTitle = '',
  ogDescription = '',
  baseDomain,
  panelTitle = 'تحلیلگر هوشمند سئو (Yoast & Rank Math)',
  panelSubtitle = 'پایش هم‌زمان کلمه کلیدی، مترادف‌ها، خوانایی، پیش‌نمایش موبایل/دسکتاپ گوگل و Open Graph',
  fallbackDescription = '',
  wrapInPanel = true,
  onChange,
}) => {
  const [serpDevice, setSerpDevice] = useState<'desktop' | 'mobile'>('desktop');
  const [checkFilter, setCheckFilter] = useState<'all' | SeoCheckItem['category']>('all');
  const [synonymInput, setSynonymInput] = useState('');
  const [showAdvanced, setShowAdvanced] = useState(false);

  const analysis = useMemo(
    () =>
      analyzeEntitySeo({
        entityType,
        title,
        metaTitle,
        metaDescription,
        slug,
        contentHtml,
        focusKeyword,
        keywordSynonyms,
        cornerstone,
        hasFeaturedImage,
      }),
    [
      entityType,
      title,
      metaTitle,
      metaDescription,
      slug,
      contentHtml,
      focusKeyword,
      keywordSynonyms,
      cornerstone,
      hasFeaturedImage,
    ]
  );

  const combinedTone = getScoreTone(analysis.combinedScore);
  const seoTone = getScoreTone(analysis.seoScore);
  const readTone = getScoreTone(analysis.readabilityScore);

  const cleanDomain = (baseDomain || 'https://beautyland.ir').replace(/\/+$/, '');
  const pathSuffix =
    !urlPathPrefix && !slug ? '/' : `${urlPathPrefix}${slug || 'slug'}`;
  const fullPreviewUrl = canonicalUrl?.trim() || `${cleanDomain}${pathSuffix}`;
  const previewTitle =
    metaTitle.trim() || title.trim() || 'عنوان صفحه در نتایج جستجوی گوگل';
  const plainBodyFallback = extractPlainText(contentHtml || fallbackDescription || '');
  const previewDesc =
    metaDescription.trim() ||
    plainBodyFallback.slice(0, 155) ||
    'توضیحات متا جهت نمایش در صفحه نتایج موتورهای جستجو...';

  const titleLen = metaTitle.trim().length || previewTitle.length;
  const descLen = metaDescription.trim().length;

  const filteredChecks =
    checkFilter === 'all'
      ? analysis.checks
      : analysis.checks.filter((c) => c.category === checkFilter);

  const addSynonym = () => {
    const clean = synonymInput.trim();
    if (!clean) return;
    const exists = keywordSynonyms.some(
      (s) => s.toLowerCase() === clean.toLowerCase()
    );
    if (!exists) {
      onChange({ keywordSynonyms: [...keywordSynonyms, clean] });
    }
    setSynonymInput('');
  };

  const removeSynonym = (target: string) => {
    onChange({
      keywordSynonyms: keywordSynonyms.filter((s) => s !== target),
    });
  };

  const applySmartMeta = () => {
    const cleanMain = title.trim();
    const kw = focusKeyword.trim();
    const suggestedTitle = cleanMain
      ? cleanMain.includes('بیوتی لند')
        ? cleanMain
        : `${cleanMain} | بیوتی لند`
      : kw
      ? `${kw} | خرید آنلاین از بیوتی لند`
      : '';
    const snippetSource = plainBodyFallback || fallbackDescription || '';
    const suggestedDesc =
      snippetSource.length > 20
        ? snippetSource.slice(0, 148).trim()
        : kw
        ? `بررسی و خرید ${kw} با ضمانت اصالت کالا، مشاوره تخصصی و ارسال سریع در بیوتی لند.`
        : '';

    onChange({
      metaTitle: suggestedTitle.slice(0, 62),
      metaDescription: suggestedDesc.slice(0, 158),
    });
  };

  const content = (
    <div
      className="space-y-4"
      onKeyDown={(e) => {
        if (
          (e.key === 'Enter' || e.code === 'Enter' || e.code === 'NumpadEnter') &&
          (e.target as HTMLElement)?.tagName === 'INPUT'
        ) {
          e.preventDefault();
        }
      }}
    >
      {/* Yoast / Rank Math Dual Score Header */}
      <div className="rounded-[12px] border border-[#EAE2E6] bg-[#FCFAF8] p-3.5 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2.5">
          <div
            className={`px-3.5 py-2 rounded-[10px] border ${combinedTone.bg} ${combinedTone.border} ${combinedTone.text} flex items-center gap-2`}
          >
            <Target className="w-4 h-4 shrink-0" aria-hidden="true" />
            <div>
              <div className="text-[10px] font-bold opacity-85">امتیاز کل Rank / SEO</div>
              <div className="text-sm font-black">
                {toFa(analysis.combinedScore)} از ۱۰۰ ({combinedTone.label})
              </div>
            </div>
          </div>

          <div
            className={`px-3 py-2 rounded-[10px] border ${seoTone.border} bg-white ${seoTone.text} text-[11px] font-bold`}
          >
            سئو تکنیکال و محتوا: <strong className="font-black">{toFa(analysis.seoScore)}</strong>
          </div>

          <div
            className={`px-3 py-2 rounded-[10px] border ${readTone.border} bg-white ${readTone.text} text-[11px] font-bold inline-flex items-center gap-1`}
          >
            <BookOpen className="w-3.5 h-3.5" aria-hidden="true" />
            <span>
              خوانایی: <strong className="font-black">{toFa(analysis.readabilityScore)}</strong>
            </span>
          </div>
        </div>

        {/* Cornerstone Toggle */}
        <label
          className={`px-3 py-2 rounded-[10px] border cursor-pointer transition-colors inline-flex items-center gap-2 text-xs font-bold ${
            cornerstone
              ? 'bg-[#FFF0F7] border-[#D8B4C6] text-[#9E1E5D]'
              : 'bg-white border-[#E5DDE1] text-[#171517]'
          }`}
        >
          <input
            type="checkbox"
            checked={Boolean(cornerstone)}
            onChange={(e) => onChange({ cornerstone: e.target.checked })}
            className="accent-[#9E1E5D]"
          />
          <Award className="w-4 h-4 text-[#9E1E5D]" aria-hidden="true" />
          <span>محتوای ستونی (Cornerstone Content)</span>
        </label>
      </div>

      {/* Live Content Telemetry Row */}
      <div className="grid grid-cols-2 sm:grid-cols-5 gap-2 text-[11px]">
        <div className="px-3 py-2 rounded-[9px] border border-[#EAE2E6] bg-white">
          <span className="block text-[10px] text-[#5E555B]">تعداد کلمات</span>
          <strong className="font-black text-[#171517]">
            {toFa(analysis.wordCount)} کلمه ({toFa(analysis.readingMinutes)} دقیقه)
          </strong>
        </div>
        <div className="px-3 py-2 rounded-[9px] border border-[#EAE2E6] bg-white">
          <span className="block text-[10px] text-[#5E555B]">چگالی کلمه کلیدی</span>
          <strong className="font-black text-[#171517]">
            {toFa(analysis.keywordDensityPct)}٪
          </strong>
        </div>
        <div className="px-3 py-2 rounded-[9px] border border-[#EAE2E6] bg-white">
          <span className="block text-[10px] text-[#5E555B]">تیترهای ساختار</span>
          <strong className="font-black text-[#171517]">
            {toFa(analysis.h2Count)} H2 / {toFa(analysis.h3Count)} H3
          </strong>
        </div>
        <div className="px-3 py-2 rounded-[9px] border border-[#EAE2E6] bg-white">
          <span className="block text-[10px] text-[#5E555B]">لینک‌های داخلی / خارجی</span>
          <strong className="font-black text-[#171517]">
            {toFa(analysis.internalLinksCount)} داخلی / {toFa(analysis.externalLinksCount)} خارجی
          </strong>
        </div>
        <div className="px-3 py-2 rounded-[9px] border border-[#EAE2E6] bg-white">
          <span className="block text-[10px] text-[#5E555B]">پوشش مترادف‌ها</span>
          <strong className="font-black text-[#035A30]">
            {toFa(analysis.coveredSynonyms.length)} از {toFa(keywordSynonyms.length)}
          </strong>
        </div>
      </div>

      {/* Google SERP Preview */}
      <div className="rounded-[12px] border border-[#E5DDE1] bg-[#FCFAF8] p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="text-[11px] font-bold text-[#5E555B] inline-flex items-center gap-1.5">
            <Globe className="w-3.5 h-3.5 text-[#9E1E5D]" aria-hidden="true" />
            <span>پیش‌نمایش واقعی نتیجه در گوگل (SERP Preview)</span>
          </span>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={applySmartMeta}
              className="h-7 px-2.5 rounded-[7px] border border-[#E5DDE1] bg-white hover:border-[#9E1E5D] text-[#9E1E5D] text-[10px] font-bold inline-flex items-center gap-1"
            >
              <Sparkles className="w-3 h-3" aria-hidden="true" />
              <span>پیشنهاد خودکار متا</span>
            </button>

            <button
              type="button"
              aria-pressed={serpDevice === 'desktop'}
              onClick={() => setSerpDevice('desktop')}
              className={`h-7 px-2.5 rounded-[7px] border text-[10px] font-bold inline-flex items-center gap-1 ${
                serpDevice === 'desktop'
                  ? 'bg-[#9E1E5D] border-[#9E1E5D] text-white'
                  : 'bg-white border-[#E5DDE1] text-[#171517]'
              }`}
            >
              <Monitor className="w-3 h-3" aria-hidden="true" />
              <span>دسکتاپ</span>
            </button>

            <button
              type="button"
              aria-pressed={serpDevice === 'mobile'}
              onClick={() => setSerpDevice('mobile')}
              className={`h-7 px-2.5 rounded-[7px] border text-[10px] font-bold inline-flex items-center gap-1 ${
                serpDevice === 'mobile'
                  ? 'bg-[#9E1E5D] border-[#9E1E5D] text-white'
                  : 'bg-white border-[#E5DDE1] text-[#171517]'
              }`}
            >
              <Smartphone className="w-3 h-3" aria-hidden="true" />
              <span>موبایل</span>
            </button>
          </div>
        </div>

        <div
          className={`bg-white rounded-[10px] border border-[#EAE2E6] p-3.5 space-y-1 transition-all ${
            serpDevice === 'mobile' ? 'max-w-[360px] mx-auto shadow-sm' : 'w-full'
          }`}
        >
          <span
            dir="ltr"
            className="text-[11px] text-[#035A30] block truncate text-left"
          >
            {fullPreviewUrl}
          </span>
          <p className="text-[15px] font-extrabold text-[#1A0DAB] leading-snug">
            {previewTitle}
          </p>
          <p className="text-xs text-[#4D5156] leading-relaxed line-clamp-2">
            {previewDesc}
          </p>
        </div>
      </div>

      {/* Focus Keyword + Synonyms */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
        <FieldLabel
          htmlFor={`${idPrefix}-focus-kw`}
          label="کلمه کلیدی کانونی (Focus Keyphrase)"
          hint="عبارت اصلی که صفحه باید روی آن رتبه بگیرد"
        >
          <input
            id={`${idPrefix}-focus-kw`}
            type="text"
            value={focusKeyword}
            onChange={(e) => onChange({ focusKeyword: e.target.value })}
            placeholder="مثلا: خرید سرم نیاسینامید اوردینری"
            className="w-full h-10 rounded-[8px] border border-[#E5DDE1] bg-[#FCFAF8] px-3 text-xs font-bold"
          />
        </FieldLabel>

        <div>
          <span className="block text-[11px] font-bold text-[#171517] mb-1.5">
            مترادف‌ها و کلیدواژه‌های ثانویه (Keyword Synonyms)
          </span>
          <div className="flex items-center gap-1.5">
            <input
              id={`${idPrefix}-synonym-input`}
              type="text"
              value={synonymInput}
              onChange={(e) => setSynonymInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.code === 'Enter' || e.code === 'NumpadEnter') {
                  e.preventDefault();
                  e.stopPropagation();
                  addSynonym();
                }
              }}
              placeholder="مترادف یا LSI اضافه کنید و Enter بزنید..."
              aria-label="افزودن مترادف کلمه کلیدی"
              className="flex-1 h-10 rounded-[8px] border border-[#E5DDE1] bg-[#FCFAF8] px-3 text-xs"
            />
            <button
              type="button"
              onClick={addSynonym}
              className="h-10 px-3 rounded-[8px] bg-[#171517] hover:bg-[#9E1E5D] text-white text-xs font-bold inline-flex items-center gap-1 shrink-0"
            >
              <Plus className="w-3.5 h-3.5" aria-hidden="true" />
              <span>افزودن</span>
            </button>
          </div>
          {keywordSynonyms.length > 0 && (
            <div className="flex flex-wrap gap-1.5 mt-2">
              {keywordSynonyms.map((syn) => {
                const isCovered = analysis.coveredSynonyms.includes(syn);
                return (
                  <span
                    key={syn}
                    className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full border text-[11px] font-bold ${
                      isCovered
                        ? 'bg-[#EEFDF5] border-[#B6E9CE] text-[#035A30]'
                        : 'bg-[#F8F3F6] border-[#E5DDE1] text-[#5E555B]'
                    }`}
                    title={
                      isCovered
                        ? 'این مترادف در متن استفاده شده است'
                        : 'هنوز در متن به کار نرفته است'
                    }
                  >
                    <Tag className="w-3 h-3 shrink-0" aria-hidden="true" />
                    <span>{syn}</span>
                    <button
                      type="button"
                      onClick={() => removeSynonym(syn)}
                      aria-label={`حذف مترادف ${syn}`}
                      className="hover:text-[#991B1B] mr-0.5"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  </span>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* Meta Title & Description with Character Bars */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
        <div>
          <div className="flex items-center justify-between mb-1">
            <label
              htmlFor={`${idPrefix}-meta-title`}
              className="text-[11px] font-bold text-[#171517]"
            >
              عنوان سئو (Meta Title)
            </label>
            <span
              className={`text-[10px] font-bold ${
                titleLen >= 45 && titleLen <= 62
                  ? 'text-[#035A30]'
                  : titleLen > 65
                  ? 'text-[#991B1B]'
                  : 'text-[#78350F]'
              }`}
            >
              {toFa(titleLen)} / ۶۰ کاراکتر
            </span>
          </div>
          <input
            id={`${idPrefix}-meta-title`}
            type="text"
            value={metaTitle}
            onChange={(e) => onChange({ metaTitle: e.target.value })}
            placeholder={title || 'عنوان نمایشی در نتیجه گوگل...'}
            className="w-full h-10 rounded-[8px] border border-[#E5DDE1] bg-[#FCFAF8] px-3 text-xs"
          />
          <div className="h-1.5 rounded-full bg-[#EFEAEF] overflow-hidden mt-1.5">
            <div
              className={`h-full transition-all ${
                titleLen >= 45 && titleLen <= 62
                  ? 'bg-[#059669]'
                  : titleLen > 65
                  ? 'bg-[#DC2626]'
                  : 'bg-[#D97706]'
              }`}
              style={{ width: `${Math.min(100, Math.round((titleLen / 65) * 100))}%` }}
            />
          </div>
        </div>

        <div>
          <div className="flex items-center justify-between mb-1">
            <label
              htmlFor={`${idPrefix}-meta-desc`}
              className="text-[11px] font-bold text-[#171517]"
            >
              توضیحات متا (Meta Description)
            </label>
            <span
              className={`text-[10px] font-bold ${
                descLen >= 115 && descLen <= 160
                  ? 'text-[#035A30]'
                  : descLen > 165
                  ? 'text-[#991B1B]'
                  : 'text-[#78350F]'
              }`}
            >
              {toFa(descLen)} / ۱۵۵ کاراکتر
            </span>
          </div>
          <textarea
            id={`${idPrefix}-meta-desc`}
            rows={2}
            value={metaDescription}
            onChange={(e) => onChange({ metaDescription: e.target.value })}
            placeholder="توضیح جذاب برای افزایش نرخ کلیک (CTR) در گوگل..."
            className="w-full rounded-[8px] border border-[#E5DDE1] bg-[#FCFAF8] p-2.5 text-xs leading-relaxed"
          />
          <div className="h-1.5 rounded-full bg-[#EFEAEF] overflow-hidden mt-1">
            <div
              className={`h-full transition-all ${
                descLen >= 115 && descLen <= 160
                  ? 'bg-[#059669]'
                  : descLen > 165
                  ? 'bg-[#DC2626]'
                  : 'bg-[#D97706]'
              }`}
              style={{ width: `${Math.min(100, Math.round((descLen / 160) * 100))}%` }}
            />
          </div>
        </div>
      </div>

      {/* Categorized Traffic-Light Checklist */}
      <div className="rounded-[12px] border border-[#EAE2E6] bg-white p-3.5 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="text-xs font-extrabold text-[#171517]">
            چک‌لیست لحظه‌ای سئو و خوانایی ({toFa(analysis.checks.length)} شاخص)
          </span>
          <div className="flex flex-wrap items-center gap-1">
            {(Object.keys(CATEGORY_LABELS) as Array<'all' | SeoCheckItem['category']>).map(
              (cat) => (
                <button
                  key={cat}
                  type="button"
                  aria-pressed={checkFilter === cat}
                  onClick={() => setCheckFilter(cat)}
                  className={`px-2.5 py-1 rounded-full text-[10px] font-bold border transition-colors ${
                    checkFilter === cat
                      ? 'bg-[#9E1E5D] border-[#9E1E5D] text-white'
                      : 'bg-[#FCFAF8] border-[#E5DDE1] text-[#171517] hover:border-[#9E1E5D]'
                  }`}
                >
                  {CATEGORY_LABELS[cat]}
                </button>
              )
            )}
          </div>
        </div>

        <ul className="space-y-2 max-h-[260px] overflow-y-auto pl-1">
          {filteredChecks.map((chk) => (
            <li
              key={chk.id}
              className={`p-2.5 rounded-[9px] border flex items-start gap-2.5 text-xs ${
                chk.status === 'pass'
                  ? 'bg-[#F8FDFB] border-[#D1F2E1]'
                  : chk.status === 'warning'
                  ? 'bg-[#FFFDF4] border-[#FDE68A]'
                  : 'bg-[#FEF6F6] border-[#FCA5A5]'
              }`}
            >
              {chk.status === 'pass' && (
                <CheckCircle2
                  className="w-4 h-4 text-[#035A30] shrink-0 mt-0.5"
                  aria-hidden="true"
                />
              )}
              {chk.status === 'warning' && (
                <AlertTriangle
                  className="w-4 h-4 text-[#78350F] shrink-0 mt-0.5"
                  aria-hidden="true"
                />
              )}
              {chk.status === 'fail' && (
                <XCircle
                  className="w-4 h-4 text-[#991B1B] shrink-0 mt-0.5"
                  aria-hidden="true"
                />
              )}
              <div className="min-w-0">
                <strong className="block font-extrabold text-[#171517] text-[11px]">
                  {chk.label}
                </strong>
                <span className="block text-[11px] text-[#4A4347] mt-0.5">
                  {chk.detail}
                </span>
              </div>
            </li>
          ))}
        </ul>
      </div>

      {/* Collapsible Advanced: Canonical, Robots & Social OG */}
      <div className="rounded-[12px] border border-[#EAE2E6] bg-[#FCFAF8] overflow-hidden">
        <button
          type="button"
          aria-expanded={showAdvanced}
          onClick={() => setShowAdvanced((s) => !s)}
          className="w-full px-4 py-2.5 flex items-center justify-between text-xs font-extrabold text-[#171517] hover:bg-[#F5EFF2]"
        >
          <span className="inline-flex items-center gap-1.5">
            <Share2 className="w-3.5 h-3.5 text-[#9E1E5D]" aria-hidden="true" />
            <span>تنظیمات پیشرفته ربات‌ها، لینک Canonical و اشتراک‌گذاری اجتماعی (OG)</span>
          </span>
          <ChevronDown
            className={`w-4 h-4 transition-transform ${showAdvanced ? 'rotate-180' : ''}`}
            aria-hidden="true"
          />
        </button>

        {showAdvanced && (
          <div className="p-4 pt-2 border-t border-[#EAE2E6] grid grid-cols-1 md:grid-cols-2 gap-3 bg-white">
            <FieldLabel
              htmlFor={`${idPrefix}-canonical`}
              label="نشانی کانونیکال اختصاصی (Canonical URL)"
              hint="برای جلوگیری از محتوای تکراری"
            >
              <div className="relative">
                <Link2
                  className="w-3.5 h-3.5 text-[#5E555B] absolute right-3 top-3"
                  aria-hidden="true"
                />
                <input
                  id={`${idPrefix}-canonical`}
                  type="text"
                  dir="ltr"
                  value={canonicalUrl}
                  onChange={(e) => onChange({ canonicalUrl: e.target.value })}
                  placeholder={fullPreviewUrl}
                  className="w-full h-9 rounded-[8px] border border-[#E5DDE1] bg-[#FCFAF8] pr-8 pl-3 text-xs text-left"
                />
              </div>
            </FieldLabel>

            <FieldLabel
              htmlFor={`${idPrefix}-robots`}
              label="دستور به موتور جستجو (Meta Robots)"
            >
              <select
                id={`${idPrefix}-robots`}
                value={seoRobots}
                onChange={(e) =>
                  onChange({ seoRobots: e.target.value as SeoRobotsOption })
                }
                className="w-full h-9 rounded-[8px] border border-[#E5DDE1] bg-[#FCFAF8] px-2.5 text-xs font-bold"
              >
                <option value="index,follow">ایندکس و دنبال کردن لینک‌ها (index,follow)</option>
                <option value="noindex,follow">عدم ایندکس صفحه (noindex,follow)</option>
                <option value="noindex,nofollow">مخفی کامل از گوگل (noindex,nofollow)</option>
              </select>
            </FieldLabel>

            <FieldLabel
              htmlFor={`${idPrefix}-og-title`}
              label="عنوان اشتراک‌گذاری شبکه‌های اجتماعی (OG Title)"
            >
              <input
                id={`${idPrefix}-og-title`}
                type="text"
                value={ogTitle}
                onChange={(e) => onChange({ ogTitle: e.target.value })}
                placeholder="در صورت خالی بودن از عنوان سئو استفاده می‌شود"
                className="w-full h-9 rounded-[8px] border border-[#E5DDE1] bg-[#FCFAF8] px-3 text-xs"
              />
            </FieldLabel>

            <FieldLabel
              htmlFor={`${idPrefix}-og-desc`}
              label="توضیح شبکه‌های اجتماعی (OG Description)"
            >
              <input
                id={`${idPrefix}-og-desc`}
                type="text"
                value={ogDescription}
                onChange={(e) => onChange({ ogDescription: e.target.value })}
                placeholder="خلاصه جذاب هنگام ارسال لینک در تلگرام و واتساپ..."
                className="w-full h-9 rounded-[8px] border border-[#E5DDE1] bg-[#FCFAF8] px-3 text-xs"
              />
            </FieldLabel>
          </div>
        )}
      </div>
    </div>
  );

  if (!wrapInPanel) {
    return content;
  }

  return (
    <AdminPanel title={panelTitle} subtitle={panelSubtitle}>
      {content}
    </AdminPanel>
  );
};
