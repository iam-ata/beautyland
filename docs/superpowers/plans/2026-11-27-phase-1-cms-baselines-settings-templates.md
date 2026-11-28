# Phase 1: CMS Baselines, Site General Settings, New-Tab Links, Templates & Storefront Essentials Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Deliver Phase 1 core WordPress-grade CMS baselines (General Site Settings including missing logo editor, `openInNewTab` navigation links, Template-based Page Creator, Trash/Restore, One-Click Duplicate, Media Usage tracking, Auto-301 Slug Redirects, Admin `Ctrl+K` quick jump) and missing Storefront website essentials (dedicated 404 page, guest `/track-order`, Back-in-Stock alerts, side-by-side `/compare`, Recently Viewed strip, Product Q&A, customer saved addresses + order receipt + cancel/return requests).

**Architecture:** Extend `src/types/index.ts`, `src/data/adminDefaults.ts`, and `src/stores/useStorefrontStore.ts` with defensive merge defaults (`mergeCmsWithDefaults`), while isolating high-churn operational items (`trashItems`, `notFoundLogs`, `auditLogs`, `revisions`, `webhookLogs`) in `useOpsActivityStore` (`beauty-land-activity-v1`) and product comparison in `useCompareStore` (`beauty-land-compare-v1`). Shared helpers in `src/services/` remain framework-light TypeScript modules runnable under Node 24 test suites (`node --test`) alongside Vite SSR module loading.

**Tech Stack:** React 18, TypeScript 5.5, Vite 5.4, Zustand 4.5 (persisted stores), Tailwind CSS 3.4, Lucide Icons, Node 24 `node:test`.

**Spec:** `docs/superpowers/specs/2026-11-27-wordpress-pro-cms-design.md` (Approved, Section 5 Phase 1 + Section 9 Invariants 1, 2, 3, 5, 7)

## Global Constraints

- Zero `font-mono` and zero `tabular-nums` inside Admin components (`src/components/admin/**`, `src/pages/AdminPage.tsx`); wrap Admin roots in `.admin-dashboard` (`Estedad`, proportional numerals).
- Preserve 100% backwards-compatibility in `mergeCmsWithDefaults` / `mergeSeoWithDefaults` for legacy `localStorage` snapshots.
- Preserve existing `/admin/*` `ROUTE_PATH_MAP` aliases (`catalog`, `sales`, `cms`, `builder`, `seo`) and existing Storefront Figma geometry/copy defaults.
- No third-party runtime dependencies added; use native browser APIs, React, Zustand, Tailwind, and `lucide-react`.
- Cap `localStorage` growth cleanly: Trash retains soft-deleted snapshots safely; `notFoundLogs` capped at `200` unique paths.
- Keep `ProductDetailPage` stock truth (`stockCount === 0` displays `ناموجود`, no `|| 5` fallback) and hard-block over-stock cart adds/increments.

## Review Focus

