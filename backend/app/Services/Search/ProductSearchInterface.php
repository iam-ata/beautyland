<?php

declare(strict_types=1);

namespace App\Services\Search;

use App\Models\Product;
use Illuminate\Database\Eloquent\Builder;

interface ProductSearchInterface
{
    /**
     * @param  Builder<Product>  $query
     * @return Builder<Product>
     */
    public function applySearch(Builder $query, string $term): Builder;
}
