<?php

declare(strict_types=1);

namespace App\Services\Media;

use App\Enums\MediaFolder;
use App\Exceptions\InvalidMediaUploadException;
use App\Models\MediaAsset;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;

final class MediaUploadService
{
    /**
     * @var array<string, list<string>>
     */
    private const ALLOWED_MIME_EXTENSIONS = [
        'image/jpeg' => ['jpg', 'jpeg'],
        'image/png' => ['png'],
        'image/webp' => ['webp'],
        'image/gif' => ['gif'],
    ];

    public function storeUploadedImage(
        UploadedFile $file,
        MediaFolder $folder,
        ?string $title = null,
        ?string $altText = null,
    ): MediaAsset {
        if (! $file->isValid()) {
            throw new InvalidMediaUploadException('فایل ارسالی ناقص است یا به درستی آپلود نشد.');
        }

        $maxKbRaw = config('beautyland.media.max_upload_kb', 5120);
        $maxBytes = (is_numeric($maxKbRaw) ? (int) $maxKbRaw : 5120) * 1024;
        $rawBytes = false;

        if ($file instanceof \Illuminate\Http\Testing\File && is_resource($file->tempFile)) {
            rewind($file->tempFile);
            $rawBytes = stream_get_contents($file->tempFile);
        } else {
            $realPath = $file->getRealPath();
            if (! is_string($realPath) || ! is_file($realPath)) {
                throw new InvalidMediaUploadException('مسیر فایل موقت معتبر نیست.');
            }
            $rawBytes = @file_get_contents($realPath);
        }

        if (! is_string($rawBytes) || $rawBytes === '' || strlen($rawBytes) > $maxBytes) {
            throw new InvalidMediaUploadException('حجم فایل خالی است یا از سقف مجاز فراتر رفته است.');
        }

        $finfo = new \finfo(FILEINFO_MIME_TYPE);
        $detectedMime = $finfo->buffer($rawBytes);
        if (! is_string($detectedMime) || ! isset(self::ALLOWED_MIME_EXTENSIONS[$detectedMime])) {
            throw new InvalidMediaUploadException('نوع فایل مجاز نیست؛ فقط تصاویر استاندارد (JPG, PNG, WebP, GIF) مجاز هستند.');
        }

        $clientExt = strtolower($file->getClientOriginalExtension());
        if ($clientExt !== '' && ! in_array($clientExt, self::ALLOWED_MIME_EXTENSIONS[$detectedMime], true)) {
            throw new InvalidMediaUploadException('پسوند فایل با محتوای واقعی تصویر مطابقت ندارد.');
        }

        if ($this->containsPolyglotPayload($rawBytes)) {
            throw new InvalidMediaUploadException('فایل حاوی الگوی کد اسکریپت یا محتوای مشکوک است و مسدود شد.');
        }

        $dimensions = @getimagesizefromstring($rawBytes);
        if (! is_array($dimensions) || $dimensions[0] < 1 || $dimensions[1] < 1 || $dimensions[0] > 8000 || $dimensions[1] > 8000) {
            throw new InvalidMediaUploadException('ابعاد تصویر نامعتبر است.');
        }

        $srcImage = @imagecreatefromstring($rawBytes);
        if ($srcImage === false) {
            throw new InvalidMediaUploadException('رمزگشایی تصویر ناموفق بود؛ فایل تصویر معتبر نیست.');
        }

        $uuid = Str::uuid()->toString();
        $baseDir = 'media/'.$folder->value.'/'.date('Y/m');
        $disk = Storage::disk('public');

        $mainPath = $baseDir.'/'.$uuid.'.webp';
        $mainWebp = $this->encodeStrippedWebp($srcImage);
        $disk->put($mainPath, $mainWebp);

        /** @var array<string, string> $variants */
        $variants = [];
        $variantConfig = config('beautyland.media.variants', ['thumb' => 150, 'card' => 400, 'detail' => 900]);
        $variantSizes = is_array($variantConfig) ? $variantConfig : ['thumb' => 150, 'card' => 400, 'detail' => 900];

        $origWidth = imagesx($srcImage);
        foreach ($variantSizes as $name => $targetWidthRaw) {
            $targetWidth = is_numeric($targetWidthRaw) ? (int) $targetWidthRaw : 400;
            $resized = $origWidth > $targetWidth ? @imagescale($srcImage, $targetWidth) : $srcImage;
            if ($resized === false) {
                continue;
            }
            $variantPath = $baseDir.'/'.$uuid.'_'.$name.'.webp';
            $disk->put($variantPath, $this->encodeStrippedWebp($resized));
            $variants[(string) $name] = '/storage/'.$variantPath;
        }

        return MediaAsset::query()->create([
            'external_id' => 'media-'.$uuid,
            'title' => $title !== null && trim($title) !== '' ? trim($title) : pathinfo($file->getClientOriginalName(), PATHINFO_FILENAME),
            'alt_text' => $altText,
            'url' => '/storage/'.$mainPath,
            'variants' => $variants,
            'folder' => $folder,
            'mime_type' => 'image/webp',
            'size_bytes' => strlen($mainWebp),
            'added_at_label' => date('Y/m/d'),
        ]);
    }

    private function containsPolyglotPayload(string $bytes): bool
    {
        $patterns = ['<?php', '<?=', '<script', '<svg', '__HALT_COMPILER', 'javascript:'];
        foreach ($patterns as $pattern) {
            if (stripos($bytes, $pattern) !== false) {
                return true;
            }
        }

        return false;
    }

    private function encodeStrippedWebp(\GdImage $image): string
    {
        imagepalettetotruecolor($image);
        imagealphablending($image, false);
        imagesavealpha($image, true);

        ob_start();
        $ok = imagewebp($image, null, 85);
        $data = ob_get_clean();

        if (! $ok || ! is_string($data) || $data === '') {
            throw new InvalidMediaUploadException('خطا در تبدیل تصویر به WebP ایمن.');
        }

        return $data;
    }
}
