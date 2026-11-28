# Phase 2: Woo Pro Operations (Bulk Edit & CSV/JSON Import-Export), Custom Forms, Webhooks & Multi-User RBAC + Audit Log Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Deliver high-speed Store & CMS batch operations (Bulk Edit + CSV UTF-8 BOM / JSON Import-Export across Products, Categories, Blog Posts, Brands, Customers, Coupons, and Orders), Visual Form Builder with per-form submissions inbox, Event-Driven Webhook Engine with customizable output formats & delivery logs, and Full Multi-User Staff RBAC + Customer Management + Activity Audit Log.

**Architecture:** Build pure tested TypeScript service modules (`src/services/csvCodec.ts`, `src/services/bulkEdit.ts`, `src/services/webhooks.ts`, `src/services/rbac.ts`), extend `useStorefrontStore` (`customForms`, `formSubmissions`, `webhooks`, `managedUsers`, `roles`, `customerRequest`), store logs cleanly in `useOpsActivityStore` (`webhookLogs` capped at 150, `auditLogs` capped at 300), and enforce RBAC consistently across `AdminGate.tsx`, `AdminLayout.tsx`, and `AdminPage.tsx`.

**Tech Stack:** React 18, TypeScript 5.5, Zustand 4.5, Web Crypto SHA-256 (`crypto.subtle` with fallback), Fetch API, Node 24 `node:test`.

**Spec:** `docs/superpowers/specs/2026-11-27-wordpress-pro-cms-design.md` (Approved, Section 5 Phase 2 + Section 9 Invariants 1, 4, 6, 7)

## Global Constraints

- Zero `font-mono` and zero `tabular-nums` inside Admin components.
- All CSV exports emit `\uFEFF` UTF-8 BOM so Persian text renders cleanly in Excel; CSV parser handles quoted newlines, escaped `""`, and malformed-row errors cleanly.
- Bulk price/stock mutations automatically cascade into `volumes[].price`, `volumes[].stock`, and `shades[].stock` and recompute parent `stockCount` & `inStock`.
- Products CSV updates preserve omitted `shades`/`volumes`/`images` arrays unless explicitly supplied. Orders CSV inserts historical order records (`source: 'import'`) WITHOUT decrementing live warehouse inventory.
- `AdminGate` rejects `"any passcode >= 4"` wildcard bypasses and unauthenticated demo quick-login; authenticates active `ManagedUser (kind: 'staff', status: 'active')` accounts (default seeded `super_admin` `adm-1` uses `beautyland-admin`).
- Legacy `importSnapshotJson` keeps existing staff RBAC accounts unless `"includeUsersAndRoles"` is explicitly opted in.

## Review Focus

- Multi-line quoted Persian descriptions/HTML inside CSV export/import round-trip cleanly without splitting rows or dropping quotes.
- Product CSV update missing `shades` or `images` columns does NOT wipe existing `shades` or `images` on matched slugs.
- Brand CSV import/export matches via `id`/`slug` fallback to `name`/`nameEn` cleanly even for seeded brands originally lacking `id`.
- Webhook dispatch never throws unhandled promise rejections when a third-party endpoint lacks CORS headers or times out — records `simulated_cors` or `failed` with exact payload & diagnostics.
- Suspended staff or customer accounts are immediately blocked from logging in (`AdminGate` and `LoginPage`), and a non-`super_admin` user visiting `/admin/users` or `/admin/accounting` via URL sees an explicit permission guard instead of privileged UI.

---

### Task 7: CSV (UTF-8 BOM) & JSON Multi-Entity Codec + Unified Import/Export UI

**Files:**
- Create: `src/services/csvCodec.ts`
- Create: `src/services/entityExportImport.ts`
- Create: `src/components/admin/AdminImportExportModal.tsx`
- Create: `src/components/admin/sections/AdminImportExportPanel.tsx`
- Modify: `src/types/index.ts` (optional `id`/`slug` on `BrandItem`, `source?: 'checkout' | 'import'` on `AdminOrder`)
- Modify: `src/components/admin/adminMenu.ts` & `src/pages/AdminPage.tsx`
- Test: `tests/csv-import-export.test.mjs`

**Interfaces:**
- Consumes: `useStorefrontStore` (`products`, `categories`, `blogPosts`, `brands`, `coupons`, `orders`, `managedUsers`, `customerNotes`, `formSubmissions`).
- Produces: `parseCsvText(raw)`, `serializeCsvRows(headers, rows)`, `exportEntityDataset(kind, format, records)`, `previewEntityImport(kind, format, raw, mode)`, `/admin/tools/import-export`, reusable `AdminImportExportModal`.

- [ ] **Step 1: Write failing unit tests for RFC-4180 Persian CSV escaping/parsing, omitted product nested array preservation, brand matching, and order non-decrementing import**

Create `tests/csv-import-export.test.mjs`.

