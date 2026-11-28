import React, { useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  ExternalLink,
  FileEdit,
  Globe,
  History,
  Layers,
  Plus,
  Search,
  Trash2,
} from 'lucide-react';
import { useStorefrontStore } from '@/stores/useStorefrontStore';
import { useToastStore } from '@/stores/useToastStore';
import { useRouter } from '@/context/RouterContext';
import { CustomPage, PageBlock, PageBlockType, PageTemplateKey } from '@/types';
import { toFa } from '@/utils/formatters';
import {
  PAGE_TEMPLATE_CATALOG,
  buildCustomPageFromTemplate,
} from '@/data/pageTemplates';
import { AdminModal, AdminPanel, EmptyState, FieldLabel, StatusBadge } from '../AdminPrimitives';
import { PublishScheduleFields } from '../PublishScheduleFields';
import { RevisionsModal } from '../RevisionsModal';
import { MediaPickerField } from '../editors/MediaPickerField';
import { RichContentEditor } from '../editors/RichContentEditor';
import { SeoAnalyzerBox } from '../editors/SeoAnalyzerBox';

const BLOCK_LABELS: Record<PageBlockType, string> = {
  hero: 'بنر معرفی بالای برگه',
  richtext: 'تیتر و متن پیشرفته',
  callout: 'کادر اطلاعیه رنگی',
  split: 'متن + تصویر کنار هم',
  faq: 'آکاردئون سوالات متداول',
  cta: 'نوار فراخوان اقدام (CTA)',
  productGrid: 'نوار محصولات دسته خاص',
  pickedProducts: 'اسلایدر محصولات انتخاب‌شده',
  comparisonTable: 'جدول مقایسه محصولات',
  videoEmbed: 'پخش ویدیو / ریلز',
  countdown: 'شمارشگر معکوس کمپین',
  reviewsStrip: 'نوار نظرات برتر مشتریان',
  form: 'فرم اختصاصی تعاملی',
};

const createBlockTemplate = (type: PageBlockType): PageBlock => {
  const id = `blk-${Date.now()}-${Math.floor(Math.random() * 1000)}`;
  switch (type) {
    case 'hero':
      return {
        id,
        type,
        title: 'عنوان بنر جدید',
        subtitle: 'توضیح کوتاه معرفی این برگه یا کمپین',
        ctaText: 'مشاهده فروشگاه',
        ctaLink: '/shop',
        tone: 'brand',
      };
    case 'callout':
      return {
        id,
        type,
        title: 'نکته مهم برای مشتریان',
        body: 'متن اطلاعیه یا تضمین ویژه را اینجا بنویسید.',
        tone: 'emerald',
      };
    case 'split':
      return {
        id,
        type,
        title: 'بخش دو ستونه متن و تصویر',
        body: 'توضیحات تکمیلی در کنار تصویر محصول یا راهنما.',
        imageUrl: '/dow-assets/about-perfume.webp',
        ctaText: 'بیشتر ببینید',
        ctaLink: '/shop',
      };
    case 'faq':
      return {
        id,
        type,
        title: 'پرسش‌های متداول',
        faqs: [
          {
            id: `faq-${Date.now()}`,
            question: 'سوال نمونه مشتریان؟',
            answer: 'پاسخ کامل و شفاف تیم بیوتی لند را اینجا وارد کنید.',
          },
        ],
      };
    case 'cta':
      return {
        id,
        type,
        title: 'نیاز به مشاوره تخصصی پیش از خرید دارید؟',
        body: 'آزمون پوستی رایگان را انجام دهید یا با کارشناسان ما تماس بگیرید.',
        ctaText: 'شروع خرید مطمئن',
        ctaLink: '/shop',
      };
    case 'productGrid':
      return {
        id,
        type,
        title: 'محصولات منتخب مرتبط',
        categorySlug: 'skincare',
      };
    case 'pickedProducts':
      return {
        id,
        type,
        title: 'محصولات دست‌چین‌شده برای شما',
        productIds: [],
      };
    case 'comparisonTable':
      return {
        id,
        type,
        title: 'مقایسه تخصصی ویژگی‌ها و ترکیبات',
        productIds: [],
      };
    case 'videoEmbed':
      return {
        id,
        type,
        title: 'ویدیوی معرفی و آموزش مصرف',
        videoUrl: '',
      };
    case 'countdown':
      return {
        id,
        type,
        title: 'کمپین فروش ویژه زمان‌دار',
        subtitle: 'تا پایان تخفیف باقی مانده است',
        countdownTarget: new Date(Date.now() + 72 * 3600 * 1000).toISOString(),
        ctaText: 'استفاده از تخفیف',
        ctaLink: '/shop',
      };
    case 'reviewsStrip':
      return {
        id,
        type,
        title: 'تجربه خریداران واقعی بیوتی لند',
      };
    case 'form':
      return {
        id,
        type,
        title: 'فرم دریافت مشاوره یا ثبت درخواست',
        formSlug: 'contact',
      };
    case 'richtext':
    default:
      return {
        id,
        type: 'richtext',
        title: 'بخش متنی جدید',
        body: 'متن کامل توضیحات، راهنمای مصرف یا بندهای قانونی خود را اینجا اضافه یا ویرایش کنید.',
      };
  }
};

interface CoreSitePageRow {
  path: string;
  title: string;
  group: string;
  editAdminPath: string;
  seoPath: string;
}

export const CORE_SITE_PAGES: CoreSitePageRow[] = [
  {
    path: '/',
    title: 'صفحه اصلی فروشگاه (Home)',
    group: 'ویترین و لندینگ',
    editAdminPath: '/admin/appearance/home-sections',
    seoPath: '/',
  },
  {
    path: '/shop',
    title: 'آرشیو فروشگاه و فیلترها',
    group: 'فروشگاه',
    editAdminPath: '/admin/shop-pages?tab=shop',
    seoPath: '/shop',
  },
  {
    path: '/brands',
    title: 'صفحه برندها و آرشیو برند',
    group: 'فروشگاه',
    editAdminPath: '/admin/shop-pages?tab=brands',
    seoPath: '/brands',
  },
  {
    path: '/product/estee-lauder-double-wear',
    title: 'قالب صفحه محصول و ویژگی‌ها (PDP)',
    group: 'فروشگاه',
    editAdminPath: '/admin/shop-pages?tab=product',
    seoPath: '/shop',
  },
  {
    path: '/blog',
    title: 'صفحه اصلی مجله زیبایی (وبلاگ)',
    group: 'مجله و محتوا',
    editAdminPath: '/admin/posts/settings',
    seoPath: '/blog',
  },
  {
    path: '/original-products',
    title: 'صفحه تضمین محصولات اورجینال',
    group: 'ویترین و لندینگ',
    editAdminPath: '/admin/content/original',
    seoPath: '/original-products',
  },
  {
    path: '/about',
    title: 'درباره ما',
    group: 'معرفی و ارتباط',
    editAdminPath: '/admin/content/about-contact',
    seoPath: '/about',
  },
  {
    path: '/contact',
    title: 'تماس با ما و پشتیبانی',
    group: 'معرفی و ارتباط',
    editAdminPath: '/admin/content/about-contact',
    seoPath: '/contact',
  },
  {
    path: '/routine/skin',
    title: 'صفحه اختصاصی روتین پوست',
    group: 'روتین تخصصی',
    editAdminPath: '/admin/content/routines',
    seoPath: '/routine/skin',
  },
  {
    path: '/routine/hair',
    title: 'صفحه اختصاصی روتین مو',
    group: 'روتین تخصصی',
    editAdminPath: '/admin/content/routines',
    seoPath: '/routine/hair',
  },
  {
    path: '/routine/makeup',
    title: 'صفحه اختصاصی روتین میکاپ',
    group: 'روتین تخصصی',
    editAdminPath: '/admin/content/routines',
    seoPath: '/routine/makeup',
  },
  {
    path: '/cart',
    title: 'سبد خرید و کشوی سبد خرید',
    group: 'مسیر خرید',
    editAdminPath: '/admin/shop-pages?tab=cart',
    seoPath: '/cart',
  },
  {
    path: '/checkout',
    title: 'تکمیل سفارش و تسویه حساب',
    group: 'مسیر خرید',
    editAdminPath: '/admin/shop-pages?tab=checkout',
    seoPath: '/checkout',
  },
  {
    path: '/order-success',
    title: 'صفحه رسید و ثبت موفق سفارش',
    group: 'مسیر خرید',
    editAdminPath: '/admin/shop-pages?tab=checkout',
    seoPath: '/order-success',
  },
  {
    path: '/login',
    title: 'ورود و ثبت‌نام با OTP',
    group: 'حساب کاربری',
    editAdminPath: '/admin/shop-pages?tab=account',
    seoPath: '/login',
  },
  {
    path: '/profile',
    title: 'پنل حساب کاربری مشتری',
    group: 'حساب کاربری',
    editAdminPath: '/admin/shop-pages?tab=account',
    seoPath: '/profile',
  },
  {
    path: '/track-order',
    title: 'صفحه پیگیری آنی سفارش',
    group: 'مسیر خرید',
    editAdminPath: '/admin/orders',
    seoPath: '/track-order',
  },
  {
    path: '/compare',
    title: 'جدول مقایسه تخصصی محصولات',
    group: 'فروشگاه و کاتالوگ',
    editAdminPath: '/admin/shop-pages?tab=shop',
    seoPath: '/compare',
  },
];

