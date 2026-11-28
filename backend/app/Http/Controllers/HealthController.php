<?php

declare(strict_types=1);

namespace App\Http\Controllers;

use App\Services\Seo\SeoService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Response;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\DB;

final class HealthController extends Controller
{
    public function __construct(
        private readonly SeoService $seoService,
    ) {
    }

    public function health(): JsonResponse
    {
        $dbOk = true;
        $cacheOk = true;

        try {
            DB::select('SELECT 1');
        } catch (\Throwable) {
            $dbOk = false;
        }

        try {
            Cache::put('health:probe', '1', 10);
            $cacheOk = Cache::get('health:probe') === '1';
        } catch (\Throwable) {
            $cacheOk = false;
        }

        $status = ($dbOk && $cacheOk) ? 200 : 503;

        return response()->json([
            'status' => $status === 200 ? 'ok' : 'degraded',
            'checks' => [
                'database' => $dbOk,
                'cache' => $cacheOk,
            ],
            'timestamp' => now()->toAtomString(),
        ], $status);
    }

    public function sitemap(Request $request): Response
    {
        $xml = $this->seoService->generateSitemapXml($request->getSchemeAndHttpHost());

        return response($xml, 200, ['Content-Type' => 'application/xml; charset=UTF-8']);
    }

    public function robots(Request $request): Response
    {
        $txt = $this->seoService->buildRobotsTxt($request->getSchemeAndHttpHost());

        return response($txt, 200, ['Content-Type' => 'text/plain; charset=UTF-8']);
    }
}
