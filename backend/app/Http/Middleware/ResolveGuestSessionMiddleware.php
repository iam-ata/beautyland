<?php

declare(strict_types=1);

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Str;
use Symfony\Component\HttpFoundation\Response;

final class ResolveGuestSessionMiddleware
{
    public function handle(Request $request, Closure $next): Response
    {
        if ($request->user() === null) {
            $sanctumUser = Auth::guard('sanctum')->user();
            if ($sanctumUser !== null) {
                $request->setUserResolver(static fn () => $sanctumUser);
            }
        }

        $incoming = trim((string) $request->header('X-Guest-Token', ''));
        $token = preg_match('/^[A-Za-z0-9\-_]{16,80}$/', $incoming) === 1
            ? $incoming
            : (string) Str::uuid();

        $request->attributes->set('guest_token', $token);

        /** @var Response $response */
        $response = $next($request);
        $response->headers->set('X-Guest-Token', $token);

        return $response;
    }
}
