import React, { useMemo } from 'react';
import { Code2, MessageCircle, ShieldCheck, Sparkles, Tag } from 'lucide-react';
import { SiteScriptsConfig } from '@/types';
import { useStorefrontStore } from '@/stores/useStorefrontStore';
import { useToastStore } from '@/stores/useToastStore';
import { buildInjectedDescriptors } from '@/services/scriptInjector';
import { toFa } from '@/utils/formatters';
import { AdminPanel, FieldLabel, StatusBadge, ToggleSwitch } from '../AdminPrimitives';

export const AdminScriptsPanel: React.FC = () => {
  const { seo, updateSeo } = useStorefrontStore();
  const { showToast } = useToastStore();

  const cfg: SiteScriptsConfig = seo.scripts || {
    scriptsEnabled: true,
    gtmId: '',
    ga4Id: '',
    clarityId: '',
    chatProvider: 'none',
    chatWidgetId: '',
    verificationMeta: {},
    customHeadHtml: '',
    customBodyEndHtml: '',
    customCss: '',
  };

  const patchScripts = (patch: Partial<SiteScriptsConfig>) => {
    updateSeo((prev) => ({
      ...prev,
      scripts: {
        ...(prev.scripts || cfg),
        ...patch,
        verificationMeta: {
          ...(prev.scripts?.verificationMeta || cfg.verificationMeta || {}),
          ...(patch.verificationMeta || {}),
        },
      },
    }));
  };

  const activePreviewNodes = useMemo(
    () => buildInjectedDescriptors(cfg, '/'),
    [cfg]
  );

  return (
    <div className="space-y-5 text-xs">
      <AdminPanel
        title="کنترلر مرکزی اسکریپت‌ها، پیکسل‌ها و ابزارهای آنالیتیکس"
        subtitle="کدهای GTM، آنالیتیکس، چت آنلاین و متاتگ‌های احراز هویت دامنه را بدون دست‌زدن به کد ویرایش کنید"
        actions={
          <StatusBadge
            tone={cfg.scriptsEnabled ? 'success' : 'warning'}
            label={
              cfg.scriptsEnabled
                ? `${toFa(activePreviewNodes.length)} تگ فعال روی ویترین`
                : 'خاموش (Kill-Switch)'
            }
          />
        }
      >
        <div className="space-y-4">
          <div className="p-3.5 rounded-[12px] bg-[#EEFDF5] border border-[#B6E9CE] text-[#08794C] flex items-center gap-2.5">
            <ShieldCheck className="w-4 h-4 flex-shrink-0" aria-hidden="true" />
            <span className="font-bold leading-relaxed">
              حفاظت امنیتی خودکار: این اسکریپت‌ها منحصراً روی صفحات فروشگاه (Storefront) بارگذاری می‌شوند و هرگز در مسیرهای <span dir="ltr">/admin</span> اجرا نمی‌گردند.
            </span>
          </div>

          <ToggleSwitch
            id="sc-master"
            label="فعال‌سازی تزریق اسکریپت‌ها و پیکسل‌ها در فروشگاه"
            description="در صورت غیرفعال کردن، تمام اسکریپت‌های تبلیغاتی، چت و استایل‌های تزریقی بلافاصله از DOM ویترین حذف می‌شوند."
            checked={cfg.scriptsEnabled}
            onChange={(val) => {
              patchScripts({ scriptsEnabled: val });
              showToast(
                val ? 'تزریق اسکریپت‌ها در ویترین فعال شد.' : 'همه اسکریپت‌ها موقتاً متوقف شدند.',
                val ? 'success' : 'warning'
              );
            }}
          />
        </div>
      </AdminPanel>

      {/* Preset Analytics + Chat */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <AdminPanel
          title="۱. سرویس‌های آمار و تحلیل استاندارد (Presets)"
          subtitle="فقط شناسه معتبر را وارد کنید تا تگ استاندارد به‌صورت ایمن تزریق شود"
        >
          <div className="space-y-3.5">
            <FieldLabel
              htmlFor="sc-gtm"
              label="شناسه Google Tag Manager"
              hint="الگو: GTM-XXXXXXX"
            >
              <input
                id="sc-gtm"
                type="text"
                dir="ltr"
                value={cfg.gtmId || ''}
                onChange={(e) => patchScripts({ gtmId: e.target.value })}
                placeholder="GTM-ABC1234"
                className="w-full h-10 rounded-[8px] border border-[#E5DDE1] bg-[#FCFAF8] px-3 text-left"
              />
            </FieldLabel>

            <FieldLabel
              htmlFor="sc-ga4"
              label="شناسه Google Analytics 4 (GA4)"
              hint="الگو: G-XXXXXXXXXX"
            >
              <input
                id="sc-ga4"
                type="text"
                dir="ltr"
                value={cfg.ga4Id || ''}
                onChange={(e) => patchScripts({ ga4Id: e.target.value })}
                placeholder="G-1234567890"
                className="w-full h-10 rounded-[8px] border border-[#E5DDE1] bg-[#FCFAF8] px-3 text-left"
              />
            </FieldLabel>

            <FieldLabel
              htmlFor="sc-clarity"
              label="شناسه Microsoft Clarity (هیت‌مپ و رفتار کاربر)"
              hint="کد حروف و اعداد ۵ تا ۲۴ کاراکتری"
            >
              <input
                id="sc-clarity"
                type="text"
                dir="ltr"
                value={cfg.clarityId || ''}
                onChange={(e) => patchScripts({ clarityId: e.target.value })}
                placeholder="k9x2p4abcd"
                className="w-full h-10 rounded-[8px] border border-[#E5DDE1] bg-[#FCFAF8] px-3 text-left"
              />
            </FieldLabel>
          </div>
        </AdminPanel>

        <AdminPanel
          title="۲. ابزارک گفتگوی آنلاین و تایید مالکیت دامنه"
          subtitle="متصل کردن رایچت، گفتینو، Crisp و متاتگ‌های ترب / ایمالز / سرچ کنسول"
        >
          <div className="space-y-3.5">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <FieldLabel htmlFor="sc-chat" label="سرویس چت آنلاین">
                <select
                  id="sc-chat"
                  value={cfg.chatProvider}
                  onChange={(e) =>
                    patchScripts({
                      chatProvider: e.target.value as SiteScriptsConfig['chatProvider'],
                    })
                  }
                  className="w-full h-10 rounded-[8px] border border-[#E5DDE1] bg-[#FCFAF8] px-2.5 font-bold"
                >
                  <option value="none">بدون سیستم چت</option>
                  <option value="raychat">رایچت (Raychat)</option>
                  <option value="goftino">گفتینو (Goftino)</option>
                  <option value="crisp">Crisp Chat</option>
                  <option value="custom">اسکریپت سفارشی (پایین بدنه)</option>
                </select>
              </FieldLabel>

              <FieldLabel htmlFor="sc-chat-id" label="شناسه ویجت چت (Widget ID)">
                <input
                  id="sc-chat-id"
                  type="text"
                  dir="ltr"
                  disabled={cfg.chatProvider === 'none' || cfg.chatProvider === 'custom'}
                  value={cfg.chatWidgetId || ''}
                  onChange={(e) => patchScripts({ chatWidgetId: e.target.value })}
                  placeholder="widget-token"
                  className="w-full h-10 rounded-[8px] border border-[#E5DDE1] bg-[#FCFAF8] px-3 text-left disabled:opacity-50"
                />
              </FieldLabel>
            </div>

            <div className="pt-2 border-t border-[#F2ECEF] grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              <FieldLabel htmlFor="sc-ver-g" label="Google Verification">
                <input
                  id="sc-ver-g"
                  type="text"
                  dir="ltr"
                  value={cfg.verificationMeta?.google || ''}
                  onChange={(e) =>
                    patchScripts({
                      verificationMeta: {
                        ...cfg.verificationMeta,
                        google: e.target.value,
                      },
                    })
                  }
                  className="w-full h-9 rounded-[8px] border border-[#E5DDE1] bg-[#FCFAF8] px-2.5 text-left"
                />
              </FieldLabel>
              <FieldLabel htmlFor="sc-ver-t" label="تایید دامنه ترب (Torob)">
                <input
                  id="sc-ver-t"
                  type="text"
                  dir="ltr"
                  value={cfg.verificationMeta?.torob || ''}
                  onChange={(e) =>
                    patchScripts({
                      verificationMeta: {
                        ...cfg.verificationMeta,
                        torob: e.target.value,
                      },
                    })
                  }
                  className="w-full h-9 rounded-[8px] border border-[#E5DDE1] bg-[#FCFAF8] px-2.5 text-left"
                />
              </FieldLabel>
              <FieldLabel htmlFor="sc-ver-e" label="تایید ایمالز (Emalls)">
                <input
                  id="sc-ver-e"
                  type="text"
                  dir="ltr"
                  value={cfg.verificationMeta?.emalls || ''}
                  onChange={(e) =>
                    patchScripts({
                      verificationMeta: {
                        ...cfg.verificationMeta,
                        emalls: e.target.value,
                      },
                    })
                  }
                  className="w-full h-9 rounded-[8px] border border-[#E5DDE1] bg-[#FCFAF8] px-2.5 text-left"
                />
              </FieldLabel>
            </div>
          </div>
        </AdminPanel>
      </div>

      {/* Custom Code & CSS */}
      <AdminPanel
        title="۳. تزریق کد سفارشی Head / Body و استایل CSS سراسری ویترین"
        subtitle="فقط تگ‌های معتبر script / meta / link یا کدهای CSS را وارد کنید"
      >
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          <FieldLabel
            htmlFor="sc-head-html"
            label="کد داخل <head>"
            hint="مناسب پیکسل متا، تگ‌های اختصاصی و اسکریپت‌های سبک"
          >
            <textarea
              id="sc-head-html"
              dir="ltr"
              rows={6}
              value={cfg.customHeadHtml || ''}
              onChange={(e) => patchScripts({ customHeadHtml: e.target.value })}
              placeholder="<meta name=&quot;custom-tag&quot; content=&quot;value&quot; />"
              className="w-full rounded-[8px] border border-[#E5DDE1] bg-[#FCFAF8] p-3 text-left leading-relaxed"
            />
          </FieldLabel>

          <FieldLabel
            htmlFor="sc-body-html"
            label="کد انتهای <body>"
            hint="مناسب اسکریپت‌های چت، یوتم یا آمارگیرهای خارجی"
          >
            <textarea
              id="sc-body-html"
              dir="ltr"
              rows={6}
              value={cfg.customBodyEndHtml || ''}
              onChange={(e) => patchScripts({ customBodyEndHtml: e.target.value })}
              placeholder="<script>console.log('Storefront ready');</script>"
              className="w-full rounded-[8px] border border-[#E5DDE1] bg-[#FCFAF8] p-3 text-left leading-relaxed"
            />
          </FieldLabel>

          <FieldLabel
            htmlFor="sc-custom-css"
            label="استایل سفارشی (Custom CSS)"
            hint="تنها روی ویترین اعمال می‌شود (فاصله تا ۲۰ کیلوبایت)"
          >
            <textarea
              id="sc-custom-css"
              dir="ltr"
              rows={6}
              value={cfg.customCss || ''}
              onChange={(e) => patchScripts({ customCss: e.target.value })}
              placeholder=".hero-title { letter-spacing: 0; }"
              className="w-full rounded-[8px] border border-[#E5DDE1] bg-[#FCFAF8] p-3 text-left leading-relaxed"
            />
          </FieldLabel>
        </div>

        <div className="mt-4 pt-3 border-t border-[#F2ECEF] flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#595452]">
          <div className="flex items-center gap-2">
            <Code2 className="w-4 h-4 text-[#9E1E5D]" />
            <span>پیش‌نمایش تگ‌های آماده برای تزریق در صفحه اصلی:</span>
            {activePreviewNodes.length === 0 ? (
              <span className="text-[#6D666A]">موردی فعال نیست</span>
            ) : (
              <div className="flex flex-wrap gap-1">
                {activePreviewNodes.map((n) => (
                  <span
                    key={n.id}
                    dir="ltr"
                    className="px-2 py-0.5 rounded bg-[#FFF0F7] text-[#9E1E5D] font-bold"
                  >
                    {n.id} ({n.placement})
                  </span>
                ))}
              </div>
            )}
          </div>
          <button
            type="button"
            onClick={() =>
              showToast('تنظیمات اسکریپت‌ها ذخیره و روی ویترین اعمال شد.', 'success')
            }
            className="min-h-[36px] px-4 rounded-[8px] bg-[#9E1E5D] text-white font-bold inline-flex items-center gap-1.5"
          >
            <Sparkles className="w-3.5 h-3.5" />
            <span>اعمال فوری روی ویترین</span>
          </button>
        </div>
      </AdminPanel>

      {/* Informational legend */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-[11px]">
        <div className="p-3 rounded-[10px] border border-[#EAE2E6] bg-white flex items-center gap-2.5 text-[#595452]">
          <MessageCircle className="w-4 h-4 text-[#9E1E5D] flex-shrink-0" />
          <span>پس از ذخیره، نیازی به رفرش کردن سایت نیست؛ SeoHeadManager گره‌های جدید را زنده جایگزین می‌کند.</span>
        </div>
        <div className="p-3 rounded-[10px] border border-[#EAE2E6] bg-white flex items-center gap-2.5 text-[#595452]">
          <Tag className="w-4 h-4 text-[#08794C] flex-shrink-0" />
          <span>برای ردیابی خطاهای نشانی و لینک‌های شکسته، از بخش «پایش ۴۰۴» ریدایرکت ۳۰۱ بسازید.</span>
        </div>
      </div>
    </div>
  );
};
