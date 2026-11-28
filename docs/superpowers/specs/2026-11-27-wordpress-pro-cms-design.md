# WordPress & WooCommerce Pro CMS Expansion Design

**Date:** 2026-11-27  
**Project:** Beauty Land E-Commerce & Headless Storefront CMS (`Cosmetic E Commerce`)  
**Status:** Approved (Partner confirmed all recommended defaults & phased execution)

---

## 1. Intent & Why

Beauty Land already possesses a structured RTL Persian Storefront (`1:1` Figma parity) and a unified client-side Zustand CMS store (`useStorefrontStore`) managing 16 core storefront pages, custom block pages (`/page/*`), catalog variants (shades/volumes/INCI), financial P&L accounting, and SEO metadata.

However, deep code inspection revealed key operational, multi-user control, growth automation, and baseline storefront/CMS gaps:
- **Missing Site Identity Controls:** `cms.logoUrl` is consumed by header/footer/admin (`Header.tsx`, `Footer.tsx`, `AdminLayout.tsx`, `AdminGate.tsx`) yet has zero editor input in Admin; `cms.siteName` sits inside Footer settings rather than a WordPress-style **General Settings** screen.
- **Navigation Restrictions:** `NavLinkItem`, banners, hero slides, announcement strip, and page-builder CTAs execute `navigate(url)` inside `<button>` handlers, offering no `openInNewTab` (`target="_blank"`) control for external or new-tab links.
- **Template Limitation:** Custom pages (`/page/*`) only support 7 generic blocks (`CustomCmsPage.tsx`) and cannot instantiate full pre-built site templates such as `RoutinePage`, `OriginalProductsPage`, or `AboutPage`.
- **Operational Bottlenecks:** Catalog, categories, and blog posts lack multi-select Bulk Editing and multi-format Import/Export (`CSV` / `JSON`). There is no visual Custom Form Builder or event-driven Webhook Engine with payload inspection and retry logs.
- **Single-Admin Gate:** `useAuthStore` supports only `'customer' | 'admin'` using one shared demo passcode (`beautyland-admin`), without user directories, granular roles (RBAC), or an Admin Activity Audit Log.
- **Growth & Safety Gaps:** Products, posts, hero slides, and banners lack `draft / scheduled` publishing windows or Revision History. Unmatched routes in `App.tsx` silently render `<ShopPage />` with no dedicated 404 screen or 404 hit monitor. Script/pixel injection (GTM, GA4, Clarity, chat widgets) and conditional popups (exit-intent, scroll, path/cart triggers) do not exist.
- **Missing Site & CMS Baselines:** Soft-delete Trash/Restore, one-click Duplicate, auto-301 redirect on slug change, media `Used In` tracking, Admin `Ctrl+K` quick jump, and essential shopper expectations (dedicated 404 page, guest `/track-order`, Back-in-Stock alerts, side-by-side product Compare, Recently Viewed strip, Product Q&A, saved addresses + printable receipt in customer profile).

The objective is to transform the Admin into a complete WordPress + WooCommerce Pro-grade control center while closing every missing Storefront and CMS baseline — without degrading Storefront Figma parity or breaking existing `localStorage` data.

---

## 2. Goals, Non-Goals & Anti-Goals

### Goals
- Complete standalone execution on the existing React + TypeScript + Zustand architecture across **3 cohesive phases**.
- Full backwards compatibility with existing persisted `localStorage` snapshots via defensive merge helpers (`mergeCmsWithDefaults`, `mergeSeoWithDefaults`, new slice defaults).
- Backend-ready service abstraction (`services/webhooks.ts`, `services/csvCodec.ts`, `services/rbac.ts`, `services/scheduler.ts`) so REST/GraphQL endpoints can replace local persistence in the future without rewriting UI panels.
- Consistent Admin UX adhering to `AdminPrimitives.tsx`, proportional `Estedad` typography (zero `font-mono` / `tabular-nums`), RTL Persian microcopy, keyboard accessibility, and responsive mobile/tablet/desktop layouts.

### Non-Goals
- Building a separate Node/SQL backend, SMTP mail server, or external cloud storage server in this deliverable (deferred to future integration; adapters prepare the boundary).
- Changing existing Storefront visual layout/geometry on `/`, `/shop`, `/product/*`, `/cart`, `/checkout`, `/blog`, `/about`, `/contact`, `/original-products`, or `/routine/*` beyond wiring user-requested capabilities (new-tab anchors, conditional popups/widgets, scripts, back-in-stock button on out-of-stock states, Q&A tab, compare action, recently viewed strip, track-order route, real 404 screen).
- Supporting non-JSON/non-CSV exotic export formats (e.g., binary `.xlsx`, XML, Telegram Bot API formatters) in this iteration; extensible presets prepare for later addition.

