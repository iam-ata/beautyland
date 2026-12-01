<?php

declare(strict_types=1);

namespace App\Http\Controllers\Api\V1\Admin;

use App\Enums\MediaFolder;
use App\Http\Controllers\Controller;
use App\Http\Requests\Admin\BlogPostUpsertRequest;
use App\Http\Requests\Admin\CustomPageUpsertRequest;
use App\Http\Requests\Admin\MediaUploadRequest;
use App\Http\Resources\BlogPostResource;
use App\Http\Resources\MediaAssetResource;
use App\Models\BlogPost;
use App\Models\CtaTemplate;
use App\Models\CustomForm;
use App\Models\CustomPage;
use App\Models\FormSubmission;
use App\Models\MediaAsset;
use App\Models\NotFoundLog;
use App\Models\RedirectRule;
use App\Models\SeoSetting;
use App\Observers\BootstrapCacheObserver;
use App\Services\Media\MediaUploadService;
use App\Services\Seo\SeoService;
use App\Services\Settings\StorefrontRulesProvider;
use App\Services\Support\RichHtmlSanitizer;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Str;

final class AdminContentAndSeoController extends Controller
{
    public function posts(Request $request): JsonResponse
    {
        $perPage = max(1, min(100, (int) $request->query('per_page', '25')));
        $posts = BlogPost::query()->orderByDesc('id')->paginate($perPage);

        return response()->json(['data' => BlogPostResource::collection($posts->items()), 'meta' => ['total' => $posts->total()]]);
    }

    public function storePost(BlogPostUpsertRequest $request): JsonResponse
    {
        return response()->json(['data' => new BlogPostResource(BlogPost::query()->create($request->payload()))], 201);
    }

    public function updatePost(BlogPostUpsertRequest $request, BlogPost $post): JsonResponse
    {
        $post->update($request->payload());

        return response()->json(['data' => new BlogPostResource($post->refresh())]);
    }

    public function destroyPost(BlogPost $post): JsonResponse
    {
        $post->delete();

        return response()->json(['data' => ['deleted' => true]]);
    }

    public function pages(): JsonResponse
    {
        return response()->json(['data' => CustomPage::query()->orderByDesc('id')->get()]);
    }

    public function storePage(CustomPageUpsertRequest $request): JsonResponse
    {
        return response()->json(['data' => CustomPage::query()->create($request->payload())], 201);
    }

    public function updatePage(CustomPageUpsertRequest $request, CustomPage $page): JsonResponse
    {
        $page->update($request->payload());

        return response()->json(['data' => $page->refresh()]);
    }

    public function destroyPage(CustomPage $page): JsonResponse
    {
        $page->delete();

        return response()->json(['data' => ['deleted' => true]]);
    }

    public function ctaTemplates(): JsonResponse
    {
        return response()->json(['data' => CtaTemplate::query()->orderBy('id')->get()]);
    }

    public function storeCtaTemplate(Request $request): JsonResponse
    {
        $v = $request->validate([
            'name' => ['required', 'string', 'max:160'],
            'tone' => ['sometimes', 'string', 'max:24'],
            'badge' => ['nullable', 'string', 'max:80'],
            'title' => ['required', 'string', 'max:255'],
            'subtitle' => ['required', 'string', 'max:1000'],
            'button_text' => ['required', 'string', 'max:120'],
            'button_url' => ['required', 'string', 'max:512'],
        ]);

        $v['external_id'] = 'cta-'.Str::uuid()->toString();
        $v['button_url'] = RichHtmlSanitizer::sanitizeUrl((string) $v['button_url']) ?? '/';

        return response()->json(['data' => CtaTemplate::query()->create($v)], 201);
    }

    public function destroyCtaTemplate(CtaTemplate $template): JsonResponse
    {
        $template->delete();

        return response()->json(['data' => ['deleted' => true]]);
    }

    public function mediaIndex(Request $request): JsonResponse
    {
        $perPage = max(1, min(100, (int) $request->query('per_page', '40')));
        $media = MediaAsset::query()->orderByDesc('id')->paginate($perPage);

        return response()->json(['data' => MediaAssetResource::collection($media->items())]);
    }

