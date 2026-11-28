<?php

declare(strict_types=1);

namespace App\Http\Middleware;

use App\Models\RedirectRule;
use App\Observers\BootstrapCacheObserver;
use Closure;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;
use Symfony\Component\HttpFoundation\Response;

final class HandleRedirectsMiddleware
{
    public function handle(Request $request, Closure $next): Response
    {
        if (! in_array($request->method(), ['GET', 'HEAD'], true) || $request->is('api/*')) {
            return $next($request);
        }

        if (! Schema::hasTable('redirect_rules')) {
            return $next($request);
        }

        $normalized = '/'.trim($request->path(), '/');
        if ($normalized === '//') {
            $normalized = '/';
        }

        /** @var array<string, array{id: int, to_path: string, status_code: int}> $rules */
        $rules = Cache::remember(BootstrapCacheObserver::KEY_REDIRECTS_ACTIVE, 300, static function (): array {
            /** @var array<string, array{id: int, to_path: string, status_code: int}> $map */
            $map = [];
            foreach (RedirectRule::query()->where('active', true)->get(['id', 'from_path', 'to_path', 'status_code']) as $rule) {
                $from = '/'.trim($rule->from_path, '/');
                $map[$from === '//' ? '/' : $from] = [
                    'id' => $rule->id,
                    'to_path' => $rule->to_path,
                    'status_code' => $rule->status_code,
                ];
            }

            return $map;
        });

        if (! isset($rules[$normalized])) {
            return $next($request);
        }

        $match = $rules[$normalized];
        if (! $this->isSafeRedirectTarget($match['to_path'], $request)) {
            return $next($request);
        }

        DB::table('redirect_rules')->where('id', $match['id'])->increment('hits');

        $status = in_array($match['status_code'], [301, 302, 307, 308], true) ? $match['status_code'] : 301;

        return redirect($match['to_path'], $status);
    }

    private function isSafeRedirectTarget(string $target, Request $request): bool
    {
        if (str_starts_with($target, '/') && ! str_starts_with($target, '//')) {
            return true;
        }

        $parsed = parse_url($target);
        if (! is_array($parsed) || ! isset($parsed['scheme'], $parsed['host'])) {
            return false;
        }

        $scheme = strtolower($parsed['scheme']);
        if (! in_array($scheme, ['http', 'https'], true)) {
            return false;
        }

        return strtolower($parsed['host']) === strtolower($request->getHost());
    }
}
