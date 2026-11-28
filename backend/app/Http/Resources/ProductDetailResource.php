<?php

declare(strict_types=1);

namespace App\Http\Resources;

use App\Models\Product;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/**
 * @mixin Product
 */
final class ProductDetailResource extends JsonResource
{
    /**
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {
        return array_merge((new ProductCardResource($this->resource))->toArray($request), [
            'brand_id' => $this->brand_id,
            'category_id' => $this->category_id,
            'cogs' => $request->user()?->isStaff() ? $this->effectiveCogs() : null,
            'expiry_label' => $this->expiry_label,
            'images' => $this->images ?? [$this->thumbnail],
            'short_description' => $this->short_description,
            'description' => $this->description,
            'routine_steps' => $this->routine_steps ?? [],
            'inci_tags' => $this->inci_tags ?? [],
            'inci_text' => $this->inci_text,
            'safety_score' => $this->safety_score,
            'fragrance_notes' => $this->fragrance_notes ?? [],
            'seo_meta' => $this->seo_meta,
            'publish_status' => $this->publish_status->value,
            'publish_at' => $this->publish_at?->toAtomString(),
            'unpublish_at' => $this->unpublish_at?->toAtomString(),
            'reviews' => $this->whenLoaded('reviews', fn (): array => $this->reviews->toArray()),
            'questions' => $this->whenLoaded('questions', fn (): array => $this->questions->toArray()),
        ]);
    }
}