    public function uploadMedia(MediaUploadRequest $request, MediaUploadService $upload): JsonResponse
    {
        /** @var UploadedFile $file */
        $file = $request->file('file');
        $folder = MediaFolder::from((string) $request->validated('folder', MediaFolder::Uploads->value));
        $title = is_string($request->validated('title')) ? (string) $request->validated('title') : null;
        $alt = is_string($request->validated('alt_text')) ? (string) $request->validated('alt_text') : null;

        return response()->json(['data' => new MediaAssetResource($upload->storeUploadedImage($file, $folder, $title, $alt))], 201);
    }

    public function destroyMedia(MediaAsset $media): JsonResponse
    {
        $media->delete();

        return response()->json(['data' => ['deleted' => true]]);
    }

    public function getCmsSlice(string $key, StorefrontRulesProvider $provider): JsonResponse
    {
        return response()->json(['data' => ['key' => $key, 'payload' => $provider->getSlice($key)]]);
    }

    public function putCmsSlice(Request $request, string $key, StorefrontRulesProvider $provider): JsonResponse
    {
        $appearance = match ($key) {
            'appearance-home-sections' => ['homeSections', 'flashDeals'],
            'appearance-hero' => ['announcement', 'heroSlides', 'heroVideoUrl'],
            'appearance-banners' => ['promoBanners', 'perfumePromos', 'perfumeShowcase'],
            'appearance-menus' => ['headerUi', 'headerNav', 'footerQuickLinks', 'footerImportantLinks'],
            'appearance-footer' => ['footer', 'footerUi'],
            'appearance-overlays' => ['welcomePopup', 'conditionalPopups', 'floatingWidget'],
            default => [],
        };
        if ($appearance !== []) {
            $rules = ['payload' => ['required', 'array:'.implode(',', $appearance)]];
            foreach ($appearance as $field) {
                $rules['payload.'.$field] = $field === 'heroVideoUrl' ? ['nullable', 'string', 'max:2048'] : ['nullable', 'array', 'max:100'];
            }
            $validated = $request->validate($rules);
            abort_if(strlen(json_encode($validated, JSON_THROW_ON_ERROR)) > 262144, 413);
            $provider->putSlice($key, $validated['payload']);

            return response()->json(['data' => ['key' => $key, 'payload' => $provider->getSlice($key)]]);
        }
        if ($key === 'siteIdentity') {
            $v = $request->validate([
                'payload' => ['required', 'array:siteName,logoUrl,siteSettings'],
                'payload.siteName' => ['required', 'string', 'max:120'],
                'payload.logoUrl' => ['nullable', 'string', 'max:2048'],
                'payload.siteSettings' => ['required', 'array:siteTagline,siteDescription,footerLogoUrl,faviconUrl,currencyLabel,dateFormat,timezoneLabel,defaultMetaTitleSuffix,defaultExcerptWords,postsPerPage,autoApproveReviews,autoApproveQna,enableProductCompare,enableRecentlyViewed,enableGuestTracking,enableBackInStockAlerts'],
                'payload.siteSettings.siteTagline' => ['nullable', 'string', 'max:180'],
                'payload.siteSettings.siteDescription' => ['nullable', 'string', 'max:1000'],
                'payload.siteSettings.footerLogoUrl' => ['nullable', 'string', 'max:2048'],
                'payload.siteSettings.faviconUrl' => ['nullable', 'string', 'max:2048'],
                'payload.siteSettings.currencyLabel' => ['nullable', 'string', 'max:32'],
                'payload.siteSettings.dateFormat' => ['nullable', 'in:shamsi,iso'],
                'payload.siteSettings.timezoneLabel' => ['nullable', 'string', 'max:80'],
                'payload.siteSettings.defaultMetaTitleSuffix' => ['nullable', 'string', 'max:120'],
                'payload.siteSettings.defaultExcerptWords' => ['nullable', 'integer', 'min:5', 'max:120'],
                'payload.siteSettings.postsPerPage' => ['nullable', 'integer', 'min:1', 'max:100'],
                'payload.siteSettings.autoApproveReviews' => ['sometimes', 'boolean'],
                'payload.siteSettings.autoApproveQna' => ['sometimes', 'boolean'],
                'payload.siteSettings.enableProductCompare' => ['sometimes', 'boolean'],
                'payload.siteSettings.enableRecentlyViewed' => ['sometimes', 'boolean'],
                'payload.siteSettings.enableGuestTracking' => ['sometimes', 'boolean'],
                'payload.siteSettings.enableBackInStockAlerts' => ['sometimes', 'boolean'],
            ]);
            $provider->putSlice($key, $v['payload']);

            return response()->json(['data' => ['key' => $key, 'payload' => $provider->getSlice($key)]]);
        }
        $v = $request->validate(['payload' => ['present']]);
        $provider->putSlice($key, $v['payload']);

        return response()->json(['data' => ['key' => $key, 'payload' => $provider->getSlice($key)]]);
    }

