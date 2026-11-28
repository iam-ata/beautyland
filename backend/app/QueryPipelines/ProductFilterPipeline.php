<?php

declare(strict_types=1);

namespace App\QueryPipelines;

use App\Models\Product;
use App\Services\Search\MeilisearchProductSearchDriver;
use App\Services\Search\ProductSearchInterface;
use App\Services\Search\SqlProductSearchDriver;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Support\Facades\DB;

final class ProductFilterPipeline
{
    /**
     * @param  array<string, mixed>  $filters
     * @return Builder<Product>
     */
    public function build(array $filters, bool $includeDrafts = false): Builder
    {
        $query = Product::query()->with([
            'shades:id,product_id,external_id,code,name,hex,undertone,stock,sort_order',
            'volumes:id,product_id,external_id,size,price,stock,sort_order',
        ]);

        if (! $includeDrafts) {
            $query->published();
        }

        $q = isset($filters['q']) && is_string($filters['q']) ? trim($filters['q']) : '';
        if ($q !== '') {
            $query = $this->resolveSearchDriver()->applySearch($query, $q);
        }

        if (isset($filters['category']) && is_string($filters['category']) && $filters['category'] !== '' && $filters['category'] !== 'all') {
            $query->where('category_slug', trim($filters['category']));
        }

        if (isset($filters['sub']) && is_string($filters['sub']) && $filters['sub'] !== '') {
            $query->where('sub_category_slug', trim($filters['sub']));
        }

        $brands = $this->parseCsvOrArray($filters['brand'] ?? null);
        if ($brands !== []) {
            $query->whereIn('brand_name', $brands);
        }

        if (isset($filters['min_price']) && is_numeric($filters['min_price'])) {
            $query->where('sale_price', '>=', max(0, (int) $filters['min_price']));
        }

        if (isset($filters['max_price']) && is_numeric($filters['max_price'])) {
            $query->where('sale_price', '<=', max(0, (int) $filters['max_price']));
        }

        if (! empty($filters['in_stock']) && filter_var($filters['in_stock'], FILTER_VALIDATE_BOOLEAN)) {
            $query->where('in_stock', true);
        }

        if (! empty($filters['discount_only']) && filter_var($filters['discount_only'], FILTER_VALIDATE_BOOLEAN)) {
            $query->where('discount_percent', '>', 0);
        }

        if (! empty($filters['featured']) && filter_var($filters['featured'], FILTER_VALIDATE_BOOLEAN)) {
            $query->where('is_featured', true);
        }

        if (! empty($filters['flash']) && filter_var($filters['flash'], FILTER_VALIDATE_BOOLEAN)) {
            $query->where('is_flash_deal', true);
        }

        $skinTypes = $this->parseCsvOrArray($filters['skin_type'] ?? null);
        if ($skinTypes !== []) {
            $this->applyJsonContainsAny($query, 'skin_types', $skinTypes);
        }

        $undertone = isset($filters['undertone']) && is_string($filters['undertone']) ? trim($filters['undertone']) : '';
        if ($undertone !== '') {
            $query->whereHas('shades', static function (Builder $shadeQ) use ($undertone): void {
                $shadeQ->where('undertone', $undertone);
            });
        }

        return $this->applySort($query, isset($filters['sort']) && is_string($filters['sort']) ? $filters['sort'] : 'popular');
    }

    /**
     * @return array{column: string, direction: 'asc'|'desc'}
     */
    public function sortSpec(string $sort): array
    {
        return match ($sort) {
            'newest' => ['column' => 'id', 'direction' => 'desc'],
            'price_asc' => ['column' => 'sale_price', 'direction' => 'asc'],
            'price_desc' => ['column' => 'sale_price', 'direction' => 'desc'],
            'discount' => ['column' => 'discount_percent', 'direction' => 'desc'],
            'rating' => ['column' => 'rating', 'direction' => 'desc'],
            default => ['column' => 'review_count', 'direction' => 'desc'],
        };
    }

