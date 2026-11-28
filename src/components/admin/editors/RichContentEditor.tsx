import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlignCenter,
  AlignLeft,
  AlignRight,
  Bold,
  BookmarkPlus,
  Code,
  Eye,
  Highlighter,
  Image as ImageIcon,
  Italic,
  Link2,
  List,
  ListOrdered,
  Minus,
  Quote,
  RemoveFormatting,
  Sparkles,
  Strikethrough,
  Trash2,
  Underline,
  Unlink,
  X,
} from 'lucide-react';
import { useStorefrontStore } from '@/stores/useStorefrontStore';
import { useToastStore } from '@/stores/useToastStore';
import { CtaBoxTone, CtaTemplate } from '@/types';
import { toFa } from '@/utils/formatters';
import {
  buildCtaBoxHtml,
  containsHtmlMarkup,
  escapeHtmlText,
  extractPlainText,
  sanitizeRichHtml,
} from '@/utils/sanitizeRichHtml';

interface RichContentEditorProps {
  id?: string;
  label?: string;
  hint?: string;
  value: string;
  onChange: (nextHtml: string) => void;
  placeholder?: string;
  minHeight?: number;
}

const FONT_SIZE_OPTIONS = [
  { value: '12px', label: 'کوچک (۱۲px)' },
  { value: '14px', label: 'عادی (۱۴px)' },
  { value: '16px', label: 'متوسط (۱۶px)' },
  { value: '18px', label: 'درشت (۱۸px)' },
  { value: '22px', label: 'تیتر ویژه (۲۲px)' },
];

const BLOCK_FORMAT_OPTIONS = [
  { value: 'p', label: 'متن عادی (P)' },
  { value: 'h2', label: 'تیتر اصلی H2' },
  { value: 'h3', label: 'زیرتیتر H3' },
  { value: 'h4', label: 'تیتر کوچک H4' },
  { value: 'blockquote', label: 'نقل‌قول برجسته' },
];

const CTA_TONE_LABELS: { id: CtaBoxTone; label: string; swatch: string }[] = [
  { id: 'brand', label: 'زرشکی لوکس', swatch: '#9E1E5D' },
  { id: 'emerald', label: 'سبز ضمانت', swatch: '#08794C' },
  { id: 'warm', label: 'صورتی ملایم', swatch: '#FFF0F7' },
  { id: 'dark', label: 'مشکی پرمیوم', swatch: '#171517' },
];