### Anti-Goals
- Breaking existing persisted store state or crashing on older `localStorage` schemas.
- Creating dead/unwired toggles in Admin that fail to update the Storefront.
- Breaking `AdminGate` compatibility for quick super-admin access (`beautyland-admin` stays valid as the primary default super-admin credential while multi-user accounts work alongside it).
- Blowing up `localStorage` 5MB quota with unbounded revision history or huge logs (revisions and webhook/404/audit logs must enforce rolling size caps).

---

## 3. Architectural Approaches Considered & Selected

### Approach 1 (Selected): Modular Local-First Store + Service Adapters in 3 Sequential Phases
- **How it works:** Extend `src/types/index.ts`, `src/data/adminDefaults.ts`, and `src/stores/useStorefrontStore.ts` (+ `useAuthStore.ts`, `useCompareStore.ts`, `useActivityStore.ts` / unified store slices) with strongly-typed schemas, defensive migration merges, client-side UTF-8 BOM CSV/JSON codecs, real browser `fetch()` webhook dispatcher with CORS fallback simulation and persistent delivery logs, RBAC guard hooks, and dynamic Storefront wiring.
- **Trade-offs:** Runs 100% standalone immediately in Vite/browser and passes full E2E QA right away. Real cross-origin webhooks require target CORS headers (non-CORS endpoints automatically record payload + fallback diagnostic notice in Webhook Logs). Passwords and RBAC enforce client-side UI/action boundaries until paired with a backend auth server.

### Approach 2 (Rejected): Backend-First API & Database Rewrite
- **How it works:** Stand up PostgreSQL/SQLite + Node API server, auth middleware, queue worker, and rewrite Zustand stores to async fetch calls before implementing CMS screens.
- **Why rejected:** Explicitly out of scope for now ("فعلا نداریم و در آینده اضافه خواهند شد") and multiplies delivery time without adding immediate visible control on the current codebase.

---

## 4. Constraints & Compatibility Guardrails

1. **`localStorage` Quota Hygiene:**
   - Revision snapshots capped at **10 recent versions per target key** (and max 60 total snapshots), storing lean entity deltas or trimmed objects (stripping base64 data URLs if oversized or deduplicating unchanged snapshots).
   - Audit logs capped at **300 recent entries**; Webhook delivery logs capped at **150 recent entries**; 404 logs capped at **200 unique paths**.
   - Backup JSON export supports optional toggle to exclude transient logs/revisions for slim backups.
2. **CSV Encoding:** All CSV exports prepend UTF-8 BOM (`\uFEFF`) via existing `downloadTextFile()` pattern so Persian headers and cells open cleanly in Microsoft Excel on Windows/macOS. CSV parser supports quoted fields, escaped quotes `""`, CRLF/LF, and header mapping validation before committing imports.
3. **XSS & Script Injection Safety:**
   - `RichContentRenderer` continues using `sanitizeRichHtml`.
   - `SiteScriptsConfig` injects GTM/GA4/Clarity/custom `<head>` and `<body>` scripts strictly on non-`/admin` routes (`!path.startsWith('/admin')`), wrapped with `try/catch` / marker `data-bl-injected` attributes so edits/toggles cleanly add, update, or remove DOM nodes without leaking onto `/admin`.
4. **Route & Alias Preservation:** Every existing `/admin/*` URL in `ROUTE_PATH_MAP` continues resolving cleanly; new routes add cleanly to `ADMIN_MENU_GROUPS` and `AdminPage.tsx`.

---

## 5. System Architecture & Detailed Design by Phase

### Phase 1: CMS Baselines, Site General Settings, New-Tab Links & Template Pages + Storefront Baselines

#### 1.1 General Site Settings (`/admin/settings/general` — WordPress Settings > General)
Consolidate and expose previously scattered/missing global fields in `CmsConfig.siteSettings` + top-level `siteName`, `logoUrl`:
- **Identity & Visuals:** `siteName`, `siteTagline`, `siteDescription`, `logoUrl` (Header & Admin — fixes missing `logoUrl` editor via `MediaPickerField`), `footerLogoUrl` (optional separate dark/light footer logo fallback to `logoUrl`), `faviconUrl` (synced dynamically to `<link rel="icon">` in `SeoHeadManager`).
- **Localization & Display:** `currencyLabel` (default `تومان`), `dateFormat` (`shamsi` | `iso`), `timezoneLabel` (`Asia/Tehran`), `defaultMetaTitleSuffix`, `defaultExcerptWords`.
- **Reading & Moderation Rules:** `postsPerPage`, `autoApproveReviews`, `autoApproveQna`, `enableProductCompare`, `enableRecentlyViewed`, `enableGuestTracking`, `enableBackInStockAlerts`.