export const AdminPagesPanel: React.FC = () => {
  const {
    cms,
    seo,
    products,
    categories,
    customPages,
    upsertCustomPage,
    duplicatePage,
    deleteCustomPage,
  } = useStorefrontStore();
  const { showToast } = useToastStore();
  const { navigate } = useRouter();

  const [pageScope, setPageScope] = useState<'all' | 'core' | 'custom'>('all');
  const [pageSearch, setPageSearch] = useState('');
  const [selectedPageId, setSelectedPageId] = useState<string>(
    customPages[0]?.id || ''
  );
  const [revisionsOpen, setRevisionsOpen] = useState(false);
  const [templateModalOpen, setTemplateModalOpen] = useState(false);
  const [selectedTemplate, setSelectedTemplate] = useState<PageTemplateKey>('routine');
  const [templateTitle, setTemplateTitle] = useState('');
  const [templateSlug, setTemplateSlug] = useState('');
  const [templateRouteMode, setTemplateRouteMode] = useState<'page' | 'routine'>('routine');
  const [sourceRoutineSlug, setSourceRoutineSlug] = useState(
    cms.routineDetailPages?.[0]?.slug || 'skin'
  );

  const activePage: CustomPage | undefined =
    customPages.find((p) => p.id === selectedPageId) || customPages[0];

  const notify = (msg = 'تغییرات برگه ذخیره شد.') => {
    showToast(msg, 'success');
  };

  const getCustomPagePath = (pg: Pick<CustomPage, 'slug' | 'routeMode'>) =>
    pg.routeMode === 'routine' ? `/routine/${pg.slug}` : `/page/${pg.slug}`;

  const handleOpenTemplateModal = () => {
    setSelectedTemplate('routine');
    setTemplateTitle('');
    setTemplateSlug('');
    setTemplateRouteMode('routine');
    setSourceRoutineSlug(cms.routineDetailPages?.[0]?.slug || 'skin');
    setTemplateModalOpen(true);
  };

  const handleCreateCustomPage = () => {
    const created = buildCustomPageFromTemplate(selectedTemplate, customPages, cms, {
      title: templateTitle.trim() || undefined,
      desiredSlug: templateSlug.trim() || undefined,
      routeMode: selectedTemplate === 'routine' ? templateRouteMode : 'page',
      sourceRoutineSlug,
    });
    upsertCustomPage(created);
    setSelectedPageId(created.id);
    setTemplateModalOpen(false);
    setPageScope('custom');
    notify(`برگه «${created.title}» با نشانی ${getCustomPagePath(created)} ایجاد شد.`);
  };

  const moveBlock = (index: number, dir: 'up' | 'down') => {
    if (!activePage) return;
    const swapIdx = dir === 'up' ? index - 1 : index + 1;
    if (swapIdx < 0 || swapIdx >= activePage.blocks.length) return;
    const nextBlocks = [...activePage.blocks];
    [nextBlocks[index], nextBlocks[swapIdx]] = [
      nextBlocks[swapIdx],
      nextBlocks[index],
    ];
    upsertCustomPage({ ...activePage, blocks: nextBlocks, updatedAt: 'هم‌اکنون' });
  };

  const updateBlock = (blockId: string, patch: Partial<PageBlock>) => {
    if (!activePage) return;
    upsertCustomPage({
      ...activePage,
      updatedAt: 'هم‌اکنون',
      blocks: activePage.blocks.map((b) =>
        b.id === blockId ? { ...b, ...patch } : b
      ),
    });
  };

  const removeBlock = (blockId: string) => {
    if (!activePage) return;
    upsertCustomPage({
      ...activePage,
      updatedAt: 'هم‌اکنون',
      blocks: activePage.blocks.filter((b) => b.id !== blockId),
    });
    notify('بلاک از برگه حذف شد.');
  };

  const filteredCorePages = CORE_SITE_PAGES.filter((p) => {
    const q = pageSearch.trim().toLowerCase();
    return !q || `${p.title} ${p.path} ${p.group}`.toLowerCase().includes(q);
  });

  return (
    <div className="space-y-5">
      {/* Top Unified WordPress Pages Controls */}
      <AdminPanel
        title="مدیریت یکپارچه همه برگه‌های وب‌سایت"
        subtitle="درست مانند برگه‌های وردپرس، تمام صفحات اصلی سایت و برگه‌های سفارشی (/page/*) با لینک مستقیم به ویرایشگر، پیش‌نمایش و سئو در اینجا یکجا هستند"
        actions={
          <button
            type="button"
            onClick={handleOpenTemplateModal}
            className="min-h-[38px] px-4 rounded-[8px] bg-[#9E1E5D] hover:bg-[#83194F] text-white text-xs font-bold inline-flex items-center gap-1.5"
          >
            <Plus className="w-4 h-4" />
            <span>ساخت برگه جدید از قالب</span>
          </button>
        }
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap gap-1.5">
            {(
              [
                { id: 'all', label: `همه برگه‌ها (${toFa(CORE_SITE_PAGES.length + customPages.length)})` },
                { id: 'core', label: `برگه‌های اصلی سایت (${toFa(CORE_SITE_PAGES.length)})` },
                { id: 'custom', label: `برگه‌های سفارشی (${toFa(customPages.length)})` },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setPageScope(tab.id)}
                className={`min-h-[36px] px-3.5 rounded-[8px] border text-xs font-bold transition-colors ${
                  pageScope === tab.id
                    ? 'bg-[#9E1E5D] border-[#9E1E5D] text-white'
                    : 'bg-white border-[#E5DDE1] text-[#595452] hover:border-[#9E1E5D]'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <div className="relative min-w-[220px]">
            <Search
              className="w-4 h-4 text-[#6D666A] absolute right-3 top-1/2 -translate-y-1/2"
              aria-hidden="true"
            />
            <input
              type="text"
              value={pageSearch}
              onChange={(e) => setPageSearch(e.target.value)}
              placeholder="جستجو نام یا مسیر برگه..."
              className="w-full h-9 rounded-[8px] border border-[#E5DDE1] bg-[#FCFAF8] pr-9 pl-3 text-xs"
            />
          </div>
        </div>
      </AdminPanel>

      {/* Core Website Pages Matrix */}
      {(pageScope === 'all' || pageScope === 'core') && (
        <AdminPanel
          title={`برگه‌های اصلی فروشگاه (${toFa(filteredCorePages.length)} صفحه فعال)`}
          subtitle="برای ویرایش چیدمان، متون، تصاویر یا تنظیمات هر صفحه اصلی روی «ویرایش محتوا» کلیک کنید"
        >
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {filteredCorePages.map((pg) => {
              const targetPath =
                pg.path === '/product/estee-lauder-double-wear' && products[0]?.slug
                  ? `/product/${products[0].slug}`
                  : pg.path;
              return (
                <div
                  key={pg.path}
                  className="p-3.5 rounded-[12px] border border-[#EAE2E6] bg-[#FCFAF8] flex flex-wrap items-center justify-between gap-3 text-xs"
                >
                  <div className="min-w-0 space-y-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      <strong className="text-[#171517] font-extrabold">{pg.title}</strong>
                      <span className="px-2 py-0.5 rounded bg-white border border-[#EAE2E6] text-[10px] font-bold text-[#6D666A]">
                        {pg.group}
                      </span>
                    </div>
                    <p dir="ltr" className="text-[11px] text-[#6D666A] text-left truncate">
                      {targetPath}
                    </p>
                  </div>

                  <div className="flex items-center gap-1.5 flex-shrink-0">
                    <button
                      type="button"
                      onClick={() => navigate(pg.editAdminPath)}
                      className="min-h-[34px] px-3 rounded-[8px] bg-[#9E1E5D] hover:bg-[#83194F] text-white font-bold inline-flex items-center gap-1"
                    >
                      <FileEdit className="w-3.5 h-3.5" />
                      <span>ویرایش محتوا</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => navigate(`/admin/seo/meta?ref=${encodeURIComponent(`page:${pg.seoPath}`)}`)}
                      aria-label={`سئو ${pg.title}`}
                      title="سئو و متا"
                      className="min-h-[34px] px-2.5 rounded-[8px] border border-[#E5DDE1] bg-white hover:border-[#9E1E5D] text-[#595452] font-bold inline-flex items-center gap-1"
                    >
                      <Globe className="w-3.5 h-3.5 text-[#08794C]" />
                      <span>سئو</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => navigate(targetPath)}
                      aria-label={`مشاهده ${pg.title}`}
                      title="مشاهده در سایت"
                      className="min-h-[34px] px-2.5 rounded-[8px] border border-[#E5DDE1] bg-white hover:border-[#9E1E5D] text-[#595452] font-bold inline-flex items-center gap-1"
                    >
                      <ExternalLink className="w-3.5 h-3.5 text-[#9E1E5D]" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </AdminPanel>
      )}

      {/* Custom Pages Gutenberg Block Builder */}
      {(pageScope === 'all' || pageScope === 'custom') && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
      <AdminPanel
        className="lg:col-span-4"
        title="همه برگه‌های اختصاصی و قالبی"
        subtitle="از قالب‌های آماده روتین، کمپین یا ویترین استفاده کنید و محتوای هر برگه را زنده ویرایش کنید"
        actions={
          <button
            type="button"
            onClick={handleOpenTemplateModal}
            className="min-h-[36px] px-3 rounded-[8px] bg-[#9E1E5D] hover:bg-[#83194F] text-white text-xs font-bold inline-flex items-center gap-1"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>برگه جدید</span>
          </button>
        }
      >
        {customPages.length === 0 ? (
          <EmptyState
            title="برگه‌ای ساخته نشده"
            description="برای ساخت صفحه روتین جدید، قوانین یا کمپین فصلی دکمه برگه جدید را بزنید."
          />
        ) : (
          <div className="space-y-2.5">
            {customPages.map((pg) => {
              const selected = activePage?.id === pg.id;
              const pgPath = getCustomPagePath(pg);
              const tplTitle =
                PAGE_TEMPLATE_CATALOG.find((t) => t.id === (pg.template || 'blocks'))
                  ?.badge || 'برگه';
              return (
                <div
                  key={pg.id}
                  className={`p-3 rounded-[12px] border transition-colors ${
                    selected
                      ? 'bg-[#FFF0F7] border-[#9E1E5D]'
                      : 'bg-[#FCFAF8] border-[#EAE2E6] hover:border-[#9E1E5D]/50'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => setSelectedPageId(pg.id)}
                    className="w-full text-right space-y-1.5"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <strong className="text-xs font-extrabold text-[#171517]">
                        {pg.title}
                      </strong>
                      <StatusBadge
                        tone={
                          pg.status === 'published'
                            ? 'success'
                            : pg.status === 'scheduled'
                            ? 'warning'
                            : 'neutral'
                        }
                        label={
                          pg.status === 'published'
                            ? 'منتشرشده'
                            : pg.status === 'scheduled'
                            ? 'زمان‌بندی'
                            : 'پیش‌نویس'
                        }
                        hideIcon
                      />
                    </div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[10px] px-2 py-0.5 rounded bg-white border border-[#EAE2E6] text-[#595452] font-bold">
                        {tplTitle}
                      </span>
                      <p dir="ltr" className="text-[11px] text-[#6D666A] text-left">
                        {pgPath}
                      </p>
                    </div>
                  </button>

                  <div className="pt-2 mt-2 border-t border-[#EFEAEF] flex items-center justify-between text-[11px]">
                    <span>{toFa(pg.blocks.length)} بلاک محتوا</span>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => navigate(pgPath)}
                        className="inline-flex items-center gap-1 text-[#9E1E5D] font-bold hover:underline"
                      >
                        <span>مشاهده</span>
                        <ExternalLink className="w-3 h-3" />
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          const cloned = duplicatePage(pg.id);
                          if (cloned) {
                            setSelectedPageId(cloned.id);
                            showToast(`نسخه کپی برگه ساخته شد (${getCustomPagePath(cloned)}).`, 'success');
                          }
                        }}
                        className="text-[#171517] hover:text-[#9E1E5D] font-bold"
                      >
                        تکثیر
                      </button>
                      {customPages.length > 1 && (
                        <button
                          type="button"
                          aria-label={`حذف برگه ${pg.title}`}
                          onClick={() => {
                            deleteCustomPage(pg.id);
                            showToast('برگه به زباله‌دان منتقل شد.', 'info');
                          }}
                          className="text-[#B91C1C] hover:underline font-bold"
                        >
                          حذف
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </AdminPanel>

      <AdminPanel
        className="lg:col-span-8"
        title={activePage ? `ویرایشگر برگه: ${activePage.title}` : 'ویرایشگر برگه'}
        subtitle={
          activePage
            ? `مسیر زنده این برگه: ${getCustomPagePath(activePage)} — همراه با تنظیمات قالب، بلاک‌ها و سئو`
            : 'یک برگه را انتخاب کنید'
        }
        actions={
          activePage && (
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => setRevisionsOpen(true)}
                className="min-h-[36px] px-3 rounded-[8px] border border-[#E5DDE1] bg-white hover:border-[#9E1E5D] text-xs font-bold inline-flex items-center gap-1.5"
              >
                <History className="w-3.5 h-3.5 text-[#9E1E5D]" />
                <span>تاریخچه نسخه‌ها</span>
              </button>
              <button
                type="button"
                onClick={() => navigate(getCustomPagePath(activePage))}
                className="min-h-[36px] px-3 rounded-[8px] border border-[#E5DDE1] hover:border-[#9E1E5D] text-xs font-bold inline-flex items-center gap-1.5"
              >
                <ExternalLink className="w-3.5 h-3.5 text-[#9E1E5D]" />
                <span>پیش‌نمایش زنده برگه</span>
              </button>
            </div>
          )
        }
      >
        {activePage ? (
          <div className="space-y-5">
            <div className="p-4 rounded-[12px] border border-[#EAE2E6] bg-[#FCFAF8] grid grid-cols-1 md:grid-cols-12 gap-3">
              <div className="md:col-span-4">
                <FieldLabel htmlFor="cp-title" label="عنوان اصلی برگه">
                  <input
                    id="cp-title"
                    type="text"
                    value={activePage.title}
                    onChange={(e) =>
                      upsertCustomPage({ ...activePage, title: e.target.value })
                    }
                    className="w-full h-9 rounded-[8px] border border-[#E5DDE1] bg-white px-3 text-xs font-bold"
                  />
                </FieldLabel>
              </div>
              <div className="md:col-span-3">
                <FieldLabel htmlFor="cp-slug" label="نامک URL (انگلیسی)">
                  <input
                    id="cp-slug"
                    type="text"
                    dir="ltr"
                    value={activePage.slug}
                    onChange={(e) =>
                      upsertCustomPage({
                        ...activePage,
                        slug: e.target.value.replace(/[^a-zA-Z0-9-_]/g, '').toLowerCase(),
                      })
                    }
                    className="w-full h-9 rounded-[8px] border border-[#E5DDE1] bg-white px-3 text-xs text-left"
                  />
                </FieldLabel>
              </div>
              <div className="md:col-span-2">
                <FieldLabel htmlFor="cp-route-mode" label="پیشوند مسیر">
                  <select
                    id="cp-route-mode"
                    dir="ltr"
                    value={activePage.routeMode || 'page'}
                    onChange={(e) =>
                      upsertCustomPage({
                        ...activePage,
                        routeMode: e.target.value as 'page' | 'routine',
                      })
                    }
                    className="w-full h-9 rounded-[8px] border border-[#E5DDE1] bg-white px-2 text-xs font-bold text-left"
                  >
                    <option value="page">/page/</option>
                    <option value="routine">/routine/</option>
                  </select>
                </FieldLabel>
              </div>
              <div className="md:col-span-3">
                <FieldLabel htmlFor="cp-status" label="وضعیت انتشار">
                  <select
                    id="cp-status"
                    value={activePage.status}
                    onChange={(e) =>
                      upsertCustomPage({
                        ...activePage,
                        status: e.target.value as CustomPage['status'],
                      })
                    }
                    className="w-full h-9 rounded-[8px] border border-[#E5DDE1] bg-white px-2.5 text-xs font-bold"
                  >
                    <option value="published">منتشرشده در سایت</option>
                    <option value="draft">پیش‌نویس (مخفی)</option>
                    <option value="scheduled">زمان‌بندی‌شده</option>
                  </select>
                </FieldLabel>
              </div>

              <div className="md:col-span-12">
                <FieldLabel htmlFor="cp-sub" label="زیرعنوان توضیحی بالای برگه">
                  <input
                    id="cp-sub"
                    type="text"
                    value={activePage.subtitle || ''}
                    onChange={(e) =>
                      upsertCustomPage({ ...activePage, subtitle: e.target.value })
                    }
                    className="w-full h-9 rounded-[8px] border border-[#E5DDE1] bg-white px-3 text-xs"
                  />
                </FieldLabel>
              </div>

              <div className="md:col-span-12">
                <PublishScheduleFields
                  idPrefix={`cp-sched-${activePage.id}`}
                  value={activePage}
                  onChange={(patch) =>
                    upsertCustomPage({
                      ...activePage,
                      status: patch.publishStatus,
                      publishAt: patch.publishAt,
                      unpublishAt: patch.unpublishAt,
                    })
                  }
                />
              </div>
            </div>

            {activePage.template === 'routine' && activePage.templateData?.routine && (
              <div className="p-4 rounded-[12px] border border-[#F7B9D8] bg-[#FFF8FB] space-y-4">
                <div className="flex items-center justify-between">
                  <h3 className="text-xs font-extrabold text-[#9E1E5D]">
                    تنظیمات قالب روتین تخصصی (گام‌های روتین)
                  </h3>
                  <button
                    type="button"
                    onClick={() => {
                      const rt = activePage.templateData!.routine!;
                      upsertCustomPage({
                        ...activePage,
                        templateData: {
                          ...activePage.templateData,
                          routine: {
                            ...rt,
                            steps: [
                              ...rt.steps,
                              {
                                num: toFa(rt.steps.length + 1),
                                title: `گام ${toFa(rt.steps.length + 1)}`,
                                filterKey: 'skincare',
                                desc: 'توضیح کوتاه مرحله روتین',
                              },
                            ],
                          },
                        },
                      });
                    }}
                    className="px-2.5 py-1 rounded-[8px] bg-white border border-[#9E1E5D] text-[#9E1E5D] text-[11px] font-bold"
                  >
                    + افزودن گام روتین
                  </button>
                </div>
                <div className="space-y-2.5">
                  {activePage.templateData.routine.steps.map((st, sIdx) => (
                    <div
                      key={`${sIdx}-${st.num}`}
                      className="p-3 rounded-[10px] bg-white border border-[#EAE2E6] grid grid-cols-1 sm:grid-cols-12 gap-2.5 text-xs"
                    >
                      <input
                        type="text"
                        aria-label={`شماره گام ${sIdx + 1}`}
                        value={st.num}
                        onChange={(e) => {
                          const rt = activePage.templateData!.routine!;
                          upsertCustomPage({
                            ...activePage,
                            templateData: {
                              ...activePage.templateData,
                              routine: {
                                ...rt,
                                steps: rt.steps.map((x, idx) =>
                                  idx === sIdx ? { ...x, num: e.target.value } : x
                                ),
                              },
                            },
                          });
                        }}
                        className="sm:col-span-2 h-8 rounded border border-[#E5DDE1] px-2 font-bold"
                      />
                      <input
                        type="text"
                        aria-label={`عنوان گام ${sIdx + 1}`}
                        value={st.title}
                        onChange={(e) => {
                          const rt = activePage.templateData!.routine!;
                          upsertCustomPage({
                            ...activePage,
                            templateData: {
                              ...activePage.templateData,
                              routine: {
                                ...rt,
                                steps: rt.steps.map((x, idx) =>
                                  idx === sIdx ? { ...x, title: e.target.value } : x
                                ),
                              },
                            },
                          });
                        }}
                        className="sm:col-span-5 h-8 rounded border border-[#E5DDE1] px-2 font-bold"
                      />
                      <select
                        aria-label={`دسته محصولات گام ${sIdx + 1}`}
                        value={st.filterKey}
                        onChange={(e) => {
                          const rt = activePage.templateData!.routine!;
                          upsertCustomPage({
                            ...activePage,
                            templateData: {
                              ...activePage.templateData,
                              routine: {
                                ...rt,
                                steps: rt.steps.map((x, idx) =>
                                  idx === sIdx ? { ...x, filterKey: e.target.value } : x
                                ),
                              },
                            },
                          });
                        }}
                        className="sm:col-span-4 h-8 rounded border border-[#E5DDE1] px-2"
                      >
                        <option value="">همه دسته‌ها</option>
                        {categories.map((c) => (
                          <option key={c.id} value={c.slug}>
                            {c.title}
                          </option>
                        ))}
                      </select>
                      <button
                        type="button"
                        aria-label={`حذف گام ${st.title}`}
                        onClick={() => {
                          const rt = activePage.templateData!.routine!;
                          upsertCustomPage({
                            ...activePage,
                            templateData: {
                              ...activePage.templateData,
                              routine: {
                                ...rt,
                                steps: rt.steps.filter((_, idx) => idx !== sIdx),
                              },
                            },
                          });
                        }}
                        className="sm:col-span-1 h-8 rounded bg-[#FEE2E2] text-[#B91C1C] flex items-center justify-center"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                      <input
                        type="text"
                        aria-label={`توضیح گام ${sIdx + 1}`}
                        value={st.desc}
                        onChange={(e) => {
                          const rt = activePage.templateData!.routine!;
                          upsertCustomPage({
                            ...activePage,
                            templateData: {
                              ...activePage.templateData,
                              routine: {
                                ...rt,
                                steps: rt.steps.map((x, idx) =>
                                  idx === sIdx ? { ...x, desc: e.target.value } : x
                                ),
                              },
                            },
                          });
                        }}
                        className="sm:col-span-12 h-8 rounded border border-[#E5DDE1] px-2.5"
                      />
                    </div>
                  ))}
                </div>
              </div>
            )}

            {activePage.template === 'campaign' && activePage.templateData?.campaign && (
              <div className="p-4 rounded-[12px] border border-[#F7B9D8] bg-[#FFF8FB] grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                <h3 className="sm:col-span-2 text-xs font-extrabold text-[#9E1E5D]">
                  تنظیمات قالب لندینگ کمپین و فروش ویژه
                </h3>
                <FieldLabel htmlFor="cmp-badge" label="نشان بالای کمپین">
                  <input
                    id="cmp-badge"
                    type="text"
                    value={activePage.templateData.campaign.badge}
                    onChange={(e) =>
                      upsertCustomPage({
                        ...activePage,
                        templateData: {
                          ...activePage.templateData,
                          campaign: {
                            ...activePage.templateData!.campaign!,
                            badge: e.target.value,
                          },
                        },
                      })
                    }
                    className="w-full h-9 rounded-[8px] border border-[#E5DDE1] bg-white px-3"
                  />
                </FieldLabel>
                <FieldLabel htmlFor="cmp-cd" label="تاریخ پایان شمارش‌معکوس (ISO)">
                  <input
                    id="cmp-cd"
                    type="text"
                    dir="ltr"
                    value={activePage.templateData.campaign.countdownTarget || ''}
                    onChange={(e) =>
                      upsertCustomPage({
                        ...activePage,
                        templateData: {
                          ...activePage.templateData,
                          campaign: {
                            ...activePage.templateData!.campaign!,
                            countdownTarget: e.target.value,
                          },
                        },
                      })
                    }
                    className="w-full h-9 rounded-[8px] border border-[#E5DDE1] bg-white px-3 text-left"
                  />
                </FieldLabel>
                <FieldLabel htmlFor="cmp-ht" label="تیتر بنر کمپین">
                  <input
                    id="cmp-ht"
                    type="text"
                    value={activePage.templateData.campaign.heroTitle}
                    onChange={(e) =>
                      upsertCustomPage({
                        ...activePage,
                        templateData: {
                          ...activePage.templateData,
                          campaign: {
                            ...activePage.templateData!.campaign!,
                            heroTitle: e.target.value,
                          },
                        },
                      })
                    }
                    className="w-full h-9 rounded-[8px] border border-[#E5DDE1] bg-white px-3 font-bold"
                  />
                </FieldLabel>
                <FieldLabel htmlFor="cmp-cat" label="فیلتر دسته محصولات کمپین">
                  <select
                    id="cmp-cat"
                    value={activePage.templateData.campaign.categorySlug || ''}
                    onChange={(e) =>
                      upsertCustomPage({
                        ...activePage,
                        templateData: {
                          ...activePage.templateData,
                          campaign: {
                            ...activePage.templateData!.campaign!,
                            categorySlug: e.target.value,
                          },
                        },
                      })
                    }
                    className="w-full h-9 rounded-[8px] border border-[#E5DDE1] bg-white px-2.5"
                  >
                    <option value="">همه دسته‌ها</option>
                    {categories.map((c) => (
                      <option key={c.id} value={c.slug}>
                        {c.title}
                      </option>
                    ))}
                  </select>
                </FieldLabel>
                <div className="sm:col-span-2 space-y-1.5">
                  <span className="font-bold text-[#171517] block">
                    انتخاب دستی محصولات کمپین (در صورت انتخاب، اولویت با محصولات تیک‌خورده است):
                  </span>
                  <div className="max-h-36 overflow-y-auto grid grid-cols-1 sm:grid-cols-2 gap-1.5 p-2 rounded-[8px] bg-white border border-[#EAE2E6]">
                    {products.slice(0, 20).map((p) => {
                      const picked = (activePage.templateData!.campaign!.productIds || []).includes(
                        p.id
                      );
                      return (
                        <label
                          key={p.id}
                          className="inline-flex items-center gap-1.5 text-[11px] cursor-pointer"
                        >
                          <input
                            type="checkbox"
                            checked={picked}
                            onChange={(e) => {
                              const prevIds = activePage.templateData!.campaign!.productIds || [];
                              const nextIds = e.target.checked
                                ? [...prevIds, p.id]
                                : prevIds.filter((id) => id !== p.id);
                              upsertCustomPage({
                                ...activePage,
                                templateData: {
                                  ...activePage.templateData,
                                  campaign: {
                                    ...activePage.templateData!.campaign!,
                                    productIds: nextIds,
                                  },
                                },
                              });
                            }}
                          />
                          <span className="truncate">{p.title}</span>
                        </label>
                      );
                    })}
                  </div>
                </div>
              </div>
            )}

            {activePage.template === 'original' && activePage.templateData?.original && (
              <div className="p-4 rounded-[12px] border border-[#B6E9CE] bg-[#F5FCF8] grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                <h3 className="sm:col-span-2 text-xs font-extrabold text-[#035A30]">
                  تنظیمات قالب ویترین اورجینال
                </h3>
                <FieldLabel htmlFor="orig-ht" label="عنوان بنر اصلی">
                  <input
                    id="orig-ht"
                    type="text"
                    value={activePage.templateData.original.heroTitle}
                    onChange={(e) =>
                      upsertCustomPage({
                        ...activePage,
                        templateData: {
                          ...activePage.templateData,
                          original: {
                            ...activePage.templateData!.original!,
                            heroTitle: e.target.value,
                          },
                        },
                      })
                    }
                    className="w-full h-9 rounded-[8px] border border-[#E5DDE1] bg-white px-3 font-bold"
                  />
                </FieldLabel>
                <FieldLabel htmlFor="orig-badge" label="متن مهر اصالت">
                  <input
                    id="orig-badge"
                    type="text"
                    value={activePage.templateData.original.rotatingBadgeText}
                    onChange={(e) =>
                      upsertCustomPage({
                        ...activePage,
                        templateData: {
                          ...activePage.templateData,
                          original: {
                            ...activePage.templateData!.original!,
                            rotatingBadgeText: e.target.value,
                          },
                        },
                      })
                    }
                    className="w-full h-9 rounded-[8px] border border-[#E5DDE1] bg-white px-3"
                  />
                </FieldLabel>
                <div className="sm:col-span-2">
                  <MediaPickerField
                    id="orig-hero-img"
                    label="تصویر هیرو صفحه اورجینال"
                    value={activePage.templateData.original.heroImage || ''}
                    onChange={(url) =>
                      upsertCustomPage({
                        ...activePage,
                        templateData: {
                          ...activePage.templateData,
                          original: {
                            ...activePage.templateData!.original!,
                            heroImage: url,
                          },
                        },
                      })
                    }
                  />
                </div>
              </div>
            )}

            {activePage.template === 'about' && activePage.templateData?.about && (
              <div className="p-4 rounded-[12px] border border-[#EAE2E6] bg-[#FCFAF8] grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                <h3 className="sm:col-span-2 text-xs font-extrabold text-[#171517]">
                  تنظیمات قالب داستان برند و درباره ما
                </h3>
                <FieldLabel htmlFor="ab-st" label="تیتر بخش داستان ما">
                  <input
                    id="ab-st"
                    type="text"
                    value={activePage.templateData.about.storyTitle}
                    onChange={(e) =>
                      upsertCustomPage({
                        ...activePage,
                        templateData: {
                          ...activePage.templateData,
                          about: {
                            ...activePage.templateData!.about!,
                            storyTitle: e.target.value,
                          },
                        },
                      })
                    }
                    className="w-full h-9 rounded-[8px] border border-[#E5DDE1] bg-white px-3 font-bold"
                  />
                </FieldLabel>
                <FieldLabel htmlFor="ab-mt" label="تیتر بخش ماموریت">
                  <input
                    id="ab-mt"
                    type="text"
                    value={activePage.templateData.about.missionTitle}
                    onChange={(e) =>
                      upsertCustomPage({
                        ...activePage,
                        templateData: {
                          ...activePage.templateData,
                          about: {
                            ...activePage.templateData!.about!,
                            missionTitle: e.target.value,
                          },
                        },
                      })
                    }
                    className="w-full h-9 rounded-[8px] border border-[#E5DDE1] bg-white px-3 font-bold"
                  />
                </FieldLabel>
                <FieldLabel htmlFor="ab-sb" label="متن داستان برند">
                  <textarea
                    id="ab-sb"
                    rows={3}
                    value={activePage.templateData.about.storyBody}
                    onChange={(e) =>
                      upsertCustomPage({
                        ...activePage,
                        templateData: {
                          ...activePage.templateData,
                          about: {
                            ...activePage.templateData!.about!,
                            storyBody: e.target.value,
                          },
                        },
                      })
                    }
                    className="w-full rounded-[8px] border border-[#E5DDE1] bg-white p-2.5"
                  />
                </FieldLabel>
                <FieldLabel htmlFor="ab-mb" label="متن ماموریت و تعهد ما">
                  <textarea
                    id="ab-mb"
                    rows={3}
                    value={activePage.templateData.about.missionBody}
                    onChange={(e) =>
                      upsertCustomPage({
                        ...activePage,
                        templateData: {
                          ...activePage.templateData,
                          about: {
                            ...activePage.templateData!.about!,
                            missionBody: e.target.value,
                          },
                        },
                      })
                    }
                    className="w-full rounded-[8px] border border-[#E5DDE1] bg-white p-2.5"
                  />
                </FieldLabel>
              </div>
            )}

            <div className="space-y-3">
              <h3 className="text-xs font-extrabold text-[#171517] flex items-center gap-1.5">
                <Layers className="w-4 h-4 text-[#9E1E5D]" />
                <span>چینش بلاک‌های محتوا</span>
              </h3>

              {activePage.blocks.map((blk, idx) => (
                <div
                  key={blk.id}
                  className="p-4 rounded-[12px] border border-[#EAE2E6] bg-white space-y-3"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-[#F2ECEF]">
                    <div className="flex items-center gap-2">
                      <span className="w-6 h-6 rounded bg-[#FFF0F7] text-[#9E1E5D] text-[11px] font-black flex items-center justify-center">
                        {toFa(idx + 1)}
                      </span>
                      <strong className="text-xs font-extrabold text-[#171517]">
                        {BLOCK_LABELS[blk.type]}
                      </strong>
                    </div>
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        disabled={idx === 0}
                        onClick={() => moveBlock(idx, 'up')}
                        aria-label="انتقال بلاک به بالا"
                        className="w-8 h-8 rounded-[7px] border border-[#E5DDE1] bg-[#FCFAF8] disabled:opacity-40 flex items-center justify-center"
                      >
                        <ArrowUp className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        disabled={idx === activePage.blocks.length - 1}
                        onClick={() => moveBlock(idx, 'down')}
                        aria-label="انتقال بلاک به پایین"
                        className="w-8 h-8 rounded-[7px] border border-[#E5DDE1] bg-[#FCFAF8] disabled:opacity-40 flex items-center justify-center"
                      >
                        <ArrowDown className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        aria-label="حذف بلاک"
                        onClick={() => removeBlock(blk.id)}
                        className="w-8 h-8 rounded-[7px] border border-[#FCA5A5] bg-[#FEE2E2] text-[#B91C1C] flex items-center justify-center"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                    <FieldLabel htmlFor={`bt-${blk.id}`} label="عنوان بلاک">
                      <input
                        id={`bt-${blk.id}`}
                        type="text"
                        value={blk.title || ''}
                        onChange={(e) => updateBlock(blk.id, { title: e.target.value })}
                        className="w-full h-9 rounded-[8px] border border-[#E5DDE1] bg-[#FCFAF8] px-3"
                      />
                    </FieldLabel>

                    {blk.type === 'hero' && (
                      <FieldLabel htmlFor={`bsub-${blk.id}`} label="متن زیرعنوان">
                        <input
                          id={`bsub-${blk.id}`}
                          type="text"
                          value={blk.subtitle || ''}
                          onChange={(e) =>
                            updateBlock(blk.id, { subtitle: e.target.value })
                          }
                          className="w-full h-9 rounded-[8px] border border-[#E5DDE1] bg-[#FCFAF8] px-3"
                        />
                      </FieldLabel>
                    )}

                    {(blk.type === 'hero' || blk.type === 'callout') && (
                      <FieldLabel htmlFor={`btone-${blk.id}`} label="تم رنگی باکس">
                        <select
                          id={`btone-${blk.id}`}
                          value={blk.tone || 'brand'}
                          onChange={(e) =>
                            updateBlock(blk.id, {
                              tone: e.target.value as 'brand' | 'emerald' | 'neutral',
                            })
                          }
                          className="w-full h-9 rounded-[8px] border border-[#E5DDE1] bg-[#FCFAF8] px-2.5"
                        >
                          <option value="brand">زرشکی برند بیوتی لند</option>
                          <option value="emerald">سبز ضمانت و اعتماد</option>
                          <option value="neutral">کلاسیک سفید / خنثی</option>
                        </select>
                      </FieldLabel>
                    )}

                    {blk.type === 'richtext' && (
                      <div className="sm:col-span-2">
                        <RichContentEditor
                          id={`bbody-${blk.id}`}
                          label="محتوای پیشرفته بلاک (تیتر، لینک، HTML و باکس CTA)"
                          value={blk.body || ''}
                          onChange={(html) => updateBlock(blk.id, { body: html })}
                          minHeight={200}
                        />
                      </div>
                    )}

                    {(blk.type === 'callout' ||
                      blk.type === 'split' ||
                      blk.type === 'cta') && (
                      <div className="sm:col-span-2">
                        <FieldLabel htmlFor={`bbody-${blk.id}`} label="متن اصلی محتوا">
                          <textarea
                            id={`bbody-${blk.id}`}
                            rows={3}
                            value={blk.body || ''}
                            onChange={(e) => updateBlock(blk.id, { body: e.target.value })}
                            className="w-full rounded-[8px] border border-[#E5DDE1] bg-[#FCFAF8] p-3 leading-relaxed"
                          />
                        </FieldLabel>
                      </div>
                    )}

                    {blk.type === 'split' && (
                      <div className="sm:col-span-2">
                        <MediaPickerField
                          id={`bimg-${blk.id}`}
                          label="تصویر بخش دو ستونه"
                          value={blk.imageUrl || ''}
                          onChange={(url) => updateBlock(blk.id, { imageUrl: url })}
                        />
                      </div>
                    )}

                    {(blk.type === 'hero' || blk.type === 'split' || blk.type === 'cta') && (
                      <>
                        <FieldLabel htmlFor={`bcta-${blk.id}`} label="متن دکمه CTA">
                          <input
                            id={`bcta-${blk.id}`}
                            type="text"
                            value={blk.ctaText || ''}
                            onChange={(e) =>
                              updateBlock(blk.id, { ctaText: e.target.value })
                            }
                            className="w-full h-9 rounded-[8px] border border-[#E5DDE1] bg-[#FCFAF8] px-3"
                          />
                        </FieldLabel>
                        <FieldLabel htmlFor={`blink-${blk.id}`} label="لینک مقصد دکمه">
                          <div className="space-y-1.5">
                            <input
                              id={`blink-${blk.id}`}
                              type="text"
                              dir="ltr"
                              value={blk.ctaLink || ''}
                              onChange={(e) =>
                                updateBlock(blk.id, { ctaLink: e.target.value })
                              }
                              className="w-full h-9 rounded-[8px] border border-[#E5DDE1] bg-[#FCFAF8] px-3 text-left"
                            />
                            <label className="inline-flex items-center gap-1.5 text-[11px] font-bold text-[#595452] cursor-pointer">
                              <input
                                type="checkbox"
                                checked={Boolean(blk.ctaNewTab)}
                                onChange={(e) =>
                                  updateBlock(blk.id, { ctaNewTab: e.target.checked })
                                }
                              />
                              <span>باز شدن در تب جدید</span>
                            </label>
                          </div>
                        </FieldLabel>
                      </>
                    )}

                    {blk.type === 'productGrid' && (
                      <FieldLabel htmlFor={`bcat-${blk.id}`} label="فیلتر محصولات این نوار">
                        <select
                          id={`bcat-${blk.id}`}
                          value={blk.categorySlug || ''}
                          onChange={(e) =>
                            updateBlock(blk.id, { categorySlug: e.target.value })
                          }
                          className="w-full h-9 rounded-[8px] border border-[#E5DDE1] bg-[#FCFAF8] px-2.5"
                        >
                          <option value="">همه دسته‌بندی‌ها</option>
                          {categories.map((c) => (
                            <option key={c.id} value={c.slug}>
                              {c.title}
                            </option>
                          ))}
                        </select>
                      </FieldLabel>
                    )}

                    {(blk.type === 'pickedProducts' || blk.type === 'comparisonTable') && (
                      <div className="sm:col-span-2 space-y-1.5">
                        <span className="font-bold text-[#171517] block">
                          انتخاب محصولات ({toFa((blk.productIds || []).length)} محصول انتخاب‌شده):
                        </span>
                        <div className="max-h-36 overflow-y-auto grid grid-cols-1 sm:grid-cols-2 gap-1.5 p-2 rounded-[8px] bg-[#FCFAF8] border border-[#EAE2E6]">
                          {products.slice(0, 24).map((p) => {
                            const picked = (blk.productIds || []).includes(p.id);
                            return (
                              <label
                                key={p.id}
                                className="inline-flex items-center gap-1.5 text-[11px] cursor-pointer"
                              >
                                <input
                                  type="checkbox"
                                  checked={picked}
                                  onChange={(e) => {
                                    const prevIds = blk.productIds || [];
                                    const nextIds = e.target.checked
                                      ? [...prevIds, p.id]
                                      : prevIds.filter((id) => id !== p.id);
                                    updateBlock(blk.id, { productIds: nextIds });
                                  }}
                                />
                                <span className="truncate">{p.title}</span>
                              </label>
                            );
                          })}
                        </div>
                      </div>
                    )}

                    {blk.type === 'videoEmbed' && (
                      <div className="sm:col-span-2">
                        <FieldLabel htmlFor={`bvid-${blk.id}`} label="آدرس ویدیو (MP4 یا لینک امبد آپارات)">
                          <input
                            id={`bvid-${blk.id}`}
                            type="text"
                            dir="ltr"
                            value={blk.videoUrl || ''}
                            onChange={(e) => updateBlock(blk.id, { videoUrl: e.target.value })}
                            placeholder="https://www.aparat.com/video/video/embed/..."
                            className="w-full h-9 rounded-[8px] border border-[#E5DDE1] bg-[#FCFAF8] px-3 text-left"
                          />
                        </FieldLabel>
                      </div>
                    )}

                    {blk.type === 'countdown' && (
                      <>
                        <FieldLabel htmlFor={`bsubcd-${blk.id}`} label="توضیح زیر شمارشگر">
                          <input
                            id={`bsubcd-${blk.id}`}
                            type="text"
                            value={blk.subtitle || ''}
                            onChange={(e) => updateBlock(blk.id, { subtitle: e.target.value })}
                            className="w-full h-9 rounded-[8px] border border-[#E5DDE1] bg-[#FCFAF8] px-3"
                          />
                        </FieldLabel>
                        <FieldLabel htmlFor={`bcdtarget-${blk.id}`} label="زمان پایان (ISO)">
                          <input
                            id={`bcdtarget-${blk.id}`}
                            type="text"
                            dir="ltr"
                            value={blk.countdownTarget || ''}
                            onChange={(e) =>
                              updateBlock(blk.id, { countdownTarget: e.target.value })
                            }
                            className="w-full h-9 rounded-[8px] border border-[#E5DDE1] bg-[#FCFAF8] px-3 text-left"
                          />
                        </FieldLabel>
                        <FieldLabel htmlFor={`bcdcta-${blk.id}`} label="متن دکمه کنار تایمر">
                          <input
                            id={`bcdcta-${blk.id}`}
                            type="text"
                            value={blk.ctaText || ''}
                            onChange={(e) => updateBlock(blk.id, { ctaText: e.target.value })}
                            className="w-full h-9 rounded-[8px] border border-[#E5DDE1] bg-[#FCFAF8] px-3"
                          />
                        </FieldLabel>
                        <FieldLabel htmlFor={`bcdlink-${blk.id}`} label="لینک مقصد دکمه">
                          <div className="space-y-1.5">
                            <input
                              id={`bcdlink-${blk.id}`}
                              type="text"
                              dir="ltr"
                              value={blk.ctaLink || ''}
                              onChange={(e) => updateBlock(blk.id, { ctaLink: e.target.value })}
                              className="w-full h-9 rounded-[8px] border border-[#E5DDE1] bg-[#FCFAF8] px-3 text-left"
                            />
                            <label className="inline-flex items-center gap-1.5 text-[11px] font-bold text-[#595452] cursor-pointer">
                              <input
                                type="checkbox"
                                checked={Boolean(blk.ctaNewTab)}
                                onChange={(e) =>
                                  updateBlock(blk.id, { ctaNewTab: e.target.checked })
                                }
                              />
                              <span>باز شدن در تب جدید</span>
                            </label>
                          </div>
                        </FieldLabel>
                      </>
                    )}

                    {blk.type === 'form' && (
                      <FieldLabel htmlFor={`bfrm-${blk.id}`} label="شناسه/نامک فرم تعاملی">
                        <input
                          id={`bfrm-${blk.id}`}
                          type="text"
                          dir="ltr"
                          value={blk.formSlug || 'contact'}
                          onChange={(e) => updateBlock(blk.id, { formSlug: e.target.value })}
                          placeholder="contact"
                          className="w-full h-9 rounded-[8px] border border-[#E5DDE1] bg-[#FCFAF8] px-3 text-left"
                        />
                      </FieldLabel>
                    )}

                    {blk.type === 'faq' && (
                      <div className="sm:col-span-2 space-y-2.5 pt-1">
                        <div className="flex items-center justify-between">
                          <span className="font-bold text-[#171517]">سوال و جواب‌ها</span>
                          <button
                            type="button"
                            onClick={() =>
                              updateBlock(blk.id, {
                                faqs: [
                                  ...(blk.faqs || []),
                                  {
                                    id: `fq-${Date.now()}`,
                                    question: 'پرسش جدید؟',
                                    answer: 'پاسخ کامل...',
                                  },
                                ],
                              })
                            }
                            className="px-2.5 py-1 rounded-[7px] bg-[#EEFDF5] border border-[#B6E9CE] text-[#035A30] text-[11px] font-bold"
                          >
                            + افزودن سوال
                          </button>
                        </div>

                        {(blk.faqs || []).map((fq, fIdx) => (
                          <div
                            key={fq.id}
                            className="p-3 rounded-[10px] border border-[#EFEAEF] bg-[#FCFAF8] space-y-2"
                          >
                            <div className="flex items-center gap-2">
                              <input
                                type="text"
                                aria-label={`سوال ${fIdx + 1}`}
                                value={fq.question}
                                onChange={(e) =>
                                  updateBlock(blk.id, {
                                    faqs: (blk.faqs || []).map((x) =>
                                      x.id === fq.id
                                        ? { ...x, question: e.target.value }
                                        : x
                                    ),
                                  })
                                }
                                className="flex-1 h-8 rounded border border-[#E5DDE1] bg-white px-2.5 font-bold"
                              />
                              <button
                                type="button"
                                aria-label="حذف سوال"
                                onClick={() =>
                                  updateBlock(blk.id, {
                                    faqs: (blk.faqs || []).filter(
                                      (x) => x.id !== fq.id
                                    ),
                                  })
                                }
                                className="w-8 h-8 rounded bg-[#FEE2E2] text-[#B91C1C] flex items-center justify-center"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                            <textarea
                              rows={2}
                              aria-label={`پاسخ ${fIdx + 1}`}
                              value={fq.answer}
                              onChange={(e) =>
                                updateBlock(blk.id, {
                                  faqs: (blk.faqs || []).map((x) =>
                                    x.id === fq.id
                                      ? { ...x, answer: e.target.value }
                                      : x
                                  ),
                                })
                              }
                              className="w-full rounded border border-[#E5DDE1] bg-white p-2"
                            />
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              ))}
            </div>

            <div className="p-4 rounded-[12px] border border-dashed border-[#D6CED2] bg-[#FCFAF8] space-y-2.5">
              <span className="block text-xs font-extrabold text-[#171517]">
                افزودن بلاک جدید به انتهای برگه:
              </span>
              <div className="flex flex-wrap gap-2">
                {(Object.keys(BLOCK_LABELS) as PageBlockType[]).map((bt) => (
                  <button
                    key={bt}
                    type="button"
                    onClick={() => {
                      upsertCustomPage({
                        ...activePage,
                        updatedAt: 'هم‌اکنون',
                        blocks: [...activePage.blocks, createBlockTemplate(bt)],
                      });
                      notify(`بلاک «${BLOCK_LABELS[bt]}» اضافه شد.`);
                    }}
                    className="min-h-[36px] px-3 py-1.5 rounded-[8px] border border-[#E5DDE1] bg-white hover:border-[#9E1E5D] hover:text-[#9E1E5D] text-xs font-bold inline-flex items-center gap-1"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>{BLOCK_LABELS[bt]}</span>
                  </button>
                ))}
              </div>
            </div>

            <SeoAnalyzerBox
              idPrefix={`cp-seo-${activePage.id}`}
              wrapInPanel={false}
              entityType="page"
              title={activePage.title}
              slug={activePage.slug}
              urlPathPrefix={activePage.routeMode === 'routine' ? '/routine/' : '/page/'}
              contentHtml={activePage.blocks
                .map((b) => [b.title ? `<h2>${b.title}</h2>` : '', b.subtitle || '', b.body || ''].join('\n'))
                .join('\n')}
              hasFeaturedImage={activePage.blocks.some((b) => Boolean(b.imageUrl))}
              metaTitle={activePage.metaTitle || ''}
              metaDescription={activePage.metaDescription || ''}
              focusKeyword={activePage.focusKeyword || ''}
              keywordSynonyms={activePage.keywordSynonyms || []}
              cornerstone={Boolean(activePage.cornerstone)}
              canonicalUrl={activePage.canonicalUrl || ''}
              seoRobots={activePage.seoRobots || 'index,follow'}
              baseDomain={seo.baseDomain}
              onChange={(patch) =>
                upsertCustomPage({
                  ...activePage,
                  ...patch,
                  updatedAt: 'هم‌اکنون',
                })
              }
            />
          </div>
        ) : (
          <EmptyState
            title="برگه‌ای انتخاب نشده"
            description="از ستون سمت راست یک برگه را برای ویرایش انتخاب کنید یا برگه جدید بسازید."
          />
        )}
      </AdminPanel>
        </div>
      )}

      <AdminModal
        isOpen={templateModalOpen}
        onClose={() => setTemplateModalOpen(false)}
        title="انتخاب قالب و ساخت برگه جدید"
        subtitle="بر اساس قالب‌های آماده فروشگاه (مثل صفحه روتین، کمپین فروش یا ویترین اصالت) برگه جدید بسازید"
        maxWidthClass="max-w-3xl"
      >
        <div className="space-y-4 text-xs">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {PAGE_TEMPLATE_CATALOG.map((tpl) => {
              const active = selectedTemplate === tpl.id;
              return (
                <button
                  key={tpl.id}
                  type="button"
                  onClick={() => {
                    setSelectedTemplate(tpl.id);
                    setTemplateRouteMode(tpl.defaultRouteMode);
                  }}
                  className={`p-3.5 rounded-[12px] border text-right space-y-1.5 transition-colors ${
                    active
                      ? 'bg-[#FFF0F7] border-[#9E1E5D]'
                      : 'bg-[#FCFAF8] border-[#EAE2E6] hover:border-[#9E1E5D]/50'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <strong className="text-xs font-black text-[#171517]">{tpl.title}</strong>
                    <span className="px-2 py-0.5 rounded bg-white border border-[#EAE2E6] text-[10px] font-bold text-[#9E1E5D]">
                      {tpl.badge}
                    </span>
                  </div>
                  <p className="text-[11px] text-[#595452] leading-relaxed">{tpl.description}</p>
                </button>
              );
            })}
          </div>

          <div className="p-4 rounded-[12px] border border-[#EAE2E6] bg-[#FCFAF8] grid grid-cols-1 sm:grid-cols-2 gap-3">
            <FieldLabel htmlFor="tpl-title" label="عنوان دلخواه برگه (اختیاری)">
              <input
                id="tpl-title"
                type="text"
                value={templateTitle}
                onChange={(e) => setTemplateTitle(e.target.value)}
                placeholder="مثلاً: روتین ضدلک تابستانه"
                className="w-full h-9 rounded-[8px] border border-[#E5DDE1] bg-white px-3"
              />
            </FieldLabel>
            <FieldLabel htmlFor="tpl-slug" label="نامک URL پیشنهادی (انگلیسی - اختیاری)">
              <input
                id="tpl-slug"
                type="text"
                dir="ltr"
                value={templateSlug}
                onChange={(e) =>
                  setTemplateSlug(e.target.value.replace(/[^a-zA-Z0-9-_]/g, '').toLowerCase())
                }
                placeholder="anti-spot-routine"
                className="w-full h-9 rounded-[8px] border border-[#E5DDE1] bg-white px-3 text-left"
              />
            </FieldLabel>

            {selectedTemplate === 'routine' && (
              <>
                <FieldLabel htmlFor="tpl-src-routine" label="کپی از کدام صفحه روتین پایه؟">
                  <select
                    id="tpl-src-routine"
                    value={sourceRoutineSlug}
                    onChange={(e) => setSourceRoutineSlug(e.target.value)}
                    className="w-full h-9 rounded-[8px] border border-[#E5DDE1] bg-white px-2.5"
                  >
                    {(cms.routineDetailPages || []).map((r) => (
                      <option key={r.slug} value={r.slug}>
                        {r.title} (/routine/{r.slug})
                      </option>
                    ))}
                  </select>
                </FieldLabel>
                <FieldLabel htmlFor="tpl-route-mode" label="پیشوند مسیر برگه جدید">
                  <select
                    id="tpl-route-mode"
                    dir="ltr"
                    value={templateRouteMode}
                    onChange={(e) => setTemplateRouteMode(e.target.value as 'page' | 'routine')}
                    className="w-full h-9 rounded-[8px] border border-[#E5DDE1] bg-white px-2.5 text-left"
                  >
                    <option value="routine">/routine/...</option>
                    <option value="page">/page/...</option>
                  </select>
                </FieldLabel>
              </>
            )}
          </div>

          <div className="flex items-center justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setTemplateModalOpen(false)}
              className="min-h-[38px] px-4 rounded-[8px] border border-[#E5DDE1] text-[#595452] font-bold"
            >
              انصراف
            </button>
            <button
              type="button"
              onClick={handleCreateCustomPage}
              className="min-h-[38px] px-5 rounded-[8px] bg-[#9E1E5D] hover:bg-[#83194F] text-white font-bold"
            >
              ایجاد برگه با این قالب
            </button>
          </div>
        </div>
      </AdminModal>

      {activePage && (
        <RevisionsModal
          isOpen={revisionsOpen}
          onClose={() => setRevisionsOpen(false)}
          entityKind="page"
          entityId={activePage.id}
          entityTitle={activePage.title}
          currentSnapshot={activePage}
          onRestore={(restored) => upsertCustomPage(restored as CustomPage)}
        />
      )}
    </div>
  );
};
