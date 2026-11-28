<?php

declare(strict_types=1);

use App\Exceptions\ApiExceptionRenderer;
use App\Http\Middleware\AssignRequestId;
use App\Http\Middleware\AuthenticateApiKeyMiddleware;
use App\Http\Middleware\HandleRedirectsMiddleware;
use App\Http\Middleware\MaintenanceModeMiddleware;
use App\Http\Middleware\RequirePermissionMiddleware;
use App\Http\Middleware\RequireSpaClientMiddleware;
use App\Http\Middleware\ResolveGuestSessionMiddleware;
use App\Http\Middleware\SecurityHeadersMiddleware;
use Illuminate\Foundation\Application;
use Illuminate\Foundation\Configuration\Exceptions;
use Illuminate\Foundation\Configuration\Middleware;
use Illuminate\Http\Request;

return Application::configure(basePath: dirname(__DIR__))
    ->withRouting(
        web: __DIR__.'/../routes/web.php',
        api: __DIR__.'/../routes/api.php',
        commands: __DIR__.'/../routes/console.php',
        health: '/up',
    )
    ->withMiddleware(function (Middleware $middleware): void {
        if (env('AUTH_TOPOLOGY', 'spa_cookie') === 'spa_cookie') {
            $middleware->statefulApi();
        }

        $middleware->append([
            AssignRequestId::class,
            SecurityHeadersMiddleware::class,
            HandleRedirectsMiddleware::class,
        ]);

        $middleware->alias([
            'api.key' => AuthenticateApiKeyMiddleware::class,
            'permission' => RequirePermissionMiddleware::class,
            'guest.session' => ResolveGuestSessionMiddleware::class,
            'maintenance' => MaintenanceModeMiddleware::class,
            'spa.client' => RequireSpaClientMiddleware::class,
        ]);
    })
    ->withExceptions(function (Exceptions $exceptions): void {
        $exceptions->render(static function (\Throwable $e, Request $request) {
            if ($request->is('api/*') || $request->expectsJson()) {
                return app(ApiExceptionRenderer::class)->render($e, $request);
            }

            return null;
        });
    })->create();