#### 1.2 Global Link Target Control (`openInNewTab`)
- Extend `NavLinkItem`, `HeroSlide`, `PromoBanner`, `HomeSectionConfig` (`ctaNewTab`), `CmsConfig.announcement` (`openInNewTab`), `CmsConfig.headerUi` (`megamenuCtaNewTab`), `CmsConfig.welcomePopup` / `ConditionalPopupRule` (`ctaNewTab`), `PageBlock` (`ctaNewTab`), and `RichContentEditor` link popover (`target="_blank"` checkbox).
- Create shared navigation component/helper `src/components/common/SmartLink.tsx` (or `openStorefrontLink()`):
  - When `openInNewTab` is `true` OR URL starts with `mailto:` / `tel:` / external origin (when flagged), render semantic `<a href={url} target={openInNewTab ? '_blank' : undefined} rel={openInNewTab ? 'noopener noreferrer' : undefined}>` (never swallowing Ctrl+Click / middle-click!).
  - Wire into `Header.tsx`, `Footer.tsx`, `MobileNavDrawer.tsx`, `Megamenu.tsx`, `HeroSection.tsx`, `PromotionalBanners.tsx`, `CustomCmsPage.tsx`, `StorefrontOverlayManager.tsx`, `RoutineQuizBanner.tsx`, and Home section CTAs.
- Add "تب جدید" toggle checkbox next to every link input in `AdminAppearancePanels.tsx` and `AdminPagesPanel.tsx`.

#### 1.3 Template-Based Page Creator & Enhanced Page Builder
Extend `CustomPage` in `types/index.ts`:
- `template`: `'blocks' | 'routine' | 'original' | 'about' | 'campaign' | 'faq'`
- `routeMode`: `'page'` (`/page/<slug>`) | `'routine'` (`/routine/<slug>`, so admins can also create new routine routes like `/routine/body` or `/routine/men`!)
- `templateData`: typed optional payload for specialized templates (`routineConfig` matching `RoutinePage` steps/usageSections/faqs; `originalConfig` matching `OriginalProductsPage` hero/shelves/banner; `aboutConfig` matching `AboutPage`; `campaignConfig` with countdown target ISO, category/product IDs grid, promo hero, badge, lead form slug, FAQs).
- **Templates Gallery Modal in `AdminPagesPanel.tsx`:** "ساخت برگه جدید از روی قالب" offers visual cards for all 6 templates + "کلون از برگه فعلی سایت (روتین پوست / اورجینال / درباره ما)".
- `CustomCmsPage.tsx` (and `RoutinePage.tsx` for dynamic `/routine/*` created pages) delegates rendering cleanly to the matching specialized template view or enhanced Block Renderer (`hero`, `richtext`, `callout`, `split`, `faq`, `cta`, `productGrid`, `pickedProducts`, `comparisonTable`, `videoEmbed`, `countdown`, `formEmbed`, `reviewsStrip`).
- Update `AdminOverview.tsx` sync health count dynamically to `CORE_SITE_PAGES.length` instead of hardcoded `15` (now `16`).

#### 1.4 Missing CMS Baselines
- **Trash / Recycle Bin (`/admin/tools/trash` + top filter pill per entity):**
  - Store `trashItems: TrashItem[]` holding soft-deleted `{ id, entityType, originalId, title, snapshot, deletedAt, deletedBy }`.
  - Add "انتقال به زباله‌دان" default behavior for `deleteProduct`, `deleteBlogPost`, `deleteCustomPage`, `deleteCategory`, `deleteBrand`, `deleteCoupon`, `deleteForm`, `deleteReview`, with Restore & Permanent Delete controls and auto-cleanup notice.
- **One-Click Duplicate (`تکثیر`):** Duplicate actions on Products (generates unique `-copy` slug + reset SKU), Blog Posts, Custom Pages, Coupons, Hero Slides, Promo Banners, and Custom Forms.
- **Automatic 301 Redirect on Slug Change:** When saving an edited Product, Category, Blog Post, or Custom Page whose slug changed, automatically add/prompt an active `RedirectRule` mapping old URL -> new URL in `seo.redirects`.
- **Media Usage Scanner (`Used In`):** Compute cross-references across products, categories, brands, posts, CMS hero/banners/logos, and custom pages inside `AdminMediaPanel.tsx`, displaying usage badges and preventing blind deletion of active images without confirmation.
- **Admin Command Palette (`Ctrl+K` / Header search bar) & Table Pagination/Sorting:** Instant jump modal across Admin menus, products, orders, posts, pages, users + reusable sortable/paginated table controls.

#### 1.5 Missing Essential Storefront Website Features
1. **Dedicated 404 Page (`NotFoundPage.tsx`) + Live 404 Logger:**
   - Replace silent `<ShopPage />` fallback in `App.tsx` (when route does not match any core route, active redirect, custom `/page/*`, or `/routine/*`) with `NotFoundPage` containing quick search input, top categories, bestsellers, and CTA back to `/shop` & `/`.
   - Record unmatched hits to `notFoundLogs` (`path`, `hits`, `lastHitAt`, `referrer`) inside `useStorefrontStore`.
