import React, { useState, useEffect, useRef } from 'react';
import { Loader2, Pencil } from 'lucide-react';
import { useAuthStore } from '@/stores/useAuthStore';
import { useStorefrontStore } from '@/stores/useStorefrontStore';
import { useRouter } from '@/context/RouterContext';
import { isValidIranianMobile, normalizeMobile, toLatinDigits } from '@/utils/validation';

const OTP_LENGTH = 6;

export const LoginPage: React.FC = () => {
  const { requestOtp, verifyOtp, isAuthenticated } = useAuthStore();
  const { cms } = useStorefrontStore();
  const sp = cms.shopPages;
  const { navigate, path, queryParams } = useRouter();
  const selectedOrder = path === '/profile' ? queryParams.get('order') : null;
  const destination = selectedOrder ? '/profile?tab=orders&order=' + encodeURIComponent(selectedOrder) : '/profile';

  const [step, setStep] = useState<'phone' | 'otp'>('phone');
  const [mobile, setMobile] = useState('');
  const [otp, setOtp] = useState<string[]>(Array(OTP_LENGTH).fill(''));
  const [secondsLeft, setSecondsLeft] = useState(sp.loginOtpSeconds || 120);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const otpRefs = useRef<(HTMLInputElement | null)[]>([]);

  useEffect(() => {
    if (isAuthenticated) {
      navigate(destination);
    }
  }, [isAuthenticated, navigate, destination]);

  useEffect(() => {
    if (step !== 'otp' || secondsLeft <= 0) return;
    const t = setInterval(() => {
      setSecondsLeft((prev) => Math.max(0, prev - 1));
    }, 1000);
    return () => clearInterval(t);
  }, [step, secondsLeft]);

  const formatTimer = (sec: number) => {
    const mins = Math.floor(sec / 60);
    const secs = sec % 60;
    return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  };

  const handleSendOtp = async (e?: React.FormEvent) => {
    e?.preventDefault();
    const cleaned = normalizeMobile(mobile);
    if (!isValidIranianMobile(cleaned)) {
      setError('لطفاً شماره موبایل معتبر ۱۱ رقمی با ۰۹ وارد کنید.');
      return;
    }

    setSubmitting(true);
    setError('');
    try {
      const res = await requestOtp(cleaned);
      if (!res.ok) {
        setError(res.error || 'ارسال کد تایید ناموفق بود. لطفاً دوباره تلاش کنید.');
        return;
      }
      setMobile(cleaned);
      setStep('otp');
      setSecondsLeft(res.ttlSeconds || sp.loginOtpSeconds || 120);
      setOtp(Array(OTP_LENGTH).fill(''));
      setTimeout(() => otpRefs.current[0]?.focus(), 60);
    } finally {
      setSubmitting(false);
    }
  };

  const handleOtpChange = (idx: number, val: string) => {
    const cleaned = toLatinDigits(val).replace(/\D/g, '');
    if (cleaned.length > 1) {
      const sliced = cleaned.slice(0, OTP_LENGTH).split('');
      const next = Array(OTP_LENGTH).fill('');
      sliced.forEach((d, i) => {
        next[i] = d;
      });
      setOtp(next);
      const focusIdx = Math.min(sliced.length, OTP_LENGTH - 1);
      otpRefs.current[focusIdx]?.focus();
      return;
    }

    const digit = cleaned.slice(-1);
    const next = [...otp];
    next[idx] = digit;
    setOtp(next);
    if (digit && idx < OTP_LENGTH - 1) {
      otpRefs.current[idx + 1]?.focus();
    }
  };

  const handleOtpKeyDown = (idx: number, e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Backspace' && !otp[idx] && idx > 0) {
      otpRefs.current[idx - 1]?.focus();
    }
  };

  const handleVerifyOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    const code = toLatinDigits(otp.join('')).replace(/\D/g, '');
    if (code.length < OTP_LENGTH) {
      setError(`کد تایید ${OTP_LENGTH} رقمی را کامل وارد کنید.`);
      return;
    }

    setSubmitting(true);
    setError('');
    try {
      const res = await verifyOtp(mobile.trim(), code);
      if (!res.ok) {
        setError(res.error || 'کد تایید نامعتبر یا منقضی شده است.');
        return;
      }
      navigate(destination);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#FCFAF8] flex flex-col items-center justify-center px-4 py-12">
      <a
        href="#/"
        onClick={(e) => {
          e.preventDefault();
          navigate('/');
        }}
        className="mb-8 block select-none"
        aria-label="صفحه اصلی بیوتی‌لند"
      >
        <img
          src={cms.logoUrl || '/dow-assets/logo.png'}
          alt={cms.siteName}
          className="w-[109px] h-auto mx-auto object-contain"
        />
      </a>

      <div className="relative w-full max-w-[360px] pt-6">
        <div
          aria-hidden="true"
          className="hidden sm:block absolute top-0 -inset-x-9 h-[116px] bg-[#2E061B] rounded-[24px]"
        />
        <div
          aria-hidden="true"
          className="sm:hidden absolute top-0 -inset-x-4 h-[108px] bg-[#2E061B] rounded-[22px]"
        />

        <div className="relative z-10 bg-white rounded-[22px] border border-[#F0EAEF] px-6 py-7 sm:py-8 shadow-[0_14px_34px_rgba(23,21,23,0.05)] text-center">
          {step === 'phone' ? (
            <form onSubmit={handleSendOtp} className="space-y-5">
              <h1 className="text-base sm:text-[17px] font-extrabold text-[#171517]">
                {sp.loginTitle || 'ورود | ثبت نام'}
              </h1>

              <div className="space-y-2.5">
                <label
                  htmlFor="login-mobile"
                  className="block text-xs font-medium text-[#595452]"
                >
                  {sp.loginPhoneLabel || 'شماره موبایل خود را وارد کنید'}
                </label>
                <input
                  id="login-mobile"
                  type="tel"
                  dir="ltr"
                  autoComplete="tel"
                  value={mobile}
                  onChange={(e) => setMobile(e.target.value)}
                  placeholder="09123456789"
                  className="w-full h-11 rounded-[10px] bg-[#F4F2F3] border border-transparent focus:border-[#189865] focus:bg-white outline-none px-4 text-center font-mono text-sm text-[#171517] placeholder:text-[#7A7477] transition-colors"
                />
              </div>

              {error && <p className="text-[11px] font-bold text-[#DC2626]">{error}</p>}

              <button
                type="submit"
                disabled={submitting}
                className="w-full h-11 rounded-[10px] bg-[#E24F97] hover:bg-[#C03479] disabled:opacity-65 text-white text-xs sm:text-sm font-bold flex items-center justify-center gap-2 transition-colors"
              >
                {submitting && <Loader2 className="w-4 h-4 animate-spin" />}
                <span>{submitting ? 'در حال ارسال...' : sp.loginPhoneSubmit || 'ارسال کد یکبارمصرف'}</span>
              </button>

              <p
                onClick={() => navigate(sp.loginTermsUrl || '/about')}
                className="text-[11px] text-[#7A7477] leading-[1.85] pt-0.5 cursor-pointer hover:text-[#C03479] transition-colors"
              >
                {sp.loginTermsNotice ||
                  'ورود و عضویت در سایت، به منزله پذیرفتن قوانین و مقررات فروشگاه بیوتی لند میباشد.'}
              </p>
            </form>
          ) : (
            <form onSubmit={handleVerifyOtp} className="space-y-4">
              <h1 className="text-base sm:text-[17px] font-extrabold text-[#171517]">
                کد تایید را وارد کنید
              </h1>

              <div className="space-y-2">
                <p className="text-xs text-[#595452]">
                  کد ۶ رقمی پیامکی به <span dir="ltr">{mobile}</span> ارسال شد
                </p>

                <button
                  type="button"
                  onClick={() => {
                    setError('');
                    setStep('phone');
                  }}
                  className="inline-flex items-center gap-1.5 px-3 py-1 rounded-md bg-[#E7F8F0] text-[#08794C] text-[11px] font-bold hover:bg-[#D0F5E3] transition-colors"
                >
                  <Pencil className="w-3 h-3" />
                  <span>ویرایش شماره</span>
                </button>
              </div>

              <div
                dir="ltr"
                className="text-xs font-mono font-bold text-[#08794C] py-0.5"
              >
                {formatTimer(secondsLeft)}
              </div>

              <div className="grid grid-cols-6 gap-2 max-w-[290px] mx-auto" dir="ltr">
                {otp.map((digit, idx) => (
                  <input
                    key={idx}
                    ref={(el) => {
                      otpRefs.current[idx] = el;
                    }}
                    type="text"
                    inputMode="numeric"
                    autoComplete={idx === 0 ? 'one-time-code' : 'off'}
                    maxLength={6}
                    value={digit}
                    onChange={(e) => handleOtpChange(idx, e.target.value)}
                    onKeyDown={(e) => handleOtpKeyDown(idx, e)}
                    placeholder="-"
                    className={`h-11 rounded-[10px] bg-[#F4F2F3] border outline-none text-center font-mono text-base font-extrabold text-[#171517] transition-colors ${
                      idx === 0 && !digit
                        ? 'border-[#189865]'
                        : 'border-transparent focus:border-[#189865] focus:bg-white'
                    }`}
                    aria-label={`رقم ${idx + 1} کد تایید`}
                  />
                ))}
              </div>

              {error && <p className="text-[11px] font-bold text-[#DC2626]">{error}</p>}

              <div className="space-y-2.5 pt-1">
                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full h-11 rounded-[10px] bg-[#E24F97] hover:bg-[#C03479] disabled:opacity-65 text-white text-xs sm:text-sm font-bold flex items-center justify-center gap-2 transition-colors"
                >
                  {submitting && <Loader2 className="w-4 h-4 animate-spin" />}
                  <span>{submitting ? 'در حال بررسی...' : 'تایید و ورود'}</span>
                </button>

                <button
                  type="button"
                  disabled={secondsLeft > 0 || submitting}
                  onClick={() => handleSendOtp()}
                  className="w-full h-11 rounded-[10px] bg-white border border-[#C03479] text-xs font-bold text-[#C03479] hover:bg-[#FFF5FA] disabled:opacity-55 transition-colors"
                >
                  ارسال مجدد
                </button>
              </div>

              <p className="text-[11px] text-[#7A7477] leading-[1.85] pt-0.5">
                ورود و عضویت در سایت، به منزله پذیرفتن{' '}
                <button
                  type="button"
                  onClick={() => navigate('/about')}
                  className="text-[#C03479] font-bold hover:underline"
                >
                  قوانین و مقررات
                </button>{' '}
                فروشگاه بیوتی لند میباشد.
              </p>
            </form>
          )}
        </div>
      </div>
    </div>
  );
};
