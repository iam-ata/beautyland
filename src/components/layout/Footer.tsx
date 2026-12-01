import { scrollToFigmaTarget } from '@/utils/storefrontMotion';
import React from 'react';
import {
  MapPin,
  Phone,
  Clock,
  Home,
  LayoutGrid,
  Store,
  FileText,
  User,
  MessageCircle,
} from 'lucide-react';
import { useRouter } from '@/context/RouterContext';
import { useUIStore } from '@/stores/useUIStore';
import { useAuthStore } from '@/stores/useAuthStore';
import { useStorefrontStore } from '@/stores/useStorefrontStore';
import { SmartLink } from '@/components/common/SmartLink';

export const Footer: React.FC = () => {
  const { path, navigate } = useRouter();
  const { openMobileMenu } = useUIStore();
  const { isAuthenticated } = useAuthStore();
  const { cms } = useStorefrontStore();

  // Designer Comment 38: "با کلیک به ابتدای صفحه منتقل شود"
  const scrollToTop = () => {
    scrollToFigmaTarget(document.documentElement);
  };

  return (
    <>
      <footer
        id="contact"
        className="relative w-full mt-28 md:mt-36 bg-[#9E1E5D] text-white rounded-t-[24px] text-right"
      >
        {/* Concave Cutout Back-to-Top Circle Button (Exact Match to Footer.png Default & Hover states) */}
        <div className="absolute -top-9 sm:-top-[62px] left-1/2 -translate-x-1/2 z-20">
          <button
            type="button"
            onClick={scrollToTop}
            aria-label="بازگشت به بالای صفحه"
            title="برو بالا"
            className="group w-[72px] h-[72px] sm:w-[114px] sm:h-[114px] rounded-full bg-[#151315] hover:bg-[#1E1A1D] border-[7px] sm:border-[11px] border-[#FCFAF8] text-white flex items-center justify-center transition-all duration-200 cursor-pointer focus:outline-none"
          >
            <span className="text-2xl sm:text-[46px] font-sans leading-none group-hover:hidden">
              ↑
            </span>
            <span className="hidden group-hover:inline text-xs sm:text-base font-extrabold tracking-tight">
              برو بالا
            </span>
          </button>
        </div>

        {/* Main Berry Content Area */}
        <div className="figma-container pt-14 sm:pt-24 pb-0">
          {/* Inverted White Brand Logo + Intro Copy */}
          <div className="text-center max-w-[760px] mx-auto mb-8 space-y-3.5">
            <a
              href="#/"
              onClick={(e) => {
                e.preventDefault();
                scrollToTop();
              }}
              className="inline-block"
              aria-label="بیوتی‌لند"
            >
              <img
                src={cms.siteSettings?.footerLogoUrl || cms.logoUrl || '/dow-assets/logo.png'}
                alt={cms.siteName}
                loading="lazy"
                decoding="async"
                className="w-[109px] h-auto mx-auto brightness-0 invert"
              />
            </a>
            <p className="text-xs sm:text-[13px] text-[#FFF0F7]/90 leading-[2]">
              {cms.footer.aboutText}
            </p>
          </div>

          {/* Inner Cream White Panel (#FCFAF8) Matching Footer.png Desktop (4 cols), Tablet (3 + 1 row), Mobile */}
          <div className="bg-[#FCFAF8] text-[#595452] rounded-[16px] p-6 sm:p-8 lg:p-9 shadow-lg">
            <div className="grid grid-cols-2 md:grid-cols-12 gap-7 md:gap-6">
              {/* Col 1: Quick Access */}
              <div className="md:col-span-3 lg:col-span-2 space-y-3">
                <h2 className="text-sm sm:text-base font-extrabold text-[#171517] pb-1.5 after:content-[''] after:block after:w-10 after:h-[2px] after:mt-1.5 after:bg-[#9E1E5D]">
                  {cms.footerUi.quickLinksHeading}
                </h2>
                <ul className="space-y-2.5 text-xs sm:text-[14px]">
                  {cms.footerQuickLinks
                    .filter((l) => l.visible)
                    .map((link) => (
                      <li key={link.id}>
                        <SmartLink
                          to={link.url}
                          openInNewTab={link.openInNewTab}
                          className="hover:text-[#A02362] transition-colors inline-block"
                        >
                          {link.label}
                        </SmartLink>
                      </li>
                    ))}
                </ul>
              </div>

              {/* Col 2: Important Links */}
              <div className="md:col-span-3 lg:col-span-2 space-y-3">
                <h2 className="text-sm sm:text-base font-extrabold text-[#171517] pb-1.5 after:content-[''] after:block after:w-10 after:h-[2px] after:mt-1.5 after:bg-[#9E1E5D]">
                  {cms.footerUi.importantLinksHeading}
                </h2>
                <ul className="space-y-2.5 text-xs sm:text-[14px]">
                  {cms.footerImportantLinks
                    .filter((l) => l.visible)
                    .map((link) => (
                      <li key={link.id}>
                        <SmartLink
                          to={link.url}
                          openInNewTab={link.openInNewTab}
                          className="hover:text-[#A02362] transition-colors inline-block"
                        >
                          {link.label}
                        </SmartLink>
                      </li>
                    ))}
                </ul>
              </div>

              {/* Col 3: Contact Info */}
              <div className="col-span-2 md:col-span-6 lg:col-span-5 space-y-3">
                <h2 className="text-sm sm:text-base font-extrabold text-[#171517] pb-1.5 after:content-[''] after:block after:w-10 after:h-[2px] after:mt-1.5 after:bg-[#9E1E5D]">
                  {cms.footerUi.contactHeading}
                </h2>
                <div className="space-y-3 text-xs sm:text-[14px] leading-[1.9]">
                  <p className="flex items-start gap-2">
                    <MapPin className="w-[18px] h-[18px] text-[#A02362] flex-shrink-0 mt-1" />
                    <span>
                      <strong className="text-[#171517]">آدرس:</strong> {cms.footer.address}
                    </span>
                  </p>

                  <p className="flex items-center gap-2 flex-wrap">
                    <Phone className="w-[18px] h-[18px] text-[#A02362] flex-shrink-0" />
                    <strong className="text-[#171517]">تلفن تماس:</strong>
                    <span dir="ltr" className="font-mono font-bold text-[#171517]">
                      {cms.footer.phone}
                    </span>
                  </p>

                  <p className="flex items-start gap-2">
                    <Clock className="w-[18px] h-[18px] text-[#A02362] flex-shrink-0 mt-1" />
                    <span>
                      <strong className="text-[#171517]">ساعات کاری:</strong> {cms.footer.supportHours}
                    </span>
                  </p>
                </div>
              </div>

              {/* Col 4: Store Licenses (Tablet: full bottom row flex; Desktop: 3-col right-stacked) */}
              <div className="col-span-2 md:col-span-12 lg:col-span-3 flex flex-col md:flex-row lg:flex-col justify-between items-center md:items-center lg:items-start gap-4 pt-2 md:pt-4 lg:pt-0 md:border-t md:border-[#EFEAEF] lg:border-t-0">
                <h2 className="text-sm sm:text-base font-extrabold text-[#171517] pb-1.5 after:content-[''] after:block after:w-10 after:h-[2px] after:mt-1.5 after:bg-[#9E1E5D]">
                  {cms.footerUi.licensesHeading}
                </h2>
                <div className="flex items-center gap-4 pt-1">
                  <a
                    href={cms.footer.enamadUrl || 'https://enamad.ir'}
                    target="_blank"
                    rel="noreferrer"
                    aria-label="نماد اعتماد الکترونیکی"
                  >
                    <img
                      src={cms.footer.enamadImage || '/dow-assets/enamad.png'}
                      alt="نماد اعتماد الکترونیکی"
                      loading="lazy"
                      decoding="async"
                      className="w-20 h-[104px] object-contain"
                    />
                  </a>
                  <a
                    href={cms.footer.samandehiUrl || 'https://samandehi.ir'}
                    target="_blank"
                    rel="noreferrer"
                    aria-label="نشان ملی ثبت ساماندهی"
                  >
                    <img
                      src={cms.footer.samandehiImage || '/dow-assets/samandehi.png'}
                      alt="نشان ملی ثبت ساماندهی"
                      loading="lazy"
                      decoding="async"
                      className="w-20 h-[104px] object-contain"
                    />
                  </a>
                </div>
              </div>
            </div>
          </div>

          {/* Social Links Bar */}
          <div className="flex flex-col sm:flex-row items-center justify-between gap-4 py-7 px-0 lg:px-[110px]">
            <p className="text-sm font-bold text-white">
              {cms.footer.socialHeading || 'ما را در شبکه‌های اجتماعی دنبال کنید'}
            </p>

            <div className="flex items-center gap-3.5">
              <a
                href={cms.footer.whatsappUrl}
                target="_blank"
                rel="noreferrer"
                className="flex items-center gap-2 px-4 py-2 rounded-[7px] bg-white hover:bg-[#FFF0F7] text-[#171517] hover:text-[#A02362] text-sm font-bold transition-colors shadow-xs"
              >
                <MessageCircle className="w-[18px] h-[18px] text-[#08794C]" />
                <span>واتساپ</span>
              </a>

              <a
                href={cms.footer.instagramUrl}
                target="_blank"
                rel="noreferrer"
                className="flex items-center gap-2 px-4 py-2 rounded-[7px] bg-white hover:bg-[#FFF0F7] text-[#171517] hover:text-[#A02362] text-sm font-bold transition-colors shadow-xs"
              >
                <svg
                  className="w-[18px] h-[18px] text-[#C03479] fill-none stroke-current"
                  viewBox="0 0 24 24"
                  strokeWidth={1.8}
                >
                  <rect x="3" y="3" width="18" height="18" rx="5" />
                  <circle cx="12" cy="12" r="4" />
                  <path d="M17.5 6.5h.01" />
                </svg>
                <span>اینستاگرام</span>
              </a>
            </div>
          </div>
        </div>

        {/* Bottom Deep Copyright Strip (Includes safe bottom margin above Mobile Tab Bar) */}
        <div className="bg-[#200412] text-[#FFF9FC]/90 py-4 px-4 pb-20 md:pb-4 text-center text-xs font-light flex items-center justify-center gap-3 flex-wrap">
          <span>{cms.footer.copyrightText}</span>
          <span className="opacity-40">|</span>
          <button
            type="button"
            onClick={() => navigate('/admin')}
            className="text-[#FFD0E7] hover:text-white underline underline-offset-4 font-medium"
          >
            پنل مدیریت
          </button>
        </div>
      </footer>

      {/* Mobile Sticky Bottom Navigation Bar (Exact Match to Footer.png Mobile Spec) */}
      <nav
        aria-label="ناوبری سریع موبایل"
        className="md:hidden fixed bottom-0 inset-x-0 z-30 bg-white border-t border-[#EAE2E6] h-16 px-2 grid grid-cols-5 items-center shadow-[0_-4px_18px_rgba(23,21,23,0.06)]"
      >
        <button
          type="button"
          onClick={() => navigate('/')}
          className={`flex flex-col items-center justify-center gap-1 h-full relative text-[11px] font-bold ${
            path === '/' ? 'text-[#C03479]' : 'text-[#595452]'
          }`}
        >
          <Home className="w-5 h-5 stroke-[1.7]" />
          <span>{cms.footerUi.mobileNavHomeLabel || 'خانه'}</span>
          {path === '/' && (
            <span className="w-7 h-[2px] bg-[#C03479] rounded-full absolute bottom-1" />
          )}
        </button>

        {/* Opens right-sliding full-screen Mobile Offcanvas Category Drawer (Comment 36) */}
        <button
          type="button"
          onClick={openMobileMenu}
          className="flex flex-col items-center justify-center gap-1 h-full text-[11px] font-bold text-[#595452] hover:text-[#C03479]"
        >
          <LayoutGrid className="w-5 h-5 stroke-[1.7]" />
          <span>دسته‌بندی‌ها</span>
        </button>

        <button
          type="button"
          onClick={() => navigate('/shop')}
          className={`flex flex-col items-center justify-center gap-1 h-full relative text-[11px] font-bold ${
            path === '/shop' ? 'text-[#C03479]' : 'text-[#595452]'
          }`}
        >
          <Store className="w-5 h-5 stroke-[1.7]" />
          <span>{cms.footerUi.mobileNavShopLabel || 'فروشگاه'}</span>
          {path === '/shop' && (
            <span className="w-7 h-[2px] bg-[#C03479] rounded-full absolute bottom-1" />
          )}
        </button>

        <button
          type="button"
          onClick={() => navigate('/blog')}
          className={`flex flex-col items-center justify-center gap-1 h-full relative text-[11px] font-bold ${
            path.startsWith('/blog') ? 'text-[#C03479]' : 'text-[#595452]'
          }`}
        >
          <FileText className="w-5 h-5 stroke-[1.7]" />
          <span>بلاگ</span>
          {path.startsWith('/blog') && (
            <span className="w-7 h-[2px] bg-[#C03479] rounded-full absolute bottom-1" />
          )}
        </button>

        <button
          type="button"
          onClick={() => {
            if (isAuthenticated) {
              navigate('/profile');
            } else {
              navigate('/login');
            }
          }}
          className={`flex flex-col items-center justify-center gap-1 h-full relative text-[11px] font-bold ${
            path === '/profile' || path === '/login'
              ? 'text-[#C03479]'
              : 'text-[#595452]'
          }`}
        >
          <User className="w-5 h-5 stroke-[1.7]" />
          <span>{cms.footerUi.mobileNavProfileLabel || 'حساب من'}</span>
          {(path === '/profile' || path === '/login') && (
            <span className="w-7 h-[2px] bg-[#C03479] rounded-full absolute bottom-1" />
          )}
        </button>
      </nav>
    </>
  );
};
