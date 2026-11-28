import React, { useState } from 'react';
import { KeyRound, ArrowRight, LogIn, Loader2 } from 'lucide-react';
import { useAuthStore } from '@/stores/useAuthStore';
import { useStorefrontStore } from '@/stores/useStorefrontStore';
import { useRouter } from '@/context/RouterContext';
import { ErrorNotice, FieldLabel } from './AdminPrimitives';

export const AdminGate: React.FC = () => {
  const { loginAsStaff } = useAuthStore();
  const { cms } = useStorefrontStore();
  const { navigate } = useRouter();

  const [identity, setIdentity] = useState('');
  const [passcode, setPasscode] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!identity.trim() || !passcode) {
      setError('نام کاربری و گذرواژه را وارد کنید.');
      return;
    }
    setSubmitting(true);
    setError('');
    try {
      const res = await loginAsStaff(identity.trim(), passcode);
      if (!res.ok) {
        setError(res.error || 'نام کاربری یا رمز عبور معتبر نیست.');
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="admin-dashboard min-h-screen bg-[#FCFAF8] flex flex-col items-center justify-center px-4 py-12 text-right">
      <div className="w-full max-w-[420px] space-y-6">
        <div className="text-center space-y-2">
          <img
            src={cms.logoUrl || '/dow-assets/logo.png'}
            alt={cms.siteName}
            className="w-[109px] h-auto mx-auto object-contain"
          />
          <h1 className="text-lg font-black text-[#171517]">
            ورود به مرکز کنترل و مدیریت {cms.siteName || 'بیوتی لند'}
          </h1>
          <p className="text-xs text-[#595452] leading-relaxed">
            احراز هویت امن همکاران و مدیران بر اساس نقش و دسترسی تعریف‌شده (RBAC)
          </p>
        </div>

        <div className="bg-white rounded-[18px] border border-[#EAE2E6] p-6 sm:p-7 shadow-[0_10px_30px_rgba(23,21,23,0.04)] space-y-5">
          <ErrorNotice message={error} onDismiss={() => setError('')} />

          <form onSubmit={handleSubmit} className="space-y-4">
            <FieldLabel htmlFor="adm-name" label="نام کاربری، ایمیل یا موبایل همکار">
              <input
                id="adm-name"
                type="text"
                dir="ltr"
                autoComplete="username"
                value={identity}
                onChange={(e) => setIdentity(e.target.value)}
                placeholder="username or email"
                className="w-full h-11 rounded-[8px] border border-[#E5DDE1] bg-[#FCFAF8] px-3.5 text-sm text-left text-[#171517] focus:border-[#9E1E5D] outline-none"
                required
              />
            </FieldLabel>

            <FieldLabel htmlFor="adm-pass" label="گذرواژه دسترسی">
              <div className="relative">
                <input
                  id="adm-pass"
                  type="password"
                  dir="ltr"
                  autoComplete="current-password"
                  value={passcode}
                  onChange={(e) => setPasscode(e.target.value)}
                  placeholder="••••••••"
                  className="w-full h-11 rounded-[8px] border border-[#E5DDE1] bg-[#FCFAF8] px-3.5 pl-10 text-sm text-left text-[#171517] focus:border-[#9E1E5D] outline-none"
                  required
                />
                <KeyRound
                  className="w-4 h-4 text-[#6D666A] absolute left-3 top-1/2 -translate-y-1/2"
                  aria-hidden="true"
                />
              </div>
            </FieldLabel>

            <button
              type="submit"
              disabled={submitting}
              className="w-full min-h-[44px] rounded-[8px] bg-[#9E1E5D] hover:bg-[#83194F] disabled:opacity-65 text-white text-sm font-bold flex items-center justify-center gap-2 transition-colors"
            >
              {submitting ? (
                <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
              ) : (
                <LogIn className="w-4 h-4" aria-hidden="true" />
              )}
              <span>{submitting ? 'در حال احراز هویت...' : 'ورود به داشبورد'}</span>
            </button>
          </form>

          <div className="pt-4 border-t border-dashed border-[#EAE2E6]">
            <button
              type="button"
              onClick={() => navigate('/')}
              className="w-full min-h-[40px] text-xs font-bold text-[#595452] hover:text-[#9E1E5D] flex items-center justify-center gap-1.5"
            >
              <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
              <span>بازگشت به صفحه اصلی فروشگاه</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
