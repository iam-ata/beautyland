import React, { useEffect, useState } from 'react';
import {
  ArrowRight,
  ExternalLink,
  History,
  Save,
  Trash2,
} from 'lucide-react';
import { useAuthStore } from '@/stores/useAuthStore';
import { useStorefrontStore } from '@/stores/useStorefrontStore';
import { useToastStore } from '@/stores/useToastStore';
import { useRouter } from '@/context/RouterContext';
import { captureEntityRevision } from '@/services/revisions';
import { BlogPost } from '@/types';
import { toFa } from '@/utils/formatters';
import {
  extractParagraphsFromHtml,
  paragraphsToRichHtml,
} from '@/utils/sanitizeRichHtml';
import { AdminPanel, ErrorNotice, FieldLabel } from '../AdminPrimitives';
import { PublishScheduleFields } from '../PublishScheduleFields';
import { RevisionsModal } from '../RevisionsModal';
import { MediaPickerField } from './MediaPickerField';
import { RichContentEditor } from './RichContentEditor';
import { SeoAnalyzerBox } from './SeoAnalyzerBox';

const createBlankPost = (): BlogPost => ({
  id: `post-${Date.now()}`,
  slug: `guide-${Date.now()}`,
  title: '',
  excerpt: '',
  content: [''],
  readTime: '۴ دقیقه',
  category: 'مراقبت پوست',
  date: '۲۶ آبان ۱۴۰۵',
  author: 'تیم تحریریه بیوتی لند',
  image: '/dow-assets/article-skin.webp',
  tags: ['مراقبت پوست'],
  metaTitle: '',
  metaDescription: '',
  focusKeyword: '',
});

