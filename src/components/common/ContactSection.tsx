import React, { useState } from 'react';
import { Clock, MapPin, Phone, MessageSquareText } from 'lucide-react';
import { useStorefrontStore } from '@/stores/useStorefrontStore';
import { useToastStore } from '@/stores/useToastStore';

interface ContactSectionProps {
  id?: string;
  kicker?: string;
  title?: string;
  subtitle?: string;
  formTitle?: string;
  formSubtitle?: string;
  hideHeader?: boolean;
}

export const ContactSection: React.FC<ContactSectionProps> = ({
  id = 'contact-section',
  kicker,
  title,
  subtitle,
  formTitle,
  formSubtitle,
  hideHeader = false,
}) => {
  const { showToast } = useToastStore();
  const { cms, submitCustomForm } = useStorefrontStore();
  const cfg = cms.aboutPage;

  const [formState, setFormState] = useState({
    name: '',
    phone: '',
    note: '',
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    submitCustomForm('contact', formState);
    showToast(
      'پیام شما در صندوق پشتیبانی ثبت شد. به‌زودی با شما تماس می‌گیریم.',
      'success',
      4000
    );
    setFormState({ name: '', phone: '', note: '' });
  };

  return (
    <section
      id={id}
      className="relative overflow-hidden bg-gradient-to-l from-[#FDF7F0] via-[#FCF6F9] to-[#F1F8FB] py-14 sm:py-20 px-4 md:px-8 text-right"
    >
      {/* Subtle decorative cosmetic watermark on right background */}
      <svg
        aria-hidden="true"
        className="pointer-events-none hidden lg:block absolute left-10 top-1/2 -translate-y-1/2 w-56 h-56 text-[#171517]/[0.04]"
        viewBox="0 0 120 120"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.5"
      >
        <rect x="26" y="45" width="32" height="58" rx="6" />
        <rect x="34" y="25" width="16" height="20" rx="2" />
        <line x1="42" y1="10" x2="42" y2="25" />
        <circle cx="84" cy="72" r="22" />
        <circle cx="84" cy="72" r="14" />
      </svg>

      {/* Centered Single White Card matching High fidelity - about us.png */}
      <div className="relative z-10 max-w-[960px] mx-auto bg-white rounded-[24px] p-6 sm:p-10 shadow-[0_16px_45px_rgba(23,21,23,0.04)] space-y-8">
        {!hideHeader && (
          <div className="text-center max-w-[660px] mx-auto space-y-3">
            <span className="inline-flex items-center gap-2 bg-[#FCFAF8] px-4 py-1.5 rounded-full text-[11px] font-bold text-[#171517]">
              <span className="w-5 h-5 rounded-full bg-[#E6F8EE] text-[#08794C] flex items-center justify-center">
                <Phone className="w-3 h-3" />
              </span>
              <span>{kicker ?? (cfg.contactKicker || 'راه‌های ارتباطی')}</span>
            </span>
            <h2 className="text-lg sm:text-2xl font-black text-[#171517]">
              {title ?? cfg.contactTitle}
            </h2>
            <p className="text-xs sm:text-[13px] text-[#595452] leading-[1.9]">
              {subtitle ?? cfg.contactSubtitle}
            </p>
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-start">
          {/* Right Column in RTL: Contact Channels + Protruding Social Badges */}
          <div className="lg:col-span-6 lg:order-1 space-y-8 py-2">
            <div className="space-y-5 text-xs sm:text-[13px] text-[#595452]">
              <div className="flex items-start gap-3">
                <MapPin className="w-4 h-4 text-[#9E1E5D] flex-shrink-0 mt-1" />
                <div className="space-y-1">
                  <strong className="block text-[#171517]">آدرس:</strong>
                  <span>{cms.footer.address}</span>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <Phone className="w-4 h-4 text-[#9E1E5D] flex-shrink-0 mt-1" />
                <div className="space-y-1">
                  <strong className="block text-[#171517]">تلفن تماس:</strong>
                  <span dir="ltr" className="font-mono font-bold text-[#595452] inline-block">
                    {cms.footer.phone}
                  </span>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <Clock className="w-4 h-4 text-[#9E1E5D] flex-shrink-0 mt-1" />
                <div className="space-y-1">
                  <strong className="block text-[#171517]">ساعت پاسخ‌گویی:</strong>
                  <span>{cms.footer.supportHours}</span>
                </div>
              </div>
            </div>

            <div className="pt-2 space-y-8">
              <div className="relative inline-flex items-center gap-2">
                <p className="text-xs sm:text-[13px] font-extrabold text-[#171517]">
                  {cms.footer.socialHeading || 'ما را در شبکه‌های اجتماعی دنبال کنید'}
                </p>
                {/* Decorative magenta line flick matching about_d_3.png */}
                <svg
                  aria-hidden="true"
                  className="w-6 h-6 text-[#C03479]"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.5"
                >
                  <path d="M5 12c3-1 5-4 6-7" strokeLinecap="round" />
                  <path d="M4 17c4 0 8 1 11 4" strokeLinecap="round" />
                </svg>
              </div>

              <div className="grid grid-cols-2 gap-4 max-w-[290px]">
                {/* Instagram Card with Protruding Gradient Badge */}
                <a
                  href={cms.footer.instagramUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="relative bg-white rounded-[14px] border border-[#EFEAEF] hover:border-[#C03479] pt-8 pb-4 px-3 flex flex-col items-center justify-center gap-1 text-center shadow-[0_6px_18px_rgba(0,0,0,0.03)] transition-colors"
                >
                  <span className="absolute -top-6 w-12 h-12 rounded-[14px] bg-gradient-to-tr from-[#F58529] via-[#DD2A7B] to-[#8134AF] text-white flex items-center justify-center shadow-md">
                    <svg className="w-6 h-6" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                      <rect x="3" y="3" width="18" height="18" rx="5" />
                      <circle cx="12" cy="12" r="4" />
                      <circle cx="17.5" cy="6.5" r="1" fill="currentColor" stroke="none" />
                    </svg>
                  </span>
                  <span className="text-xs font-extrabold text-[#171517]">
                    پیج اینستاگرام
                  </span>
                  <span className="text-[11px] text-[#595452] font-mono">
                    {cfg.instagramHandle}
                  </span>
                </a>

                {/* Telegram Card with Protruding Sky Circle Badge */}
                <a
                  href={cfg.telegramUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="relative bg-white rounded-[14px] border border-[#EFEAEF] hover:border-[#29A8EB] pt-8 pb-4 px-3 flex flex-col items-center justify-center gap-1 text-center shadow-[0_6px_18px_rgba(0,0,0,0.03)] transition-colors"
                >
                  <span className="absolute -top-6 w-12 h-12 rounded-full bg-gradient-to-b from-[#37B5F6] to-[#1D93D2] text-white flex items-center justify-center shadow-md">
                    <svg className="w-5 h-5 -translate-x-0.5" viewBox="0 0 24 24" fill="currentColor">
                      <path d="M21.4 4.4L2.9 11.5c-1.3.5-1.2 1.2-.2 1.5l4.7 1.5 11-6.9c.5-.3 1-.1.6.2L10 15.8l-.4 4.8c.5 0 .7-.2 1-.5l2.4-2.3 4.9 3.6c.9.5 1.5.2 1.8-.8l3.2-15c.3-1.3-.5-1.8-1.5-1.2z" />
                    </svg>
                  </span>
                  <span className="text-xs font-extrabold text-[#171517]">
                    پیج تلگرام
                  </span>
                  <span className="text-[11px] text-[#595452] font-mono">
                    {cfg.telegramHandle}
                  </span>
                </a>
              </div>
            </div>
          </div>

          {/* Left Column in RTL: Dark Burgundy Form */}
          <form
            onSubmit={handleSubmit}
            className="lg:col-span-6 lg:order-2 bg-[#31061D] text-white rounded-[20px] p-6 sm:p-7 space-y-4 shadow-xl"
          >
            <div className="space-y-1.5">
              <div className="flex items-center gap-2">
                <MessageSquareText className="w-4 h-4 text-[#FFF0F7]/90" />
                <h3 className="text-sm sm:text-base font-extrabold">
                  {formTitle || 'فرم تماس با ما'}
                </h3>
              </div>
              <p className="text-[11px] text-[#FFF0F7]/75 leading-relaxed">
                {formSubtitle ||
                  'فیلدها را تکمیل کنید تا کارشناسان ما با شما تماس بگیرند.'}
              </p>
            </div>

            <div className="space-y-1.5">
              <label className="block text-[11px] font-bold text-[#FFF0F7]/90">
                نام و نام خانوادگی
              </label>
              <input
                type="text"
                required
                value={formState.name}
                onChange={(e) =>
                  setFormState({ ...formState, name: e.target.value })
                }
                placeholder="نام خود را وارد کنید..."
                className="w-full h-10 rounded-[10px] bg-[#220413] border border-[#561C3B] focus:border-[#E24F97] px-3.5 text-xs text-white placeholder:text-white/40 outline-none"
              />
            </div>

            <div className="space-y-1.5">
              <label className="block text-[11px] font-bold text-[#FFF0F7]/90">
                شماره تماس
              </label>
              <input
                type="tel"
                required
                dir="ltr"
                value={formState.phone}
                onChange={(e) =>
                  setFormState({ ...formState, phone: e.target.value })
                }
                placeholder="شماره تماس را وارد کنید..."
                className="w-full h-10 rounded-[10px] bg-[#220413] border border-[#561C3B] focus:border-[#E24F97] px-3.5 text-xs text-white text-left placeholder:text-white/40 outline-none"
              />
            </div>

            <div className="space-y-1.5">
              <label className="block text-[11px] font-bold text-[#FFF0F7]/90">
                یادداشت
              </label>
              <textarea
                rows={4}
                required
                value={formState.note}
                onChange={(e) =>
                  setFormState({ ...formState, note: e.target.value })
                }
                placeholder="متن پیام خود را وارد کنید..."
                className="w-full rounded-[10px] bg-[#220413] border border-[#561C3B] focus:border-[#E24F97] p-3.5 text-xs text-white placeholder:text-white/40 outline-none resize-none"
              />
            </div>

            <button
              type="submit"
              className="w-full h-10 rounded-[10px] bg-[#E24F97] hover:bg-[#C03479] text-white text-xs sm:text-sm font-bold transition-colors"
            >
              ارسال
            </button>
          </form>
        </div>
      </div>
    </section>
  );
};