2. **Guest Order Tracking Page (`/track-order`):**
   - Public page accessible from Footer/Header Links allowing buyers to enter `orderNumber` + last 4/full `mobile` digits to inspect order status stepper (`در انتظار تایید -> بسته‌بندی -> ارسال‌شده -> تحویل‌شده`), carrier, and postal tracking code (`trackingCode`), plus print receipt button.
3. **Back-in-Stock Alerts (`اطلاع‌رسانی موجودی`):**
   - On `ProductDetailPage.tsx` when `stockCount === 0` or chosen variant `stock === 0`, show "خبرم کن وقتی موجود شد" mobile/email mini-form writing to `stockAlerts: StockAlertRequest[]` (visible in Admin under Catalog/Notifications + clears/marks ready when stock increments above `0`).
4. **Product Side-by-Side Comparison (`/compare` + Floating Compare Bar):**
   - `useCompareStore` (persisted list up to 4 product IDs), toggle compare icon button on `ProductCard` & `ProductDetailPage`, and `/compare` table comparing price, discount, stock, brand, safetyScore, skinTypes, fragranceNotes, INCI highlights, expiry, and shade/volume counts.
5. **Recently Viewed Products Strip (`بازدیدهای اخیر`):**
   - Track last 10 viewed `product.id`s in `localStorage` and display a clean horizontal strip on `ProductDetailPage` and `ProfilePage` Dashboard.
6. **Product Q&A (`پرسش و پاسخ محصول`):**
   - Add `productQuestions: ProductQuestion[]` (`productId`, `author`, `question`, `answer`, `status: 'pending' | 'approved' | 'rejected'`, `createdAt`, `answeredAt`) + Q&A tab/section on `ProductDetailPage` and moderation panel in Admin Feedback (`/admin/comments`).
7. **Customer Profile Enhancements (`ProfilePage.tsx`):**
   - Saved Addresses book (`addresses: SavedAddress[]`, default address toggle, pre-fills `CheckoutPage`), Customer Order Printable Receipt (`window.print()` invoice section), and "درخواست لغو / مرجوعی" note submission for `pending`/`processing` orders syncing directly to Admin Orders!

---

### Phase 2: Woo Pro Bulk Operations, Custom Forms, Webhooks, Multi-User RBAC & Audit Log

#### 2.1 Bulk Edit & Import/Export Engine (`/admin/tools/import-export` + inline Bulk Bars)
- **Inline Bulk Selection & Action Bars** across:
  - **Products (`AdminCatalogPanel`):** Select all/page checkboxes + bulk modal/drawer: adjust price (`%` increase/decrease, fixed adjustment, set discount `%` and recalculate `salePrice`), update `categorySlug`, toggle `isFeatured` / `isFlashDeal` / `inStock`, set bulk `stockCount`, bulk `status`, or move to Trash.
  - **Categories:** Bulk toggle `showInHomeCarousel`, adjust counts/order, export, soft-delete.
  - **Blog Posts:** Bulk assign `category`, `author`, `status` (`published`/`draft`/`scheduled`), export, soft-delete.
  - **Brands:** Bulk toggle `isLuxury`, export, soft-delete.
  - **Orders & Coupons:** Bulk order status progression (`processing` / `shipped` / `delivered`), bulk packing-slip CSV export, bulk coupon activate/deactivate/extend expiry.
- **CSV (UTF-8 BOM) & JSON Import/Export Wizard (`services/csvCodec.ts`):**
  - Downloadable Sample Templates per entity (`products`, `categories`, `posts`, `brands`, `coupons`, `orders`, `customers`, `form_submissions`).
  - Export filtered set OR full dataset in CSV or JSON.
  - Upload `.csv` or `.json` with live column-mapping preview, row-by-row validation diagnostics, conflict mode (`به‌روزرسانی موارد هم‌کد / هم‌اسلاگ`, `رد کردن تکراری‌ها`, `ساخت رکورد جدید`), and post-import summary.

#### 2.2 Custom Form Builder & Per-Form Inbox (`/admin/forms`)
- **`CustomFormDefinition`:** `id`, `slug`, `title`, `description`, `status` (`active` | `paused`), `submitLabel`, `successMessage`, `redirectUrl`, `redirectNewTab`, `webhookIds?: string[]`, `fields: CustomFormField[]` (`id`, `name`, `label`, `type`: `'text' | 'tel' | 'email' | 'number' | 'textarea' | 'select' | 'radio' | 'checkbox' | 'date' | 'url'`, `placeholder`, `required`, `options?: string[]`, `width`: `'full' | 'half'`).
- **Pre-seeded + Custom Forms:** Migrate/bridge existing contact requests plus provide ready starters (e.g., "فرم مشاوره تخصصی پوست", "فرم درخواست نمایندگی/همکاری", "فرم پیگیری مرجوعی") embeddable via `[form:slug]` inside RichContent, via `PageBlockType = 'form'`, or at `/form/<slug>` route!
- **Per-Form Submissions Table (`FormSubmission`):** View responses with dynamic columns matching form fields, change status (`unread` | `in_progress` | `resolved`), add `adminNote`, filter by date/form/status, and export filtered responses as **CSV (Excel)** or **JSON**.