export const RichContentEditor: React.FC<RichContentEditorProps> = ({
  id,
  label,
  hint,
  value,
  onChange,
  placeholder = 'محتوای تخصصی خود را اینجا بنویسید، تیترها و CTA اضافه کنید یا مستقیم کد HTML وارد نمایید...',
  minHeight = 280,
}) => {
  const {
    mediaAssets,
    ctaTemplates,
    customPages,
    upsertCtaTemplate,
    deleteCtaTemplate,
  } = useStorefrontStore();
  const { showToast } = useToastStore();

  const editorRef = useRef<HTMLDivElement>(null);
  const savedRangeRef = useRef<Range | null>(null);
  const lastEmittedRef = useRef<string>(value);

  const [mode, setMode] = useState<'visual' | 'html' | 'preview'>('visual');
  const [activePopover, setActivePopover] = useState<
    'none' | 'link' | 'image' | 'cta'
  >('none');

  // Link builder state
  const [linkText, setLinkText] = useState('');
  const [linkUrl, setLinkUrl] = useState('/shop');
  const [linkNewTab, setLinkNewTab] = useState(false);
  const [linkNofollow, setLinkNofollow] = useState(false);

  // Image insert state
  const [imgUrl, setImgUrl] = useState('');
  const [imgAlt, setImgAlt] = useState('');

  // CTA builder + templates state
  const [ctaSubView, setCtaSubView] = useState<'create' | 'templates'>('create');
  const [tplName, setTplName] = useState('');
  const [ctaDraft, setCtaDraft] = useState<{
    tone: CtaBoxTone;
    badge: string;
    title: string;
    subtitle: string;
    buttonText: string;
    buttonUrl: string;
    secondaryButtonText: string;
    secondaryButtonUrl: string;
  }>({
    tone: 'brand',
    badge: 'پیشنهاد ویژه',
    title: 'انتخاب مطمئن با ضمانت اصالت بیوتی لند',
    subtitle: 'این محصول با بارکد قابل استعلام و ارسال سریع در اختیار شماست.',
    buttonText: 'مشاهده و خرید محصول',
    buttonUrl: '/shop',
    secondaryButtonText: '',
    secondaryButtonUrl: '/contact',
  });

  const internalRouteChoices = useMemo(
    () => [
      { label: 'فروشگاه کل (/shop)', url: '/shop' },
      { label: 'محصولات اورجینال (/original-products)', url: '/original-products' },
      { label: 'روتین مراقبت از پوست (/routine/skin)', url: '/routine/skin' },
      { label: 'مجله و وبلاگ (/blog)', url: '/blog' },
      { label: 'برندها (/brands)', url: '/brands' },
      { label: 'مشاوره و تماس با ما (/contact)', url: '/contact' },
      ...customPages.map((pg) => ({
        label: `برگه: ${pg.title} (/page/${pg.slug})`,
        url: `/page/${pg.slug}`,
      })),
    ],
    [customPages]
  );

  // Sync external value into contentEditable when not caused by internal typing
  useEffect(() => {
    if (mode !== 'visual' || !editorRef.current) return;
    if (value !== lastEmittedRef.current || editorRef.current.innerHTML !== value) {
      const normalized =
        value && !containsHtmlMarkup(value) && !value.includes('<')
          ? `<p>${escapeHtmlText(value).replace(/\n+/g, '</p><p>')}</p>`
          : value;
      if (editorRef.current.innerHTML !== normalized) {
        editorRef.current.innerHTML = normalized || '';
      }
      lastEmittedRef.current = value;
    }
  }, [value, mode]);

  const saveSelection = () => {
    const sel = window.getSelection();
    if (!sel || sel.rangeCount === 0) return;
    const range = sel.getRangeAt(0);
    if (editorRef.current && editorRef.current.contains(range.commonAncestorContainer)) {
      savedRangeRef.current = range.cloneRange();
      const selected = sel.toString().trim();
      if (selected) setLinkText(selected);
    }
  };

  const restoreSelection = (): boolean => {
    if (!editorRef.current) return false;
    editorRef.current.focus();
    const sel = window.getSelection();
    if (!sel || !savedRangeRef.current) return false;
    sel.removeAllRanges();
    sel.addRange(savedRangeRef.current);
    return true;
  };

  const syncFromDom = () => {
    if (!editorRef.current) return;
    const next = editorRef.current.innerHTML;
    lastEmittedRef.current = next;
    onChange(next);
  };

  const execCmd = (command: string, cmdValue?: string) => {
    if (mode !== 'visual') return;
    restoreSelection();
    document.execCommand('styleWithCSS', false, 'false');
    document.execCommand(command, false, cmdValue);
    syncFromDom();
    saveSelection();
  };

  const applyFontSize = (pxSize: string) => {
    if (mode !== 'visual') return;
    restoreSelection();
    const sel = window.getSelection();
    if (!sel || sel.rangeCount === 0) return;
    const range = sel.getRangeAt(0);
    if (range.collapsed) {
      const span = document.createElement('span');
      span.style.fontSize = pxSize;
      span.innerHTML = 'متن ';
      range.insertNode(span);
    } else {
      const span = document.createElement('span');
      span.style.fontSize = pxSize;
      try {
        span.appendChild(range.extractContents());
        range.insertNode(span);
      } catch {
        document.execCommand('fontSize', false, '4');
      }
    }
    syncFromDom();
  };

  const insertHtmlAtCaret = (htmlSnippet: string) => {
    if (mode === 'html') {
      const next = value ? `${value}\n${htmlSnippet}` : htmlSnippet;
      lastEmittedRef.current = next;
      onChange(next);
      return;
    }
    if (mode === 'preview') setMode('visual');
    setTimeout(() => {
      if (!editorRef.current) return;
      const restored = restoreSelection();
      if (restored) {
        document.execCommand('insertHTML', false, htmlSnippet);
      } else {
        editorRef.current.innerHTML = `${editorRef.current.innerHTML}${htmlSnippet}`;
      }
      syncFromDom();
    }, 10);
  };

  const handleInsertLink = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanUrl = linkUrl.trim() || '/shop';
    const labelText = linkText.trim() || cleanUrl;
    const relParts: string[] = [];
    if (linkNewTab) relParts.push('noopener', 'noreferrer');
    if (linkNofollow) relParts.push('nofollow');
    const relAttr = relParts.length ? ` rel="${relParts.join(' ')}"` : '';
    const targetAttr = linkNewTab ? ' target="_blank"' : '';
    const anchorHtml = `<a href="${escapeHtmlText(cleanUrl)}"${targetAttr}${relAttr}>${escapeHtmlText(labelText)}</a>`;
    insertHtmlAtCaret(anchorHtml);
    setActivePopover('none');
    setLinkText('');
    showToast('لینک با موفقیت در متن درج شد.', 'success');
  };

  const handleInsertImage = (url: string, alt: string) => {
    const cleanUrl = url.trim();
    if (!cleanUrl) return;
    const safeAlt = escapeHtmlText(alt.trim() || 'تصویر محتوای بیوتی لند');
    const imgHtml = `<figure><img src="${escapeHtmlText(cleanUrl)}" alt="${safeAlt}" /></figure><p><br></p>`;
    insertHtmlAtCaret(imgHtml);
    setImgUrl('');
    setImgAlt('');
    setActivePopover('none');
    showToast('تصویر در محتوا درج شد.', 'success');
  };

  const handleInsertCtaBox = () => {
    const html = buildCtaBoxHtml(ctaDraft);
    insertHtmlAtCaret(html);
    setActivePopover('none');
    showToast('باکس CTA به متن اضافه شد.', 'success');
  };

  const handleSaveCtaTemplate = () => {
    const cleanName = tplName.trim() || ctaDraft.title.trim() || 'تمپلیت CTA سفارشی';
    const newTpl: CtaTemplate = {
      id: `cta-tpl-${Date.now()}`,
      name: cleanName,
      tone: ctaDraft.tone,
      badge: ctaDraft.badge,
      title: ctaDraft.title,
      subtitle: ctaDraft.subtitle,
      buttonText: ctaDraft.buttonText,
      buttonUrl: ctaDraft.buttonUrl,
      secondaryButtonText: ctaDraft.secondaryButtonText || undefined,
      secondaryButtonUrl: ctaDraft.secondaryButtonUrl || undefined,
      createdAt: new Date().toLocaleDateString('fa-IR'),
    };
    upsertCtaTemplate(newTpl);
    setTplName('');
    setCtaSubView('templates');
    showToast(`تمپلیت «${cleanName}» ذخیره شد و در همه صفحات قابل استفاده است.`, 'success');
  };

  const plainStats = useMemo(() => {
    const txt = extractPlainText(value);
    const words = txt ? txt.split(/\s+/).filter(Boolean).length : 0;
    const chars = txt.length;
    const readMinutes = Math.max(1, Math.ceil(words / 180));
    return { words, chars, readMinutes };
  }, [value]);

  const modeSwitchTo = (nextMode: 'visual' | 'html' | 'preview') => {
    if (nextMode === 'preview' || nextMode === 'visual') {
      const cleaned = sanitizeRichHtml(value);
      if (cleaned !== value && value.includes('<')) {
        lastEmittedRef.current = cleaned;
        onChange(cleaned);
      }
    }
    setActivePopover('none');
    setMode(nextMode);
  };

  return (
    <div
      className="space-y-2 text-right"
      onKeyDown={(e) => {
        if (
          (e.key === 'Enter' || e.code === 'Enter' || e.code === 'NumpadEnter') &&
          (e.target as HTMLElement)?.tagName === 'INPUT'
        ) {
          e.preventDefault();
        }
      }}
    >
      {(label || hint) && (
        <div className="flex flex-wrap items-center justify-between gap-2">
          {label && (
            <label
              htmlFor={id}
              className="text-xs font-extrabold text-[#171517]"
            >
              {label}
            </label>
          )}
          {hint && <span className="text-[11px] text-[#6D666A]">{hint}</span>}
        </div>
      )}

      <div className="rounded-[14px] border border-[#DFD5DA] bg-white overflow-hidden shadow-2xs">
        {/* Top Mode Bar + CTA & Rich Formatting Header */}
        <div className="bg-[#FAF5F7] border-b border-[#EAE2E6] px-3 py-2 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-1.5">
            {(
              [
                { id: 'visual', label: 'ویرایشگر دیداری', Icon: Sparkles },
                { id: 'html', label: 'کد HTML', Icon: Code },
                { id: 'preview', label: 'پیش‌نمایش', Icon: Eye },
              ] as const
            ).map(({ id: mId, label: mLabel, Icon }) => {
              const active = mode === mId;
              return (
                <button
                  key={mId}
                  type="button"
                  aria-pressed={active}
                  onClick={() => modeSwitchTo(mId)}
                  className={`min-h-[32px] px-2.5 rounded-[7px] text-[11px] font-bold inline-flex items-center gap-1.5 transition-colors border ${
                    active
                      ? 'bg-[#9E1E5D] border-[#9E1E5D] text-white'
                      : 'bg-white border-[#E5DDE1] text-[#171517] hover:border-[#9E1E5D]'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>{mLabel}</span>
                </button>
              );
            })}
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onMouseDown={(e) => {
                e.preventDefault();
                saveSelection();
              }}
              onClick={() =>
                setActivePopover((p) => (p === 'link' ? 'none' : 'link'))
              }
              className={`min-h-[32px] px-2.5 rounded-[7px] text-[11px] font-bold inline-flex items-center gap-1 border transition-colors ${
                activePopover === 'link'
                  ? 'bg-[#171517] text-white border-[#171517]'
                  : 'bg-white text-[#171517] border-[#E5DDE1] hover:border-[#9E1E5D]'
              }`}
            >
              <Link2 className="w-3.5 h-3.5 text-[#9E1E5D]" />
              <span>لینک</span>
            </button>

            <button
              type="button"
              onMouseDown={(e) => {
                e.preventDefault();
                saveSelection();
              }}
              onClick={() =>
                setActivePopover((p) => (p === 'image' ? 'none' : 'image'))
              }
              className={`min-h-[32px] px-2.5 rounded-[7px] text-[11px] font-bold inline-flex items-center gap-1 border transition-colors ${
                activePopover === 'image'
                  ? 'bg-[#171517] text-white border-[#171517]'
                  : 'bg-white text-[#171517] border-[#E5DDE1] hover:border-[#9E1E5D]'
              }`}
            >
              <ImageIcon className="w-3.5 h-3.5 text-[#08794C]" />
              <span>تصویر</span>
            </button>

            <button
              type="button"
              onMouseDown={(e) => {
                e.preventDefault();
                saveSelection();
              }}
              onClick={() =>
                setActivePopover((p) => (p === 'cta' ? 'none' : 'cta'))
              }
              className={`min-h-[32px] px-3 rounded-[7px] text-[11px] font-extrabold inline-flex items-center gap-1.5 border transition-colors ${
                activePopover === 'cta'
                  ? 'bg-[#08794C] text-white border-[#08794C]'
                  : 'bg-[#FFF0F7] text-[#9E1E5D] border-[#F7B9D8] hover:bg-[#9E1E5D] hover:text-white'
              }`}
            >
              <BookmarkPlus className="w-3.5 h-3.5" />
              <span>باکس CTA و تمپلیت</span>
            </button>
          </div>
        </div>

        {/* Rich Text Formatting Toolbar (Visual mode) */}
        {mode === 'visual' && (
          <div className="bg-[#FCFAF8] border-b border-[#EAE2E6] px-3 py-2 flex flex-wrap items-center gap-1.5">
            {/* Headings & Block Type */}
            <select
              aria-label="نوع تیتر یا پاراگراف"
              value=""
              onMouseDown={saveSelection}
              onChange={(e) => {
                if (!e.target.value) return;
                execCmd('formatBlock', `<${e.target.value}>`);
                e.target.value = '';
              }}
              className="h-8 rounded-[7px] border border-[#E5DDE1] bg-white px-2 text-[11px] font-bold text-[#171517]"
            >
              <option value="">نوع تیتر / بلوک...</option>
              {BLOCK_FORMAT_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>

            {/* Font Size Picker */}
            <select
              aria-label="اندازه متن"
              value=""
              onMouseDown={saveSelection}
              onChange={(e) => {
                if (!e.target.value) return;
                applyFontSize(e.target.value);
                e.target.value = '';
              }}
              className="h-8 rounded-[7px] border border-[#E5DDE1] bg-white px-2 text-[11px] font-bold text-[#171517]"
            >
              <option value="">اندازه فونت...</option>
              {FONT_SIZE_OPTIONS.map((fs) => (
                <option key={fs.value} value={fs.value}>
                  {fs.label}
                </option>
              ))}
            </select>

            <span className="w-px h-5 bg-[#E5DDE1] mx-0.5" aria-hidden="true" />

            {/* Inline Styles */}
            {(
              [
                { cmd: 'bold', label: 'ضخیم (Bold)', Icon: Bold },
                { cmd: 'italic', label: 'کج (Italic)', Icon: Italic },
                { cmd: 'underline', label: 'زیرخط', Icon: Underline },
                { cmd: 'strikeThrough', label: 'خط‌خورده', Icon: Strikethrough },
              ] as const
            ).map(({ cmd, label: titleText, Icon }) => (
              <button
                key={cmd}
                type="button"
                title={titleText}
                aria-label={titleText}
                onMouseDown={(e) => {
                  e.preventDefault();
                  execCmd(cmd);
                }}
                className="w-8 h-8 rounded-[7px] border border-[#E5DDE1] bg-white hover:border-[#9E1E5D] hover:text-[#9E1E5D] flex items-center justify-center text-[#171517]"
              >
                <Icon className="w-3.5 h-3.5" />
              </button>
            ))}

            {/* Highlight & Brand Text Color */}
            <button
              type="button"
              title="تاکید رنگی برند"
              aria-label="رنگ متن برند"
              onMouseDown={(e) => {
                e.preventDefault();
                execCmd('foreColor', '#9E1E5D');
              }}
              className="w-8 h-8 rounded-[7px] border border-[#E5DDE1] bg-white hover:border-[#9E1E5D] text-[#9E1E5D] font-black text-xs flex items-center justify-center"
            >
              A
            </button>
            <button
              type="button"
              title="هایلایت متن"
              aria-label="هایلایت ماژیکی"
              onMouseDown={(e) => {
                e.preventDefault();
                execCmd('hiliteColor', '#FFE3F0');
              }}
              className="w-8 h-8 rounded-[7px] border border-[#E5DDE1] bg-white hover:border-[#9E1E5D] flex items-center justify-center text-[#171517]"
            >
              <Highlighter className="w-3.5 h-3.5" />
            </button>

            <span className="w-px h-5 bg-[#E5DDE1] mx-0.5" aria-hidden="true" />

            {/* Lists, Blockquote, Divider */}
            <button
              type="button"
              title="فهرست نقطه‌ای"
              aria-label="فهرست نقطه‌ای"
              onMouseDown={(e) => {
                e.preventDefault();
                execCmd('insertUnorderedList');
              }}
              className="w-8 h-8 rounded-[7px] border border-[#E5DDE1] bg-white hover:border-[#9E1E5D] flex items-center justify-center"
            >
              <List className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              title="فهرست شماره‌ای"
              aria-label="فهرست شماره‌ای"
              onMouseDown={(e) => {
                e.preventDefault();
                execCmd('insertOrderedList');
              }}
              className="w-8 h-8 rounded-[7px] border border-[#E5DDE1] bg-white hover:border-[#9E1E5D] flex items-center justify-center"
            >
              <ListOrdered className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              title="باکس نقل‌قول"
              aria-label="نقل‌قول"
              onMouseDown={(e) => {
                e.preventDefault();
                execCmd('formatBlock', '<blockquote>');
              }}
              className="w-8 h-8 rounded-[7px] border border-[#E5DDE1] bg-white hover:border-[#9E1E5D] flex items-center justify-center"
            >
              <Quote className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              title="خط جداکننده"
              aria-label="خط افقی"
              onMouseDown={(e) => {
                e.preventDefault();
                execCmd('insertHorizontalRule');
              }}
              className="w-8 h-8 rounded-[7px] border border-[#E5DDE1] bg-white hover:border-[#9E1E5D] flex items-center justify-center"
            >
              <Minus className="w-3.5 h-3.5" />
            </button>

            <span className="w-px h-5 bg-[#E5DDE1] mx-0.5" aria-hidden="true" />

            {/* Alignments & Clean */}
            <button
              type="button"
              title="راست‌چین"
              aria-label="راست‌چین"
              onMouseDown={(e) => {
                e.preventDefault();
                execCmd('justifyRight');
              }}
              className="w-8 h-8 rounded-[7px] border border-[#E5DDE1] bg-white hover:border-[#9E1E5D] flex items-center justify-center"
            >
              <AlignRight className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              title="وسط‌چین"
              aria-label="وسط‌چین"
              onMouseDown={(e) => {
                e.preventDefault();
                execCmd('justifyCenter');
              }}
              className="w-8 h-8 rounded-[7px] border border-[#E5DDE1] bg-white hover:border-[#9E1E5D] flex items-center justify-center"
            >
              <AlignCenter className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              title="چپ‌چین"
              aria-label="چپ‌چین"
              onMouseDown={(e) => {
                e.preventDefault();
                execCmd('justifyLeft');
              }}
              className="w-8 h-8 rounded-[7px] border border-[#E5DDE1] bg-white hover:border-[#9E1E5D] flex items-center justify-center"
            >
              <AlignLeft className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              title="حذف لینک"
              aria-label="حذف لینک"
              onMouseDown={(e) => {
                e.preventDefault();
                execCmd('unlink');
              }}
              className="w-8 h-8 rounded-[7px] border border-[#E5DDE1] bg-white hover:border-[#9E1E5D] flex items-center justify-center"
            >
              <Unlink className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              title="پاک کردن استایل متن انتخاب‌شده"
              aria-label="پاکسازی فرمت"
              onMouseDown={(e) => {
                e.preventDefault();
                execCmd('removeFormat');
              }}
              className="w-8 h-8 rounded-[7px] border border-[#E5DDE1] bg-white hover:border-[#9E1E5D] flex items-center justify-center"
            >
              <RemoveFormatting className="w-3.5 h-3.5" />
            </button>
          </div>
        )}

        {/* Popover 1: Link Inserter */}
        {activePopover === 'link' && (
          <div className="p-4 bg-[#FFF9FC] border-b border-[#F7D7E7] space-y-3 text-xs">
            <div className="flex items-center justify-between">
              <strong className="text-[#171517] font-black">
                درج یا ویرایش لینک هوشمند
              </strong>
              <button
                type="button"
                aria-label="بستن پنل لینک"
                onClick={() => setActivePopover('none')}
                className="w-7 h-7 rounded bg-white border border-[#E5DDE1] flex items-center justify-center"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              <input
                type="text"
                placeholder="متن نمایشی لینک..."
                value={linkText}
                onChange={(e) => setLinkText(e.target.value)}
                className="h-9 rounded-[8px] border border-[#E5DDE1] bg-white px-2.5"
              />
              <input
                type="text"
                dir="ltr"
                placeholder="/shop یا https://..."
                value={linkUrl}
                onChange={(e) => setLinkUrl(e.target.value)}
                className="h-9 rounded-[8px] border border-[#E5DDE1] bg-white px-2.5 text-left"
              />
              <select
                aria-label="انتخاب مسیر داخلی سایت"
                value=""
                onChange={(e) => {
                  if (e.target.value) setLinkUrl(e.target.value);
                }}
                className="h-9 rounded-[8px] border border-[#E5DDE1] bg-white px-2"
              >
                <option value="">لینک سریع به صفحات سایت...</option>
                {internalRouteChoices.map((r) => (
                  <option key={r.url} value={r.url}>
                    {r.label}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-4">
                <label className="inline-flex items-center gap-1.5 cursor-pointer font-bold">
                  <input
                    type="checkbox"
                    checked={linkNewTab}
                    onChange={(e) => setLinkNewTab(e.target.checked)}
                  />
                  <span>باز شدن در تب جدید (target=_blank)</span>
                </label>
                <label className="inline-flex items-center gap-1.5 cursor-pointer font-bold">
                  <input
                    type="checkbox"
                    checked={linkNofollow}
                    onChange={(e) => setLinkNofollow(e.target.checked)}
                  />
                  <span>برچسب سئو nofollow</span>
                </label>
              </div>
              <button
                type="button"
                onClick={handleInsertLink}
                className="min-h-[34px] px-4 rounded-[8px] bg-[#9E1E5D] text-white font-bold"
              >
                درج لینک در متن
              </button>
            </div>
          </div>
        )}

        {/* Popover 2: Media Image Inserter */}
        {activePopover === 'image' && (
          <div className="p-4 bg-[#F6FCF9] border-b border-[#CBEFD9] space-y-3 text-xs">
            <div className="flex items-center justify-between">
              <strong className="text-[#035A30] font-black">
                درج تصویر در متن از کتابخانه رسانه یا آدرس دلخواه
              </strong>
              <button
                type="button"
                aria-label="بستن پنل تصویر"
                onClick={() => setActivePopover('none')}
                className="w-7 h-7 rounded bg-white border border-[#E5DDE1] flex items-center justify-center"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5 items-center">
              <input
                type="text"
                dir="ltr"
                placeholder="/dow-assets/... یا URL تصویر"
                value={imgUrl}
                onChange={(e) => setImgUrl(e.target.value)}
                className="sm:col-span-5 h-9 rounded-[8px] border border-[#E5DDE1] bg-white px-2.5 text-left"
              />
              <input
                type="text"
                placeholder="متن جایگزین سئو (Alt Text)..."
                value={imgAlt}
                onChange={(e) => setImgAlt(e.target.value)}
                className="sm:col-span-5 h-9 rounded-[8px] border border-[#E5DDE1] bg-white px-2.5"
              />
              <button
                type="button"
                onClick={() => handleInsertImage(imgUrl, imgAlt)}
                className="sm:col-span-2 h-9 rounded-[8px] bg-[#08794C] text-white font-bold"
              >
                درج تصویر
              </button>
            </div>

            <div className="flex gap-2 overflow-x-auto no-scrollbar pt-1">
              {mediaAssets.slice(0, 10).map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => handleInsertImage(m.url, m.title)}
                  className="flex-none w-24 p-1.5 rounded-[9px] border border-[#DDE7E1] bg-white hover:border-[#08794C] text-right space-y-1 transition-colors"
                >
                  <img
                    src={m.url}
                    alt={m.title}
                    className="w-full h-12 object-contain bg-[#FCFAF8] rounded"
                  />
                  <span className="block text-[10px] font-bold truncate text-[#171517]">
                    {m.title}
                  </span>
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Popover 3: CTA Box Builder + Saved Reusable Templates */}
        {activePopover === 'cta' && (
          <div className="p-4 bg-[#FFF9FC] border-b border-[#F7B9D8] space-y-4 text-xs">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setCtaSubView('create')}
                  className={`min-h-[32px] px-3 rounded-[8px] font-bold border ${
                    ctaSubView === 'create'
                      ? 'bg-[#9E1E5D] border-[#9E1E5D] text-white'
                      : 'bg-white border-[#E5DDE1] text-[#171517]'
                  }`}
                >
                  طراحی باکس CTA جدید
                </button>
                <button
                  type="button"
                  onClick={() => setCtaSubView('templates')}
                  className={`min-h-[32px] px-3 rounded-[8px] font-bold border ${
                    ctaSubView === 'templates'
                      ? 'bg-[#9E1E5D] border-[#9E1E5D] text-white'
                      : 'bg-white border-[#E5DDE1] text-[#171517]'
                  }`}
                >
                  تمپلیت‌های ذخیره‌شده ({toFa(ctaTemplates.length)})
                </button>
              </div>
              <button
                type="button"
                aria-label="بستن سازنده CTA"
                onClick={() => setActivePopover('none')}
                className="w-7 h-7 rounded bg-white border border-[#E5DDE1] flex items-center justify-center"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>

            {ctaSubView === 'create' ? (
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
                <div className="lg:col-span-7 space-y-3">
                  <div className="flex flex-wrap gap-2">
                    {CTA_TONE_LABELS.map((t) => (
                      <button
                        key={t.id}
                        type="button"
                        onClick={() => setCtaDraft({ ...ctaDraft, tone: t.id })}
                        className={`min-h-[32px] px-2.5 rounded-[8px] border font-bold inline-flex items-center gap-1.5 ${
                          ctaDraft.tone === t.id
                            ? 'border-[#9E1E5D] bg-white text-[#9E1E5D] shadow-2xs'
                            : 'border-[#E5DDE1] bg-white/70 text-[#595452]'
                        }`}
                      >
                        <span
                          className="w-3 h-3 rounded-full border border-black/15"
                          style={{ backgroundColor: t.swatch }}
                        />
                        <span>{t.label}</span>
                      </button>
                    ))}
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                    <input
                      type="text"
                      placeholder="برچسب کوچک (Badge)..."
                      value={ctaDraft.badge}
                      onChange={(e) =>
                        setCtaDraft({ ...ctaDraft, badge: e.target.value })
                      }
                      className="h-9 rounded-[8px] border border-[#E5DDE1] bg-white px-2.5"
                    />
                    <input
                      type="text"
                      placeholder="تیتر باکس فراخوان *"
                      value={ctaDraft.title}
                      onChange={(e) =>
                        setCtaDraft({ ...ctaDraft, title: e.target.value })
                      }
                      className="sm:col-span-2 h-9 rounded-[8px] border border-[#E5DDE1] bg-white px-2.5 font-bold"
                    />
                  </div>

                  <textarea
                    rows={2}
                    placeholder="متن توضیح کوتاه زیر تیتر..."
                    value={ctaDraft.subtitle}
                    onChange={(e) =>
                      setCtaDraft({ ...ctaDraft, subtitle: e.target.value })
                    }
                    className="w-full rounded-[8px] border border-[#E5DDE1] bg-white p-2.5"
                  />

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    <input
                      type="text"
                      placeholder="متن دکمه اصلی *"
                      value={ctaDraft.buttonText}
                      onChange={(e) =>
                        setCtaDraft({ ...ctaDraft, buttonText: e.target.value })
                      }
                      className="h-9 rounded-[8px] border border-[#E5DDE1] bg-white px-2.5 font-bold"
                    />
                    <input
                      type="text"
                      dir="ltr"
                      placeholder="/shop یا URL دکمه"
                      value={ctaDraft.buttonUrl}
                      onChange={(e) =>
                        setCtaDraft({ ...ctaDraft, buttonUrl: e.target.value })
                      }
                      className="h-9 rounded-[8px] border border-[#E5DDE1] bg-white px-2.5 text-left"
                    />
                    <input
                      type="text"
                      placeholder="دکمه دوم (اختیاری)..."
                      value={ctaDraft.secondaryButtonText}
                      onChange={(e) =>
                        setCtaDraft({
                          ...ctaDraft,
                          secondaryButtonText: e.target.value,
                        })
                      }
                      className="h-9 rounded-[8px] border border-[#E5DDE1] bg-white px-2.5"
                    />
                    <input
                      type="text"
                      dir="ltr"
                      placeholder="لینک دکمه دوم (اختیاری)"
                      value={ctaDraft.secondaryButtonUrl}
                      onChange={(e) =>
                        setCtaDraft({
                          ...ctaDraft,
                          secondaryButtonUrl: e.target.value,
                        })
                      }
                      className="h-9 rounded-[8px] border border-[#E5DDE1] bg-white px-2.5 text-left"
                    />
                  </div>

                  <div className="flex flex-wrap items-center gap-2 pt-1">
                    <button
                      type="button"
                      onClick={handleInsertCtaBox}
                      className="min-h-[36px] px-4 rounded-[8px] bg-[#9E1E5D] hover:bg-[#83194F] text-white font-bold"
                    >
                      درج در همین متن
                    </button>

                    <div className="flex-1 min-w-[210px] flex gap-1.5">
                      <input
                        type="text"
                        placeholder="نام تمپلیت برای ذخیره..."
                        value={tplName}
                        onChange={(e) => setTplName(e.target.value)}
                        className="flex-1 h-9 rounded-[8px] border border-[#E5DDE1] bg-white px-2.5"
                      />
                      <button
                        type="button"
                        onClick={handleSaveCtaTemplate}
                        className="min-h-[36px] px-3 rounded-[8px] bg-[#08794C] hover:bg-[#035A30] text-white font-bold whitespace-nowrap"
                      >
                        ذخیره به عنوان تمپلیت
                      </button>
                    </div>
                  </div>
                </div>

                {/* Miniature Live CTA Preview */}
                <div className="lg:col-span-5">
                  <span className="block text-[11px] font-bold text-[#6D666A] mb-1">
                    پیش‌نمایش زنده در صفحه
                  </span>
                  <div
                    className={`bl-cta-box !my-0 bl-cta-${ctaDraft.tone}`}
                    data-cta-box="true"
                  >
                    {ctaDraft.badge && (
                      <span className="bl-cta-badge">{ctaDraft.badge}</span>
                    )}
                    <p className="bl-cta-title">{ctaDraft.title || 'تیتر CTA'}</p>
                    {ctaDraft.subtitle && (
                      <p className="bl-cta-subtitle">{ctaDraft.subtitle}</p>
                    )}
                    <div className="bl-cta-actions">
                      <span className="bl-cta-btn bl-cta-btn-primary">
                        {ctaDraft.buttonText || 'دکمه'}
                      </span>
                      {ctaDraft.secondaryButtonText && (
                        <span className="bl-cta-btn bl-cta-btn-secondary">
                          {ctaDraft.secondaryButtonText}
                        </span>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                {ctaTemplates.map((tpl) => (
                  <div
                    key={tpl.id}
                    className="p-3 rounded-[12px] border border-[#EAE2E6] bg-white space-y-2 flex flex-col justify-between"
                  >
                    <div className="space-y-1">
                      <div className="flex items-center justify-between gap-2">
                        <strong className="text-xs font-black text-[#171517] truncate">
                          {tpl.name}
                        </strong>
                        <span className="px-2 py-0.5 rounded bg-[#FAF5F7] text-[10px] font-bold text-[#9E1E5D]">
                          {CTA_TONE_LABELS.find((x) => x.id === tpl.tone)?.label || tpl.tone}
                        </span>
                      </div>
                      <p className="text-[11px] font-bold text-[#595452] line-clamp-1">
                        {tpl.title}
                      </p>
                      <p className="text-[10px] text-[#8E878A] line-clamp-2">
                        {tpl.subtitle}
                      </p>
                    </div>
                    <div className="flex items-center gap-1.5 pt-2 border-t border-[#F2ECEF]">
                      <button
                        type="button"
                        onClick={() => {
                          insertHtmlAtCaret(buildCtaBoxHtml(tpl));
                          setActivePopover('none');
                          showToast(`تمپلیت «${tpl.name}» در متن درج شد.`, 'success');
                        }}
                        className="flex-1 h-8 rounded-[7px] bg-[#9E1E5D] text-white font-bold text-[11px]"
                      >
                        درج در متن
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setCtaDraft({
                            tone: tpl.tone,
                            badge: tpl.badge || '',
                            title: tpl.title,
                            subtitle: tpl.subtitle,
                            buttonText: tpl.buttonText,
                            buttonUrl: tpl.buttonUrl,
                            secondaryButtonText: tpl.secondaryButtonText || '',
                            secondaryButtonUrl: tpl.secondaryButtonUrl || '/shop',
                          });
                          setCtaSubView('create');
                        }}
                        className="h-8 px-2.5 rounded-[7px] border border-[#E5DDE1] text-[11px] font-bold"
                      >
                        سفارشی‌سازی
                      </button>
                      <button
                        type="button"
                        aria-label={`حذف تمپلیت ${tpl.name}`}
                        onClick={() => deleteCtaTemplate(tpl.id)}
                        className="w-8 h-8 rounded-[7px] bg-[#FEE2E2] text-[#B91C1C] flex items-center justify-center"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Active Editing Area */}
        {mode === 'visual' && (
          <div className="relative bg-white">
            {!value.trim() && (
              <span className="pointer-events-none absolute top-4 right-4 text-xs text-[#8E878A]">
                {placeholder}
              </span>
            )}
            <div
              id={id}
              ref={editorRef}
              contentEditable
              suppressContentEditableWarning
              onInput={syncFromDom}
              onBlur={syncFromDom}
              onKeyUp={saveSelection}
              onMouseUp={saveSelection}
              style={{ minHeight }}
              className="bl-rich-content p-4 sm:p-5 outline-none focus:ring-2 focus:ring-inset focus:ring-[#9E1E5D]/20"
            />
          </div>
        )}

        {mode === 'html' && (
          <div className="p-3 bg-[#1E1A1D] space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#E5DDE1]">
              <span>ویرایشگر مستقیم HTML (تمام تگ‌های استاندارد محتوا، لینک، جدول و باکس CTA پشتیبانی می‌شوند)</span>
              <button
                type="button"
                onClick={() => {
                  const cleaned = sanitizeRichHtml(value);
                  lastEmittedRef.current = cleaned;
                  onChange(cleaned);
                  showToast('کد HTML ایمن‌سازی و تمیز شد.', 'info');
                }}
                className="px-2.5 py-1 rounded bg-white/10 hover:bg-white/20 font-bold text-white"
              >
                ایمن‌سازی HTML
              </button>
            </div>
            <textarea
              id={id}
              dir="ltr"
              value={value}
              onChange={(e) => {
                lastEmittedRef.current = e.target.value;
                onChange(e.target.value);
              }}
              style={{ minHeight }}
              className="w-full rounded-[10px] bg-[#141114] text-[#F9FAFB] border border-[#3B3338] p-3.5 text-xs leading-relaxed text-left outline-none focus:border-[#C03479]"
            />
          </div>
        )}

        {mode === 'preview' && (
          <div
            style={{ minHeight }}
            className="bl-rich-content p-5 bg-[#FCFAF8]"
            dangerouslySetInnerHTML={{
              __html: sanitizeRichHtml(
                containsHtmlMarkup(value)
                  ? value
                  : `<p>${escapeHtmlText(value).replace(/\n+/g, '</p><p>')}</p>`
              ),
            }}
          />
        )}

        {/* WordPress / Yoast Bottom Metrics Strip */}
        <div className="bg-[#FAF5F7] border-t border-[#EAE2E6] px-4 py-2 flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#595452]">
          <div className="flex items-center gap-4 font-bold">
            <span>تعداد کلمات: {toFa(plainStats.words)}</span>
            <span>کاراکتر: {toFa(plainStats.chars)}</span>
            <span>زمان مطالعه: {toFa(plainStats.readMinutes)} دقیقه</span>
          </div>
          <span className="text-[10px] text-[#6D666A]">
            پشتیبانی از تیترهای H2/H3/H4، لینک سئو، تصویر و تمپلیت باکس CTA
          </span>
        </div>
      </div>
    </div>
  );
};
