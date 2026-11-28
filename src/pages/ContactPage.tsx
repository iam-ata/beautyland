import React from 'react';
import { Phone } from 'lucide-react';
import { ContactSection } from '@/components/common/ContactSection';
import { useStorefrontStore } from '@/stores/useStorefrontStore';
import { useRouter } from '@/context/RouterContext';

export const ContactPage: React.FC = () => {
  const { cms } = useStorefrontStore();
  const { navigate } = useRouter();
  const cfg = cms.contactPage;

  return (
    <div className="min-h-screen bg-[#FCFAF8] text-right">
      <div className="bg-white border-b border-[#F2ECEF]">
        <section className="figma-container py-6 md:py-9 space-y-3">
          <nav className="flex items-center gap-1.5 text-xs text-[#7A7477]">
            <button
              type="button"
              onClick={() => navigate('/')}
              className="hover:text-[#C03479] transition-colors"
            >
              خانه
            </button>
            <span>‹</span>
            <span className="text-[#171517] font-bold">تماس با ما</span>
          </nav>

          <div className="space-y-2 max-w-[740px]">
            <span className="inline-flex items-center gap-2 text-xs font-bold text-[#171517]">
              <span className="w-6 h-6 rounded-full bg-[#E6F8EE] text-[#08794C] flex items-center justify-center">
                <Phone className="w-3.5 h-3.5" />
              </span>
              <span>{cfg.kicker}</span>
            </span>
            <h1 className="text-xl sm:text-2xl font-black text-[#171517] leading-[1.6]">
              {cfg.title}
            </h1>
            <p className="text-xs sm:text-sm text-[#595452] leading-[2]">
              {cfg.subtitle}
            </p>
          </div>
        </section>
      </div>

      <ContactSection
        id="contact-main"
        hideHeader
        formTitle={cfg.formTitle}
        formSubtitle={cfg.formSubtitle}
      />
    </div>
  );
};