    /**
     * @param  Builder<Product>  $query
     * @return array{
     *     items: \Illuminate\Database\Eloquent\Collection<int, Product>,
     *     next_cursor: string|null,
     *     has_more: bool,
     *     total: int|null
     * }
     */
    public function paginateWithCursor(
        Builder $query,
        string $sort,
        ?string $cursor,
        int $limit,
        bool $includeTotal = false,
    ): array {
        $spec = $this->sortSpec($sort);
        $col = $spec['column'];
        $dir = $spec['direction'];

        $total = $includeTotal ? (clone $query)->toBase()->getCountForPagination() : null;

        if ($cursor !== null && $cursor !== '') {
            $decodedRaw = base64_decode($cursor, true);
            if (is_string($decodedRaw)) {
                $decoded = json_decode($decodedRaw, true);
                if (is_array($decoded) && array_key_exists('id', $decoded) && array_key_exists('v', $decoded)) {
                    $lastId = (int) $decoded['id'];
                    $lastVal = $decoded['v'];
                    $op = $dir === 'desc' ? '<' : '>';

                    if ($col === 'id') {
                        $query->where('id', $op, $lastId);
                    } else {
                        $query->where(static function (Builder $sub) use ($col, $op, $lastVal, $lastId): void {
                            $sub->where($col, $op, $lastVal)
                                ->orWhere(static function (Builder $tie) use ($col, $op, $lastVal, $lastId): void {
                                    $tie->where($col, '=', $lastVal)->where('id', $op, $lastId);
                                });
                        });
                    }
                }
            }
        }

        $rows = $query->limit($limit + 1)->get();
        $hasMore = $rows->count() > $limit;
        if ($hasMore) {
            $rows = $rows->take($limit);
        }

        $last = $rows->last();
        $nextCursor = null;
        if ($hasMore && $last !== null) {
            $val = match ($col) {
                'sale_price' => $last->sale_price,
                'discount_percent' => $last->discount_percent,
                'rating' => $last->rating,
                'review_count' => $last->review_count,
                default => $last->id,
            };
            $nextCursor = base64_encode(json_encode(['v' => $val, 'id' => $last->id], JSON_THROW_ON_ERROR));
        }

        return [
            'items' => $rows,
            'next_cursor' => $nextCursor,
            'has_more' => $hasMore,
            'total' => $total,
        ];
    }

    /**
     * @param  Builder<Product>  $query
     * @return Builder<Product>
     */
    private function applySort(Builder $query, string $sort): Builder
    {
        $spec = $this->sortSpec($sort);
        if ($spec['column'] === 'id') {
            return $query->orderBy('id', $spec['direction']);
        }

        return $query->orderBy($spec['column'], $spec['direction'])->orderBy('id', $spec['direction']);
    }

    /**
     * @param  Builder<Product>  $query
     * @param  list<string>  $values
     */
    private function applyJsonContainsAny(Builder $query, string $column, array $values): void
    {
        $driver = DB::connection()->getDriverName();

        $query->where(static function (Builder $sub) use ($column, $values, $driver): void {
            foreach ($values as $value) {
                $cleanVal = str_replace('"', '', $value);
                if (in_array($driver, ['mysql', 'mariadb'], true)) {
                    $sub->orWhereJsonContains($column, $value);
                } elseif ($driver === 'pgsql') {
                    $allowedColumn = match ($column) {
                        'skin_types' => 'skin_types',
                        default => 'skin_types',
                    };
                    $sub->orWhereRaw('CAST('.$allowedColumn.' AS TEXT) LIKE ?', ['%"'.$cleanVal.'"%']);
                } else {
                    $sub->orWhere($column, 'like', '%"'.$cleanVal.'"%');
                }
            }
        });
    }

    /**
     * @return list<string>
     */
    private function parseCsvOrArray(mixed $value): array
    {
        if (is_array($value)) {
            return array_values(array_filter(array_map(static fn (mixed $v): string => is_string($v) ? trim($v) : '', $value)));
        }

        if (is_string($value) && trim($value) !== '') {
            return array_values(array_filter(array_map('trim', explode(',', $value))));
        }

        return [];
    }

    private function resolveSearchDriver(): ProductSearchInterface
    {
        $driverRaw = config('beautyland.search.driver', 'sql');
        $driver = is_string($driverRaw) ? strtolower($driverRaw) : 'sql';
        $sql = new SqlProductSearchDriver();

        return $driver === 'meilisearch' ? new MeilisearchProductSearchDriver($sql) : $sql;
    }
}
