<?php

declare(strict_types=1);

namespace App\Http\Middleware;

use Closure;
use Illuminate\Auth\AuthenticationException;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;
use Symfony\Component\HttpKernel\Exception\AccessDeniedHttpException;

final class RequirePermissionMiddleware
{
    public function handle(Request $request, Closure $next, string $permissions): Response
    {
        $user = $request->user();
        if ($user === null) {
            throw new AuthenticationException('Unauthenticated.');
        }

        if (! $user->isStaff()) {
            throw new AccessDeniedHttpException('Access restricted to active staff accounts.');
        }

        $candidates = array_values(array_filter(explode('|', $permissions), static fn (string $p): bool => $p !== ''));
        foreach ($candidates as $permission) {
            if ($user->hasPermission($permission)) {
                return $next($request);
            }
        }

        throw new AccessDeniedHttpException('Insufficient permissions for this operation.');
    }
}
