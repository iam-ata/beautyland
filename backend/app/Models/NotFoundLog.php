<?php

declare(strict_types=1);

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

/**
 * @property int $id
 * @property string $path
 * @property int $hits
 * @property string $first_hit_at
 * @property string $last_hit_at
 * @property string|null $last_referrer
 */
final class NotFoundLog extends Model
{
    /**
     * @var list<string>
     */
    protected $fillable = [
        'path',
        'hits',
        'first_hit_at',
        'last_hit_at',
        'last_referrer',
    ];

    /**
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'hits' => 'integer',
        ];
    }
}
