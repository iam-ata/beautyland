# Phase 3: Growth Automation (Scheduling, Revisions, Conditional Popups & Floating Widget, Scripts & 404 Monitor) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Complete Phase 3 Growth & Technical Control capabilities: Tehran-timezone Scheduled Publishing (`draft` / `published` / `scheduled` + `[publishAt, unpublishAt]` windows) across all content/catalog surfaces, Rolling Revision History & 1-click Restore, Multi-Rule Conditional Popups + Floating Support Widget, Guarded Script/Pixel/Verification Manager (GTM, GA4, Clarity, Chat, Custom CSS/HTML), and Live 404 Monitor with 1-click 301 Redirect creation.

**Architecture:** Implement pure `Asia/Tehran` (`+03:30`) date/window scheduler helpers (`src/services/scheduler.ts`) consumed universally by Storefront sections, Search, Cart/Checkout, Sitemaps, and Admin views. Persist Revisions (`10` max per entity / `60` total) and 404 logs in `useOpsActivityStore`. Manage script DOM nodes cleanly inside `SeoHeadManager.tsx` strictly on Storefront paths (`!path.startsWith('/admin')`) and render conditional popups + floating widget inside `StorefrontOverlayManager.tsx`.

**Tech Stack:** React 18, TypeScript 5.5, Zustand 4.5, DOM Head/Body managed injection, Node 24 `node:test`.

**Spec:** `docs/superpowers/specs/2026-11-27-wordpress-pro-cms-design.md` (Approved, Section 5 Phase 3 + Section 9 Invariant 2)

## Global Constraints

- Zero `font-mono` and zero `tabular-nums` inside Admin components.
- `isEntityPublished(entity, now)` evaluates strictly in `Asia/Tehran` (`+03:30`) and honors `[publishAt, unpublishAt]` even when `publishStatus === 'published'`.
- Revisions obey rolling `localStorage` quota caps (`10` snapshots per `(entityKind, entityId)` and `60` total snapshots), stripping duplicate unchanged payloads.
- Custom scripts & custom CSS from `SiteScriptsConfig` NEVER execute on `/admin` routes so broken scripts can never lock operators out of the Admin Dashboard.
- Verification meta tags (`google`, `torob`, `emalls`, etc.) and clean `SeoHeadManager` updates clean up removed scripts/styles immediately when toggled off.

## Review Focus

- An item with `publishStatus: 'published'` AND an expired `unpublishAt` (`< now`) MUST disappear from Home, Shop, Search, Quiz, OriginalProducts, Brands, Sitemap, and Cart/Checkout.
- Adding a product to Cart before its `unpublishAt` expiry triggers clear removal/notice guard in `CartPage` & `CheckoutPage` if expired before checkout completes (and seeded demo cart checks publication state cleanly).
- Restoring a Revision automatically writes a safety backup Revision of the current state first so an accidental restore can also be undone.
- Toggling `scriptsEnabled = false` or deleting a custom CSS/HTML snippet removes previously injected DOM nodes cleanly via `data-bl-script` selectors without leaving stale tags behind.
- Conditional popup rules evaluate URL prefix, delay/scroll/exit-intent triggers, minimum cart value, and `once_session` / `once_day` caps independently per popup ID.

---

### Task 12: Tehran-Timezone Scheduled Publishing Engine & Storefront Enforcement

**Files:**
- Create: `src/services/scheduler.ts`
- Create: `src/components/admin/sections/AdminSchedulePanel.tsx`
- Modify: `src/components/admin/editors/AdminProductEditorPage.tsx`
- Modify: `src/components/admin/editors/AdminPostEditorPage.tsx`
- Modify: `src/components/admin/sections/AdminPagesPanel.tsx`
- Modify: `src/components/admin/sections/AdminAppearancePanels.tsx` (Hero slides & Promo banners scheduling controls)
- Modify: `src/components/home/*`, `src/pages/ShopPage.tsx`, `src/pages/BlogPage.tsx`, `src/pages/OriginalProductsPage.tsx`, `src/pages/BrandsPage.tsx`, `src/components/layout/SearchOverlay.tsx`, `src/components/quiz/RoutineQuizModal.tsx`, `src/pages/CartPage.tsx`, `src/pages/CheckoutPage.tsx`, `src/utils/seo.ts`
- Modify: `src/components/admin/adminMenu.ts` & `src/pages/AdminPage.tsx`
- Test: `tests/scheduler.test.mjs`

**Interfaces:**
- Consumes: `Product`, `BlogPost`, `CustomPage`, `HeroSlide`, `PromoBanner`, `SiteGeneralSettings`.
- Produces: `parseTehranIso(value)`, `isEntityPublished(item, nowDate?)`, `getPublishBadgeState(item, nowDate?)`, filtered selectors across Storefront & Cart, `/admin/growth/schedule` unified publication calendar/queue.

- [ ] **Step 1: Write failing unit tests for `Asia/Tehran` (`+03:30`) parsing, `draft`, `scheduled` before/after `publishAt`, `published` past `unpublishAt`, and legacy items with undefined `publishStatus` defaulting to published**

Create `tests/scheduler.test.mjs`.

- [ ] **Step 2: Run test to verify failure**

Run: `node --test tests/scheduler.test.mjs`
Expected: FAIL.

- [ ] **Step 3: Implement `services/scheduler.ts` and wire `isEntityPublished` across Storefront sections, Search, Cart/Checkout guards & `generateSitemapXml`**
- [ ] **Step 4: Add Schedule inputs (`publishStatus`, `publishAt`, `unpublishAt`) into Product, Post, Page, Hero Slide & Promo Banner editors + build `AdminSchedulePanel.tsx`**
- [ ] **Step 5: Run tests and `npm run build`**