#### 2.3 Event-Driven Webhook Engine (`/admin/tools/webhooks`)
- **`WebhookEndpoint`:** `id`, `name`, `url`, `active`, `events: WebhookEventType[]` (`order.created`, `order.status_changed`, `product.created`, `product.updated`, `product.low_stock`, `stock_alert.requested`, `category.updated`, `post.published`, `form.submitted`, `review.submitted`, `question.submitted`, `user.created`, `test.ping`), `format`: `'standard_json' | 'flat_json' | 'custom_fields'`, `includedSections`: (`{ customer, items, totals, meta, utm }`), `customHeaders: { key: string; value: string }[]`, `secretToken?: string`, `retryCount`: number.
- **`WebhookDeliveryLog`:** `id`, `webhookId`, `webhookName`, `event`, `targetUrl`, `format`, `status`: `'delivered' | 'simulated_cors' | 'failed'`, `httpStatus?: number`, `durationMs`, `requestPayloadJson`, `responseSnippet`, `createdAt`, `attemptCount`.
- **Dispatcher (`services/webhooks.ts`):**
  - Builds strongly-structured payload according to `format` and `includedSections`, attaches `X-BeautyLand-Event`, `X-BeautyLand-Timestamp`, custom headers, and SHA-256 signature (`crypto.subtle.digest` / HMAC fallback) when `secretToken` is set.
  - Executes real `fetch(url, { method: 'POST', ... })` with timeout + automatic retry; if browser blocks due to third-party CORS policy, gracefully logs exact outgoing payload + CORS diagnostic (`simulated_cors`) instead of crashing store mutations.
  - UI features: Live Payload Preview JSON inspector, "ارسال تست (Test Ping)", Manual Retry from logs, and Export Logs (JSON/CSV).

#### 2.4 Multi-User Admin, Granular Roles (RBAC) & Audit Log (`/admin/users`, `/admin/roles`, `/admin/tools/audit`)
- **`AdminRoleDefinition`:** `id`, `name`, `label`, `description`, `isSystem?: boolean`, `permissions: AdminPermission[]`:
  - `overview`, `posts.manage`, `pages.manage`, `media.manage`, `catalog.read`, `catalog.write`, `catalog.bulk`, `orders.read`, `orders.write`, `coupons.manage`, `feedback.manage`, `forms.manage`, `appearance.manage`, `payments_accounting`, `seo_growth`, `webhooks.manage`, `users_roles.manage`, `settings_danger`.
- **Default Roles Seeded:** `super_admin` (all permissions), `store_manager`, `content_seo_editor`, `warehouse_orders_operator`, `support_crm_agent`. Admins can create/edit/duplicate custom roles with checkbox matrix.
- **`ManagedUser`:** `id`, `name`, `mobile`, `email`, `username`, `passcode`, `roleId`, `kind`: `'staff' | 'customer'`, `status`: `'active' | 'suspended'`, `avatarUrl?`, `createdAt`, `lastLoginAt?`, `notes?`.
- **Authentication & Enforcement (`useAuthStore.ts` + `AdminGate.tsx` + `AdminLayout.tsx` + `AdminPage.tsx`):**
  - `AdminGate` accepts staff login by username/mobile/name + passcode validated against active `staff` users (`beautyland-admin` matches seeded primary `super_admin` user so existing workflows keep working effortlessly!).
  - `AdminLayout` filters sidebar items by current user's resolved `AdminRoleDefinition.permissions`, and `AdminPage` displays an informative "عدم دسترسی به این بخش" guard screen on unauthorized direct URL access.
  - Also supports switching active customer/staff test account cleanly from User Management for QA.
- **`AuditLogEntry` (`/admin/tools/audit`):** Automatically records `create`, `update`, `delete`, `restore`, `bulk_edit`, `import`, `export`, `status_change`, `role_change`, `login`, `webhook_test` with actor info, target entity, timestamp, readable summary, filters, and JSON/CSV export.

---

### Phase 3: Growth Automation, Scheduled Publishing, Revisions, Conditional Popups & Scripts

