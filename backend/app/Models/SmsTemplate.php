<?php

declare(strict_types=1);

namespace App\Models;

use App\Enums\SmsEvent;
use Illuminate\Database\Eloquent\Model;

/**
 * @property int $id
 * @property string $code
 * @property SmsEvent $event
 * @property string $label
 * @property bool $enabled
 * @property string $template
 */
final class SmsTemplate extends Model
{
    /**
     * @var list<string>
     */
    protected $fillable = [
        'code',
        'event',
        'label',
        'enabled',
        'template',
    ];

    /**
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'event' => SmsEvent::class,
            'enabled' => 'boolean',
        ];
    }
}
