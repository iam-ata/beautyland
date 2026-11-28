<?php

declare(strict_types=1);

namespace App\Providers;

use App\Models\BlogPost;
use App\Models\Brand;
use App\Models\Category;
use App\Models\CmsSetting;
use App\Models\CtaTemplate;
use App\Models\CustomPage;
use App\Models\PaymentGateway;
use App\Models\Product;
use App\Models\RedirectRule;
use App\Models\SeoSetting;
use App\Models\ShippingCarrier;
use App\Observers\BootstrapCacheObserver;
use App\Services\Support\PersianDigitNormalizer;
use Illuminate\Cache\RateLimiting\Limit;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Events\QueryExecuted;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\RateLimiter;
use Illuminate\Support\ServiceProvider;
use Symfony\Component\HttpFoundation\Response;

final class AppServiceProvider extends ServiceProvider
{
    public function register(): void
    {
        //
    }

    public function boot(): void
    {
        Model::shouldBeStrict(! app()->isProduction());

        $this->registerObservers();
        $this->registerSlowQueryLogger();
        $this->registerRateLimiters();
    }

    private function registerObservers(): void
    {
        $models = [
            Category::class,
            Brand::class,
            Product::class,
            BlogPost::class,
            CustomPage::class,
            CtaTemplate::class,
            CmsSetting::class,
            SeoSetting::class,
            RedirectRule::class,
            PaymentGateway::class,
            ShippingCarrier::class,
        ];

        foreach ($models as $modelClass) {
            $modelClass::observe(BootstrapCacheObserver::class);
        }
    }

    private function registerSlowQueryLogger(): void
    {
        $rawThreshold = config('beautyland.slow_query_threshold_ms', 300);
        $thresholdMs = is_numeric($rawThreshold) ? (float) $rawThreshold : 300.0;

        DB::listen(static function (QueryExecuted $query) use ($thresholdMs): void {
            if ($query->time >= $thresholdMs) {
                Log::warning('Slow SQL query detected', [
                    'connection' => $query->connectionName,
                    'time_ms' => round($query->time, 2),
                    'sql' => $query->sql,
                ]);
            }
        });
    }

    private function registerRateLimiters(): void
    {
        $problemResponse = static function (Request $request, array $headers): Response {
            $requestId = (string) ($request->attributes->get('request_id') ?? '');
            $retryAfter = (string) ($headers['Retry-After'] ?? '60');

            return response()->json([
                'type' => 'https://beautyland.ir/probs/rate-limit-exceeded',
                'title' => 'Too Many Requests',
                'status' => 429,
                'detail' => 'تعداد درخواست‌های شما از حد مجاز فراتر رفته است. لطفاً کمی بعد تلاش کنید.',
                'instance' => '/'.ltrim($request->path(), '/'),
                'errors' => [],
                'request_id' => $requestId,
            ], 429, array_merge(
                ['Content-Type' => 'application/problem+json', 'Retry-After' => $retryAfter],
                $headers
            ));
        };

        RateLimiter::for('otp-request', static function (Request $request) use ($problemResponse): array {
            $mobile = PersianDigitNormalizer::normalizeMobile((string) $request->input('mobile', ''));
            $ip = (string) ($request->ip() ?? 'unknown');

            return [
                Limit::perMinute(5)->by('otp-mobile:'.$mobile.'|'.$ip)->response($problemResponse),
                Limit::perMinute(15)->by('otp-ip:'.$ip)->response($problemResponse),
            ];
        });

        RateLimiter::for('otp-verify', static function (Request $request) use ($problemResponse): Limit {
            $mobile = PersianDigitNormalizer::normalizeMobile((string) $request->input('mobile', ''));
            $ip = (string) ($request->ip() ?? 'unknown');

            return Limit::perMinute(10)->by('otp-verify:'.$mobile.'|'.$ip)->response($problemResponse);
        });

        RateLimiter::for('admin-login', static function (Request $request) use ($problemResponse): Limit {
            $identity = strtolower(trim((string) $request->input('identity', $request->input('username', ''))));
            $ip = (string) ($request->ip() ?? 'unknown');

            return Limit::perMinute(6)->by('admin-login:'.$identity.'|'.$ip)->response($problemResponse);
        });

        RateLimiter::for('checkout', static function (Request $request) use ($problemResponse): Limit {
            $user = $request->user();
            $guestToken = (string) ($request->attributes->get('guest_token') ?? $request->header('X-Guest-Token', ''));
            $ip = (string) ($request->ip() ?? 'unknown');
            $actor = $user !== null
                ? 'u:'.$user->id
                : ($guestToken !== '' ? 'g:'.$guestToken : 'ip:'.$ip);

            return Limit::perMinute(30)->by('checkout:'.$actor)->response($problemResponse);
        });

        RateLimiter::for('public-read', static function (Request $request) use ($problemResponse): Limit {
            $ip = (string) ($request->ip() ?? 'unknown');

            return Limit::perMinute(120)->by('read:'.$ip)->response($problemResponse);
        });

        RateLimiter::for('catalog-search', static function (Request $request) use ($problemResponse): Limit {
            $ip = (string) ($request->ip() ?? 'unknown');

            return Limit::perMinute(60)->by('search:'.$ip)->response($problemResponse);
        });

        RateLimiter::for('public-forms', static function (Request $request) use ($problemResponse): Limit {
            $ip = (string) ($request->ip() ?? 'unknown');

            return Limit::perMinute(10)->by('forms:'.$ip)->response($problemResponse);
        });

        RateLimiter::for('admin-write', static function (Request $request) use ($problemResponse): Limit {
            $user = $request->user();
            $ip = (string) ($request->ip() ?? 'unknown');

            return Limit::perMinute(120)->by('admin:'.($user !== null ? (string) $user->id : $ip))->response($problemResponse);
        });
    }
}
