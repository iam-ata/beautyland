<?php

declare(strict_types=1);

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

final class RequireSpaClientMiddleware
{
    public function handle(Request $request, Closure $next): Response
    {
        $expectedRaw = config('beautyland.spa_client_key', '');
        $expected = is_string($expectedRaw) ? $expectedRaw : '';
        if ($expected === '') {
            return $next($request);
        }

        $provided = (string) $request->header('X-SPA-Client', '');
        if ($provided === '' || ! hash_equals($expected, $provided)) {
            $requestId = (string) ($request->attributes->get('request_id') ?? '');

            return response()->json([
                'type' => 'https://beautyland.ir/probs/invalid-spa-client',
                'title' => 'Forbidden Client',
                'status' => 403,
                'detail' => 'کلید کلاینت SPA معتبر نیست.',
                'instance' => '/'.ltrim($request->path(), '/'),
                'errors' => [],
                'request_id' => $requestId,
            ], 403, ['Content-Type' => 'application/problem+json']);
        }

        return $next($request);
    }
}