- [ ] **Step 2: Run test to verify failure**

Run: `node --test tests/csv-import-export.test.mjs`
Expected: FAIL.

- [ ] **Step 3: Implement `csvCodec.ts`, `entityExportImport.ts`, `AdminImportExportModal.tsx`, and `AdminImportExportPanel.tsx`**

Include Sample Template downloads, Format selection (`CSV اکسل` vs `JSON`), Conflict mode (`به‌روزرسانی هم‌کلید`, `رد کردن تکراری‌ها`, `افزودن رونوشت`), Dry-run validation preview table, and Commit summary toast + audit logging.

- [ ] **Step 4: Run tests and `npm run build`**

Run: `node --test tests/csv-import-export.test.mjs` and `npm run build`
Expected: PASS and exit `0`.

---

### Task 8: Multi-Select Bulk Edit Engine & Toolbars (Products, Categories, Posts, Brands, Orders, Coupons)

**Files:**
- Create: `src/services/bulkEdit.ts`
- Create: `src/components/admin/BulkActionToolbar.tsx`
- Modify: `src/components/admin/AdminCatalogPanel.tsx` (Products, Categories, Brands, Blog Posts bulk selection + bulk edit modal + quick inline Import/Export triggers)
- Modify: `src/components/admin/AdminSalesPanel.tsx` (Orders & Coupons bulk selection + batch status/export/trash)
- Test: `tests/bulk-edit.test.mjs`

**Interfaces:**
- Consumes: `Product`, `Category`, `BlogPost`, `BrandItem`, `AdminOrder`, `CouponRule`.
- Produces: `applyProductBulkPatch(products, selectedIds, patch)` (cascading `%` / fixed price adjustments into `volumes[].price` and stock adjustments into `volumes[].stock` / `shades[].stock` + recalculating parent `stockCount`), batch updaters for categories/posts/brands/coupons/orders.

- [ ] **Step 1: Write failing tests for variable-volume `%` price cascade, variant stock sum calculation, and category/post bulk transitions**

Create `tests/bulk-edit.test.mjs`.

- [ ] **Step 2: Run test to verify failure**

Run: `node --test tests/bulk-edit.test.mjs`
Expected: FAIL.

- [ ] **Step 3: Implement `bulkEdit.ts`, `BulkActionToolbar.tsx`, and wire multi-select bulk modals into `AdminCatalogPanel.tsx` & `AdminSalesPanel.tsx`**

Provide Select All / Clear Selection bars, Bulk Price/Discount/Category/Stock modal for products, Bulk Category/Status/Delete for posts & categories & brands, and Bulk Order Status / CSV Export for orders.

- [ ] **Step 4: Run tests and `npm run build`**

Run: `node --test tests/bulk-edit.test.mjs` and `npm run build`
Expected: PASS and exit `0`.

---

### Task 9: Custom Form Builder, Dynamic Embeds & Unified Form Submissions Inbox

**Files:**
- Create: `src/components/common/DynamicFormRenderer.tsx`
- Create: `src/pages/FormPage.tsx`
- Create: `src/components/admin/sections/AdminFormsPanel.tsx`
- Modify: `src/components/common/ContactSection.tsx` (preserve exact UI layout while bridging into `'contact'` form submissions + webhook dispatch)
- Modify: `src/components/common/RichContentRenderer.tsx` (render `[form:slug]` shortcodes cleanly)
- Modify: `src/components/cms/PageTemplateRenderer.tsx` & `src/components/admin/sections/AdminPagesPanel.tsx` (add `PageBlockType = 'form'`)
- Modify: `src/App.tsx` (`/form/<slug>` route), `src/components/admin/adminMenu.ts`, `src/pages/AdminPage.tsx` (`/admin/forms` + `/admin/inbox` unified link)

**Interfaces:**
- Consumes: `CustomFormDefinition`, `CustomFormField`, `FormSubmission`, `useStorefrontStore`.
- Produces: Multi-type Form Builder UI, `/form/<slug>` page, `[form:slug]` renderer, `'form'` page-builder block, unified submissions inspector with CSV/JSON export & status tracking.

- [ ] **Step 1: Implement `DynamicFormRenderer.tsx`, `FormPage.tsx`, and add `[form:slug]` + `PageBlockType = 'form'` support**
- [ ] **Step 2: Bridge `ContactSection.tsx` & legacy `contactSubmissions` cleanly into built-in `slug: 'contact'` `CustomFormDefinition` (`INITIAL_CUSTOM_FORMS`)**
- [ ] **Step 3: Build `AdminFormsPanel.tsx` (Form Designer + Field Drag/Reorder + Webhook binding + Per-Form Inbox & CSV/JSON Export) and register `/admin/forms`**
- [ ] **Step 4: Run `npm run build` and verify cleanly**

Run: `npm run build`
Expected: `tsc && vite build` passes cleanly.

---

