import React, { useState, useEffect, useRef } from 'react';
import { Users, ShoppingBag, ShieldCheck, Award } from 'lucide-react';
import { toFa, toSignedFa } from '@/utils/formatters';

export const AnimatedStats: React.FC = () => {
  const [hasAnimated, setHasAnimated] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  const [orders, setOrders] = useState(0);
  const [satisfaction, setSatisfaction] = useState(0);
  const [brands, setBrands] = useState(0);
  const [authenticity, setAuthenticity] = useState(0);

  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0].isIntersecting && !hasAnimated) {
          setHasAnimated(true);

          // Animate orders up to 48,500
          let currentOrders = 0;
          const orderTimer = setInterval(() => {
            currentOrders += 1200;
            if (currentOrders >= 48500) {
              setOrders(48500);
              clearInterval(orderTimer);
            } else {
              setOrders(currentOrders);
            }
          }, 30);

          // Animate satisfaction to 99.4
          let currentSat = 0;
          const satTimer = setInterval(() => {
            currentSat += 2.5;
            if (currentSat >= 99.4) {
              setSatisfaction(99.4);
              clearInterval(satTimer);
            } else {
              setSatisfaction(Number(currentSat.toFixed(1)));
            }
          }, 30);

          // Animate brands up to 64
          let currentBrands = 0;
          const brandTimer = setInterval(() => {
            currentBrands += 2;
            if (currentBrands >= 64) {
              setBrands(64);
              clearInterval(brandTimer);
            } else {
              setBrands(currentBrands);
            }
          }, 40);

          // 100% authenticity
          let currentAuth = 0;
          const authTimer = setInterval(() => {
            currentAuth += 3;
            if (currentAuth >= 100) {
              setAuthenticity(100);
              clearInterval(authTimer);
            } else {
              setAuthenticity(currentAuth);
            }
          }, 30);
        }
      },
      { threshold: 0.3 }
    );

    if (containerRef.current) {
      observer.observe(containerRef.current);
    }

    return () => observer.disconnect();
  }, [hasAnimated]);

  return (
    /* Animated number counter on scroll into view (Comment 10 & 38) */
    <section ref={containerRef} className="max-w-7xl mx-auto px-4 md:px-8 py-12">
      <div className="bg-white rounded-3xl p-8 border border-border-card shadow-card">
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-6 text-center divide-y lg:divide-y-0 lg:divide-x lg:divide-x-reverse divide-slate-100">
          {/* Stat 1: Orders */}
          <div className="pt-4 lg:pt-0 space-y-2">
            <div className="w-12 h-12 mx-auto rounded-2xl bg-berry-10 text-berry-60 flex items-center justify-center">
              <ShoppingBag className="w-6 h-6" />
            </div>
            <div className="text-3xl md:text-4xl font-black text-slate-900 tracking-tight font-sans">
              {toSignedFa(orders)}
            </div>
            <div className="text-xs md:text-sm font-semibold text-slate-500">
              سفارش موفق در سراسر ایران
            </div>
          </div>

          {/* Stat 2: Satisfaction */}
          <div className="pt-4 lg:pt-0 space-y-2">
            <div className="w-12 h-12 mx-auto rounded-2xl bg-emerald-10 text-emerald-80 flex items-center justify-center">
              <Users className="w-6 h-6" />
            </div>
            <div className="text-3xl md:text-4xl font-black text-slate-900 tracking-tight font-sans">
              {toFa(satisfaction)}٪
            </div>
            <div className="text-xs md:text-sm font-semibold text-slate-500">
              رضایت خریداران و همراهان
            </div>
          </div>

          {/* Stat 3: Guaranteed Authenticity */}
          <div className="pt-4 lg:pt-0 space-y-2">
            <div className="w-12 h-12 mx-auto rounded-2xl bg-purple-50 text-purple-600 flex items-center justify-center">
              <ShieldCheck className="w-6 h-6" />
            </div>
            <div className="text-3xl md:text-4xl font-black text-slate-900 tracking-tight font-sans">
              {toFa(authenticity)}٪
            </div>
            <div className="text-xs md:text-sm font-semibold text-slate-500">
              تضمین اصالت و هولوگرام فیزیکی
            </div>
          </div>

          {/* Stat 4: Official Brands */}
          <div className="pt-4 lg:pt-0 space-y-2">
            <div className="w-12 h-12 mx-auto rounded-2xl bg-amber-50 text-amber-600 flex items-center justify-center">
              <Award className="w-6 h-6" />
            </div>
            <div className="text-3xl md:text-4xl font-black text-slate-900 tracking-tight font-sans">
              {toSignedFa(brands)}
            </div>
            <div className="text-xs md:text-sm font-semibold text-slate-500">
              برند معتبر بین‌المللی و اروپایی
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