#### 3.1 Scheduled Publishing (`پیش‌نویس / زمان‌بندی‌شده / منتشرشده`)
- Add `publishStatus?: 'published' | 'draft' | 'scheduled'`, `publishAt?: string` (ISO), and `unpublishAt?: string` (ISO) to `Product`, `BlogPost`, `HeroSlide`, `PromoBanner` (extending existing `CustomPage.status` cleanly).
- Implement `isEntityPublished(entity, now)` in `services/scheduler.ts`: checks `publishStatus`, compares current time against `publishAt` / `unpublishAt` (`scheduled` items become visible automatically once `now >= publishAt` and hide once `now > unpublishAt`).
- Wire visibility filtering across `HomePage` sections, `HeroSection`, `PromotionalBanners`, `ShopPage`, `BlogPage`, `SearchOverlay`, `SeoHeadManager`, and Admin schedule calendar/queue view (`/admin/growth/schedule`).

#### 3.2 Revisions History & Restore (`تاریخچه نسخه‌ها`)
- Store rolling snapshots (`RevisionSnapshot`: `id`, `entityKind`: `'cms' | 'page' | 'post' | 'product'`, `entityId`, `title`, `summary`, `savedBy`, `savedAt`, `snapshot`) whenever key entities save meaningful edits (or via explicit checkpoint button).
- Provide side-by-side summary drawer / modal inside Page Editor, Post Editor, Product Editor, and Appearance Customizer + dedicated list showing field-level changes (e.g., price, title, section order, block count) and **one-click Restore** (automatically saving current state as a safety revision before restoring!).

#### 3.3 Conditional Popups & Floating Support Widget (`/admin/appearance/overlays`)
- Upgrade overlays from single `welcomePopup` to `conditionalPopups: ConditionalPopupRule[]` (retaining `welcomePopup` synced/accessible for backwards compatibility):
  - Fields: `id`, `title`, `subtitle`, `body`, `couponCode`, `ctaText`, `ctaLink`, `ctaNewTab`, `imageUrl`, `enabled`, `triggerType`: `'delay' | 'scroll_pct' | 'exit_intent'`, `triggerValue` (seconds or `%`), `pageScope`: `'all' | 'home' | 'shop' | 'product' | 'cart' | 'custom_prefix'`, `pathPrefix?`, `minCartTotal?`, `frequency`: `'once_session' | 'once_day' | 'always'`, `publishAt?`, `unpublishAt?`.
- Add **`floatingWidget: FloatingWidgetConfig`** (floating WhatsApp / phone / consultation / custom form quick-launcher button in bottom corner with visibility scope & text label).

#### 3.4 Script, Pixel & Tag Manager Integration (`/admin/seo/scripts`)
- Add `SiteScriptsConfig` inside `SeoSettings` (or `CmsConfig`):
  - Native structured fields: `gtmId` (GTM-XXXX), `ga4Id` (G-XXXX), `clarityId`, `chatProvider`: `'none' | 'raychat' | 'goftino' | 'crisp' | 'custom'`, `chatWidgetId`, `verificationMeta`: `{ google?: string; torob?: string; emalls?: string; customName?: string; customContent?: string }`.
  - Advanced code zones: `customHeadHtml`, `customBodyEndHtml`, `customCss`, with individual `enabled` switches (`scriptsEnabled` master kill-switch!).
- Safe runtime injector inside `SeoHeadManager.tsx`: injects verification meta tags, structured GTM/GA4/Clarity tags, and optional custom `<style>` / `<script>` exclusively on Storefront routes (never executed inside `/admin*` so faulty third-party snippets cannot lock admins out of the dashboard!).

#### 3.5 404 Hit Monitor & One-Click Redirects (`/admin/seo/404` or tab in `AdminSeoPanel`)
- Track unmatched storefront paths in `notFoundLogs` with `path`, `hits`, `firstHitAt`, `lastHitAt`, `lastReferrer`.
- In Admin SEO 404 Monitor: filter/search broken URLs, ignore/delete resolved entries, or click **"ایجاد ریدایرکت ۳۰۱"** to open a pre-filled `RedirectRule` straight to `/shop` or any chosen internal page/product.

---

## 6. Storefront & Admin Navigation Architecture Updates

Additions to `ADMIN_MENU_GROUPS` in `src/components/admin/adminMenu.ts` (keeping existing URLs & aliases intact):
- **پیشخوان:** adds quick jump `Ctrl+K` button & live alerts for 404 spikes, Stock Alert subscribers, Scheduled items, Pending Q&A.
- **نوشته‌ها / برگه‌ها / فروشگاه:** gain Bulk Action Bars, Duplicate, Status (`published`/`draft`/`scheduled`), Trash tabs, Import/Export modals.
- **دیدگاه‌ها و پیام‌ها:** adds tabs for **پرسش و پاسخ محصول (Q&A)**, **فرم‌های اختصاصی و صندوق پاسخ**, و **متقاضیان اطلاع‌رسانی موجودی**.
- **کاربران و دسترسی‌ها (New Group):** همه کاربران، مدیریت نقش‌ها و مجوزها (RBAC)، لاگ فعالیت سیستم (Audit Log).
- **اتوماسیون و ابزارها (Expanded):** زمان‌بندی و بازنگری نسخه‌ها (Schedule & Revisions)، وب‌هوک‌ها و لاگ ارسال، ایمپورت/اکسپورت جامع، زباله‌دان (Trash).
- **سئو و اسکریپت‌ها (Expanded):** پایشگر ۴۰۴، اسکریپت‌ها و پیکسل‌ها (GTM/چت/پیکسل).
- **تنظیمات و ابزارها:** **تنظیمات عمومی سایت (لوگو، نام، توضیحات، فایکون، قوانین خواندن)** + قوانین ویترین + بکاپ/بازنشانی.

