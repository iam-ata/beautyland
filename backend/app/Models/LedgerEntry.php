<?php

declare(strict_types=1);

namespace App\Models;

use App\Enums\LedgerEntryType;
use Illuminate\Database\Eloquent\Model;

/**
 * @property int $id
 * @property string|null $external_id
 * @property string $date_label
 * @property \Carbon\CarbonInterface $iso_date
 * @property LedgerEntryType $type
 * @property string $category
 * @property string $title
 * @property int $amount
 * @property string $method
 * @property string|null $reference
 * @property string|null $note
 */
final class LedgerEntry extends Model
{
    /**
     * @var list<string>
     */
    protected $fillable = [
        'external_id',
        'date_label',
        'iso_date',
        'type',
        'category',
        'title',
        'amount',
        'method',
        'reference',
        'note',
    ];

    /**
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'iso_date' => 'date',
            'type' => LedgerEntryType::class,
            'amount' => 'integer',
        ];
    }
}
