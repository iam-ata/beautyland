<?php

declare(strict_types=1);

use App\Http\Controllers\HealthController;
use App\Services\Seo\SeoService;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Route;
use Illuminate\Support\Facades\Storage;

Route::get('/sitemap.xml', [HealthController::class, 'sitemap']);
Route::get('/robots.txt', [HealthController::class, 'robots']);

Route::get('/storage/{path}', static function (string $path) {
    $clean = ltrim(str_replace('..', '', $path), '/');
    if ($clean === '' || ! Storage::disk('public')->exists($clean)) {
        abort(404);
    }

    return Storage::disk('public')->response($clean);
})->where('path', '.*');

Route::get('/', static function () {
    return response()->json([
        'service' => 'Beauty Land Cosmetic E-Commerce API v1',
        'status' => 'running',
        'docs' => '/api/v1/health',
    ]);
});

Route::fallback(static function (Request $request, SeoService $seoService) {
    $seoService->logNotFound($request->path(), $request->header('Referer'));

    return response()->json([
        'type' => 'https://beautyland.ir/probs/not-found',
        'title' => 'Not Found',
        'status' => 404,
        'detail' => 'صفحه یا مسیر مورد نظر یافت نشد.',
        'instance' => '/'.ltrim($request->path(), '/'),
    ], 404, ['Content-Type' => 'application/problem+json']);
});
