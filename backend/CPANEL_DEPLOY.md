# Beauty Land Cosmetic E-Commerce — Linux cPanel Deployment Runbook

## 1. Server Requirements (cPanel / EasyApache 4)
- **PHP:** 8.2 or 8.3 (`ea-php82` / `ea-php83`)
- **Required PHP Extensions:** `bcmath`, `ctype`, `curl`, `dom`, `exif`, `fileinfo`, `gd` (with WebP support), `intl`, `mbstring`, `openssl`, `pdo_mysql`, `sodium`, `tokenizer`, `xml`, `zip`
- **Database:** MySQL 8.0+ or MariaDB 10.4+ (`utf8mb4_unicode_ci`)

## 2. Recommended Directory Layout on Shared Hosting
Place the Laravel core **outside** `public_html` so `.env` and `vendor/` are never web-accessible:
```
/home/<cpanel_user>/beautyland-backend/      <-- App root (.env, app/, vendor/, storage/)
/home/<cpanel_user>/public_html/api-bridge/ <-- Symlinked to beautyland-backend/public OR public_html points to public/
```
If deploying the SPA build + Laravel API on the same domain, map `/api/*`, `/sanctum/*`, `/sitemap.xml`, `/robots.txt`, and `/storage/*` to `public/index.php` or host the API on `api.yourdomain.ir` with `DocumentRoot = /home/<user>/beautyland-backend/public`.

## 3. Initial Provisioning Commands
```bash
cd /home/<cpanel_user>/beautyland-backend
cp .env.example .env
# Edit .env: set APP_ENV=production, APP_DEBUG=false, DB_*, FRONTEND_URL, SANCTUM_STATEFUL_DOMAINS, ADMIN_INITIAL_PASSWORD
composer install --no-dev --optimize-autoloader --no-interaction
php artisan key:generate
php artisan storage:link
php artisan migrate --force
php artisan db:seed --force   # Requires ADMIN_INITIAL_PASSWORD set in .env
php artisan optimize
```

## 4. Database Queue & Priority Worker Cron (No Supervisor Needed on cPanel)
In **cPanel -> Cron Jobs**, add these entries:

1. **High/Default/Low Priority Queue Drain (Every Minute):**
```cron
* * * * * /usr/local/bin/ea-php82 /home/<cpanel_user>/beautyland-backend/artisan queue:work database --queue=high,default,low --stop-when-empty --max-time=50 --tries=3 >> /home/<cpanel_user>/beautyland-backend/storage/logs/queue.log 2>&1
```

2. **Laravel Scheduler (Reservation Expiry, Payment Reconciliation, Token Prune, Daily Accounting Rollup):**
```cron
* * * * * /usr/local/bin/ea-php82 /home/<cpanel_user>/beautyland-backend/artisan schedule:run >> /dev/null 2>&1
```

## 5. Security Checklist Before Go-Live
- Verify `.env` has `APP_DEBUG=false`, `APP_ENV=production`, `QUEUE_CONNECTION=database`, `HASH_DRIVER=argon2id`.
- Remove/rotate initial `ADMIN_INITIAL_PASSWORD` from `.env` after seeding staff accounts.
- Confirm `/sitemap.xml`, `/robots.txt`, and `/api/v1/health` return `200 OK`.
- Verify `curl -I https://api.yourdomain.ir/.env` returns `403` or `404`.
