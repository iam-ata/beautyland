<?php

declare(strict_types=1);

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;

/**
 * @property int $id
 * @property string|null $external_id
 * @property string $slug
 * @property string $title
 * @property string|null $description
 * @property string $status
 * @property string $submit_label
 * @property string $success_message
 * @property string|null $redirect_url
 * @property bool $redirect_new_tab
 * @property list<string>|null $webhook_ids
 * @property list<array<string, mixed>> $fields
 */
final class CustomForm extends Model
{
    /**
     * @var list<string>
     */
    protected $fillable = [
        'external_id',
        'slug',
        'title',
        'description',
        'status',
        'submit_label',
        'success_message',
        'redirect_url',
        'redirect_new_tab',
        'webhook_ids',
        'fields',
    ];

    /**
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'redirect_new_tab' => 'boolean',
            'webhook_ids' => 'array',
            'fields' => 'array',
        ];
    }

    /**
     * @return HasMany<FormSubmission, $this>
     */
    public function submissions(): HasMany
    {
        return $this->hasMany(FormSubmission::class);
    }
}
