<?php

declare(strict_types=1);

namespace App\Services\Seo;

use App\Models\BlogPost;
use App\Models\Category;
use App\Models\CustomPage;
use App\Models\MediaAsset;
use App\Models\NotFoundLog;
use App\Models\Product;
use App\Models\SeoSetting;
use App\Observers\BootstrapCacheObserver;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\DB;

final class SeoService
{
    public function generateSitemapXml(string $baseUrl): string
    {
        /** @var string $xml */
        $xml = Cache::remember(BootstrapCacheObserver::KEY_SITEMAP_XML, 3600, static function () use ($baseUrl): string {
            $origin = rtrim($baseUrl, '/');
            $urls = [];

            foreach (['/', '/shop', '/brands', '/blog', '/about', '/contact', '/routine', '/original-products'] as $staticPath) {
                $urls[] = ['loc' => $origin.$staticPath, 'priority' => $staticPath === '/' ? '1.0' : '0.8'];
            }

            foreach (Product::query()->published()->orderBy('id')->get(['slug', 'updated_at']) as $product) {
                $urls[] = [
                    'loc' => $origin.'/product/'.$product->slug,
                    'lastmod' => $product->updated_at?->toAtomString(),
                    'priority' => '0.9',
                ];
            }

            foreach (Category::query()->where('publish_status', 'published')->orderBy('id')->get(['slug', 'updated_at']) as $cat) {
                $urls[] = [
                    'loc' => $origin.'/shop?category='.$cat->slug,
                    'lastmod' => $cat->updated_at?->toAtomString(),
                    'priority' => '0.7',
                ];
            }

            foreach (BlogPost::query()->where('publish_status', 'published')->orderBy('id')->get(['slug', 'updated_at']) as $post) {
                $urls[] = [
                    'loc' => $origin.'/blog/'.$post->slug,
                    'lastmod' => $post->updated_at?->toAtomString(),
                    'priority' => '0.7',
                ];
            }

            foreach (CustomPage::query()->where('status', 'published')->orderBy('id')->get(['slug', 'updated_at']) as $page) {
                $urls[] = [
                    'loc' => $origin.'/page/'.$page->slug,
                    'lastmod' => $page->updated_at?->toAtomString(),
                    'priority' => '0.6',
                ];
            }

            $lines = ['<?xml version="1.0" encoding="UTF-8"?>', '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">'];
            foreach ($urls as $item) {
                $lines[] = '  <url>';
                $lines[] = '    <loc>'.htmlspecialchars($item['loc'], ENT_XML1 | ENT_QUOTES, 'UTF-8').'</loc>';
                if (isset($item['lastmod'])) {
                    $lines[] = '    <lastmod>'.$item['lastmod'].'</lastmod>';
                }
                $lines[] = '    <priority>'.$item['priority'].'</priority>';
                $lines[] = '  </url>';
            }
            $lines[] = '</urlset>';

            return implode("\n", $lines);
        });

        return $xml;
    }

    public function buildRobotsTxt(string $baseUrl): string
    {
        $origin = rtrim($baseUrl, '/');
        $robotsRow = SeoSetting::query()->find('robots') ?? SeoSetting::query()->find('global');
        $payload = is_array($robotsRow?->payload) ? $robotsRow->payload : [];

        $disallow = ['/admin', '/checkout', '/cart', '/profile', '/api/'];
        if (isset($payload['disallowPaths']) && is_array($payload['disallowPaths'])) {
            $custom = array_values(array_filter($payload['disallowPaths'], 'is_string'));
            if ($custom !== []) {
                $disallow = $custom;
            }
        }

        $lines = ['User-agent: *'];
        foreach ($disallow as $path) {
            $lines[] = 'Disallow: '.str_replace(["\r", "\n"], '', $path);
        }
        $lines[] = '';
        $lines[] = 'Sitemap: '.$origin.'/sitemap.xml';

        return implode("\n", $lines)."\n";
    }

    public function logNotFound(string $path, ?string $referrer): void
    {
        $normalized = '/'.trim(substr(strtok($path, '?') ?: $path, 0, 250), '/');
        $safeReferrer = $referrer !== null ? substr((string) (strtok($referrer, '?') ?: $referrer), 0, 500) : null;
        $nowLabel = now()->format('Y-m-d H:i:s');

        DB::transaction(static function () use ($normalized, $safeReferrer, $nowLabel): void {
            $existing = NotFoundLog::query()->where('path', $normalized)->lockForUpdate()->first();
            if ($existing !== null) {
                $existing->hits += 1;
                $existing->last_hit_at = $nowLabel;
                if ($safeReferrer !== null && $safeReferrer !== '') {
                    $existing->last_referrer = $safeReferrer;
                }
                $existing->save();
            } else {
                NotFoundLog::query()->create([
                    'path' => $normalized,
                    'hits' => 1,
                    'first_hit_at' => $nowLabel,
                    'last_hit_at' => $nowLabel,
                    'last_referrer' => $safeReferrer,
                ]);
            }
        });
    }

    /**
     * @return array<string, mixed>
     */
    public function audit(): array
    {
        $productsMissingSeo = [];
        foreach (Product::query()->published()->get(['id', 'slug', 'title', 'seo_meta']) as $product) {
            $meta = is_array($product->seo_meta) ? $product->seo_meta : [];
            if (empty($meta['metaTitle']) || empty($meta['metaDescription'])) {
                $productsMissingSeo[] = [
                    'id' => $product->id,
                    'slug' => $product->slug,
                    'title' => $product->title,
                ];
            }
        }

        $postsMissingSeo = [];
        foreach (BlogPost::query()->where('publish_status', 'published')->get(['id', 'slug', 'title', 'seo_meta']) as $post) {
            $meta = is_array($post->seo_meta) ? $post->seo_meta : [];
            if (empty($meta['metaTitle']) || empty($meta['metaDescription'])) {
                $postsMissingSeo[] = [
                    'id' => $post->id,
                    'slug' => $post->slug,
                    'title' => $post->title,
                ];
            }
        }

        $mediaMissingAltCount = MediaAsset::query()
            ->where(static function ($q): void {
                $q->whereNull('alt_text')->orWhere('alt_text', '');
            })
            ->count();

        $topNotFound = NotFoundLog::query()
            ->orderByDesc('hits')
            ->limit(20)
            ->get(['id', 'path', 'hits', 'last_hit_at', 'last_referrer']);

        $totalIssues = count($productsMissingSeo) + count($postsMissingSeo) + $mediaMissingAltCount;

        return [
            'score' => max(0, 100 - min(95, $totalIssues * 3)),
            'products_missing_seo' => $productsMissingSeo,
            'posts_missing_seo' => $postsMissingSeo,
            'media_missing_alt_count' => $mediaMissingAltCount,
            'top_not_found_logs' => $topNotFound->toArray(),
        ];
    }
}
