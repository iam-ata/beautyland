import React, { useEffect, useState } from 'react';
import { FileText, Sparkles, X, ChevronLeft } from 'lucide-react';
import { useAnimatedPresence } from '@/hooks/useAnimatedPresence';
import { useStorefrontStore } from '@/stores/useStorefrontStore';

export const ProductEducationPills: React.FC = () => {
  const { cms } = useStorefrontStore();
  const pills = cms.pdpUi.educationPills;
  const [activeGuideId, setActiveGuideId] = useState<string | null>(null);
  const [renderedGuideId, setRenderedGuideId] = useState<string | null>(null);
  const guidePresence = useAnimatedPresence(Boolean(activeGuideId), 210);

  useEffect(() => {
    if (activeGuideId) {
      setRenderedGuideId(activeGuideId);
    } else if (!guidePresence.shouldRender) {
      setRenderedGuideId(null);
    }
  }, [activeGuideId, guidePresence.shouldRender]);

  const currentGuideId = activeGuideId || renderedGuideId;
  const currentPill = pills.find((p) => p.id === currentGuideId) || pills[0];

  return (
    <div className="space-y-2">
      <div className="text-xs font-bold text-slate-500">
        راهنماهای آموزشی تخصصی بیوتی لند:
      </div>

      <div className="flex flex-wrap gap-2">
        {pills.map((pill, idx) => (
          <button
            key={pill.id}
            onClick={() => setActiveGuideId(pill.id)}
            className={
              idx === 0
                ? 'flex items-center gap-1.5 px-3 py-2 rounded-xl bg-berry-10/70 hover:bg-berry-10 text-berry-70 border border-berry-20 text-xs font-bold transition-all shadow-2xs group'
                : 'flex items-center gap-1.5 px-3 py-2 rounded-xl bg-purple-50 hover:bg-purple-100 text-purple-700 border border-purple-200 text-xs font-bold transition-all shadow-2xs group'
            }
          >
            {idx === 0 ? (
              <FileText className="w-3.5 h-3.5 text-berry-60" />
            ) : (
              <Sparkles className="w-3.5 h-3.5 text-purple-600" />
            )}
            <span>{pill.title}</span>
            <ChevronLeft
              className={
                idx === 0
                  ? 'w-3.5 h-3.5 text-berry-60/60 group-hover:-translate-x-0.5 transition-transform'
                  : 'w-3.5 h-3.5 text-purple-600/60 group-hover:-translate-x-0.5 transition-transform'
              }
            />
          </button>
        ))}
      </div>

      {/* Guide Content Modal */}
      {guidePresence.shouldRender && currentGuideId && currentPill && (
        <div
          className={`fixed inset-0 z-50 flex items-center justify-center p-4 ${
            guidePresence.isExiting ? 'pointer-events-none' : ''
          }`}
        >
          <div
            className={`fixed inset-0 bg-black/60 backdrop-blur-sm ${
              guidePresence.isExiting ? 'animate-fadeOut' : 'animate-fadeIn'
            }`}
            onClick={() => setActiveGuideId(null)}
          />

          <div
            className={`relative z-10 w-full max-w-lg bg-white rounded-3xl p-6 shadow-2xl border border-slate-200 text-right space-y-4 ${
              guidePresence.isExiting ? 'animate-modalOut' : 'animate-modalIn'
            }`}
          >
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <h4 className="font-bold text-sm text-slate-900 flex items-center gap-2">
                <FileText className="w-4 h-4 text-berry-60" />
                {currentPill.modalTitle}
              </h4>
              <button
                onClick={() => setActiveGuideId(null)}
                className="p-1 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="text-xs text-slate-600 space-y-3 leading-relaxed whitespace-pre-line">
              <p>{currentPill.modalBody}</p>
            </div>

            <div className="pt-2">
              <button
                onClick={() => setActiveGuideId(null)}
                className="w-full py-2.5 rounded-xl bg-slate-900 text-white font-bold text-xs hover:bg-black transition-colors"
              >
                متوجه شدم، بستن راهنما
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