    public function getRules(StorefrontRulesProvider $provider): JsonResponse
    {
        return response()->json(['data' => $provider->rules()]);
    }

    public function putRules(Request $request, StorefrontRulesProvider $provider): JsonResponse
    {
        $v = $request->validate([
            'vatPct' => ['sometimes', 'numeric', 'min:0', 'max:35'],
            'freeShippingThreshold' => ['sometimes', 'integer', 'min:0'],
            'minOrderAmount' => ['sometimes', 'integer', 'min:0'],
            'maxOrderQtyPerItem' => ['sometimes', 'integer', 'min:1', 'max:100'],
            'codMaxAmount' => ['sometimes', 'integer', 'min:0'],
            'returnWindowDays' => ['sometimes', 'integer', 'min:1', 'max:60'],
            'taxInvoicePrefix' => ['sometimes', 'string', 'max:32'],
            'maintenanceMode' => ['sometimes', 'boolean'],
        ]);

        if (array_key_exists('maintenanceMode', $v)) {
            $provider->putSlice('maintenanceMode', (bool) $v['maintenanceMode']);
        }
        $merged = array_merge($provider->rules(), $v);
        unset($merged['maintenanceMode']);
        $provider->putSlice('rules', $merged);

        return response()->json(['data' => $provider->rules()]);
    }

    public function seoAudit(SeoService $seoService): JsonResponse
    {
        return response()->json(['data' => $seoService->audit()]);
    }

    public function putSeoSetting(Request $request, string $key): JsonResponse
    {
        $v = $request->validate(['payload' => ['required', 'array']]);
        /** @var array<string, mixed> $payload */
        $payload = is_array($v['payload']) ? $v['payload'] : [];
        $setting = SeoSetting::query()->updateOrCreate(['key' => $key], ['payload' => $payload]);
        BootstrapCacheObserver::invalidate();

        return response()->json(['data' => $setting]);
    }

    public function redirects(): JsonResponse
    {
        return response()->json(['data' => RedirectRule::query()->orderByDesc('id')->get()]);
    }

    public function storeRedirect(Request $request): JsonResponse
    {
        $v = $request->validate([
            'from_path' => ['required', 'string', 'max:255'],
            'to_path' => ['required', 'string', 'max:512'],
            'status_code' => ['sometimes', 'integer', 'in:301,302,307,308'],
            'active' => ['sometimes', 'boolean'],
        ]);
        $safeTo = RichHtmlSanitizer::sanitizeUrl((string) $v['to_path']) ?? '/';
        $rule = RedirectRule::query()->create([
            'external_id' => 'red-'.Str::uuid()->toString(),
            'from_path' => '/'.trim((string) $v['from_path'], '/'),
            'to_path' => $safeTo,
            'status_code' => (int) ($v['status_code'] ?? 301),
            'active' => (bool) ($v['active'] ?? true),
        ]);

        return response()->json(['data' => $rule], 201);
    }

    public function destroyRedirect(RedirectRule $redirect): JsonResponse
    {
        $redirect->delete();

        return response()->json(['data' => ['deleted' => true]]);
    }

    public function notFoundLogs(): JsonResponse
    {
        return response()->json(['data' => NotFoundLog::query()->orderByDesc('hits')->limit(100)->get()]);
    }

    public function forms(): JsonResponse
    {
        return response()->json(['data' => CustomForm::query()->orderByDesc('id')->get()]);
    }

    public function storeForm(Request $request): JsonResponse
    {
        $v = $request->validate([
            'slug' => ['required', 'string', 'max:120', 'regex:/^[a-z0-9\-]+$/', 'unique:custom_forms,slug'],
            'title' => ['required', 'string', 'max:200'],
            'description' => ['nullable', 'string', 'max:1000'],
            'success_message' => ['required', 'string', 'max:500'],
            'fields' => ['required', 'array', 'min:1'],
        ]);
        $v['external_id'] = 'frm-'.Str::uuid()->toString();

        return response()->json(['data' => CustomForm::query()->create($v)], 201);
    }

    public function formSubmissions(): JsonResponse
    {
        return response()->json(['data' => FormSubmission::query()->orderByDesc('id')->paginate(50)]);
    }
}
