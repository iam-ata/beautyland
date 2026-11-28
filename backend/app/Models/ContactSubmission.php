<?php

declare(strict_types=1);

namespace App\Models;

use App\Enums\ContactStatus;
use Illuminate\Database\Eloquent\Model;

/**
 * @property int $id
 * @property string|null $external_id
 * @property string $name
 * @property string $phone
 * @property string $note
 * @property string $created_at_label
 * @property ContactStatus $status
 * @property string|null $admin_note
 */
final class ContactSubmission extends Model
{
    /**
     * @var list<string>
     */
    protected $fillable = [
        'external_id',
        'name',
        'phone',
        'note',
        'created_at_label',
    ];

    /**
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'status' => ContactStatus::class,
        ];
    }
}
