<?php

declare(strict_types=1);

namespace App\Services\Search;

use App\Models\Product;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Support\Facades\DB;

final class SqlProductSearchDriver implements ProductSearchInterface
{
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

        $driver = DB::connection()->getDriverName();
        $tokens = array_values(array_filter(
            preg_split('/[\s\+\-\>\<~\*"@()]+/u', $cleaned) ?: [],
            static fn (string $t): bool => mb_strlen($t) >= 3,
        ));

        if (in_array($driver, ['mysql', 'mariadb'], true) && $tokens !== []) {
            $boolean = implode(' ', array_map(static fn (string $t): string => '+'.$t.'*', $tokens));

            return $query->whereFullText(['title', 'title_en', 'brand_name'], $boolean, ['mode' => 'boolean']);
        }

        $escaped = str_replace(['\\', '%', '_'], ['\\\\', '\\%', '\\_'], $cleaned);
        $like = '%'.$escaped.'%';
        $operator = $driver === 'pgsql' ? 'ilike' : 'like';

        return $query->where(static function (Builder $sub) use ($like, $operator): void {
            $sub->where('title', $operator, $like)
                ->orWhere('title_en', $operator, $like)
                ->orWhere('brand_name', $operator, $like);
        });
    }
}