---

## 7. Verification & Acceptance Strategy

After completing each phase:
1. Run `npm run build` (`tsc && vite build`) with zero TypeScript errors and clean Vite production bundle.
2. Verify backwards compatibility against empty and legacy `localStorage` payloads.
3. Run live Chromium QA on desktop (`1280x800`) and mobile (`390x844`):
   - **Phase 1 QA:** Update logo/site name in General Settings & check Header/Footer; verify `openInNewTab` renders real `target="_blank" rel="noopener noreferrer"` links; create a custom Routine-template page & visit it; test Trash/Restore, Duplicate, Compare `/compare`, Guest `/track-order`, Back-in-Stock submit, Product Q&A, Customer saved addresses, and unknown URL -> custom 404 screen + Admin 404 log entry.
   - **Phase 2 QA:** Bulk update prices/categories and round-trip CSV/JSON Export + Import on Products/Categories/Posts; create custom Form, embed on page, submit on storefront, export submissions CSV; configure Webhook, fire test ping & trigger `order.created`, inspect Payload & Delivery Log; create Staff Role + User with restricted permissions, verify login via `AdminGate`, blocked unauthorized tab access, and Audit Log entry.
   - **Phase 3 QA:** Schedule future `draft`/`scheduled` item & confirm Storefront hiding/visibility boundaries; inspect & restore a Revision snapshot; trigger Conditional Popup & Floating Widget on Storefront; save Verification Meta & Custom CSS/GTM script config and confirm safe DOM injection on Storefront without executing on `/admin`.
   - Confirm zero console errors, zero HTTP >= 400 errors, zero `font-mono` / `tabular-nums` regressions in Admin, and zero visual regressions on existing Home/Shop/PDP Storefront sections.

---

## 8. Left to the Builder

Within this specification, the implementation planner/builder retains discretion over:
- Internal file decomposition under `src/components/admin/` and `src/services/` (`Code Quality` principles: small cohesive files, shared Bulk Toolbar and Import/Export modal components rather than duplicating CSV UI per entity).
- Exact Tailwind visual refinements, badge colors, modal widths, and keyboard shortcuts consistent with `AdminPrimitives.tsx` and the existing `#FCFAF8` / `#9E1E5D` design palette.
- Exact pagination chunk sizes (e.g., 15–25 rows/page default) and revision pruning heuristics inside the storage cap rules above.

---

## 9. Resolved Decisions & Architectural Invariants

All open architectural questions from the Builder Check have been settled cleanly below (approved by partner):

1. **Auth Scope, Customer Ownership & `AdminGate` Behavior (`useAuthStore.ts`, `AdminGate.tsx`, `ProfilePage.tsx`, `LoginPage.tsx`):**
   - `AdminGate` removes the `"any passcode >= 4"` wildcard bypass and unauthenticated one-click demo shortcut once RBAC is live, authenticating strictly against active `ManagedUser (kind: 'staff', status: 'active')` records (the seeded primary `super_admin` `adm-1` retains passcode `beautyland-admin` until updated in Users settings, with clear seeded login hint on `AdminGate` for dev ergonomics).
   - `useAuthStore.login(mobile)` resolves or auto-provisions `ManagedUser (kind: 'customer')` in `useStorefrontStore`, rejecting `suspended` accounts with an error toast. Historical `orders` seed/sync customer records (`09334216687` owns the 4 seeded demo orders).
   - `ProfilePage` strictly scopes `orders`, KPI totals (removing hardcoded `|| 1` / `|| 4` / `|| 3` fallbacks), and persisted `addresses: SavedAddress[]` to the signed-in user (`user.mobile` / `user.id`). New OTP sign-ins accurately start with `۰` orders.

