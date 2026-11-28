<?php

declare(strict_types=1);

namespace App\Http\Middleware;

use App\Models\CmsSetting;
use Closure;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Schema;
use Symfony\Component\HttpFoundation\Response;

final class MaintenanceModeMiddleware
{
    public function handle(Request $request, Closure $next): Response
    {
        if ($request->is('api/v1/health')
            || $request->is('api/v1/auth/*')
            || $request->is('api/v1/admin/*')
            || $request->is('up')) {
            return $next($request);
        }

        $user = $request->user() ?? \Illuminate\Support\Facades\Auth::guard('sanctum')->user();
        if ($user instanceof \App\Models\User && $user->isStaff()) {
            return $next($request);
        }

        if (! Schema::hasTable('cms_settings')) {
            return $next($request);
        }

        $setting = CmsSetting::query()->find('maintenanceMode');
        $payload = $setting?->payload;
        $enabled = is_array($payload) && array_key_exists('value', $payload)
            ? (bool) $payload['value']
            : false;

        if ($enabled) {
            $requestId = (string) ($request->attributes->get('request_id') ?? '');

            return response()->json([
                'type' => 'https://beautyland.ir/probs/maintenance-mode',
                'title' => 'Service Unavailable',
                'status' => 503,
                'detail' => 'فروشگاه موقتاً در حال بروزرسانی فنی است. لطفاً دقایقی دیگر تلاش کنید.',
                'instance' => '/'.ltrim($request->path(), '/'),
                'errors' => [],
                'request_id' => $requestId,
            ], 503, [
                'Content-Type' => 'application/problem+json',
                'Retry-After' => '300',
            ]);
        }

        return $next($request);
    }
}
