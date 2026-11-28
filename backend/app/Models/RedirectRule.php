<?php

declare(strict_types=1);

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

/**
 * @property int $id
 * @property string|null $external_id
 * @property string $from_path
 * @property string $to_path
 * @property int $status_code
 * @property bool $active
 * @property int $hits
 */
final class RedirectRule extends Model
{
    /**
     * @var list<string>
     */
    protected $fillable = [
        'external_id',
        'from_path',
        'to_path',
        'status_code',
        'active',
    ];

    /**
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'status_code' => 'integer',
            'active' => 'boolean',
            'hits' => 'integer',
        ];
    }
}
