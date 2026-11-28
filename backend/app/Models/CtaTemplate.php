<?php

declare(strict_types=1);

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

/**
 * @property int $id
 * @property string|null $external_id
 * @property string $name
 * @property string $tone
 * @property string|null $badge
 * @property string $title
 * @property string $subtitle
 * @property string $button_text
 * @property string $button_url
 * @property string|null $secondary_button_text
 * @property string|null $secondary_button_url
 * @property string $created_at_label
 */
final class CtaTemplate extends Model
{
    /**
     * @var list<string>
     */
    protected $fillable = [
        'external_id',
        'name',
        'tone',
        'badge',
        'title',
        'subtitle',
        'button_text',
        'button_url',
        'secondary_button_text',
        'secondary_button_url',
        'created_at_label',
    ];
}
