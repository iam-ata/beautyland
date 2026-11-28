<?php

declare(strict_types=1);

namespace App\Jobs;

use App\Services\Accounting\AccountingReportService;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Foundation\Queue\Queueable;

final class RebuildDailyAccountingJob implements ShouldQueue
{
    use Queueable;

    public function __construct(
        public readonly ?string $onlyDate = null,
    ) {
        $this->onQueue('low');
    }

    public function handle(AccountingReportService $service): void
    {
        $service->rebuildDailySummaries($this->onlyDate);
    }
}
