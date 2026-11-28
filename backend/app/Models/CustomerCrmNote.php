<?php

declare(strict_types=1);

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

/**
 * @property int $id
 * @property string $mobile
 * @property string|null $skin_type
 * @property list<string>|null $tags
 * @property string|null $note
 */
final class CustomerCrmNote extends Model
{
    /**
     * @var list<string>
     */
    protected $fillable = [
        'mobile',
        'skin_type',
        'tags',
        'note',
    ];

    /**
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'tags' => 'array',
        ];
    }
}
