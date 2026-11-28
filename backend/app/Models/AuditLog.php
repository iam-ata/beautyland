<?php

declare(strict_types=1);

namespace App\Models;

use App\Exceptions\ImmutableModelException;
use Illuminate\Database\Eloquent\Model;

/**
 * Append-only immutable audit log table.
 *
 * @property int $id
 * @property int|null $actor_id
 * @property string $actor_name
 * @property string $actor_role
 * @property string $action
 * @property string $target_type
 * @property string $target_id
 * @property string $summary
 * @property string|null $ip_address
 * @property string|null $request_id
 * @property array<string, mixed>|null $metadata
 * @property \Carbon\CarbonInterface $created_at
 */
final class AuditLog extends Model
{
    public const UPDATED_AT = null;

    /**
     * @var list<string>
     */
    protected $fillable = [
        'actor_id',
        'actor_name',
        'actor_role',
        'action',
        'target_type',
        'target_id',
        'summary',
        'ip_address',
        'request_id',
        'metadata',
    ];

    /**
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'metadata' => 'array',
            'created_at' => 'datetime',
        ];
    }

    protected static function booted(): void
    {
        self::updating(static function (): never {
            throw new ImmutableModelException();
        });

        self::deleting(static function (): never {
            throw new ImmutableModelException();
        });
    }
}
