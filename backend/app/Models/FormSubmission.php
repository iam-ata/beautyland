<?php

declare(strict_types=1);

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

/**
 * @property int $id
 * @property int $custom_form_id
 * @property string $form_slug
 * @property string $form_title
 * @property array<string, mixed> $data
 * @property string $status
 * @property string|null $admin_note
 */
final class FormSubmission extends Model
{
    /**
     * @var list<string>
     */
    protected $fillable = [
        'custom_form_id',
        'form_slug',
        'form_title',
        'data',
        'status',
        'admin_note',
    ];

    /**
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'data' => 'array',
        ];
    }

    /**
     * @return BelongsTo<CustomForm, $this>
     */
    public function form(): BelongsTo
    {
        return $this->belongsTo(CustomForm::class, 'custom_form_id');
    }
}
