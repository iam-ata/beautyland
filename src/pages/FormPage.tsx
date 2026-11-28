import React from 'react';
import { useRouter } from '@/context/RouterContext';
import { useStorefrontStore } from '@/stores/useStorefrontStore';
import { DynamicFormRenderer } from '@/components/common/DynamicFormRenderer';
import { NotFoundPage } from '@/pages/NotFoundPage';

export const FormPage: React.FC = () => {
  const { path, navigate } = useRouter();
  const { customForms } = useStorefrontStore();

  const slug = path.replace(/^\/form\//, '').split('?')[0].split('/')[0];
  const form = customForms.find((f) => f.slug === slug);

  if (!form || form.status !== 'active') {
    return (
      <NotFoundPage
        customTitle="فرم مورد نظر یافت نشد یا متوقف شده است"
        customMessage="این فرم در حال حاضر در دسترس نیست. می‌توانید از صفحه تماس با ما اقدام کنید."
      />
    );
  }

  return (
    <div className="min-h-[70vh] bg-[#FCFAF8] py-10 px-4 text-right">
      <div className="max-w-3xl mx-auto space-y-6">
        <nav aria-label="مسیر راهنما" className="flex items-center gap-1.5 text-xs text-[#6D666A]">
          <button type="button" onClick={() => navigate('/')} className="hover:text-[#9E1E5D]">
            خانه
          </button>
          <span>‹</span>
          <span className="text-[#171517] font-bold">{form.title}</span>
        </nav>

        <DynamicFormRenderer formSlug={form.slug} />
      </div>
    </div>
  );
};
