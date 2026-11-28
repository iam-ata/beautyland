import React from 'react';
import { Sparkles, ArrowLeft, CheckCircle2 } from 'lucide-react';
import { useQuizStore } from '@/stores/useQuizStore';
import { useStorefrontStore } from '@/stores/useStorefrontStore';

export const RoutineQuizBanner: React.FC = () => {
  const { openQuiz } = useQuizStore();
  const { cms } = useStorefrontStore();
  const qc = cms.quizConfig;

  return (
    <section className="max-w-7xl mx-auto px-4 md:px-8 py-10">
      <div className="relative rounded-3xl overflow-hidden bg-gradient-to-r from-purple-950 via-obsidian-base to-slate-900 border border-purple-500/20 shadow-2xl p-8 md:p-12 text-white">
        {/* Decorative background glow */}
        <div className="absolute -top-24 -left-24 w-80 h-80 rounded-full bg-berry-60/20 blur-3xl pointer-events-none" />
        <div className="absolute -bottom-24 -right-24 w-80 h-80 rounded-full bg-purple-500/20 blur-3xl pointer-events-none" />

        <div className="relative z-10 grid grid-cols-1 md:grid-cols-12 gap-8 items-center">
          <div className="md:col-span-8 space-y-4 text-right">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-berry-60/20 border border-berry-60/40 text-berry-20 text-xs font-bold">
              <Sparkles className="w-4 h-4 text-berry-60" />
              <span>{qc.bannerBadge || 'هوش مصنوعی زیبایی بیوتی لند'}</span>
            </div>

            <h2 className="text-2xl md:text-3xl font-black text-white leading-tight">
              {qc.bannerTitle || 'در ۳ دقیقه روتین پوستی ایده‌آل خود را کشف کنید'}
            </h2>

            <p className="text-sm text-slate-300 leading-relaxed max-w-xl">
              {qc.bannerSubtitle || qc.intro}
            </p>

            <div className="flex flex-wrap items-center gap-6 text-xs text-slate-300 pt-2">
              <div className="flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-80" />
                <span>تحلیل آندرتون و شماره شید</span>
              </div>
              <div className="flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-80" />
                <span>بررسی تداخل ترکیبات مؤثره INCI</span>
              </div>
              <div className="flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-80" />
                <span>پیشنهاد پکیج اقتصادی ۴ ماهه اسنپ‌پی</span>
              </div>
            </div>
          </div>

          <div className="md:col-span-4 flex justify-center md:justify-end">
            <button
              onClick={openQuiz}
              className="py-4 px-8 rounded-2xl bg-gradient-to-l from-berry-60 to-purple-600 hover:from-berry-70 hover:to-purple-700 text-white font-black text-sm shadow-luxury hover:scale-105 transition-all flex items-center gap-2"
            >
              <Sparkles className="w-5 h-5 text-berry-20" />
              <span>{qc.bannerCta || 'شروع آنالیز هوشمند پوست'}</span>
              <ArrowLeft className="w-4 h-4 mr-1" />
            </button>
          </div>
        </div>
      </div>
    </section>
  );
};
