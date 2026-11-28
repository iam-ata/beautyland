<?php

declare(strict_types=1);

namespace App\Http\Resources;

use App\Models\MediaAsset;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/**
 * @mixin MediaAsset
 */
final class MediaAssetResource extends JsonResource
{
    /**
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'external_id' => $this->external_id,
            'title' => $this->title,
            'alt_text' => $this->alt_text,
            'url' => $this->url,
            'variants' => $this->variants ?? [],
            'folder' => $this->folder->value,
            'mime_type' => $this->mime_type,
            'size_bytes' => $this->size_bytes,
            'added_at_label' => $this->added_at_label,
        ];
    }
}
