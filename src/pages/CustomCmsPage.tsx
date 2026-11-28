import React from 'react';
import { useStorefrontStore } from '@/stores/useStorefrontStore';
import { useRouter } from '@/context/RouterContext';
import { PageTemplateRenderer } from '@/components/cms/PageTemplateRenderer';
import { NotFoundPage } from '@/pages/NotFoundPage';
import { isEntityPublished } from '@/services/scheduler';
import { useAuthStore } from '@/stores/useAuthStore';

export const CustomCmsPage: React.FC = () => {
  const { path, navigate } = useRouter();
  const { customPages } = useStorefrontStore();
  const { isAdmin } = useAuthStore();

  const slug = path.replace(/^\/page\//, '').split('?')[0].split('/')[0];
  const page = customPages.find((p) => p.slug === slug);

  if (!page || (!isEntityPublished(page) && !isAdmin)) {
    return (
      <NotFoundPage
        customTitle="برگه مورد نظر یافت نشد یا در حالت پیش‌نویس است"
        customMessage="این صفحه توسط مدیر فروشگاه غیرفعال شده است یا نشانی آن تغییر یافته است."
      />
    );
  }

  return (
    <div className="min-h-screen bg-[#FCFAF8] pb-16 pt-6 sm:pt-10 text-right">
      <div className="max-w-[1100px] mx-auto px-4 md:px-8 space-y-8">
        {/* Breadcrumb + Header */}
        <div className="space-y-2.5 border-b border-[#EFEAEF] pb-5">
          <nav aria-label="مسیر راهنما" className="flex items-center gap-1.5 text-xs text-[#6D666A]">
            <button
              type="button"
              onClick={() => navigate('/')}
              className="hover:text-[#9E1E5D]"
            >
              خانه
            </button>
            <span>‹</span>
            <span className="text-[#171517] font-bold">{page.title}</span>
          </nav>

          <h1 className="text-xl sm:text-3xl font-black text-[#171517] leading-snug">
            {page.title}
          </h1>
          {page.subtitle && (
            <p className="text-xs sm:text-sm text-[#595452] leading-relaxed">
              {page.subtitle}
            </p>
          )}
          <p className="text-[11px] text-[#6D666A]">به‌روزرسانی: {page.updatedAt}</p>
        </div>

        {/* Dynamic Template & Block Renderer */}
        <PageTemplateRenderer page={page} />
      </div>
    </div>
  );
};
