<?php

declare(strict_types=1);

namespace App\Services\Search;

use App\Models\Product;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Log;

final class MeilisearchProductSearchDriver implements ProductSearchInterface
{
    public function __construct(
        private readonly SqlProductSearchDriver $fallback,
    ) {
    }

    /**
     * @param  Builder<Product>  $query
     * @return Builder<Product>
     */
    public function applySearch(Builder $query, string $term): Builder
    {
        $cleaned = trim($term);
        if ($cleaned === '') {
            return $query;
        }

        $hostRaw = config('beautyland.search.meilisearch_host', '');
        $host = is_string($hostRaw) ? rtrim($hostRaw, '/') : '';
        if ($host === '') {
            return $this->fallback->applySearch($query, $cleaned);
        }

        try {
            $keyRaw = config('beautyland.search.meilisearch_key', '');
            $key = is_string($keyRaw) ? $keyRaw : '';

            $client = Http::connectTimeout(2)->timeout(4);
            if ($key !== '') {
                $client = $client->withToken($key);
            }

            $resp = $client->post($host.'/indexes/products/search', [
                'q' => $cleaned,
                'limit' => 200,
                'attributesToRetrieve' => ['id'],
            ]);

            if (! $resp->successful()) {
                return $this->fallback->applySearch($query, $cleaned);
            }

            $hits = $resp->json('hits');
            if (! is_array($hits)) {
                return $this->fallback->applySearch($query, $cleaned);
            }

            $ids = [];
            foreach ($hits as $hit) {
                if (is_array($hit) && isset($hit['id']) && is_numeric($hit['id'])) {
                    $ids[] = (int) $hit['id'];
                }
            }

            return $ids === [] ? $query->whereRaw('1 = 0') : $query->whereIn('id', $ids);
        } catch (\Throwable $e) {
            Log::warning('Meilisearch unreachable, falling back to SQL driver', ['error' => $e->getMessage()]);

            return $this->fallback->applySearch($query, $cleaned);
        }
    }
}
