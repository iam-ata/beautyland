# Beauty Land — فروشگاه تخصصی لوازم آرایشی و مراقبت پوست (Full-Stack E-Commerce + CMS)

پلتفرم فروشگاه اینترنتی **بیوتی لند** شامل رابط کاربری **React 18 + TypeScript + Vite + Zustand** و هسته سمت سرور **Laravel 12 REST API v1 (PHP 8.2+)** متصل به دیتابیس رابطه‌ای (PostgreSQL / MySQL / SQLite).

---

## معماری سیستم

- **Frontend (`src/`):** React 18، TypeScript Strict، Tailwind CSS، Zustand Stores متصل به REST API (`/api/v1/*`)، اعتبارسنجی دقیق فرم‌های فارسی (موبایل `09xxxxxxxxx` و کد پستی ۱۰ رقمی غیرفرضی)، احراز هویت واقعی OTP ۶ رقمی مشتریان و ورود همکاران RBAC.
- **Backend (`backend/`):** Laravel 12 Strict PHP 8.2+ (`declare(strict_types=1)`، PHPStan Level 8، Pint)، قفل موجودی (`InventoryLockService`) با جلوگیری از Race Condition و Oversell، محاسبه سروری قیمت/مالیات/کد تخفیف/حمل‌ونقل، `Idempotency-Key` در Checkout، درگاه پرداخت Strategy/Factory + Circuit Breaker، گزارش سود و زیان (`AccountingReportService`)، و ماژول‌های CMS/SEO/Webhook/AuditLog/API Keys.
- **Deploy Ready:** آماده برای استقرار خودکار **Vercel (۲ پروژه روی یک اکانت رایگان + Neon PostgreSQL)** و همچنین هاست‌های **Linux cPanel** ([backend/CPANEL_DEPLOY.md](backend/CPANEL_DEPLOY.md)).

---

## استقرار روی Vercel + GitHub + دیتابیس ابری رایگان (Neon Postgres)

این مخزن به صورت Monorepo دو قسمتی روی Vercel راه‌اندازی می‌شود تا با هر `git push` هم فرانت‌اند و هم بک‌اند خودکار آپدیت شوند:

### ۱) ساخت دیتابیس رایگان Neon PostgreSQL و پروژه بک‌اند (`beautyland-api`)
1. در Vercel روی **Add New → Project** بزنید و همین مخزن را Import کنید.
2. **Root Directory** را روی `backend` تنظیم کنید (تنظیمات `backend/vercel.json` و `backend/api/index.php` به‌طور خودکار فعال می‌شوند).
3. از بخش **Storage / Marketplace** داخل پروژه، **Neon Postgres (Free)** را وصل کنید تا متغیر `DATABASE_URL` / `POSTGRES_URL` به‌صورت خودکار اضافه شود.
4. در **Environment Variables** بک‌اند موارد زیر را قرار دهید:
   - `APP_KEY`: خروجی `php artisan key:generate --show` (یک رشته `base64:...`)
   - `ADMIN_INITIAL_PASSWORD`: گذرواژه دلخواه و قوی برای اولین ورود مدیرکل
5. در GitHub زیر بخش `Settings → Secrets and variables → Actions` دو سکرت `DATABASE_URL` و `ADMIN_INITIAL_PASSWORD` را ثبت کنید و از تب **Actions → Database Migrate & Seed (Cloud DB) → Run workflow** دیتابیس را یک‌بار Migrate و Seed کنید.

### ۲) ساخت پروژه فرانت‌اند (`beautyland-web`)
1. مجدداً در Vercel روی **Add New → Project** بزنید و همین مخزن را Import کنید.
2. **Root Directory** را روی ریشه (`.`) بگذارید (فریم‌ورک `Vite` و فایل `vercel.json` خودکار شناسایی می‌شوند).
3. در **Environment Variables** اضافه کنید:
   - `VITE_API_ENABLED` = `true`
   - `VITE_AUTH_TOPOLOGY` = `api_bearer`
   - `VITE_API_BASE_URL` = `https://<نام-پروژه-بکند>.vercel.app/api/v1`
4. دکمه **Deploy** را بزنید. از این پس با هر `git push` به `main` هر دو پروژه اتوماتیک آپدیت می‌شوند.

---

## راه‌اندازی محلی (Local Full-Stack Setup)

### ۱) بک‌اند (Laravel + SQLite/MySQL)

```bash
cd backend
composer install
cp .env.example .env
php artisan key:generate
# مقدار ADMIN_INITIAL_PASSWORD را در backend/.env تنظیم کنید
php artisan migrate --seed
php artisan storage:link
php artisan serve --port=8000
```

### ۲) فرانت‌اند (Vite Dev Server)

```bash
npm install
cp .env.example .env
npm run dev
```

پروکسی `vite.config.ts` درخواست‌های `/api/*`، `/sanctum/*` و `/storage/*` را به‌صورت خودکار به `http://127.0.0.1:8000` هدایت می‌کند (`http://localhost:3000`).

---

## تست و کنترل کیفیت (CI Parity)

```bash
npx tsc --noEmit
npm run build
node --test tests/*.test.mjs

cd backend
php vendor/bin/pint --test
php vendor/bin/phpstan analyse --no-progress --memory-limit=1G
php artisan test --testsuite=Unit,Feature
php artisan test --testsuite=Stress
```
