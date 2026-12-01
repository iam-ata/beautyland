import React, { useState } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import { useStorefrontStore } from '@/stores/useStorefrontStore';
import { useToastStore } from '@/stores/useToastStore';
import { apiRequest, isApiEnabled } from '@/services/apiClient';
import { getHostedMediaUrl } from '@/utils/links';
import { WhyChooseFeature } from '@/types';
import { AdminPanel, FieldLabel, ToggleSwitch } from '../AdminPrimitives';
import { MediaPickerField } from '../editors/MediaPickerField';

export type ContentView =
  | 'posts-settings'
  | 'about-contact'
  | 'original'
  | 'routines'
  | 'commerce';

interface AdminContentPanelsProps {
  view: ContentView;
}

export const AdminContentPanels: React.FC<AdminContentPanelsProps> = ({
  view,
}) => {
  const { cms, products, categories, blogPosts, updateCms } =
    useStorefrontStore();
  const { showToast } = useToastStore();
  const [isSavingOriginalMedia, setIsSavingOriginalMedia] = useState(false);

  const [activeRoutineSlug, setActiveRoutineSlug] = useState<string>(
    cms.routineDetailPages?.[0]?.slug || 'skin'
  );

  const notifySaved = (msg = 'تغییرات با موفقیت در سایت اعمال شد.') => {
    showToast(msg, 'success');
  };

  if (view === 'posts-settings') {
    const bp = cms.blogPage;
    return (
      <div className="space-y-5">
        <AdminPanel
          title="تنظیمات هدر و تصویر مقاله منتخب صفحه مجله (/blog)"
          subtitle="عنوان، متن زیرتیتر، متن جایگزین جستجو و تصویر بزرگ کارت منتخب در صفحه اصلی وبلاگ"
        >
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
            <FieldLabel htmlFor="bl-ht" label="بخش اول تیتر صفحه">
              <input
                id="bl-ht"
                type="text"
                value={bp.heroTitle}
                onChange={(e) =>
                  updateCms((prev) => ({
                    ...prev,
                    blogPage: { ...prev.blogPage, heroTitle: e.target.value },
                  }))
                }
                className="w-full h-10 rounded-[8px] border border-[#E5DDE1] bg-[#FCFAF8] px-3 font-bold"
              />
            </FieldLabel>

            <FieldLabel htmlFor="bl-ha" label="بخش تاکیدی رنگی تیتر">
              <input
                id="bl-ha"
                type="text"
                value={bp.heroAccent}
                onChange={(e) =>
                  updateCms((prev) => ({
                    ...prev,
                    blogPage: { ...prev.blogPage, heroAccent: e.target.value },
                  }))
                }
                className="w-full h-10 rounded-[8px] border border-[#E5DDE1] bg-[#FCFAF8] px-3 font-bold"
              />
            </FieldLabel>

            <div className="md:col-span-2">
              <FieldLabel htmlFor="bl-hsub" label="متن توضیح زیر تیتر مجله">
                <textarea
                  id="bl-hsub"
                  rows={2}
                  value={bp.heroSubtitle}
                  onChange={(e) =>
                    updateCms((prev) => ({
                      ...prev,
                      blogPage: { ...prev.blogPage, heroSubtitle: e.target.value },
                    }))
                  }
                  className="w-full rounded-[8px] border border-[#E5DDE1] bg-[#FCFAF8] p-3"
                />
              </FieldLabel>
            </div>

            <FieldLabel htmlFor="bl-srch" label="متن داخل فیلد جستجو">
              <input
                id="bl-srch"
                type="text"
                value={bp.searchPlaceholder}
                onChange={(e) =>
                  updateCms((prev) => ({
                    ...prev,
                    blogPage: {
                      ...prev.blogPage,
                      searchPlaceholder: e.target.value,
                    },
                  }))
                }
                className="w-full h-10 rounded-[8px] border border-[#E5DDE1] bg-[#FCFAF8] px-3"
              />
            </FieldLabel>

            <MediaPickerField
              id="bl-fimg"
              label="تصویر کارت مقاله منتخب بزرگ"
              previewAspect="wide"
              value={bp.featuredMainImage}
              onChange={(url) =>
                updateCms((prev) => ({
                  ...prev,
                  blogPage: { ...prev.blogPage, featuredMainImage: url },
                }))
              }
            />
          </div>
        </AdminPanel>

        <AdminPanel
          title="بخش راهنمای انتخاب («انتخاب آگاهانه، خرید مطمئن»)"
          subtitle="عنوان، متن توضیح و لینک مقالات کلیدی پایین صفحه مجله"
          actions={
            <button
              type="button"
              onClick={() => {
                updateCms((prev) => ({
                  ...prev,
                  blogPage: {
                    ...prev.blogPage,
                    choiceLinks: [
                      ...prev.blogPage.choiceLinks,
                      {
                        id: `cl-${Date.now()}`,
                        title: 'راهنمای جدید انتخاب محصول',
                        slug: blogPosts[0]?.slug || 'skincare-routine',
                      },
                    ],
                  },
                }));
                notifySaved('لینک راهنما اضافه شد.');
              }}
              className="min-h-[36px] px-3 rounded-[8px] bg-[#9E1E5D] text-white text-xs font-bold inline-flex items-center gap-1"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>افزودن راهنما</span>
            </button>
          }
        >
          <div className="space-y-4 text-xs">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <FieldLabel htmlFor="bl-ct" label="عنوان راهنمای انتخاب">
                <input
                  id="bl-ct"
                  type="text"
                  value={bp.choiceTitle}
                  onChange={(e) =>
                    updateCms((prev) => ({
                      ...prev,
                      blogPage: { ...prev.blogPage, choiceTitle: e.target.value },
                    }))
                  }
                  className="w-full h-9 rounded-[8px] border border-[#E5DDE1] bg-[#FCFAF8] px-3 font-bold"
                />
              </FieldLabel>

              <FieldLabel htmlFor="bl-ca" label="بخش رنگی تیتر راهنما">
                <input
                  id="bl-ca"
                  type="text"
                  value={bp.choiceAccent}
                  onChange={(e) =>
                    updateCms((prev) => ({
                      ...prev,
                      blogPage: { ...prev.blogPage, choiceAccent: e.target.value },
                    }))
                  }
                  className="w-full h-9 rounded-[8px] border border-[#E5DDE1] bg-[#FCFAF8] px-3 font-bold"
                />
              </FieldLabel>
            </div>

            <FieldLabel htmlFor="bl-csub" label="پاراگراف توضیح بخش راهنما">
              <textarea
                id="bl-csub"
                rows={2}
                value={bp.choiceSubtitle}
                onChange={(e) =>
                  updateCms((prev) => ({
                    ...prev,
                    blogPage: { ...prev.blogPage, choiceSubtitle: e.target.value },
                  }))
                }
                className="w-full rounded-[8px] border border-[#E5DDE1] bg-[#FCFAF8] p-3"
              />
            </FieldLabel>

            <MediaPickerField
              id="bl-cimg"
              label="تصویر اول کلاژ بخش راهنما"
              previewAspect="wide"
              value={bp.choiceImage}
              onChange={(url) =>
                updateCms((prev) => ({
                  ...prev,
                  blogPage: { ...prev.blogPage, choiceImage: url },
                }))
              }
            />

            <div className="space-y-2.5 pt-2 border-t border-[#F2ECEF]">
              {bp.choiceLinks.map((cl) => (
                <div
                  key={cl.id}
                  className="p-3 rounded-[10px] border border-[#EAE2E6] bg-[#FCFAF8] space-y-2"
                >
                  <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5 items-center">
                    <input
                      type="text"
                      aria-label="عنوان لینک راهنما"
                      value={cl.title}
                      onChange={(e) =>
                        updateCms((prev) => ({
                          ...prev,
                          blogPage: {
                            ...prev.blogPage,
                            choiceLinks: prev.blogPage.choiceLinks.map((item) =>
                              item.id === cl.id
                                ? { ...item, title: e.target.value }
                                : item
                            ),
                          },
                        }))
                      }
                      className="sm:col-span-6 h-9 rounded-[8px] border border-[#E5DDE1] bg-white px-2.5 font-bold"
                    />
                    <select
                      aria-label="انتخاب مقاله مقصد"
                      value={cl.slug}
                      onChange={(e) =>
                        updateCms((prev) => ({
                          ...prev,
                          blogPage: {
                            ...prev.blogPage,
                            choiceLinks: prev.blogPage.choiceLinks.map((item) =>
                              item.id === cl.id
                                ? { ...item, slug: e.target.value }
                                : item
                            ),
                          },
                        }))
                      }
                      className="sm:col-span-5 h-9 rounded-[8px] border border-[#E5DDE1] bg-white px-2"
                    >
                      {blogPosts.map((p) => (
                        <option key={p.id} value={p.slug}>
                          {p.title}
                        </option>
                      ))}
                    </select>
                    <button
                      type="button"
                      aria-label={`حذف ${cl.title}`}
                      onClick={() =>
                        updateCms((prev) => ({
                          ...prev,
                          blogPage: {
                            ...prev.blogPage,
                            choiceLinks: prev.blogPage.choiceLinks.filter(
                              (item) => item.id !== cl.id
                            ),
                          },
                        }))
                      }
                      className="sm:col-span-1 w-9 h-9 rounded bg-[#FEE2E2] text-[#B91C1C] flex items-center justify-center justify-self-end"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                  <input
                    type="text"
                    aria-label="توضیح کوتاه راهنما"
                    placeholder="توضیح کوتاه زیر عنوان راهنما..."
                    value={cl.desc || ''}
                    onChange={(e) =>
                      updateCms((prev) => ({
                        ...prev,
                        blogPage: {
                          ...prev.blogPage,
                          choiceLinks: prev.blogPage.choiceLinks.map((item) =>
                            item.id === cl.id ? { ...item, desc: e.target.value } : item
                          ),
                        },
                      }))
                    }
                    className="w-full h-9 rounded-[8px] border border-[#E5DDE1] bg-white px-2.5 text-[11px]"
                  />
                </div>
              ))}
            </div>
          </div>
        </AdminPanel>

        <AdminPanel
          title="عناوین بخش‌ها، مقاله شاخص و دسته‌بندی‌های مجله (/blog & /blog/:slug)"
          subtitle="کنترل تیتر مطالب منتخب، تیتر کل مقالات، فهرست مطالب سایدبار و ۶ کارت دسته‌بندی بالای وبلاگ"
        >
          <div className="space-y-4 text-xs">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              <FieldLabel htmlFor="bl-fh1" label="تیتر اصلی مطالب منتخب">
                <input
                  id="bl-fh1"
                  type="text"
                  value={bp.featuredHeadingMain || 'مطالب'}
                  onChange={(e) =>
                    updateCms((prev) => ({
                      ...prev,
                      blogPage: { ...prev.blogPage, featuredHeadingMain: e.target.value },
                    }))
                  }
                  className="w-full h-9 rounded-[8px] border border-[#E5DDE1] bg-[#FCFAF8] px-3"
                />
              </FieldLabel>
              <FieldLabel htmlFor="bl-fh2" label="کلمه رنگی مطالب منتخب">
                <input
                  id="bl-fh2"
                  type="text"
                  value={bp.featuredHeadingAccent || 'منتخب و پربازدید'}
                  onChange={(e) =>
                    updateCms((prev) => ({
                      ...prev,
                      blogPage: { ...prev.blogPage, featuredHeadingAccent: e.target.value },
                    }))
                  }
                  className="w-full h-9 rounded-[8px] border border-[#E5DDE1] bg-[#FCFAF8] px-3"
                />
              </FieldLabel>
              <FieldLabel htmlFor="bl-fmp" label="تیتر اختصاصی کارت بزرگ منتخب">
                <input
                  id="bl-fmp"
                  type="text"
                  value={bp.featuredMainPostTitle || ''}
                  onChange={(e) =>
                    updateCms((prev) => ({
                      ...prev,
                      blogPage: { ...prev.blogPage, featuredMainPostTitle: e.target.value },
                    }))
                  }
                  className="w-full h-9 rounded-[8px] border border-[#E5DDE1] bg-[#FCFAF8] px-3 font-bold"
                />
              </FieldLabel>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <FieldLabel htmlFor="bl-fmpe" label="خلاصه کارت بزرگ منتخب">
                <input
                  id="bl-fmpe"
                  type="text"
                  value={bp.featuredMainPostExcerpt || ''}
                  onChange={(e) =>
                    updateCms((prev) => ({
                      ...prev,
                      blogPage: { ...prev.blogPage, featuredMainPostExcerpt: e.target.value },
                    }))
                  }
                  className="w-full h-9 rounded-[8px] border border-[#E5DDE1] bg-[#FCFAF8] px-3"
                />
              </FieldLabel>
              <FieldLabel htmlFor="bl-fslug" label="مقاله متصل به کارت بزرگ منتخب">
                <select
                  id="bl-fslug"
                  value={bp.featuredMainPostSlug || blogPosts[0]?.slug || ''}
                  onChange={(e) =>
                    updateCms((prev) => ({
                      ...prev,
                      blogPage: { ...prev.blogPage, featuredMainPostSlug: e.target.value },
                    }))
                  }
                  className="w-full h-9 rounded-[8px] border border-[#E5DDE1] bg-[#FCFAF8] px-3"
                >
                  {blogPosts.map((p) => (
                    <option key={p.id} value={p.slug}>
                      {p.title}
                    </option>
                  ))}
                </select>
              </FieldLabel>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2 border-t border-[#F2ECEF]">
              <FieldLabel htmlFor="bl-allh" label="تیتر بخش همه مقالات">
                <input
                  id="bl-allh"
                  type="text"
                  value={`${bp.allPostsHeadingMain || 'همه'} ${bp.allPostsHeadingAccent || 'مقالات وبلاگ'}`}
                  onChange={(e) => {
                    const parts = e.target.value.split(' ');
                    updateCms((prev) => ({
                      ...prev,
                      blogPage: {
                        ...prev.blogPage,
                        allPostsHeadingMain: parts[0] || '',
                        allPostsHeadingAccent: parts.slice(1).join(' '),
                      },
                    }));
                  }}
                  className="w-full h-9 rounded-[8px] border border-[#E5DDE1] bg-[#FCFAF8] px-3"
                />
              </FieldLabel>
              <FieldLabel htmlFor="bl-toc" label="تیتر فهرست مطالب سایدبار مقاله">
                <input
                  id="bl-toc"
                  type="text"
                  value={bp.singlePostTocTitle || 'آنچه در این مقاله می‌خوانید'}
                  onChange={(e) =>
                    updateCms((prev) => ({
                      ...prev,
                      blogPage: { ...prev.blogPage, singlePostTocTitle: e.target.value },
                    }))
                  }
                  className="w-full h-9 rounded-[8px] border border-[#E5DDE1] bg-[#FCFAF8] px-3"
                />
              </FieldLabel>
              <FieldLabel htmlFor="bl-cont" label="تیتر بخش ادامه خواندن مقاله">
                <input
                  id="bl-cont"
                  type="text"
                  value={bp.singlePostContinueAccent || 'مرتبط و پیشنهادی'}
                  onChange={(e) =>
                    updateCms((prev) => ({
                      ...prev,
                      blogPage: {
                        ...prev.blogPage,
                        singlePostContinueAccent: e.target.value,
                      },
                    }))
                  }
                  className="w-full h-9 rounded-[8px] border border-[#E5DDE1] bg-[#FCFAF8] px-3"
                />
              </FieldLabel>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3 pt-2 border-t border-[#F2ECEF]">
              {(bp.blogCategories || []).map((bcat) => (
                <div
                  key={bcat.id}
                  className="p-3 rounded-[10px] border border-[#EAE2E6] bg-[#FCFAF8] space-y-2"
                >
                  <input
                    type="text"
                    aria-label={`عنوان دسته ${bcat.label}`}
                    value={bcat.label}
                    onChange={(e) =>
                      updateCms((prev) => ({
                        ...prev,
                        blogPage: {
                          ...prev.blogPage,
                          blogCategories: (prev.blogPage.blogCategories || []).map((x) =>
                            x.id === bcat.id ? { ...x, label: e.target.value } : x
                          ),
                        },
                      }))
                    }
                    className="w-full h-8 rounded border border-[#E5DDE1] bg-white px-2.5 font-bold"
                  />
                  <MediaPickerField
                    id={`bc-img-${bcat.id}`}
                    label="تصویر کارت دسته‌بندی مجله"
                    value={bcat.image}
                    onChange={(url) =>
                      updateCms((prev) => ({
                        ...prev,
                        blogPage: {
                          ...prev.blogPage,
                          blogCategories: (prev.blogPage.blogCategories || []).map((x) =>
                            x.id === bcat.id ? { ...x, image: url } : x
                          ),
                        },
                      }))
                    }
                  />
                </div>
              ))}
            </div>
          </div>
        </AdminPanel>
      </div>
    );
  }

  if (view === 'about-contact') {
    const cp = cms.contactPage;
    return (
      <div className="space-y-5">
        <AdminPanel
          title="تنظیمات صفحه اختصاصی «تماس با ما» (/contact)"
          subtitle="سربرگ صفحه تماس مستقل و متون بالای فرم مشاوره و پشتیبانی"
        >
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
            <FieldLabel htmlFor="ct-kicker" label="برچسب بالای صفحه تماس">
              <input
                id="ct-kicker"
                type="text"
                value={cp.kicker}
                onChange={(e) =>
                  updateCms((prev) => ({
                    ...prev,
                    contactPage: { ...prev.contactPage, kicker: e.target.value },
                  }))
                }
                className="w-full h-9 rounded-[8px] border border-[#E5DDE1] bg-[#FCFAF8] px-3"
              />
            </FieldLabel>
            <FieldLabel htmlFor="ct-title" label="تیتر اصلی H1 صفحه تماس">
              <input
                id="ct-title"
                type="text"
                value={cp.title}
                onChange={(e) =>
                  updateCms((prev) => ({
                    ...prev,
                    contactPage: { ...prev.contactPage, title: e.target.value },
                  }))
                }
                className="w-full h-9 rounded-[8px] border border-[#E5DDE1] bg-[#FCFAF8] px-3 font-bold"
              />
            </FieldLabel>
            <div className="md:col-span-2">
              <FieldLabel htmlFor="ct-sub" label="زیرعنوان صفحه تماس">
                <textarea
                  id="ct-sub"
                  rows={2}
                  value={cp.subtitle}
                  onChange={(e) =>
                    updateCms((prev) => ({
                      ...prev,
                      contactPage: { ...prev.contactPage, subtitle: e.target.value },
                    }))
                  }
                  className="w-full rounded-[8px] border border-[#E5DDE1] bg-[#FCFAF8] p-3"
                />
              </FieldLabel>
            </div>
            <FieldLabel htmlFor="ct-ftitle" label="عنوان کارت فرم تماس">
              <input
                id="ct-ftitle"
                type="text"
                value={cp.formTitle}
                onChange={(e) =>
                  updateCms((prev) => ({
                    ...prev,
                    contactPage: { ...prev.contactPage, formTitle: e.target.value },
                  }))
                }
                className="w-full h-9 rounded-[8px] border border-[#E5DDE1] bg-[#FCFAF8] px-3 font-bold"
              />
            </FieldLabel>
            <FieldLabel htmlFor="ct-fsub" label="زیرنویس داخل فرم تماس">
              <input
                id="ct-fsub"
                type="text"
                value={cp.formSubtitle}
                onChange={(e) =>
                  updateCms((prev) => ({
                    ...prev,
                    contactPage: {
                      ...prev.contactPage,
                      formSubtitle: e.target.value,
                    },
                  }))
                }
                className="w-full h-9 rounded-[8px] border border-[#E5DDE1] bg-[#FCFAF8] px-3"
              />
            </FieldLabel>
          </div>
        </AdminPanel>

        <AdminPanel
          title="ویرایشگر صفحه «درباره ما» (/about)"
          subtitle="تمامی پاراگراف‌ها، داستان برند، ماموریت، نوار آمار و آیدی تلگرام/اینستاگرام"
        >
          <div className="space-y-4 text-xs">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <FieldLabel htmlFor="ab-title" label="تیتر اصلی H1 صفحه درباره ما">
                <input
                  id="ab-title"
                  type="text"
                  value={cms.aboutPage.title}
                  onChange={(e) =>
                    updateCms((prev) => ({
                      ...prev,
                      aboutPage: { ...prev.aboutPage, title: e.target.value },
                    }))
                  }
                  className="w-full h-9 rounded-[8px] border border-[#E5DDE1] bg-[#FCFAF8] px-3 font-bold"
                />
              </FieldLabel>
              <FieldLabel htmlFor="ab-sub" label="جمله تاکیدی زیر برچسب">
                <input
                  id="ab-sub"
                  type="text"
                  value={cms.aboutPage.subheadline}
                  onChange={(e) =>
                    updateCms((prev) => ({
                      ...prev,
                      aboutPage: { ...prev.aboutPage, subheadline: e.target.value },
                    }))
                  }
                  className="w-full h-9 rounded-[8px] border border-[#E5DDE1] bg-[#FCFAF8] px-3"
                />
              </FieldLabel>
            </div>

            <FieldLabel htmlFor="ab-lead" label="پاراگراف معرفی بالای صفحه">
              <textarea
                id="ab-lead"
                rows={2}
                value={cms.aboutPage.lead}
                onChange={(e) =>
                  updateCms((prev) => ({
                    ...prev,
                    aboutPage: { ...prev.aboutPage, lead: e.target.value },
                  }))
                }
                className="w-full rounded-[8px] border border-[#E5DDE1] bg-[#FCFAF8] p-3"
              />
            </FieldLabel>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <FieldLabel htmlFor="ab-stitle" label="تیتر داستان ما">
                  <input
                    id="ab-stitle"
                    type="text"
                    value={cms.aboutPage.storyTitle}
                    onChange={(e) =>
                      updateCms((prev) => ({
                        ...prev,
                        aboutPage: {
                          ...prev.aboutPage,
                          storyTitle: e.target.value,
                        },
                      }))
                    }
                    className="w-full h-9 rounded-[8px] border border-[#E5DDE1] bg-[#FCFAF8] px-3 font-bold"
                  />
                </FieldLabel>
                <FieldLabel htmlFor="ab-sbody" label="متن داستان ما">
                  <textarea
                    id="ab-sbody"
                    rows={3}
                    value={cms.aboutPage.storyBody}
                    onChange={(e) =>
                      updateCms((prev) => ({
                        ...prev,
                        aboutPage: {
                          ...prev.aboutPage,
                          storyBody: e.target.value,
                        },
                      }))
                    }
                    className="w-full rounded-[8px] border border-[#E5DDE1] bg-[#FCFAF8] p-3"
                  />
                </FieldLabel>
              </div>

              <div className="space-y-2">
                <FieldLabel htmlFor="ab-mtitle" label="تیتر ماموریت ما">
                  <input
                    id="ab-mtitle"
                    type="text"
                    value={cms.aboutPage.missionTitle}
                    onChange={(e) =>
                      updateCms((prev) => ({
                        ...prev,
                        aboutPage: {
                          ...prev.aboutPage,
                          missionTitle: e.target.value,
                        },
                      }))
                    }
                    className="w-full h-9 rounded-[8px] border border-[#E5DDE1] bg-[#FCFAF8] px-3 font-bold"
                  />
                </FieldLabel>
                <FieldLabel htmlFor="ab-mbody" label="متن ماموریت ما">
                  <textarea
                    id="ab-mbody"
                    rows={3}
                    value={cms.aboutPage.missionBody}
                    onChange={(e) =>
                      updateCms((prev) => ({
                        ...prev,
                        aboutPage: {
                          ...prev.aboutPage,
                          missionBody: e.target.value,
                        },
                      }))
                    }
                    className="w-full rounded-[8px] border border-[#E5DDE1] bg-[#FCFAF8] p-3"
                  />
                </FieldLabel>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-3 pt-2 border-t border-[#F2ECEF]">
              <FieldLabel htmlFor="ab-ig" label="آیدی نمایشی اینستاگرام">
                <input
                  id="ab-ig"
                  type="text"
                  dir="ltr"
                  value={cms.aboutPage.instagramHandle}
                  onChange={(e) =>
                    updateCms((prev) => ({
                      ...prev,
                      aboutPage: {
                        ...prev.aboutPage,
                        instagramHandle: e.target.value,
                      },
                    }))
                  }
                  className="w-full h-9 rounded-[8px] border border-[#E5DDE1] bg-[#FCFAF8] px-3 text-left"
                />
              </FieldLabel>
              <FieldLabel htmlFor="ab-tg" label="آیدی نمایشی تلگرام">
                <input
                  id="ab-tg"
                  type="text"
                  dir="ltr"
                  value={cms.aboutPage.telegramHandle}
                  onChange={(e) =>
                    updateCms((prev) => ({
                      ...prev,
                      aboutPage: {
                        ...prev.aboutPage,
                        telegramHandle: e.target.value,
                      },
                    }))
                  }
                  className="w-full h-9 rounded-[8px] border border-[#E5DDE1] bg-[#FCFAF8] px-3 text-left"
                />
              </FieldLabel>
              <FieldLabel htmlFor="ab-tgurl" label="لینک تلگرام">
                <input
                  id="ab-tgurl"
                  type="url"
                  dir="ltr"
                  value={cms.aboutPage.telegramUrl}
                  onChange={(e) =>
                    updateCms((prev) => ({
                      ...prev,
                      aboutPage: {
                        ...prev.aboutPage,
                        telegramUrl: e.target.value,
                      },
                    }))
                  }
                  className="w-full h-9 rounded-[8px] border border-[#E5DDE1] bg-[#FCFAF8] px-3 text-left"
                />
              </FieldLabel>
            </div>

            <div className="pt-3 border-t border-[#F2ECEF] space-y-3">
              <ToggleSwitch
                id="ab-stats-tog"
                label="نمایش نوار شمارنده‌های متحرک آمار در صفحه درباره ما"
                checked={cms.aboutPage.showStatsBanner}
                onChange={(val) =>
                  updateCms((prev) => ({
                    ...prev,
                    aboutPage: { ...prev.aboutPage, showStatsBanner: val },
                  }))
                }
              />
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
                {cms.aboutPage.stats.map((st, idx) => (
                  <div
                    key={idx}
                    className="p-3 rounded-[10px] border border-[#EAE2E6] bg-[#FCFAF8] space-y-2"
                  >
                    <input
                      type="number"
                      dir="ltr"
                      aria-label={`عدد آمار ${idx + 1}`}
                      value={st.value}
                      onChange={(e) =>
                        updateCms((prev) => ({
                          ...prev,
                          aboutPage: {
                            ...prev.aboutPage,
                            stats: prev.aboutPage.stats.map((x, i) =>
                              i === idx ? { ...x, value: Number(e.target.value) } : x
                            ),
                          },
                        }))
                      }
                      className="w-full h-8 rounded border border-[#E5DDE1] bg-white px-2 text-left"
                    />
                    <input
                      type="text"
                      aria-label={`عنوان آمار ${idx + 1}`}
                      value={st.label}
                      onChange={(e) =>
                        updateCms((prev) => ({
                          ...prev,
                          aboutPage: {
                            ...prev.aboutPage,
                            stats: prev.aboutPage.stats.map((x, i) =>
                              i === idx ? { ...x, label: e.target.value } : x
                            ),
                          },
                        }))
                      }
                      className="w-full h-8 rounded border border-[#E5DDE1] bg-white px-2"
                    />
                  </div>
                ))}
              </div>
            </div>

            <div className="pt-3 border-t border-[#F2ECEF] space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <FieldLabel htmlFor="ab-tk" label="برچسب بالای بخش اعتماد">
                  <input
                    id="ab-tk"
                    type="text"
                    value={cms.aboutPage.trustKicker || 'اعتماد و کیفیت'}
                    onChange={(e) =>
                      updateCms((prev) => ({
                        ...prev,
                        aboutPage: { ...prev.aboutPage, trustKicker: e.target.value },
                      }))
                    }
                    className="w-full h-9 rounded-[8px] border border-[#E5DDE1] bg-[#FCFAF8] px-3"
                  />
                </FieldLabel>
                <FieldLabel htmlFor="ab-scta" label="دکمه مشاهده فروشگاه">
                  <input
                    id="ab-scta"
                    type="text"
                    value={cms.aboutPage.servicesCtaText || 'مشاهده محصولات فروشگاه'}
                    onChange={(e) =>
                      updateCms((prev) => ({
                        ...prev,
                        aboutPage: { ...prev.aboutPage, servicesCtaText: e.target.value },
                      }))
                    }
                    className="w-full h-9 rounded-[8px] border border-[#E5DDE1] bg-[#FCFAF8] px-3"
                  />
                </FieldLabel>
                <FieldLabel htmlFor="ab-ccta" label="دکمه ارتباط با ما">
                  <input
                    id="ab-ccta"
                    type="text"
                    value={cms.aboutPage.contactCtaText || 'ارتباط با ما'}
                    onChange={(e) =>
                      updateCms((prev) => ({
                        ...prev,
                        aboutPage: { ...prev.aboutPage, contactCtaText: e.target.value },
                      }))
                    }
                    className="w-full h-9 rounded-[8px] border border-[#E5DDE1] bg-[#FCFAF8] px-3"
                  />
                </FieldLabel>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <MediaPickerField
                  id="ab-pimg"
                  label="تصویر پرتره داستان ما"
                  previewAspect="wide"
                  value={cms.aboutPage.portraitImage || '/dow-assets/about-portrait.webp'}
                  onChange={(url) =>
                    updateCms((prev) => ({
                      ...prev,
                      aboutPage: { ...prev.aboutPage, portraitImage: url },
                    }))
                  }
                />
                <MediaPickerField
                  id="ab-mimg"
                  label="تصویر بخش ماموریت و هدف"
                  previewAspect="wide"
                  value={cms.aboutPage.missionImage || '/dow-assets/about-perfume.webp'}
                  onChange={(url) =>
                    updateCms((prev) => ({
                      ...prev,
                      aboutPage: { ...prev.aboutPage, missionImage: url },
                    }))
                  }
                />
                <MediaPickerField
                  id="ab-bgimg"
                  label="تصویر پس‌زمینه نوار آمار"
                  previewAspect="wide"
                  value={cms.aboutPage.statsBgImage || '/dow-assets/hero-care.webp'}
                  onChange={(url) =>
                    updateCms((prev) => ({
                      ...prev,
                      aboutPage: { ...prev.aboutPage, statsBgImage: url },
                    }))
                  }
                />
              </div>
            </div>
          </div>
        </AdminPanel>
      </div>
    );
  }

  if (view === 'original') {
    const orig = cms.originalPage;
    const saveOriginalMedia = async () => {
      const url = getHostedMediaUrl(orig.ambientMediaUrl);
      const poster = getHostedMediaUrl(orig.ambientImage);
      if (orig.ambientMediaType && !url) {
        showToast('نشانی معتبر فایل ویدئو یا GIF را وارد کنید.', 'warning');
        return;
      }
      if (isApiEnabled() && orig.ambientImage && !poster) {
        showToast('برای انتشار تصویر جایگزین، نشانی فایل میزبانی‌شده را وارد کنید.', 'warning');
        return;
      }
      setIsSavingOriginalMedia(true);
      try {
        if (isApiEnabled()) {
          await apiRequest('/admin/cms/originalPanelMedia', {
            method: 'PUT',
            body: { payload: { type: orig.ambientMediaType || null, url, poster } },
          });
        }
        showToast('رسانه باکس ضمانت اصالت ذخیره شد.', 'success');
      } catch {
        showToast('ذخیره رسانه انجام نشد. دوباره تلاش کنید.', 'error');
      } finally {
        setIsSavingOriginalMedia(false);
      }
    };
    const shelves = orig.shelves || [];
    return (
      <div className="space-y-5">
        <AdminPanel
          title="تنظیمات هدر و بنر ضمانت صفحه محصولات اورجینال (/original-products)"
          subtitle="تیتر هیرو، تصویر بنر، متن چرخشی مهر اصالت و دکمه‌ها"
        >
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
            <FieldLabel htmlFor="orig-ht" label="تیتر اصلی هیرو">
              <input
                id="orig-ht"
                type="text"
                value={orig.heroTitle}
                onChange={(e) =>
                  updateCms((prev) => ({
                    ...prev,
                    originalPage: { ...prev.originalPage, heroTitle: e.target.value },
                  }))
                }
                className="w-full h-10 rounded-[8px] border border-[#E5DDE1] bg-[#FCFAF8] px-3 font-bold"
              />
            </FieldLabel>
            <FieldLabel htmlFor="orig-cta" label="متن دکمه هیرو">
              <input
                id="orig-cta"
                type="text"
                value={orig.heroCta}
                onChange={(e) =>
                  updateCms((prev) => ({
                    ...prev,
                    originalPage: { ...prev.originalPage, heroCta: e.target.value },
                  }))
                }
                className="w-full h-10 rounded-[8px] border border-[#E5DDE1] bg-[#FCFAF8] px-3"
              />
            </FieldLabel>
            <div className="md:col-span-2">
              <FieldLabel htmlFor="orig-hsub" label="زیرعنوان توضیحی هیرو">
                <textarea
                  id="orig-hsub"
                  rows={2}
                  value={orig.heroSubtitle}
                  onChange={(e) =>
                    updateCms((prev) => ({
                      ...prev,
                      originalPage: {
                        ...prev.originalPage,
                        heroSubtitle: e.target.value,
                      },
                    }))
                  }
                  className="w-full rounded-[8px] border border-[#E5DDE1] bg-[#FCFAF8] p-3"
                />
              </FieldLabel>
            </div>
            <MediaPickerField
              id="orig-himg"
              label="تصویر هیرو بالای صفحه"
              previewAspect="wide"
              value={orig.heroImage}
              onChange={(url) =>
                updateCms((prev) => ({
                  ...prev,
                  originalPage: { ...prev.originalPage, heroImage: url },
                }))
              }
            />
            <MediaPickerField
              id="orig-aimg"
              label="تصویر باکس میانی ضمانت اصالت"
              previewAspect="wide"
              value={orig.ambientImage || orig.heroImage}
              onChange={(url) =>
                updateCms((prev) => ({
                  ...prev,
                  originalPage: { ...prev.originalPage, ambientImage: url },
                }))
              }
            />
            <FieldLabel htmlFor="orig-media-type" label="نوع رسانه باکس میانی">
              <select
                id="orig-media-type"
                value={orig.ambientMediaType || ''}
                onChange={(e) => {
                  const type = e.target.value === 'video' ? 'video' : e.target.value === 'gif' ? 'gif' : undefined;
                  updateCms((prev) => ({
                    ...prev,
                    originalPage: { ...prev.originalPage, ambientMediaType: type },
                  }));
                }}
                className="w-full h-10 rounded-[8px] border border-[#E5DDE1] bg-[#FCFAF8] px-3"
              >
                <option value="">تصویر ثابت</option>
                <option value="video">ویدئو (MP4 یا WebM)</option>
                <option value="gif">GIF متحرک</option>
              </select>
            </FieldLabel>
            {orig.ambientMediaType && (
              <FieldLabel htmlFor="orig-media-url" label="نشانی فایل رسانه">
                <input
                  id="orig-media-url"
                  type="text"
                  dir="ltr"
                  value={orig.ambientMediaUrl || ''}
                  onChange={(e) => {
                    const url = e.target.value;
                    updateCms((prev) => ({
                      ...prev,
                      originalPage: { ...prev.originalPage, ambientMediaUrl: url },
                    }));
                  }}
                  placeholder="/media/originals.mp4"
                  className="w-full h-10 rounded-[8px] border border-[#E5DDE1] bg-[#FCFAF8] px-3"
                />
              </FieldLabel>
            )}
            <div className="md:col-span-2">
              <button
                type="button"
                disabled={isSavingOriginalMedia}
                onClick={() => void saveOriginalMedia()}
                className="rounded-lg bg-[#9E1E5D] px-4 py-2 text-xs font-bold text-white disabled:opacity-50"
              >
                ذخیره رسانه باکس میانی
              </button>
            </div>
            <FieldLabel htmlFor="orig-bt" label="عنوان بنر میانی ضمانت اصالت">
              <input
                id="orig-bt"
                type="text"
                value={orig.bannerTitle}
                onChange={(e) =>
                  updateCms((prev) => ({
                    ...prev,
                    originalPage: {
                      ...prev.originalPage,
                      bannerTitle: e.target.value,
                    },
                  }))
                }
                className="w-full h-10 rounded-[8px] border border-[#E5DDE1] bg-[#FCFAF8] px-3 font-bold"
              />
            </FieldLabel>
            <FieldLabel htmlFor="orig-seal" label="متن چرخان دور مهر دایره‌ای اصالت">
              <input
                id="orig-seal"
                type="text"
                value={orig.rotatingBadgeText}
                onChange={(e) =>
                  updateCms((prev) => ({
                    ...prev,
                    originalPage: {
                      ...prev.originalPage,
                      rotatingBadgeText: e.target.value,
                    },
                  }))
                }
                className="w-full h-10 rounded-[8px] border border-[#E5DDE1] bg-[#FCFAF8] px-3"
              />
            </FieldLabel>
            <div className="md:col-span-2">
              <FieldLabel htmlFor="orig-bbody" label="متن تشریح ضمانت اصالت کالا">
                <textarea
                  id="orig-bbody"
                  rows={3}
                  value={orig.bannerBody}
                  onChange={(e) =>
                    updateCms((prev) => ({
                      ...prev,
                      originalPage: {
                        ...prev.originalPage,
                        bannerBody: e.target.value,
                      },
                    }))
                  }
                  className="w-full rounded-[8px] border border-[#E5DDE1] bg-[#FCFAF8] p-3"
                />
              </FieldLabel>
            </div>
            <FieldLabel htmlFor="orig-ctamid" label="متن دکمه مشاهده همه اورجینال‌ها">
              <input
                id="orig-ctamid"
                type="text"
                value={orig.ctaAllOriginalText || 'مشاهده محصولات اورجینال'}
                onChange={(e) =>
                  updateCms((prev) => ({
                    ...prev,
                    originalPage: {
                      ...prev.originalPage,
                      ctaAllOriginalText: e.target.value,
                    },
                  }))
                }
                className="w-full h-10 rounded-[8px] border border-[#E5DDE1] bg-[#FCFAF8] px-3"
              />
            </FieldLabel>
          </div>
        </AdminPanel>

        <AdminPanel
          title="قفسه‌های دسته‌بندی محصولات اورجینال"
          subtitle="عنوان، پوستر کناری، دسته‌بندی و چیدمان راست/چپ هر ردیف"
          actions={
            <button
              type="button"
              onClick={() => {
                updateCms((prev) => ({
                  ...prev,
                  originalPage: {
                    ...prev.originalPage,
                    shelves: [
                      ...(prev.originalPage.shelves || []),
                      {
                        id: `orig-shelf-${Date.now()}`,
                        title: 'دسته اورجینال جدید',
                        subtitleEn: 'Original Collection',
                        categorySlug: categories[0]?.slug || 'skincare',
                        promoImage: '/dow-assets/original-pink.webp',
                        imageOnLeft: true,
                      },
                    ],
                  },
                }));
                notifySaved('قفسه جدید به صفحه اورجینال افزوده شد.');
              }}
              className="min-h-[36px] px-3 rounded-[8px] bg-[#9E1E5D] text-white text-xs font-bold inline-flex items-center gap-1"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>افزودن قفسه</span>
            </button>
          }
        >
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
            {shelves.map((sh) => (
              <div
                key={sh.id}
                className="p-4 rounded-[12px] border border-[#EAE2E6] bg-[#FCFAF8] space-y-3"
              >
                <div className="flex items-center justify-between gap-2">
                  <strong className="text-[#171517] font-black">{sh.title}</strong>
                  {shelves.length > 1 && (
                    <button
                      type="button"
                      aria-label={`حذف ${sh.title}`}
                      onClick={() =>
                        updateCms((prev) => ({
                          ...prev,
                          originalPage: {
                            ...prev.originalPage,
                            shelves: (prev.originalPage.shelves || []).filter(
                              (x) => x.id !== sh.id
                            ),
                          },
                        }))
                      }
                      className="w-8 h-8 rounded bg-[#FEE2E2] text-[#B91C1C] flex items-center justify-center"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>

                <div className="grid grid-cols-2 gap-2.5">
                  <FieldLabel htmlFor={`sh-t-${sh.id}`} label="عنوان قفسه">
                    <input
                      id={`sh-t-${sh.id}`}
                      type="text"
                      value={sh.title}
                      onChange={(e) =>
                        updateCms((prev) => ({
                          ...prev,
                          originalPage: {
                            ...prev.originalPage,
                            shelves: (prev.originalPage.shelves || []).map((x) =>
                              x.id === sh.id ? { ...x, title: e.target.value } : x
                            ),
                          },
                        }))
                      }
                      className="w-full h-9 rounded-[8px] border border-[#E5DDE1] bg-white px-2.5 font-bold"
                    />
                  </FieldLabel>
                  <FieldLabel htmlFor={`sh-en-${sh.id}`} label="زیرعنوان لاتین">
                    <input
                      id={`sh-en-${sh.id}`}
                      type="text"
                      dir="ltr"
                      value={sh.subtitleEn}
                      onChange={(e) =>
                        updateCms((prev) => ({
                          ...prev,
                          originalPage: {
                            ...prev.originalPage,
                            shelves: (prev.originalPage.shelves || []).map((x) =>
                              x.id === sh.id ? { ...x, subtitleEn: e.target.value } : x
                            ),
                          },
                        }))
                      }
                      className="w-full h-9 rounded-[8px] border border-[#E5DDE1] bg-white px-2.5 text-left"
                    />
                  </FieldLabel>
                </div>

                <FieldLabel htmlFor={`sh-cat-${sh.id}`} label="فیلتر محصولات دسته">
                  <select
                    id={`sh-cat-${sh.id}`}
                    value={sh.categorySlug}
                    onChange={(e) =>
                      updateCms((prev) => ({
                        ...prev,
                        originalPage: {
                          ...prev.originalPage,
                          shelves: (prev.originalPage.shelves || []).map((x) =>
                            x.id === sh.id
                              ? { ...x, categorySlug: e.target.value }
                              : x
                          ),
                        },
                      }))
                    }
                    className="w-full h-9 rounded-[8px] border border-[#E5DDE1] bg-white px-2"
                  >
                    {categories.map((c) => (
                      <option key={c.id} value={c.slug}>
                        {c.title}
                      </option>
                    ))}
                  </select>
                </FieldLabel>

                <label className="inline-flex items-center gap-2 cursor-pointer font-bold">
                  <input
                    type="checkbox"
                    checked={sh.imageOnLeft}
                    onChange={(e) =>
                      updateCms((prev) => ({
                        ...prev,
                        originalPage: {
                          ...prev.originalPage,
                          shelves: (prev.originalPage.shelves || []).map((x) =>
                            x.id === sh.id
                              ? { ...x, imageOnLeft: e.target.checked }
                              : x
                          ),
                        },
                      }))
                    }
                  />
                  <span>قرارگیری تصویر پوستر در سمت چپ</span>
                </label>

                <MediaPickerField
                  id={`sh-img-${sh.id}`}
                  label="تصویر پوستر قفسه"
                  value={sh.promoImage}
                  onChange={(url) =>
                    updateCms((prev) => ({
                      ...prev,
                      originalPage: {
                        ...prev.originalPage,
                        shelves: (prev.originalPage.shelves || []).map((x) =>
                          x.id === sh.id ? { ...x, promoImage: url } : x
                        ),
                      },
                    }))
                  }
                />
              </div>
            ))}
          </div>
        </AdminPanel>
      </div>
    );
  }

  if (view === 'routines') {
    const routineDetails = cms.routineDetailPages || [];
    const currentDetail =
      routineDetails.find((r) => r.slug === activeRoutineSlug) ||
      routineDetails[0];

    const patchCurrentRoutineDetail = (
      updater: (
        prevItem: NonNullable<typeof currentDetail>
      ) => NonNullable<typeof currentDetail>
    ) => {
      if (!currentDetail) return;
      updateCms((prev) => ({
        ...prev,
        routineDetailPages: (prev.routineDetailPages || []).map((r) =>
          r.slug === currentDetail.slug ? updater(r) : r
        ),
      }));
    };

    return (
      <div className="space-y-5">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          <AdminPanel
            className="lg:col-span-6"
            title="روتین‌های صفحه اول و سوالات متداول خانه"
            subtitle="عنوان و پرسش‌های متداول زیر بخش روتین در صفحه اصلی"
            actions={
              <button
                type="button"
                onClick={() => {
                  updateCms((prev) => ({
                    ...prev,
                    routinesSection: {
                      ...prev.routinesSection,
                      faqs: [
                        ...prev.routinesSection.faqs,
                        {
                          id: `hfaq-${Date.now()}`,
                          question: 'پرسش جدید روتین پوستی؟',
                          answer: 'توضیح تخصصی ترتیب استفاده محصولات...',
                        },
                      ],
                    },
                  }));
                  notifySaved('سوال جدید اضافه شد.');
                }}
                className="min-h-[36px] px-3 rounded-[8px] bg-[#9E1E5D] text-white text-xs font-bold inline-flex items-center gap-1"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>افزودن سوال</span>
              </button>
            }
          >
            <div className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <FieldLabel htmlFor="rt-t1" label="عنوان اصلی بخش">
                  <input
                    id="rt-t1"
                    type="text"
                    value={cms.routinesSection.titleMain}
                    onChange={(e) =>
                      updateCms((prev) => ({
                        ...prev,
                        routinesSection: {
                          ...prev.routinesSection,
                          titleMain: e.target.value,
                        },
                      }))
                    }
                    className="w-full h-9 rounded-[8px] border border-[#E5DDE1] bg-[#FCFAF8] px-3 text-xs font-bold"
                  />
                </FieldLabel>
                <FieldLabel htmlFor="rt-t2" label="بخش رنگی تیتر">
                  <input
                    id="rt-t2"
                    type="text"
                    value={cms.routinesSection.titleAccent}
                    onChange={(e) =>
                      updateCms((prev) => ({
                        ...prev,
                        routinesSection: {
                          ...prev.routinesSection,
                          titleAccent: e.target.value,
                        },
                      }))
                    }
                    className="w-full h-9 rounded-[8px] border border-[#E5DDE1] bg-[#FCFAF8] px-3 text-xs font-bold"
                  />
                </FieldLabel>
              </div>
              <FieldLabel htmlFor="rt-sub" label="زیرعنوان توضیحی">
                <input
                  id="rt-sub"
                  type="text"
                  value={cms.routinesSection.subtitle}
                  onChange={(e) =>
                    updateCms((prev) => ({
                      ...prev,
                      routinesSection: {
                        ...prev.routinesSection,
                        subtitle: e.target.value,
                      },
                    }))
                  }
                  className="w-full h-9 rounded-[8px] border border-[#E5DDE1] bg-[#FCFAF8] px-3 text-xs"
                />
              </FieldLabel>

              <div className="space-y-2.5 pt-2 border-t border-[#F2ECEF]">
                {cms.routinesSection.faqs.map((faq) => (
                  <div
                    key={faq.id}
                    className="p-3 rounded-[10px] border border-[#EAE2E6] bg-[#FCFAF8] space-y-2 text-xs"
                  >
                    <div className="flex items-center gap-2">
                      <input
                        type="text"
                        aria-label="پرسش متداول"
                        value={faq.question}
                        onChange={(e) =>
                          updateCms((prev) => ({
                            ...prev,
                            routinesSection: {
                              ...prev.routinesSection,
                              faqs: prev.routinesSection.faqs.map((f) =>
                                f.id === faq.id
                                  ? { ...f, question: e.target.value }
                                  : f
                              ),
                            },
                          }))
                        }
                        className="flex-1 h-8 rounded border border-[#E5DDE1] bg-white px-2.5 font-bold"
                      />
                      <button
                        type="button"
                        aria-label="حذف سوال"
                        onClick={() =>
                          updateCms((prev) => ({
                            ...prev,
                            routinesSection: {
                              ...prev.routinesSection,
                              faqs: prev.routinesSection.faqs.filter(
                                (f) => f.id !== faq.id
                              ),
                            },
                          }))
                        }
                        className="w-8 h-8 rounded bg-[#FEE2E2] text-[#B91C1C] flex items-center justify-center"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                    <textarea
                      rows={2}
                      aria-label="پاسخ سوال"
                      value={faq.answer}
                      onChange={(e) =>
                        updateCms((prev) => ({
                          ...prev,
                          routinesSection: {
                            ...prev.routinesSection,
                            faqs: prev.routinesSection.faqs.map((f) =>
                              f.id === faq.id
                                ? { ...f, answer: e.target.value }
                                : f
                            ),
                          },
                        }))
                      }
                      className="w-full rounded border border-[#E5DDE1] bg-white p-2"
                    />
                  </div>
                ))}
              </div>
            </div>
          </AdminPanel>

          <AdminPanel
            className="lg:col-span-6"
            title="کارت‌های روتین ۴ مرحله‌ای صفحه اول"
            subtitle="عنوان کارت، تصویر و محصول پیشنهادی هر مرحله"
          >
            <div className="space-y-4">
              {cms.routinesSection.cards.map((card) => (
                <div
                  key={card.id}
                  className="p-3.5 rounded-[12px] border border-[#EAE2E6] bg-[#FCFAF8] space-y-3 text-xs"
                >
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    <input
                      type="text"
                      aria-label="عنوان کارت روتین"
                      value={card.title}
                      onChange={(e) =>
                        updateCms((prev) => ({
                          ...prev,
                          routinesSection: {
                            ...prev.routinesSection,
                            cards: prev.routinesSection.cards.map((c) =>
                              c.id === card.id ? { ...c, title: e.target.value } : c
                            ),
                          },
                        }))
                      }
                      className="h-9 rounded-[8px] border border-[#E5DDE1] bg-white px-2.5 font-extrabold"
                    />
                    <MediaPickerField
                      id={`rt-img-${card.id}`}
                      label="تصویر کارت روتین"
                      value={card.image}
                      onChange={(url) =>
                        updateCms((prev) => ({
                          ...prev,
                          routinesSection: {
                            ...prev.routinesSection,
                            cards: prev.routinesSection.cards.map((c) =>
                              c.id === card.id ? { ...c, image: url } : c
                            ),
                          },
                        }))
                      }
                    />
                  </div>
                  <div className="space-y-2">
                    {card.steps.map((st, sIdx) => (
                      <div
                        key={`${card.id}-${st.num}`}
                        className="grid grid-cols-1 sm:grid-cols-2 gap-2"
                      >
                        <input
                          type="text"
                          aria-label={`عنوان مرحله ${st.num}`}
                          value={st.title}
                          onChange={(e) =>
                            updateCms((prev) => ({
                              ...prev,
                              routinesSection: {
                                ...prev.routinesSection,
                                cards: prev.routinesSection.cards.map((c) =>
                                  c.id === card.id
                                    ? {
                                        ...c,
                                        steps: c.steps.map((step, i) =>
                                          i === sIdx
                                            ? { ...step, title: e.target.value }
                                            : step
                                        ),
                                      }
                                    : c
                                ),
                              },
                            }))
                          }
                          className="h-8 rounded border border-[#E5DDE1] bg-white px-2.5"
                        />
                        <select
                          aria-label={`محصول پیشنهادی مرحله ${st.num}`}
                          value={st.productSlug}
                          onChange={(e) =>
                            updateCms((prev) => ({
                              ...prev,
                              routinesSection: {
                                ...prev.routinesSection,
                                cards: prev.routinesSection.cards.map((c) =>
                                  c.id === card.id
                                    ? {
                                        ...c,
                                        steps: c.steps.map((step, i) =>
                                          i === sIdx
                                            ? { ...step, productSlug: e.target.value }
                                            : step
                                        ),
                                      }
                                    : c
                                ),
                              },
                            }))
                          }
                          className="h-8 rounded border border-[#E5DDE1] bg-white px-2 text-[11px]"
                        >
                          {products.map((p) => (
                            <option key={p.id} value={p.slug}>
                              {p.title}
                            </option>
                          ))}
                        </select>
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </AdminPanel>
        </div>

        {/* Dedicated /routine/:slug Pages Editor */}
        {currentDetail && (
          <AdminPanel
            title="ویرایشگر کامل صفحات اختصاصی روتین (/routine/skin ...)"
            subtitle="برای هر صفحه روتین می‌توانید تیتر، مراحل ۴گانه، برنامه مصرف و پرسش‌های متداول را ویرایش کنید"
            actions={
              <select
                aria-label="انتخاب صفحه روتین"
                value={currentDetail.slug}
                onChange={(e) => setActiveRoutineSlug(e.target.value)}
                className="h-9 rounded-[8px] border border-[#E5DDE1] bg-[#FCFAF8] px-3 text-xs font-extrabold"
              >
                {routineDetails.map((rd) => (
                  <option key={rd.slug} value={rd.slug}>
                    /routine/{rd.slug} ({rd.label})
                  </option>
                ))}
              </select>
            }
          >
            <div className="space-y-4 text-xs">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <FieldLabel htmlFor="rd-title" label="تیتر اصلی صفحه روتین">
                  <input
                    id="rd-title"
                    type="text"
                    value={currentDetail.title}
                    onChange={(e) =>
                      patchCurrentRoutineDetail((r) => ({
                        ...r,
                        title: e.target.value,
                      }))
                    }
                    className="w-full h-9 rounded-[8px] border border-[#E5DDE1] bg-[#FCFAF8] px-3 font-bold"
                  />
                </FieldLabel>
                <FieldLabel htmlFor="rd-sub" label="زیرعنوان صفحه روتین">
                  <input
                    id="rd-sub"
                    type="text"
                    value={currentDetail.subtitle}
                    onChange={(e) =>
                      patchCurrentRoutineDetail((r) => ({
                        ...r,
                        subtitle: e.target.value,
                      }))
                    }
                    className="w-full h-9 rounded-[8px] border border-[#E5DDE1] bg-[#FCFAF8] px-3"
                  />
                </FieldLabel>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {currentDetail.steps.map((st, sIdx) => (
                  <div
                    key={st.num}
                    className="p-3 rounded-[10px] border border-[#EAE2E6] bg-[#FCFAF8] space-y-2"
                  >
                    <strong className="text-[#9E1E5D]">مرحله {st.num}</strong>
                    <div className="grid grid-cols-2 gap-2">
                      <input
                        type="text"
                        aria-label={`عنوان مرحله ${st.num}`}
                        value={st.title}
                        onChange={(e) =>
                          patchCurrentRoutineDetail((r) => ({
                            ...r,
                            steps: r.steps.map((x, idx) =>
                              idx === sIdx ? { ...x, title: e.target.value } : x
                            ),
                          }))
                        }
                        className="h-8 rounded border border-[#E5DDE1] bg-white px-2.5 font-bold"
                      />
                      <select
                        aria-label={`دسته فیلتر مرحله ${st.num}`}
                        value={st.filterKey}
                        onChange={(e) =>
                          patchCurrentRoutineDetail((r) => ({
                            ...r,
                            steps: r.steps.map((x, idx) =>
                              idx === sIdx
                                ? { ...x, filterKey: e.target.value }
                                : x
                            ),
                          }))
                        }
                        className="h-8 rounded border border-[#E5DDE1] bg-white px-2"
                      >
                        {categories.map((c) => (
                          <option key={c.id} value={c.slug}>
                            {c.title}
                          </option>
                        ))}
                      </select>
                    </div>
                    <input
                      type="text"
                      aria-label={`توضیح مرحله ${st.num}`}
                      placeholder="توضیح کاربرد این مرحله..."
                      value={st.desc}
                      onChange={(e) =>
                        patchCurrentRoutineDetail((r) => ({
                          ...r,
                          steps: r.steps.map((x, idx) =>
                            idx === sIdx ? { ...x, desc: e.target.value } : x
                          ),
                        }))
                      }
                      className="w-full h-8 rounded border border-[#E5DDE1] bg-white px-2.5"
                    />
                  </div>
                ))}
              </div>

              <div className="space-y-2 pt-2 border-t border-[#F2ECEF]">
                <strong className="block text-[#171517]">بخش‌های برنامه استفاده:</strong>
                {currentDetail.usageSections.map((sec, uIdx) => (
                  <div
                    key={uIdx}
                    className="p-3 rounded-[10px] border border-[#EAE2E6] bg-[#FCFAF8] grid grid-cols-1 md:grid-cols-12 gap-2.5"
                  >
                    <input
                      type="text"
                      aria-label={`تیتر گام ${uIdx + 1}`}
                      value={sec.title}
                      onChange={(e) =>
                        patchCurrentRoutineDetail((r) => ({
                          ...r,
                          usageSections: r.usageSections.map((x, idx) =>
                            idx === uIdx ? { ...x, title: e.target.value } : x
                          ),
                        }))
                      }
                      className="md:col-span-4 h-9 rounded border border-[#E5DDE1] bg-white px-2.5 font-bold"
                    />
                    <input
                      type="text"
                      aria-label={`شرح گام ${uIdx + 1}`}
                      value={sec.text}
                      onChange={(e) =>
                        patchCurrentRoutineDetail((r) => ({
                          ...r,
                          usageSections: r.usageSections.map((x, idx) =>
                            idx === uIdx ? { ...x, text: e.target.value } : x
                          ),
                        }))
                      }
                      className="md:col-span-8 h-9 rounded border border-[#E5DDE1] bg-white px-2.5"
                    />
                  </div>
                ))}
              </div>

              <div className="space-y-2 pt-2 border-t border-[#F2ECEF]">
                <div className="flex items-center justify-between">
                  <strong className="text-[#171517]">
                    سوالات متداول این صفحه روتین:
                  </strong>
                  <button
                    type="button"
                    onClick={() =>
                      patchCurrentRoutineDetail((r) => ({
                        ...r,
                        faqs: [
                          ...r.faqs,
                          {
                            q: 'سوال جدید درباره این روتین؟',
                            a: 'پاسخ تخصصی تیم مشاوره پوست و زیبایی بیوتی لند...',
                          },
                        ],
                      }))
                    }
                    className="px-2.5 py-1 rounded-[7px] bg-[#EEFDF5] border border-[#B6E9CE] text-[#035A30] text-[11px] font-bold"
                  >
                    + افزودن سوال روتین
                  </button>
                </div>
                {currentDetail.faqs.map((fq, fIdx) => (
                  <div
                    key={fIdx}
                    className="p-3 rounded-[10px] border border-[#EAE2E6] bg-[#FCFAF8] space-y-2"
                  >
                    <div className="flex items-center gap-2">
                      <input
                        type="text"
                        aria-label={`سوال روتین ${fIdx + 1}`}
                        value={fq.q}
                        onChange={(e) =>
                          patchCurrentRoutineDetail((r) => ({
                            ...r,
                            faqs: r.faqs.map((x, idx) =>
                              idx === fIdx ? { ...x, q: e.target.value } : x
                            ),
                          }))
                        }
                        className="flex-1 h-8 rounded border border-[#E5DDE1] bg-white px-2.5 font-bold"
                      />
                      <button
                        type="button"
                        aria-label={`حذف سوال ${fIdx + 1}`}
                        onClick={() =>
                          patchCurrentRoutineDetail((r) => ({
                            ...r,
                            faqs: r.faqs.filter((_, idx) => idx !== fIdx),
                          }))
                        }
                        className="w-8 h-8 rounded bg-[#FEE2E2] text-[#B91C1C] flex items-center justify-center"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                    <textarea
                      rows={2}
                      aria-label={`پاسخ روتین ${fIdx + 1}`}
                      value={fq.a}
                      onChange={(e) =>
                        patchCurrentRoutineDetail((r) => ({
                          ...r,
                          faqs: r.faqs.map((x, idx) =>
                            idx === fIdx ? { ...x, a: e.target.value } : x
                          ),
                        }))
                      }
                      className="w-full rounded border border-[#E5DDE1] bg-white p-2"
                    />
                  </div>
                ))}
              </div>
            </div>
          </AdminPanel>
        )}

        {/* Why Choose Us */}
        <AdminPanel
          title="ویرایش بخش «چرا کاربران بیوتی‌لند را انتخاب می‌کنند؟»"
          subtitle="این متون و ویژگی‌ها هم در صفحه اول و هم در بخش تعهدات صفحه درباره ما استفاده می‌شوند"
          actions={
            <button
              type="button"
              onClick={() => {
                updateCms((prev) => ({
                  ...prev,
                  whyChooseUs: {
                    ...prev.whyChooseUs,
                    features: [
                      ...prev.whyChooseUs.features,
                      {
                        id: `wc-${Date.now()}`,
                        title: 'مزیت جدید فروشگاه',
                        desc: 'توضیح کوتاه مزیت رقابتی برای اعتماد بیشتر مشتری.',
                        icon: 'award',
                      },
                    ],
                  },
                }));
                notifySaved('کارت مزیت جدید اضافه شد.');
              }}
              className="min-h-[36px] px-3 rounded-[8px] bg-[#9E1E5D] text-white text-xs font-bold inline-flex items-center gap-1"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>افزودن مزیت</span>
            </button>
          }
        >
          <div className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              <FieldLabel htmlFor="wc-en" label="کیکر انگلیسی بالای بخش">
                <input
                  id="wc-en"
                  type="text"
                  dir="ltr"
                  value={cms.whyChooseUs.kickerEn}
                  onChange={(e) =>
                    updateCms((prev) => ({
                      ...prev,
                      whyChooseUs: {
                        ...prev.whyChooseUs,
                        kickerEn: e.target.value,
                      },
                    }))
                  }
                  className="w-full h-10 rounded-[8px] border border-[#E5DDE1] bg-[#FCFAF8] px-3 text-xs text-left"
                />
              </FieldLabel>
              <FieldLabel htmlFor="wc-title" label="تیتر اصلی بخش">
                <input
                  id="wc-title"
                  type="text"
                  value={cms.whyChooseUs.title}
                  onChange={(e) =>
                    updateCms((prev) => ({
                      ...prev,
                      whyChooseUs: {
                        ...prev.whyChooseUs,
                        title: e.target.value,
                      },
                    }))
                  }
                  className="w-full h-10 rounded-[8px] border border-[#E5DDE1] bg-[#FCFAF8] px-3 text-xs font-bold"
                />
              </FieldLabel>
              <FieldLabel htmlFor="wc-bg" label="رنگ پس‌زمینه بخش">
                <div className="flex gap-2">
                  <input
                    id="wc-bg"
                    type="color"
                    value={cms.whyChooseUs.bgColor}
                    onChange={(e) =>
                      updateCms((prev) => ({
                        ...prev,
                        whyChooseUs: {
                          ...prev.whyChooseUs,
                          bgColor: e.target.value,
                        },
                      }))
                    }
                    className="w-11 h-10 rounded-[8px] border border-[#E5DDE1] bg-white p-1"
                  />
                  <input
                    type="text"
                    dir="ltr"
                    aria-label="کد هگز رنگ پس‌زمینه"
                    value={cms.whyChooseUs.bgColor}
                    onChange={(e) =>
                      updateCms((prev) => ({
                        ...prev,
                        whyChooseUs: {
                          ...prev.whyChooseUs,
                          bgColor: e.target.value,
                        },
                      }))
                    }
                    className="flex-1 h-10 rounded-[8px] border border-[#E5DDE1] bg-[#FCFAF8] px-3 text-xs"
                  />
                </div>
              </FieldLabel>
            </div>

            <MediaPickerField
              id="wc-hero-img"
              label="تصویر کناری بخش چرا بیوتی لند"
              previewAspect="wide"
              value={cms.whyChooseUs.heroImage}
              onChange={(url) =>
                updateCms((prev) => ({
                  ...prev,
                  whyChooseUs: { ...prev.whyChooseUs, heroImage: url },
                }))
              }
            />

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-2">
              {cms.whyChooseUs.features.map((feat) => (
                <div
                  key={feat.id}
                  className="p-3.5 rounded-[12px] border border-[#EAE2E6] bg-[#FCFAF8] space-y-2.5 text-xs"
                >
                  <div className="flex items-center gap-2">
                    <select
                      aria-label="آیکون مزیت"
                      value={feat.icon}
                      onChange={(e) =>
                        updateCms((prev) => ({
                          ...prev,
                          whyChooseUs: {
                            ...prev.whyChooseUs,
                            features: prev.whyChooseUs.features.map((f) =>
                              f.id === feat.id
                                ? {
                                    ...f,
                                    icon: e.target.value as WhyChooseFeature['icon'],
                                  }
                                : f
                            ),
                          },
                        }))
                      }
                      className="h-8 rounded border border-[#E5DDE1] bg-white px-2 text-[11px]"
                    >
                      <option value="shield">سپر اصالت</option>
                      <option value="phone">مشاوره تلفنی</option>
                      <option value="truck">ارسال سریع</option>
                      <option value="droplets">ماندگاری رایحه</option>
                      <option value="award">نشان کیفیت</option>
                      <option value="sparkles">تضمین ویژه</option>
                    </select>
                    <input
                      type="text"
                      aria-label="عنوان کارت مزیت"
                      value={feat.title}
                      onChange={(e) =>
                        updateCms((prev) => ({
                          ...prev,
                          whyChooseUs: {
                            ...prev.whyChooseUs,
                            features: prev.whyChooseUs.features.map((f) =>
                              f.id === feat.id ? { ...f, title: e.target.value } : f
                            ),
                          },
                        }))
                      }
                      className="flex-1 h-8 rounded border border-[#E5DDE1] bg-white px-2.5 font-extrabold"
                    />
                    {cms.whyChooseUs.features.length > 2 && (
                      <button
                        type="button"
                        aria-label="حذف مزیت"
                        onClick={() =>
                          updateCms((prev) => ({
                            ...prev,
                            whyChooseUs: {
                              ...prev.whyChooseUs,
                              features: prev.whyChooseUs.features.filter(
                                (f) => f.id !== feat.id
                              ),
                            },
                          }))
                        }
                        className="w-8 h-8 rounded bg-[#FEE2E2] text-[#B91C1C] flex items-center justify-center"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                  <textarea
                    rows={2}
                    aria-label="شرح مزیت"
                    value={feat.desc}
                    onChange={(e) =>
                      updateCms((prev) => ({
                        ...prev,
                        whyChooseUs: {
                          ...prev.whyChooseUs,
                          features: prev.whyChooseUs.features.map((f) =>
                            f.id === feat.id ? { ...f, desc: e.target.value } : f
                          ),
                        },
                      }))
                    }
                    className="w-full rounded border border-[#E5DDE1] bg-white p-2"
                  />
                </div>
              ))}
            </div>
          </div>
        </AdminPanel>
      </div>
    );
  }

  // view === 'commerce'
  const cp = cms.commercePages;
  return (
    <div className="space-y-5">
      <AdminPanel
        title="متون پیش‌فرض صفحه محصول، سبد خرید و تکمیل سفارش"
        subtitle="شمارنده بینندگان، ضمانت اصالت، انقضای پیش‌فرض و متن صفحه موفقیت خرید"
      >
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
          <FieldLabel htmlFor="cm-viewers" label="پیام بینندگان زنده در صفحه محصول">
            <input
              id="cm-viewers"
              type="text"
              value={cp.liveViewersText}
              onChange={(e) =>
                updateCms((prev) => ({
                  ...prev,
                  commercePages: {
                    ...prev.commercePages,
                    liveViewersText: e.target.value,
                  },
                }))
              }
              className="w-full h-10 rounded-[8px] border border-[#E5DDE1] bg-[#FCFAF8] px-3"
            />
          </FieldLabel>

          <FieldLabel htmlFor="cm-exp" label="تاریخ انقضای پیش‌فرض محصولات">
            <input
              id="cm-exp"
              type="text"
              value={cp.defaultExpiryLabel}
              onChange={(e) =>
                updateCms((prev) => ({
                  ...prev,
                  commercePages: {
                    ...prev.commercePages,
                    defaultExpiryLabel: e.target.value,
                  },
                }))
              }
              className="w-full h-10 rounded-[8px] border border-[#E5DDE1] bg-[#FCFAF8] px-3"
            />
          </FieldLabel>

          <div className="md:col-span-2">
            <FieldLabel htmlFor="cm-orig" label="متن سطر ضمانت اصالت در جدول مشخصات کالا">
              <input
                id="cm-orig"
                type="text"
                value={cp.originGuaranteeLabel}
                onChange={(e) =>
                  updateCms((prev) => ({
                    ...prev,
                    commercePages: {
                      ...prev.commercePages,
                      originGuaranteeLabel: e.target.value,
                    },
                  }))
                }
                className="w-full h-10 rounded-[8px] border border-[#E5DDE1] bg-[#FCFAF8] px-3"
              />
            </FieldLabel>
          </div>

          <FieldLabel htmlFor="cm-okhead" label="تیتر صفحه تشکر پس از خرید (/order-success)">
            <input
              id="cm-okhead"
              type="text"
              value={cp.orderSuccessHeading}
              onChange={(e) =>
                updateCms((prev) => ({
                  ...prev,
                  commercePages: {
                    ...prev.commercePages,
                    orderSuccessHeading: e.target.value,
                  },
                }))
              }
              className="w-full h-10 rounded-[8px] border border-[#E5DDE1] bg-[#FCFAF8] px-3 font-bold"
            />
          </FieldLabel>

          <FieldLabel htmlFor="cm-paylbl" label="عنوان پیش‌فرض شیوه پرداخت در رسید خرید">
            <input
              id="cm-paylbl"
              type="text"
              value={cp.defaultPaymentLabel}
              onChange={(e) =>
                updateCms((prev) => ({
                  ...prev,
                  commercePages: {
                    ...prev.commercePages,
                    defaultPaymentLabel: e.target.value,
                  },
                }))
              }
              className="w-full h-10 rounded-[8px] border border-[#E5DDE1] bg-[#FCFAF8] px-3"
            />
          </FieldLabel>

          <div className="md:col-span-2">
            <FieldLabel htmlFor="cm-okmsg" label="متن پیام تایید سفارش">
              <textarea
                id="cm-okmsg"
                rows={2}
                value={cp.orderSuccessMessage}
                onChange={(e) =>
                  updateCms((prev) => ({
                    ...prev,
                    commercePages: {
                      ...prev.commercePages,
                      orderSuccessMessage: e.target.value,
                    },
                  }))
                }
                className="w-full rounded-[8px] border border-[#E5DDE1] bg-[#FCFAF8] p-3"
              />
            </FieldLabel>
          </div>
        </div>
      </AdminPanel>

      <AdminPanel
        title="۴ برچسب اعتماد صفحه محصول و سبد خرید (Trust Strip)"
        subtitle="این ۴ باکس زیر صفحه محصول و زیر سبد خرید نمایش داده می‌شوند"
      >
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
          {cms.pdpTrustBadges.map((tb) => (
            <div key={tb.id} className="flex gap-2">
              <select
                aria-label="آیکون برچسب"
                value={tb.icon}
                onChange={(e) =>
                  updateCms((prev) => ({
                    ...prev,
                    pdpTrustBadges: prev.pdpTrustBadges.map((item) =>
                      item.id === tb.id
                        ? {
                            ...item,
                            icon: e.target.value as
                              | 'shield'
                              | 'truck'
                              | 'phone'
                              | 'package',
                          }
                        : item
                    ),
                  }))
                }
                className="h-9 rounded-[8px] border border-[#E5DDE1] bg-white px-2"
              >
                <option value="shield">سپر اصالت</option>
                <option value="truck">ارسال سریع</option>
                <option value="phone">پشتیبانی</option>
                <option value="package">بسته‌بندی</option>
              </select>
              <input
                type="text"
                aria-label="متن برچسب اعتماد"
                value={tb.text}
                onChange={(e) =>
                  updateCms((prev) => ({
                    ...prev,
                    pdpTrustBadges: prev.pdpTrustBadges.map((item) =>
                      item.id === tb.id ? { ...item, text: e.target.value } : item
                    ),
                  }))
                }
                className="flex-1 h-9 rounded-[8px] border border-[#E5DDE1] bg-[#FCFAF8] px-3 font-bold"
              />
            </div>
          ))}
        </div>
      </AdminPanel>

      <AdminPanel
        title="پرسش‌های متداول سراسری صفحات محصول (تب پرسش و پاسخ PDP)"
        subtitle="سوالات مشترک داخل تمام محصولات فروشگاه"
        actions={
          <button
            type="button"
            onClick={() => {
              updateCms((prev) => ({
                ...prev,
                commercePages: {
                  ...prev.commercePages,
                  pdpFaqs: [
                    ...(prev.commercePages.pdpFaqs || []),
                    {
                      id: `pfaq-${Date.now()}`,
                      question: 'سوال جدید درباره سفارش یا اصالت کالا؟',
                      answer: 'پاسخ کامل تیم بیوتی لند...',
                    },
                  ],
                },
              }));
              notifySaved('پرسش جدید به تب محصول افزوده شد.');
            }}
            className="min-h-[36px] px-3 rounded-[8px] bg-[#9E1E5D] text-white text-xs font-bold inline-flex items-center gap-1"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>افزودن پرسش</span>
          </button>
        }
      >
        <div className="space-y-3 text-xs">
          {(cp.pdpFaqs || []).map((faq) => (
            <div
              key={faq.id}
              className="p-3 rounded-[10px] border border-[#EAE2E6] bg-[#FCFAF8] space-y-2"
            >
              <div className="flex items-center gap-2">
                <input
                  type="text"
                  aria-label="سوال متداول محصول"
                  value={faq.question}
                  onChange={(e) =>
                    updateCms((prev) => ({
                      ...prev,
                      commercePages: {
                        ...prev.commercePages,
                        pdpFaqs: (prev.commercePages.pdpFaqs || []).map((x) =>
                          x.id === faq.id ? { ...x, question: e.target.value } : x
                        ),
                      },
                    }))
                  }
                  className="flex-1 h-8 rounded border border-[#E5DDE1] bg-white px-2.5 font-bold"
                />
                <button
                  type="button"
                  aria-label="حذف پرسش"
                  onClick={() =>
                    updateCms((prev) => ({
                      ...prev,
                      commercePages: {
                        ...prev.commercePages,
                        pdpFaqs: (prev.commercePages.pdpFaqs || []).filter(
                          (x) => x.id !== faq.id
                        ),
                      },
                    }))
                  }
                  className="w-8 h-8 rounded bg-[#FEE2E2] text-[#B91C1C] flex items-center justify-center"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
              <textarea
                rows={2}
                aria-label="پاسخ سوال محصول"
                value={faq.answer}
                onChange={(e) =>
                  updateCms((prev) => ({
                    ...prev,
                    commercePages: {
                      ...prev.commercePages,
                      pdpFaqs: (prev.commercePages.pdpFaqs || []).map((x) =>
                        x.id === faq.id ? { ...x, answer: e.target.value } : x
                      ),
                    },
                  }))
                }
                className="w-full rounded border border-[#E5DDE1] bg-white p-2"
              />
            </div>
          ))}
        </div>
      </AdminPanel>
    </div>
  );
};