### Task 10: Event-Driven Webhook Engine, Payload Templates, Delivery Logs & Storefront Event Hooks

**Files:**
- Create: `src/services/webhooks.ts`
- Create: `src/components/admin/sections/AdminWebhooksPanel.tsx`
- Modify: `src/stores/useStorefrontStore.ts` (emit events on order create/status change, low stock `<=5`, stock alert ready, form submit, review/question submit, post publish, category/user create)
- Modify: `src/components/admin/adminMenu.ts` & `src/pages/AdminPage.tsx`
- Test: `tests/webhooks.test.mjs`

**Interfaces:**
- Consumes: `WebhookEndpoint`, `WebhookEventType`, `WebhookDeliveryLog`, `useOpsActivityStore`.
- Produces: `buildWebhookPayload(endpoint, event, rawData)` supporting `'standard_json' | 'flat_json' | 'custom_fields'` & `includedSections` filters, `signWebhookPayload(secret, bodyJson)`, `dispatchWebhookEvent(event, rawData)` with live `fetch()` + `simulated_cors` fallback diagnostics + retry helper, and `/admin/tools/webhooks` management UI.

- [ ] **Step 1: Write failing tests for payload presets (`standard_json`, `flat_json`, `custom_fields`), field section filtering, signature header generation, and CORS fallback logging**

Create `tests/webhooks.test.mjs`.

- [ ] **Step 2: Run test to verify failure**

Run: `node --test tests/webhooks.test.mjs`
Expected: FAIL.

- [ ] **Step 3: Implement `services/webhooks.ts`, `AdminWebhooksPanel.tsx`, and hook event emitters across store mutations**

Include Test Ping button, live JSON Payload Previewer for any sample event, custom headers key/value list, HMAC/Bearer token config, Retry failed deliveries, and Export Webhook Logs (`JSON` / `CSV`).

- [ ] **Step 4: Run tests and `npm run build`**

Run: `node --test tests/webhooks.test.mjs` and `npm run build`
Expected: PASS and exit `0`.

---

### Task 11: Multi-User Admin, Granular RBAC, Strict Login Enforcement & Activity Audit Log

**Files:**
- Create: `src/services/rbac.ts`
- Create: `src/components/admin/sections/AdminUsersRolesPanel.tsx`
- Create: `src/components/admin/sections/AdminAuditLogPanel.tsx`
- Modify: `src/stores/useAuthStore.ts`
- Modify: `src/components/admin/AdminGate.tsx`
- Modify: `src/pages/LoginPage.tsx`
- Modify: `src/components/admin/AdminLayout.tsx`
- Modify: `src/pages/AdminPage.tsx`
- Modify: `src/components/admin/adminMenu.ts`
- Modify: `src/components/admin/AdminCustomersPanel.tsx` (`tools-backup` import/reset options: preserve RBAC staff accounts by default unless `includeUsersAndRoles` is checked)
- Test: `tests/rbac-auth.test.mjs`

**Interfaces:**
- Consumes: `AdminRoleDefinition`, `AdminPermission`, `ManagedUser`, `AuditLogEntry`, `useOpsActivityStore`.
- Produces: `resolveUserPermissions(user, roles)`, `hasPermission(perms, required)`, `canAccessAdminRoute(perms, routeKey)`, `authenticateStaffCredentials(users, identifier, passcode)`, `syncCustomerOnOtpLogin(...)`, UI panels `/admin/users`, `/admin/roles`, `/admin/tools/audit`.

- [ ] **Step 1: Write failing tests for role permission resolution, custom overrides, suspended user blocking, `AdminGate` credential checking (no wildcard bypass), and route authorization guards**

Create `tests/rbac-auth.test.mjs`.

- [ ] **Step 2: Run test to verify failure**

Run: `node --test tests/rbac-auth.test.mjs`
Expected: FAIL.

- [ ] **Step 3: Implement `services/rbac.ts`, upgrade `useAuthStore.ts`, `AdminGate.tsx`, `LoginPage.tsx`, `AdminLayout.tsx`, and `AdminPage.tsx`**

Enforce active RBAC verification at `AdminGate`, filter sidebar menu groups per user permissions, show clear Forbidden notice inside `AdminPage` for unauthorized direct paths, auto-sync/provision customers on OTP login while rejecting suspended users, and record `AuditLogEntry` events across CRUD, bulk ops, login, imports, exports, and role changes.

- [ ] **Step 4: Build `AdminUsersRolesPanel.tsx` & `AdminAuditLogPanel.tsx` and wire `/admin/users`, `/admin/roles`, `/admin/tools/audit`**
- [ ] **Step 5: Run all Phase 2 tests and `npm run build` + Phase 2 Live Browser QA**

Run: `node --test tests/*.test.mjs` and `npm run build`
Expected: Zero errors, all Phase 1 + Phase 2 tests and build pass cleanly, verified via Chromium live QA.
