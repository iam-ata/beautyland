<?php

declare(strict_types=1);

namespace App\Http\Resources;

use App\Models\Product;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/**
 * @mixin Product
 */
final class ProductCardResource extends JsonResource
{
    /**
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'external_id' => $this->external_id,
            'slug' => $this->slug,
            'title' => $this->title,
            'title_en' => $this->title_en,
            'brand_name' => $this->brand_name,
            'brand_en' => $this->brand_en,
            'category_slug' => $this->category_slug,
            'sub_category_slug' => $this->sub_category_slug,
            'rating' => $this->rating,
            'review_count' => $this->review_count,
            'in_stock' => $this->in_stock,
            'stock_count' => $this->stock_count,
            'is_featured' => $this->is_featured,
            'is_flash_deal' => $this->is_flash_deal,
            'discount_percent' => $this->discount_percent,
            'original_price' => $this->original_price,
            'sale_price' => $this->sale_price,
            'thumbnail' => $this->thumbnail,
            'skin_types' => $this->skin_types ?? [],
            'is_variable' => $this->is_variable,
            'shades' => $this->whenLoaded('shades', fn (): array => $this->shades->map(static fn ($s): array => [
                'id' => $s->id,
                'code' => $s->code,
                'name' => $s->name,
                'hex' => $s->hex,
                'undertone' => $s->undertone,
                'stock' => $s->stock,
            ])->all()),
            'volumes' => $this->whenLoaded('volumes', fn (): array => $this->volumes->map(static fn ($v): array => [
                'id' => $v->id,
                'size' => $v->size,
                'price' => $v->price,
                'stock' => $v->stock,
            ])->all()),
        ];
    }
}
