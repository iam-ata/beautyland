<?php

declare(strict_types=1);

namespace App\Models;

use App\Enums\MediaFolder;
use Illuminate\Database\Eloquent\Model;

/**
 * @property int $id
 * @property string|null $external_id
 * @property string $title
 * @property string|null $alt_text
 * @property string $url
 * @property array<string, string>|null $variants
 * @property MediaFolder $folder
 * @property string $mime_type
 * @property int $size_bytes
 * @property string $added_at_label
 */
final class MediaAsset extends Model
{
    /**
     * @var list<string>
     */
    protected $fillable = [
        'external_id',
        'title',
        'alt_text',
        'url',
        'variants',
        'folder',
        'mime_type',
        'size_bytes',
        'added_at_label',
    ];

    /**
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'variants' => 'array',
            'folder' => MediaFolder::class,
            'size_bytes' => 'integer',
        ];
    }
}