- Legacy `localStorage` missing `siteSettings`, `trashItems`, `productQuestions`, `stockAlerts`, or `openInNewTab` hydrates cleanly with defaults and zero runtime `undefined` crashes.
- Customer `ProfilePage` and `CheckoutPage` receiving a logged-in user with `0` orders displays `۰` cleanly (no fallback to `|| 4` or another user's orders) and populates from per-user `addresses`.
- Visiting an invalid/trashed `/product/nope`, `/blog/nope`, `/routine/nope`, `/page/nope`, or `/unknown-path` renders `NotFoundPage` (never silently falling back to index `0` or `ShopPage`) and increments `notFoundLogs`.
- Order cancellation/return status transitions in Admin restore product + shade + volume stock and `coupon.usedCount` **exactly once** (guarded by `stockRestored?: boolean`, never double-restoring if toggled twice).
- Links with `openInNewTab: true` render genuine `<a href={...} target="_blank" rel="noopener noreferrer">` allowing native Ctrl+Click/Middle-Click without hijacking `navigate()`.

---

### Task 1: Core Phase-1 Schemas, Split Persistence (`useOpsActivityStore`, `useCompareStore`), Migration & Store Actions

**Files:**
- Modify: `src/types/index.ts`
- Modify: `src/data/adminDefaults.ts`
- Create: `src/stores/useOpsActivityStore.ts`
- Create: `src/stores/useCompareStore.ts`
- Create: `src/stores/useRecentlyViewedStore.ts`
- Modify: `src/stores/useStorefrontStore.ts`
- Test: `tests/phase1-store-invariants.test.mjs`

**Interfaces:**
- Consumes: existing `Product`, `Category`, `BrandItem`, `BlogPost`, `CustomPage`, `CmsConfig`, `AdminOrder`, `CouponRule`, `Review`, `ContactSubmission`, `SeoSettings`, `UserProfile`.
- Produces:
  - `SiteGeneralSettings` (`siteTagline`, `siteDescription`, `footerLogoUrl`, `faviconUrl`, `currencyLabel`, `dateFormat`, `timezoneLabel`, `defaultMetaTitleSuffix`, `defaultExcerptWords`, `postsPerPage`, `autoApproveReviews`, `autoApproveQna`, `enableProductCompare`, `enableRecentlyViewed`, `enableGuestTracking`, `enableBackInStockAlerts`) inside `CmsConfig.siteSettings`
  - `openInNewTab?: boolean` on `NavLinkItem`, `HeroSlide`, `PromoBanner`, `PageBlock`, `CmsConfig.announcement`, `CmsConfig.headerUi.megamenuCtaNewTab`, `HomeSectionConfig.ctaNewTab`, `CmsConfig.welcomePopup.ctaNewTab`
  - `CustomPageTemplate` (`'blocks' | 'routine' | 'original' | 'about' | 'campaign' | 'faq'`), `CustomPage.routeMode` (`'page' | 'routine'`), `CustomPage.templateData`
  - `StockAlertRequest`, `ProductQuestion`, `SavedAddress`, `OrderCustomerRequest`, `AdminOrder.stockRestored`, `TrashItem`, `NotFoundLogEntry`
  - `useOpsActivityStore`: `trashItems`, `notFoundLogs`, `moveToTrash(...)`, `restoreTrashItem(id)`, `deleteTrashPermanently(id)`, `emptyTrash()`, `recordNotFoundHit(path, referrer?)`, `clearNotFoundPath(path)`
  - `useCompareStore`: `compareIds`, `toggleCompare(productId)`, `removeCompare(productId)`, `clearCompare()`
  - `useRecentlyViewedStore`: `recentIds`, `recordViewedProduct(productId)`
  - `useStorefrontStore` updates: `duplicateProduct`, `duplicatePost`, `duplicatePage`, `duplicateCoupon`, `subscribeStockAlert`, `updateStockAlertStatus`, `addProductQuestion`, `updateProductQuestion`, `submitOrderCancelReturnRequest`, `transitionOrderStatus` (stock/coupon restore once via `stockRestored`), `createOrderFromCheckout` (decrements `volumes[].stock` too + keeps `inStock` synced), auto-301 redirect creation on slug change.

- [ ] **Step 1: Write failing tests for stock/volume decrement, single-restore cancellation guard, duplicate slug generation, and legacy CMS merge defaults**

Create `tests/phase1-store-invariants.test.mjs` testing `mergeCmsWithDefaults`, `volumes[].stock` decrement, cancel/return single-restore guard (`stockRestored`), and `useCompareStore` max-4 cap via Vite SSR loader (`vite.createServer`).

- [ ] **Step 2: Run test to verify it fails**

Run: `node --test tests/phase1-store-invariants.test.mjs`
Expected: FAIL because new fields/actions do not exist yet.

- [ ] **Step 3: Extend `src/types/index.ts` and `src/data/adminDefaults.ts`**

Add clean strongly-typed interfaces (`SiteGeneralSettings`, `PageTemplateKey`, `CustomPageTemplateData`, `StockAlertRequest`, `ProductQuestion`, `SavedAddress`, `OrderCustomerRequest`, `TrashEntityType`, `TrashItem`, `NotFoundLogEntry`, optional `openInNewTab` fields) and populate sensible Persian defaults matching current Storefront copy inside `INITIAL_CMS` (`siteSettings`) and seeded `INITIAL_PRODUCT_QUESTIONS` / `INITIAL_CUSTOM_PAGES`.

- [ ] **Step 4: Implement `useOpsActivityStore.ts`, `useCompareStore.ts`, `useRecentlyViewedStore.ts`, and upgrade `useStorefrontStore.ts`**

Implement Trash/Restore, `notFoundLogs` (200-entry cap), Duplicate helpers, auto-301 redirect when published slugs change, `volumes[].stock` decrement at checkout, `stockRestored` single-shot restore on order cancel/return, Stock Alerts + auto-flag ready on stock `0 -> >0`, Product Q&A actions, and defensive `mergeCmsWithDefaults` hydration.

- [ ] **Step 5: Run tests and verify pass + `npm run build`**

Run: `node --test tests/phase1-store-invariants.test.mjs` and `npm run build`
Expected: All tests PASS and `tsc && vite build` exits `0`.

---

### Task 2: `SmartLink` & `openInNewTab` Navigation Control Across Storefront & Admin

**Files:**
- Create: `src/utils/links.ts`
- Create: `src/components/common/SmartLink.tsx`
- Modify: `src/components/layout/Header.tsx`
- Modify: `src/components/layout/Footer.tsx`
- Modify: `src/components/layout/MobileNavDrawer.tsx`
- Modify: `src/components/layout/Megamenu.tsx`
- Modify: `src/components/home/HeroSection.tsx`
- Modify: `src/components/home/PromotionalBanners.tsx`
- Modify: `src/components/home/RoutineQuizBanner.tsx`
- Modify: `src/components/layout/StorefrontOverlayManager.tsx`
- Modify: `src/components/admin/sections/AdminAppearancePanels.tsx`
- Modify: `src/components/admin/editors/RichContentEditor.tsx`
- Test: `tests/smart-link.test.mjs`

**Interfaces:**
- Consumes: `RouterContext.navigate`, `CmsConfig` link items with `openInNewTab`.
- Produces:
  - `isExternalHttpUrl(url: string): boolean`
  - `resolveLinkProps(url: string, openInNewTab?: boolean): { href: string; target?: '_blank'; rel?: string; isExternal: boolean }`
  - `<SmartLink href openInNewTab className ariaLabel children onAfterNavigate />`

- [ ] **Step 1: Write failing tests for `isExternalHttpUrl` and `resolveLinkProps` handling internal `/shop`, hash links, `https://`, `tel:`, `mailto:`, and `openInNewTab`**

Create `tests/smart-link.test.mjs`.

- [ ] **Step 2: Run test to verify failure**

Run: `node --test tests/smart-link.test.mjs`
Expected: FAIL (`src/utils/links.ts` not found).

- [ ] **Step 3: Implement `src/utils/links.ts` and `src/components/common/SmartLink.tsx`**

Implement semantic `<a href={...}>` behavior: prevents default & calls SPA `navigate(url)` ONLY for plain left-click without modifiers when NOT external and NOT `openInNewTab`; preserves native new-tab (`target="_blank" rel="noopener noreferrer"`) and native Ctrl/Cmd/Middle-click everywhere.

- [ ] **Step 4: Wire `SmartLink` across Storefront nav/CTAs and add "باز شدن در تب جدید" toggles in `AdminAppearancePanels.tsx` & `RichContentEditor.tsx`**

Add checkbox/toggle controls next to Announcement link, Hero Slide CTA link, Promo Banner link, Megamenu CTA link, Header/Footer Nav link rows, Home Section CTA overrides, Welcome Popup CTA, and `RichContentEditor` Link builder popover (preserving exact `Header.tsx` / `Footer.tsx` visual classes).

- [ ] **Step 5: Run tests and `npm run build`**

Run: `node --test tests/smart-link.test.mjs` and `npm run build`
Expected: PASS and exit `0`.

---

### Task 3: General Site Settings Panel (`logoUrl`, Favicon, Title/Description, Reading & Storefront Toggles) & Dynamic Sync

**Files:**
- Create: `src/components/admin/sections/AdminGeneralSettingsPanel.tsx`
- Modify: `src/components/admin/adminMenu.ts`
- Modify: `src/pages/AdminPage.tsx`
- Modify: `src/components/seo/SeoHeadManager.tsx`
- Modify: `src/components/admin/AdminOverview.tsx`
- Modify: `src/components/layout/Footer.tsx`

**Interfaces:**
- Consumes: `CmsConfig.siteName`, `CmsConfig.logoUrl`, `CmsConfig.siteSettings`, `MediaPickerField`, `SeoHeadManager`.
- Produces: Route `/admin/settings/general` (`settings-general` key), dynamic `<link rel="icon">` + default title suffix synchronization in `SeoHeadManager`, footer logo fallback `cms.siteSettings?.footerLogoUrl || cms.logoUrl`, dynamic `CORE_SITE_PAGES.length` count (`16`) in `AdminOverview.tsx`.

- [ ] **Step 1: Implement `AdminGeneralSettingsPanel.tsx`**

Include sections for: Brand Identity (`siteName`, `siteTagline`, `siteDescription`, `logoUrl` via `MediaPickerField`, `footerLogoUrl`, `faviconUrl`), Formats & SEO Defaults (`defaultMetaTitleSuffix`, `currencyLabel`, `dateFormat`, `timezoneLabel`, `postsPerPage`, `defaultExcerptWords`), and Feature & Moderation Switches (`autoApproveReviews`, `autoApproveQna`, `enableProductCompare`, `enableRecentlyViewed`, `enableGuestTracking`, `enableBackInStockAlerts`). Keep strictly zero `font-mono`/`tabular-nums`.

- [ ] **Step 2: Register `/admin/settings/general` in `adminMenu.ts` and `AdminPage.tsx`, and wire live favicon/footer/overview sync**

Wire `<link rel="icon">` updater inside `SeoHeadManager.tsx`, use `footerLogoUrl` fallback in `Footer.tsx`, and export/reuse `CORE_SITE_PAGES_COUNT` in `AdminOverview.tsx`.

- [ ] **Step 3: Verify with `npm run build`**

Run: `npm run build`
Expected: `tsc && vite build` passes cleanly (`exit code 0`).

---

### Task 4: Admin CMS Baselines (Trash/Restore, Duplicate, Media Usage Scanner, Pagination/Sort & `Ctrl+K` Command Palette)

**Files:**
- Create: `src/utils/mediaUsage.ts`
- Create: `src/components/admin/sections/AdminTrashPanel.tsx`
- Create: `src/components/admin/AdminCommandPalette.tsx`
- Modify: `src/components/admin/AdminPrimitives.tsx` (reusable `AdminPagination` + sortable header button)
- Modify: `src/components/admin/AdminLayout.tsx` (Command Palette `Ctrl+K` trigger button + Trash badge/link)
- Modify: `src/components/admin/AdminCatalogPanel.tsx` (Duplicate, Move-to-Trash confirmation feedback, sort & pagination)
- Modify: `src/components/admin/sections/AdminMediaPanel.tsx` (`Used In` scanner badge + Replace Media URL helper)
- Modify: `src/components/admin/adminMenu.ts` & `src/pages/AdminPage.tsx`
- Test: `tests/media-usage-and-trash.test.mjs`

**Interfaces:**
- Consumes: `useOpsActivityStore`, `useStorefrontStore`, `ADMIN_MENU_GROUPS`.
- Produces: `computeMediaUsageMap(state)` returning `Record<string, MediaUsageRef[]>`, `/admin/tools/trash`, `AdminCommandPalette`, `AdminPagination`.

- [ ] **Step 1: Write failing tests for `computeMediaUsageMap` (scanning products, categories, brands, posts, CMS hero/banners/logos/enamad, custom pages)**

Create `tests/media-usage-and-trash.test.mjs`.

- [ ] **Step 2: Run test to verify failure**

Run: `node --test tests/media-usage-and-trash.test.mjs`
Expected: FAIL.

- [ ] **Step 3: Implement `mediaUsage.ts`, `AdminTrashPanel.tsx`, `AdminCommandPalette.tsx`, and `AdminPagination`**

Implement soft-delete Trash list filtered by entity type with Restore (re-inserts into active store slice without losing IDs/relations) + Permanent Delete + Empty Trash, `Used In` modal/badge in `AdminMediaPanel.tsx` (plus Replace Image across all references!), Duplicate buttons in Catalog & Pages & Coupons, and `Ctrl+K` Admin Command Palette jumping directly to routes, products, posts, pages, or orders.

- [ ] **Step 4: Run tests and `npm run build`**

Run: `node --test tests/media-usage-and-trash.test.mjs` and `npm run build`
Expected: PASS and exit `0`.

---

### Task 5: Template-Based Page Creator & Shared Template Renderers (`Routine`, `Original`, `About`, `Campaign`, `FAQ`, `Blocks`)

**Files:**
- Create: `src/data/pageTemplates.ts`
- Create: `src/components/cms/PageTemplateRenderer.tsx`
- Modify: `src/components/admin/sections/AdminPagesPanel.tsx`
- Modify: `src/pages/CustomCmsPage.tsx`
- Modify: `src/pages/RoutinePage.tsx`
- Modify: `src/utils/seo.ts`

**Interfaces:**
- Consumes: `CustomPage`, `PageTemplateKey`, `PageBlock`, `cms.routineDetailPages`, `cms.originalPage`, `cms.aboutPage`, `products`.
- Produces: Template Gallery & Clone creator in `AdminPagesPanel.tsx` (supporting `blocks`, `routine`, `original`, `about`, `campaign`, `faq` + cloning from built-in site pages to distinct new slugs), custom `routeMode: 'routine'` resolution in `RoutinePage.tsx`, and `generateSitemapXml` inclusion for custom `routine` & `page` routes.

- [ ] **Step 1: Create `src/data/pageTemplates.ts` with template presets & cloners from current `cms` defaults**

Ensure cloning built-in templates generates non-colliding slugs (`-copy` / timestamp suffix, rejecting reserved core slugs `'skin' | 'hair' | 'makeup' | 'about' | 'original-products'`).

- [ ] **Step 2: Build `PageTemplateRenderer.tsx` & wire into `CustomCmsPage.tsx` and `RoutinePage.tsx`**

Render `routine` template matching `RoutinePage`'s exact visual architecture (step tabs, matching category/tag products, usage guide, FAQ), `original` template matching shelf showcase, `about` template matching story/mission/stats cards, and `campaign` template (hero + countdown + curated products + FAQ).

- [ ] **Step 3: Upgrade `AdminPagesPanel.tsx` with Template Gallery Creator, Template-Specific Field Editor, and Page Duplicate button**

Allow creating new pages from template or cloning core pages, editing `templateData` directly inside `AdminPagesPanel`, toggling `ctaNewTab`, and triggering `npm run build` cleanly.

- [ ] **Step 4: Verify with `npm run build`**

Run: `npm run build`
Expected: `tsc && vite build` passes cleanly.

---

### Task 6: Essential Missing Storefront Website Features (`404`, `/track-order`, Back-in-Stock, `/compare`, Recently Viewed, Product Q&A, Customer Profile)

**Files:**
- Create: `src/pages/NotFoundPage.tsx`
- Create: `src/pages/TrackOrderPage.tsx`
- Create: `src/pages/ComparePage.tsx`
- Create: `src/components/product/ProductCompareTray.tsx`
- Create: `src/components/product/RecentlyViewedStrip.tsx`
- Modify: `src/App.tsx` (dedicated `/track-order`, `/compare`, and `NotFoundPage` fallback logging unknown URLs)
- Modify: `src/pages/ProductDetailPage.tsx` (remove `stockCount || 5`, remove `[0]` fallback -> 404, add Compare button, Back-in-Stock form when out-of-stock, Recently Viewed recorder + strip)
- Modify: `src/pages/BlogPostPage.tsx` & `src/pages/RoutinePage.tsx` (remove silent `[0]` fallbacks -> `NotFoundPage` + 404 log)
- Modify: `src/components/product/ProductTabs.tsx` (add Q&A tab + submit question)
- Modify: `src/components/product/VariablePurchaseAction.tsx`, `src/components/shop/ProductCard.tsx`, `src/stores/useCartStore.ts`, `src/components/layout/CartDrawer.tsx`, `src/pages/CartPage.tsx` (hard stock block/cap + Compare action pill)
- Modify: `src/pages/ProfilePage.tsx` (strict user mobile scoping, Saved Addresses CRUD, printable order invoice, Cancel/Return request form, Recently Viewed tab/strip)
- Modify: `src/pages/CheckoutPage.tsx` (select from Saved Addresses)
- Modify: `src/components/admin/AdminSalesPanel.tsx` (Q&A moderation, Stock Alerts list, Customer Cancel/Return request review badge + action)

- [ ] **Step 1: Implement `NotFoundPage.tsx`, `TrackOrderPage.tsx`, `ComparePage.tsx`, and wire routing + `[0]` fallback fixes in `App.tsx`, `ProductDetailPage.tsx`, `BlogPostPage.tsx`, `RoutinePage.tsx`**
- [ ] **Step 2: Fix variant stock gating & decrement across `useCartStore.ts`, `ProductDetailPage.tsx`, `VariablePurchaseAction.tsx`, `ProductCard.tsx`, `CartDrawer.tsx`, `CartPage.tsx` + add Back-in-Stock form**
- [ ] **Step 3: Add `ProductCompareTray`, `RecentlyViewedStrip`, and Q&A Tab inside `ProductTabs.tsx` + Admin Q&A & Stock Alerts tabs inside `AdminSalesPanel.tsx` & Catalog**
- [ ] **Step 4: Upgrade `ProfilePage.tsx` & `CheckoutPage.tsx` (strict per-user order scoping, Saved Addresses, printable receipt, Cancel/Return request syncing to `AdminSalesPanel`)**
- [ ] **Step 5: Run `node --test tests/*.test.mjs` and `npm run build` + Phase 1 Live Browser QA verification**

Run: `node --test tests/phase1-store-invariants.test.mjs tests/smart-link.test.mjs tests/media-usage-and-trash.test.mjs` and `npm run build`
Expected: Zero errors, all Phase 1 unit tests and build pass cleanly, followed by Chromium desktop/mobile visual & functional verification.