Run: `node --test tests/scheduler.test.mjs` and `npm run build`
Expected: PASS and exit `0`.

---

### Task 13: Rolling Revision History & 1-Click Restore

**Files:**
- Create: `src/services/revisions.ts`
- Create: `src/components/admin/RevisionsModal.tsx`
- Modify: `src/stores/useOpsActivityStore.ts` (`revisions`, `saveRevision`, `restoreRevision` with safety snapshot & quota capping `10/60`)
- Modify: `src/components/admin/editors/AdminProductEditorPage.tsx`, `AdminPostEditorPage.tsx`, `AdminPagesPanel.tsx`, `AdminAppearancePanels.tsx` (History buttons opening `RevisionsModal`)
- Test: `tests/revisions.test.mjs`

**Interfaces:**
- Consumes: `RevisionSnapshot`, `useOpsActivityStore`, `useStorefrontStore`.
- Produces: `computeRevisionDiffSummary(prev, next)`, quota-safe `appendRevisionSnapshot(list, incoming)` (max 10 per entity, 60 global, skips identical snapshots), `RevisionsModal` component.

- [ ] **Step 1: Write failing tests for rolling cap enforcement (`<= 10` per target, `<= 60` total), identical-state deduplication, and safety snapshot creation before Restore**

Create `tests/revisions.test.mjs`.

- [ ] **Step 2: Run test to verify failure**

Run: `node --test tests/revisions.test.mjs`
Expected: FAIL.

- [ ] **Step 3: Implement `services/revisions.ts`, upgrade `useOpsActivityStore`, build `RevisionsModal.tsx`, and wire History buttons in Product/Post/Page/Appearance editors**
- [ ] **Step 4: Run tests and `npm run build`**

Run: `node --test tests/revisions.test.mjs` and `npm run build`
Expected: PASS and exit `0`.

---

### Task 14: Multi-Rule Conditional Popups & Floating Support Widget

**Files:**
- Create: `src/services/popupRules.ts`
- Modify: `src/components/layout/StorefrontOverlayManager.tsx` (evaluate conditional rules + exit-intent listener + scroll % listener + floating WhatsApp/support/form quick button)
- Modify: `src/components/admin/sections/AdminAppearancePanels.tsx` (Overlays view: manage Conditional Popups list + Floating Widget config while preserving backwards-compatible Welcome Popup fields)
- Test: `tests/popup-rules.test.mjs`

**Interfaces:**
- Consumes: `ConditionalPopupRule`, `FloatingWidgetConfig`, current route path, cart subtotal, session/local display frequency timestamps.
- Produces: `doesPopupMatchContext(rule, ctx)` pure matcher, runtime listeners in `StorefrontOverlayManager.tsx`, Floating Support Launcher UI.

- [ ] **Step 1: Write failing tests for `doesPopupMatchContext` (path scope prefix, minimum cart amount, schedule bounds, `once_session` / `once_day` frequency caps)**

Create `tests/popup-rules.test.mjs`.

- [ ] **Step 2: Run test to verify failure**

Run: `node --test tests/popup-rules.test.mjs`
Expected: FAIL.

- [ ] **Step 3: Implement `services/popupRules.ts`, update `StorefrontOverlayManager.tsx`, and build Admin controls in `AdminAppearancePanels.tsx`**
- [ ] **Step 4: Run tests and `npm run build`**

Run: `node --test tests/popup-rules.test.mjs` and `npm run build`
Expected: PASS and exit `0`.

---

### Task 15: Guarded Script/Pixel/Tag Injector & Live 404 Hit Monitor

**Files:**
- Create: `src/components/admin/sections/AdminScriptsPanel.tsx`
- Create: `src/components/admin/sections/Admin404MonitorPanel.tsx`
- Modify: `src/components/seo/SeoHeadManager.tsx` (managed DOM injection for Verification Meta, GTM, GA4, Clarity, Chat widget, Custom `<head>` / `<body>` snippets strictly when `!path.startsWith('/admin')` + clean unmount teardown)
- Modify: `src/components/admin/AdminSeoPanel.tsx`, `src/components/admin/adminMenu.ts`, `src/pages/AdminPage.tsx` (routes `/admin/seo/scripts`, `/admin/seo/404`)
- Test: `tests/scripts-injector-and-404.test.mjs`

**Interfaces:**
- Consumes: `SiteScriptsConfig`, `NotFoundLogEntry`, `RedirectRule`, `useOpsActivityStore`.
- Produces: `/admin/seo/scripts` & `/admin/seo/404` tabs/routes, DOM marker cleanup (`[data-bl-injected]`), 1-click `+ ریدایرکت ۳۰۱` pre-fill from 404 Monitor.

- [ ] **Step 1: Write failing tests for script tag descriptor generation (`gtmId`, `ga4Id`, `clarityId`, `verificationMeta`, admin-route exclusion) and 404 URL normalization**

Create `tests/scripts-injector-and-404.test.mjs`.

- [ ] **Step 2: Run test to verify failure**

Run: `node --test tests/scripts-injector-and-404.test.mjs`
Expected: FAIL.

- [ ] **Step 3: Implement `AdminScriptsPanel.tsx`, `Admin404MonitorPanel.tsx`, and Storefront-only DOM injection/teardown in `SeoHeadManager.tsx`**
- [ ] **Step 4: Run full test suite (`node --test tests/*.test.mjs`) and `npm run build`, then perform full End-to-End Live Browser QA across Desktop & Mobile**

Run: `node --test tests/*.test.mjs` and `npm run build`
Expected: Every test across Phases 1–3 PASSES, `tsc && vite build` exits `0`, zero console errors, zero `font-mono` / `tabular-nums` in Admin, and full Storefront/Admin regression verification succeeds.