export const AdminPostEditorPage: React.FC<{ postId: string }> = ({ postId }) => {
  const { user } = useAuthStore();
  const { blogPosts, seo, upsertBlogPost, deleteBlogPost } = useStorefrontStore();
  const { showToast } = useToastStore();
  const { navigate } = useRouter();
  const [revisionsOpen, setRevisionsOpen] = useState(false);

  const isNew = postId === 'new';
  const existing = isNew ? undefined : blogPosts.find((p) => p.id === postId);

  const [draft, setDraft] = useState<BlogPost>(() =>
    existing
      ? {
          ...existing,
          content: existing.content?.length ? existing.content : [''],
          bodyHtml: existing.bodyHtml || paragraphsToRichHtml(existing.content || []),
          tags: existing.tags || [],
        }
      : {
          ...createBlankPost(),
          bodyHtml: '',
        }
  );
  const [newTag, setNewTag] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    if (!isNew && existing) {
      setDraft({
        ...existing,
        content: existing.content?.length ? existing.content : [''],
        bodyHtml: existing.bodyHtml || paragraphsToRichHtml(existing.content || []),
        tags: existing.tags || [],
      });
    }
  }, [postId, isNew, existing]);

  if (!isNew && !existing) {
    return (
      <AdminPanel title="مقاله یافت نشد">
        <button
          type="button"
          onClick={() => navigate('/admin/posts')}
          className="min-h-[40px] px-4 rounded-[8px] bg-[#9E1E5D] text-white text-xs font-bold inline-flex items-center gap-1.5"
        >
          <ArrowRight className="w-4 h-4" />
          <span>بازگشت به فهرست مقالات</span>
        </button>
      </AdminPanel>
    );
  }

  const handleSave = (e?: React.SyntheticEvent) => {
    e?.preventDefault();
    if (!draft.title.trim() || !draft.slug.trim()) {
      setError('عنوان مقاله و نامک URL الزامی هستند.');
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }
    setError('');
    const finalHtml = (draft.bodyHtml ?? paragraphsToRichHtml(draft.content)).trim();
    const extracted = extractParagraphsFromHtml(finalHtml);
    const updatedPost: BlogPost = {
      ...draft,
      bodyHtml: finalHtml,
      content:
        extracted.length > 0
          ? extracted
          : draft.content.filter((c) => c.trim().length > 0),
    };
    captureEntityRevision({
      entityKind: 'post',
      entityId: updatedPost.id,
      title: updatedPost.title,
      snapshot: updatedPost,
      previousSnapshot: existing,
      savedBy: user?.name || 'مدیر سیستم',
    });
    upsertBlogPost(updatedPost);
    showToast('مقاله با موفقیت ذخیره و در وبلاگ منتشر شد.', 'success');
    navigate('/admin/posts');
  };

  const baseDomain = seo.baseDomain.replace(/\/+$/, '');

  return (
    <form onSubmit={(e) => e.preventDefault()} className="space-y-5 min-w-0 max-w-full">
      <div className="bg-white rounded-[16px] border border-[#EAE2E6] p-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <button
            type="button"
            onClick={() => navigate('/admin/posts')}
            className="min-h-[40px] px-3.5 rounded-[8px] border border-[#E5DDE1] bg-[#FCFAF8] hover:border-[#9E1E5D] text-xs font-bold inline-flex items-center gap-1.5"
          >
            <ArrowRight className="w-4 h-4" />
            <span>بازگشت به کاتالوگ و وبلاگ</span>
          </button>
          <div className="min-w-0">
            <h2 className="text-sm sm:text-base font-black text-[#171517] truncate">
              {isNew ? 'نوشتن مقاله جدید در مجله بیوتی لند' : `ویرایش مقاله: ${draft.title}`}
            </h2>
            <p className="text-[11px] text-[#6D666A] truncate" dir="ltr">
              /blog/{draft.slug}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {!isNew && (
            <>
              <button
                type="button"
                onClick={() => setRevisionsOpen(true)}
                className="min-h-[40px] px-3.5 rounded-[8px] border border-[#E5DDE1] bg-white hover:border-[#9E1E5D] text-xs font-bold inline-flex items-center gap-1.5"
              >
                <History className="w-3.5 h-3.5 text-[#9E1E5D]" />
                <span>تاریخچه نسخه‌ها</span>
              </button>
              <button
                type="button"
                onClick={() => navigate(`/blog/${draft.slug}`)}
                className="min-h-[40px] px-3.5 rounded-[8px] border border-[#E5DDE1] text-xs font-bold inline-flex items-center gap-1.5"
              >
                <span>مشاهده مقاله</span>
                <ExternalLink className="w-3.5 h-3.5 text-[#9E1E5D]" />
              </button>
            </>
          )}
          <button
            type="button"
            onClick={() => handleSave()}
            className="min-h-[40px] px-5 rounded-[8px] bg-[#9E1E5D] hover:bg-[#83194F] text-white text-xs font-bold inline-flex items-center gap-1.5"
          >
            <Save className="w-4 h-4" />
            <span>انتشار و ذخیره مقاله</span>
          </button>
        </div>
      </div>

      <ErrorNotice message={error} onDismiss={() => setError('')} />

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Main Editor (8 cols) */}
        <div className="lg:col-span-8 space-y-5 min-w-0">
          <AdminPanel title="عنوان، خلاصه و بدنه مقاله (بلوک‌های پاراگراف)">
            <div className="space-y-4">
              <FieldLabel htmlFor="bp-title" label="عنوان اصلی مقاله *">
                <input
                  id="bp-title"
                  type="text"
                  required
                  value={draft.title}
                  onChange={(e) => setDraft({ ...draft, title: e.target.value })}
                  className="w-full h-11 rounded-[8px] border border-[#E5DDE1] bg-[#FCFAF8] px-3.5 text-sm font-extrabold"
                />
              </FieldLabel>

              <FieldLabel htmlFor="bp-slug" label="نامک یکتا در URL (Slug) *">
                <input
                  id="bp-slug"
                  type="text"
                  dir="ltr"
                  required
                  value={draft.slug}
                  onChange={(e) =>
                    setDraft({
                      ...draft,
                      slug: e.target.value.replace(/\s+/g, '-').toLowerCase(),
                    })
                  }
                  className="w-full h-10 rounded-[8px] border border-[#E5DDE1] bg-[#FCFAF8] px-3 text-xs text-left"
                />
              </FieldLabel>

              <FieldLabel htmlFor="bp-excerpt" label="خلاصه مقاله (نمایش در کارت مجله و لیست مقالات)">
                <textarea
                  id="bp-excerpt"
                  rows={2}
                  value={draft.excerpt}
                  onChange={(e) => setDraft({ ...draft, excerpt: e.target.value })}
                  className="w-full rounded-[8px] border border-[#E5DDE1] bg-[#FCFAF8] p-3 text-xs leading-relaxed"
                />
              </FieldLabel>

              <div className="pt-2 border-t border-[#F2ECEF]">
                <RichContentEditor
                  id="bp-body"
                  label="محتوای کامل مقاله (ویرایشگر حرفه‌ای + HTML + باکس CTA)"
                  hint="تیترهای H2/H3 به‌صورت خودکار فهرست مطالب (TOC) مقاله را می‌سازند"
                  value={draft.bodyHtml ?? paragraphsToRichHtml(draft.content)}
                  onChange={(html) => {
                    const nextParas = extractParagraphsFromHtml(html);
                    setDraft((prev) => ({
                      ...prev,
                      bodyHtml: html,
                      content: nextParas.length > 0 ? nextParas : prev.content,
                    }));
                  }}
                  minHeight={320}
                />
              </div>
            </div>
          </AdminPanel>

          <SeoAnalyzerBox
            idPrefix="bp-seo"
            panelTitle="سئو مقاله و تحلیلگر هوشمند (Yoast & Rank Math)"
            panelSubtitle="سنجش کلمه کلیدی، مترادف‌ها، چگالی، خوانایی، پیش‌نمایش موبایل/دسکتاپ گوگل و Open Graph"
            entityType="blog"
            title={draft.title}
            slug={draft.slug}
            urlPathPrefix="/blog/"
            contentHtml={draft.bodyHtml || paragraphsToRichHtml(draft.content)}
            hasFeaturedImage={Boolean(draft.image)}
            metaTitle={draft.metaTitle || ''}
            metaDescription={draft.metaDescription || ''}
            focusKeyword={draft.focusKeyword || ''}
            keywordSynonyms={draft.keywordSynonyms || []}
            cornerstone={Boolean(draft.cornerstone)}
            canonicalUrl={draft.canonicalUrl || ''}
            seoRobots={draft.seoRobots || 'index,follow'}
            ogTitle={draft.ogTitle || ''}
            ogDescription={draft.ogDescription || ''}
            baseDomain={baseDomain}
            fallbackDescription={draft.excerpt}
            onChange={(patch) =>
              setDraft((prev) => ({
                ...prev,
                ...patch,
              }))
            }
          />
        </div>

        {/* Left Sidebar (4 cols) */}
        <aside className="lg:col-span-4 space-y-5 lg:sticky lg:top-20 min-w-0">
          <AdminPanel title="تنظیمات انتشار و نویسنده">
            <div className="space-y-3 text-xs">
              <FieldLabel htmlFor="bp-cat" label="دسته‌بندی مقاله">
                <input
                  id="bp-cat"
                  type="text"
                  value={draft.category}
                  onChange={(e) => setDraft({ ...draft, category: e.target.value })}
                  className="w-full h-9 rounded-[8px] border border-[#E5DDE1] bg-[#FCFAF8] px-3"
                />
              </FieldLabel>
              <FieldLabel htmlFor="bp-author" label="نام نویسنده">
                <input
                  id="bp-author"
                  type="text"
                  value={draft.author}
                  onChange={(e) => setDraft({ ...draft, author: e.target.value })}
                  className="w-full h-9 rounded-[8px] border border-[#E5DDE1] bg-[#FCFAF8] px-3"
                />
              </FieldLabel>
              <div className="grid grid-cols-2 gap-2.5">
                <FieldLabel htmlFor="bp-rt" label="زمان مطالعه">
                  <input
                    id="bp-rt"
                    type="text"
                    value={draft.readTime}
                    onChange={(e) => setDraft({ ...draft, readTime: e.target.value })}
                    className="w-full h-9 rounded-[8px] border border-[#E5DDE1] bg-[#FCFAF8] px-2.5"
                  />
                </FieldLabel>
                <FieldLabel htmlFor="bp-dt" label="تاریخ انتشار">
                  <input
                    id="bp-dt"
                    type="text"
                    value={draft.date}
                    onChange={(e) => setDraft({ ...draft, date: e.target.value })}
                    className="w-full h-9 rounded-[8px] border border-[#E5DDE1] bg-[#FCFAF8] px-2.5"
                  />
                </FieldLabel>
              </div>

              <div className="pt-2">
                <PublishScheduleFields
                  idPrefix="bp-sched"
                  compact
                  value={draft}
                  onChange={(patch) => setDraft({ ...draft, ...patch })}
                />
              </div>

              <div className="pt-3 border-t border-[#F2ECEF] flex flex-col gap-2">
                <button
                  type="button"
                  onClick={() => handleSave()}
                  className="w-full min-h-[42px] rounded-[8px] bg-[#9E1E5D] hover:bg-[#83194F] text-white font-bold flex items-center justify-center gap-1.5"
                >
                  <Save className="w-4 h-4" />
                  <span>ذخیره و انتشار</span>
                </button>
                {!isNew && (
                  <button
                    type="button"
                    onClick={() => {
                      deleteBlogPost(draft.id);
                      showToast('مقاله حذف شد.', 'warning');
                      navigate('/admin/posts');
                    }}
                    className="w-full min-h-[38px] rounded-[8px] bg-[#FEE2E2] text-[#B91C1C] font-bold"
                  >
                    حذف مقاله
                  </button>
                )}
              </div>
            </div>
          </AdminPanel>

          <AdminPanel title="برچسب‌ها (Tags)">
            <div className="space-y-3 text-xs">
              <div className="flex flex-wrap gap-1.5">
                {draft.tags.map((tg) => (
                  <span
                    key={tg}
                    className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-[7px] bg-[#FFF0F7] border border-[#F7B9D8] text-[#9E1E5D] font-bold"
                  >
                    <span>{tg}</span>
                    <button
                      type="button"
                      aria-label={`حذف برچسب ${tg}`}
                      onClick={() =>
                        setDraft({ ...draft, tags: draft.tags.filter((x) => x !== tg) })
                      }
                    >
                      ×
                    </button>
                  </span>
                ))}
              </div>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={newTag}
                  onChange={(e) => setNewTag(e.target.value)}
                  placeholder="برچسب جدید..."
                  className="flex-1 h-9 rounded-[8px] border border-[#E5DDE1] bg-[#FCFAF8] px-2.5"
                />
                <button
                  type="button"
                  onClick={() => {
                    if (!newTag.trim()) return;
                    setDraft({ ...draft, tags: [...draft.tags, newTag.trim()] });
                    setNewTag('');
                  }}
                  className="h-9 px-3 rounded-[8px] border border-[#E5DDE1] bg-white font-bold"
                >
                  افزودن
                </button>
              </div>
            </div>
          </AdminPanel>

          <AdminPanel title="تصویر شاخص مقاله">
            <MediaPickerField
              id="bp-img"
              label="تصویر کاور"
              previewAspect="wide"
              value={draft.image}
              onChange={(url) => setDraft({ ...draft, image: url })}
            />
          </AdminPanel>
        </aside>
      </div>

      {!isNew && (
        <RevisionsModal
          isOpen={revisionsOpen}
          onClose={() => setRevisionsOpen(false)}
          entityKind="post"
          entityId={draft.id}
          entityTitle={draft.title}
          currentSnapshot={draft}
          onRestore={(restored) => {
            const p = restored as BlogPost;
            setDraft(p);
            upsertBlogPost(p);
          }}
        />
      )}
    </form>
  );
};
