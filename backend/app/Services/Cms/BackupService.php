<?php

declare(strict_types=1);

namespace App\Services\Cms;

use App\Models\BlogPost;
use App\Models\Brand;
use App\Models\Category;
use App\Models\CmsSetting;
use App\Models\Coupon;
use App\Models\CtaTemplate;
use App\Models\CustomPage;
use App\Models\RedirectRule;
use App\Models\SeoSetting;
use App\Models\User;
use App\Observers\BootstrapCacheObserver;
use App\Services\Security\AuditLogger;
use App\Services\Support\RichHtmlSanitizer;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

final class BackupService
{
    public function __construct(
        private readonly AuditLogger $auditLogger,
    ) {
    }

    /**
     * @return array<string, mixed>
     */
    public function exportSnapshot(): array
    {
        return [
            'version' => 'beautyland-laravel-v1',
            'exported_at' => now()->toAtomString(),
            'cmsSettings' => CmsSetting::query()->get()->pluck('payload', 'key')->all(),
            'seoSettings' => SeoSetting::query()->get()->pluck('payload', 'key')->all(),
            'categories' => Category::query()->with('subCategories')->get()->toArray(),
            'brands' => Brand::query()->get()->toArray(),
            'coupons' => Coupon::query()->get()->toArray(),
            'ctaTemplates' => CtaTemplate::query()->get()->toArray(),
            'customPages' => CustomPage::query()->get()->toArray(),
            'blogPosts' => BlogPost::query()->get()->toArray(),
            'redirectRules' => RedirectRule::query()->get()->toArray(),
        ];
    }

    /**
     * @param  array<string, mixed>  $snapshot
     * @return array{restored_sections: list<string>}
     */
    public function importSnapshot(array $snapshot, User $actor, ?Request $request = null): array
    {
        $restored = [];

        DB::transaction(function () use ($snapshot, &$restored): void {
            if (isset($snapshot['cmsSettings']) && is_array($snapshot['cmsSettings'])) {
                foreach ($snapshot['cmsSettings'] as $key => $payload) {
                    if (is_string($key) && is_array($payload)) {
                        CmsSetting::query()->updateOrCreate(['key' => $key], ['payload' => $payload]);
                    }
                }
                $restored[] = 'cmsSettings';
            }

            if (isset($snapshot['seoSettings']) && is_array($snapshot['seoSettings'])) {
                foreach ($snapshot['seoSettings'] as $key => $payload) {
                    if (is_string($key) && is_array($payload)) {
                        SeoSetting::query()->updateOrCreate(['key' => $key], ['payload' => $payload]);
                    }
                }
                $restored[] = 'seoSettings';
            }

            if (isset($snapshot['redirectRules']) && is_array($snapshot['redirectRules'])) {
                foreach ($snapshot['redirectRules'] as $row) {
                    if (is_array($row) && isset($row['from_path'], $row['to_path']) && is_string($row['from_path']) && is_string($row['to_path'])) {
                        $safeTo = RichHtmlSanitizer::sanitizeUrl($row['to_path']);
                        if ($safeTo !== null) {
                            RedirectRule::query()->updateOrCreate(
                                ['from_path' => '/'.trim($row['from_path'], '/')],
                                [
                                    'to_path' => $safeTo,
                                    'status_code' => isset($row['status_code']) && is_numeric($row['status_code']) ? (int) $row['status_code'] : 301,
                                    'active' => (bool) ($row['active'] ?? true),
                                ]
                            );
                        }
                    }
                }
                $restored[] = 'redirectRules';
            }

            if (isset($snapshot['customPages']) && is_array($snapshot['customPages'])) {
                foreach ($snapshot['customPages'] as $pageRow) {
                    if (is_array($pageRow) && isset($pageRow['slug'], $pageRow['title']) && is_string($pageRow['slug']) && is_string($pageRow['title'])) {
                        CustomPage::query()->updateOrCreate(
                            ['slug' => $pageRow['slug']],
                            [
                                'title' => $pageRow['title'],
                                'subtitle' => is_string($pageRow['subtitle'] ?? null) ? $pageRow['subtitle'] : null,
                                'status' => is_string($pageRow['status'] ?? null) ? $pageRow['status'] : 'published',
                                'template' => is_string($pageRow['template'] ?? null) ? $pageRow['template'] : 'blocks',
                                'route_mode' => is_string($pageRow['route_mode'] ?? null) ? $pageRow['route_mode'] : 'page',
                                'show_in_footer' => (bool) ($pageRow['show_in_footer'] ?? false),
                                'blocks' => is_array($pageRow['blocks'] ?? null) ? $pageRow['blocks'] : null,
                                'seo_meta' => is_array($pageRow['seo_meta'] ?? null) ? $pageRow['seo_meta'] : null,
                            ]
                        );
                    }
                }
                $restored[] = 'customPages';
            }
        });

        BootstrapCacheObserver::invalidate();

        $this->auditLogger->record(
            actor: $actor,
            action: 'backup.imported',
            targetType: 'system',
            targetId: 'snapshot',
            summary: 'بازیابی نسخه پشتیبان CMS',
            metadata: ['sections' => $restored],
            request: $request,
        );

        return ['restored_sections' => $restored];
    }
}