2. **404 Detection & Published/Scheduled Boundaries (`App.tsx`, `ProductDetailPage.tsx`, `BlogPostPage.tsx`, `RoutinePage.tsx`, `CustomCmsPage.tsx`, `useCartStore.ts`, `seo.ts`):**
   - Replace silent `<ShopPage />` fallback in `App.tsx` and `[0]` index fallbacks in `ProductDetailPage`, `BlogPostPage`, and `RoutinePage` with `NotFoundPage` + automatic recording into `notFoundLogs` whenever a slug is unknown, trashed, or `!isEntityPublished(entity)` for non-admin visitors. Unknown `/page/*` and `/routine/*` slugs render `NotFoundPage` and log 404 hits; explicitly drafted pages remain hidden from shoppers.
   - `isEntityPublished(entity, now)` evaluates `publishStatus` + `[publishAt, unpublishAt]` strictly in `Asia/Tehran` (`+03:30`), enforcing `unpublishAt` even when `publishStatus === 'published'`.
   - `isEntityPublished` filters products/posts across Home sections, Search, `OriginalProductsPage`, `BrandsPage`, `RoutinePage`, `RoutineQuizModal`, `generateSitemapXml`, and removes/blocks unpublished products in `CartPage`/`CheckoutPage` (ensuring initial seeded cart item checks live publication status).

3. **Variant Stock Integrity, Back-in-Stock & Cancel/Return Policy:**
   - Remove the `product.stockCount || 5` UI fallback in `ProductDetailPage` so `stockCount === 0` displays `ناموجود` truthfully. Hard-block add-to-cart and cap quantity increases in `ProductCard`, `VariablePurchaseAction`, `CartDrawer`, and `CartPage` at available stock (`selectedVolume?.stock ?? selectedShade?.stock ?? product.stockCount`).
   - Update `createOrderFromCheckout` to decrement `volumes[].stock` alongside `shades[].stock` and `product.stockCount`, recomputing `inStock`.
   - `StockAlertRequest` stores `(productId, shadeId?, volumeId?, contact, channel, status, createdAt)` and transitions/triggers webhooks specifically when the matching variant or product stock rises from `0` to `> 0`.
   - Buyer cancellation/return requests from `ProfilePage` write structured `customerRequest: { type: 'cancel' | 'return'; reason: string; requestedAt: string; status: 'pending' | 'approved' | 'rejected' }` on `AdminOrder` without overwriting internal `AdminOrder.notes` or mutating order status directly. When Admin updates an order status to `'cancelled'` or `'returned'`, stock (product + shade + volume) and `coupon.usedCount` are restored once (guarded by `stockRestored?: boolean`).

4. **Variable Product Pricing in Bulk Edit & CSV Import Contracts:**
   - Bulk price (`%` or fixed) and stock edits automatically cascade to `volumes[].price`, `volumes[].stock`, and `shades[].stock` whenever a product defines variants, recalculating parent `stockCount` from summed variant stocks.
   - CSV/JSON import semantics: Products match on `slug` (or `id`), preserving omitted nested arrays (`shades`, `volumes`, `images`) unless supplied; `BrandItem` gains optional `id`/`slug` matching fallback to `name`/`nameEn`; Customers CSV updates both `ManagedUser (kind: 'customer')` and `CustomerCrmNote`; Orders CSV inserts order history (`source: 'import'`) without decrementing live warehouse stock or duplicating P&L double-counts unnecessarily (standard `orders` inclusion respected).

5. **Template Precedence (`/routine/*`, `/about`, `/original-products`):**
   - Core slugs (`skin`, `hair`, `makeup` on `/routine/*`, plus `/about`, `/original-products`) stay mapped to existing `cms.routineDetailPages`, `cms.aboutPage`, and `cms.originalPage` editors for zero backwards-compatibility regression.
   - Cloning/creating a template page (`routine`, `original`, `about`, `campaign`, `faq`) generates a non-colliding `slug` with self-contained `templateData` snapshot so edits stay isolated from core pages. `/routine/<custom-slug>` resolves matching published `customPages (routeMode: 'routine')` cleanly alongside core routine slugs.

6. **`ContactSection` Bridge to Custom Forms:**
   - `ContactSection.tsx` preserves its exact Figma layout on `/about` and `/contact` while submitting directly into the built-in `slug: 'contact'` `CustomFormDefinition` (`formSubmissions`), keeping `/admin/inbox` aliased/unified with `/admin/forms?form=contact` (`feedback.manage` / `forms.manage` permissions aligned cleanly).

7. **Trash Referential Integrity & Split Store Persistence Boundaries:**
   - Trashing a `Category` or `Brand` keeps existing `product.categorySlug` / `product.brand` intact for lossless restore, shows `"X محصول متصل"` warning badges in Admin, and filters trashed categories/brands out of active storefront lists.
   - High-churn operational history (`revisions`, `webhookLogs`, `notFoundLogs`, `auditLogs`, `trashItems`) is persisted in dedicated `useOpsActivityStore` (`localStorage` key `beauty-land-activity-v1`) alongside `useCompareStore` (`beauty-land-compare-v1`), `useStorefrontStore` (`beauty-land-ops-v1`), and `useAuthStore` (`beauty-land-auth-v1`).
   - Legacy `importSnapshotJson` seamlessly preserves existing RBAC staff accounts unless `"includeUsersAndRoles"` is explicitly checked; `resetToDefaults` resets CMS/catalog while retaining a confirmation option before resetting custom staff accounts.
