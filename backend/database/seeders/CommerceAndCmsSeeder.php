<?php

declare(strict_types=1);

namespace Database\Seeders;

use App\Enums\ContactStatus;
use App\Enums\CouponType;
use App\Enums\LedgerEntryType;
use App\Enums\OrderStatus;
use App\Enums\PaymentGatewayCode;
use App\Enums\PublishStatus;
use App\Enums\ReviewStatus;
use App\Enums\SettlementStatus;
use App\Enums\SmsEvent;
use App\Models\BlogPost;
use App\Models\CmsSetting;
use App\Models\ContactSubmission;
use App\Models\Coupon;
use App\Models\CtaTemplate;
use App\Models\CustomerCrmNote;
use App\Models\CustomForm;
use App\Models\CustomPage;
use App\Models\LedgerEntry;
use App\Models\Order;
use App\Models\OrderItem;
use App\Models\PaymentGateway;
use App\Models\Product;
use App\Models\Review;
use App\Models\SeoSetting;
use App\Models\ShippingCarrier;
use App\Models\SmsTemplate;
use App\Models\User;
use Illuminate\Database\Seeder;

final class CommerceAndCmsSeeder extends Seeder
{
    public function run(): void
    {
        $this->seedGatewaysAndShipping();
        $this->seedCouponsAndSms();
        $this->seedCmsAndSeo();
        $this->seedEditorialAndReviews();
        $this->seedOrdersAndLedger();
    }

    private function seedGatewaysAndShipping(): void
    {
        $gateways = [
            ['code' => PaymentGatewayCode::Sep->value, 'title' => 'درگاه اینترنتی سامان (SEP)', 'desc' => 'پرداخت امن شاپرکی با تمام کارت‌های عضو شتاب', 'default' => true, 'fee' => 1.0, 'mode' => 'sandbox'],
            ['code' => PaymentGatewayCode::Behpardakht->value, 'title' => 'به‌پرداخت ملت', 'desc' => 'تسویه سریع با درگاه بانک ملت', 'default' => false, 'fee' => 1.0, 'mode' => 'sandbox'],
            ['code' => PaymentGatewayCode::SnappPay->value, 'title' => 'اسنپ‌پی (اقساط ۴ ماهه)', 'desc' => 'خرید اعتباری بدون کارمزد در ۴ قسط', 'default' => false, 'fee' => 2.5, 'mode' => 'sandbox'],
            ['code' => PaymentGatewayCode::Zarinpal->value, 'title' => 'زرین‌پال', 'desc' => 'درگاه مستقیم زرین‌پال', 'default' => false, 'fee' => 1.5, 'mode' => 'sandbox'],
            ['code' => PaymentGatewayCode::CardToCard->value, 'title' => 'کارت به کارت بانکی', 'desc' => 'انتقال وجه و بارگذاری فیش واریزی', 'default' => false, 'fee' => 0.0, 'mode' => 'live'],
            ['code' => PaymentGatewayCode::Cod->value, 'title' => 'پرداخت در محل', 'desc' => 'تسویه هنگام تحویل سفارش (ویژه تهران)', 'default' => false, 'fee' => 0.0, 'mode' => 'live'],
        ];

        foreach ($gateways as $g) {
            PaymentGateway::query()->updateOrCreate(
                ['code' => $g['code']],
                [
                    'external_id' => 'gw-'.$g['code'],
                    'title' => $g['title'],
                    'description' => $g['desc'],
                    'enabled' => true,
                    'is_default' => $g['default'],
                    'mode' => $g['mode'],
                    'merchant_id' => $g['code'] === 'card_to_card' ? '' : '',
                    'card_number' => $g['code'] === 'card_to_card' ? '6037-9975-0000-1234' : null,
                    'account_holder' => $g['code'] === 'card_to_card' ? 'فروشگاه اینترنتی بیوتی لند' : null,
                    'fee_pct' => $g['fee'],
                    'min_order_amount' => 0,
                    'max_order_amount' => $g['code'] === 'cod' ? 5000000 : 100000000,
                ]
            );
        }

        $carriers = [
            ['code' => 'pishtaz', 'name' => 'پست پیشتاز سراسری', 'desc' => 'تحویل ۲ تا ۴ روز کاری به سراسر کشور', 'days' => '۲ تا ۴ روز کاری', 'cost' => 85000, 'free' => true, 'cities' => null],
            ['code' => 'tipax', 'name' => 'تیپاکس اکسپرس', 'desc' => 'ارسال سریع بین‌شهری با بیمه‌نامه', 'days' => '۱ تا ۳ روز کاری', 'cost' => 125000, 'free' => true, 'cities' => null],
            ['code' => 'tehran-express', 'name' => 'پیک اختصاصی بیوتی لند (تهران)', 'desc' => 'تحویل هم‌روز در شهر تهران', 'days' => 'همان روز', 'cost' => 95000, 'free' => true, 'cities' => ['تهران']],
        ];

        foreach ($carriers as $c) {
            ShippingCarrier::query()->updateOrCreate(
                ['code' => $c['code']],
                [
                    'name' => $c['name'],
                    'description' => $c['desc'],
                    'estimated_days' => $c['days'],
                    'cost' => $c['cost'],
                    'eligible_for_free_shipping' => $c['free'],
                    'enabled' => true,
                    'allowed_cities' => $c['cities'],
                ]
            );
        }
    }

    private function seedCouponsAndSms(): void
    {
        Coupon::query()->updateOrCreate(
            ['code' => 'BEAUTY10'],
            [
                'external_id' => 'cpn-beauty10',
                'type' => CouponType::Percent,
                'value' => 10,
                'min_order_amount' => 300000,
                'max_uses' => 500,
                'used_count' => 12,
                'active' => true,
                'expires_at' => '1408/12/29',
                'expires_at_utc' => now()->addYears(2),
                'description' => 'تخفیف ۱۰ درصدی خوش‌آمدگویی بیوتی لند',
            ]
        );

        Coupon::query()->updateOrCreate(
            ['code' => 'VIP200'],
            [
                'external_id' => 'cpn-vip200',
                'type' => CouponType::Fixed,
                'value' => 200000,
                'min_order_amount' => 1000000,
                'max_uses' => 100,
                'used_count' => 3,
                'active' => true,
                'expires_at' => '1408/06/31',
                'expires_at_utc' => now()->addYear(),
                'description' => '۲۰۰ هزار تومان هدیه خریدهای بالای ۱ میلیون تومان',
            ]
        );

        $smsTemplates = [
            ['code' => 'sms-otp', 'event' => SmsEvent::OtpVerification, 'label' => 'کد ورود یکبارمصرف', 'template' => 'کد تایید ورود به بیوتی لند: {code}'],
            ['code' => 'sms-created', 'event' => SmsEvent::OrderCreated, 'label' => 'ثبت سفارش جدید', 'template' => 'سفارش {order_number} با موفقیت در بیوتی لند ثبت شد.'],
            ['code' => 'sms-shipped', 'event' => SmsEvent::OrderShipped, 'label' => 'ارسال سفارش با کد رهگیری', 'template' => 'سفارش {order_number} ارسال شد. کد رهگیری: {tracking_code}'],
            ['code' => 'sms-delivered', 'event' => SmsEvent::OrderDelivered, 'label' => 'تحویل مرسوله', 'template' => 'سفارش {order_number} تحویل داده شد. از خرید شما سپاسگزاریم.'],
            ['code' => 'sms-cancelled', 'event' => SmsEvent::OrderCancelled, 'label' => 'لغو سفارش', 'template' => 'سفارش {order_number} لغو شد و موجودی بازگردانده شد.'],
            ['code' => 'sms-low-stock', 'event' => SmsEvent::LowStock, 'label' => 'اعلام موجود شدن کالا', 'template' => 'کالای محبوب شما در بیوتی لند دوباره موجود شد!'],
        ];

        foreach ($smsTemplates as $tpl) {
            SmsTemplate::query()->updateOrCreate(
                ['code' => $tpl['code']],
                [
                    'event' => $tpl['event'],
                    'label' => $tpl['label'],
                    'enabled' => true,
                    'template' => $tpl['template'],
                ]
            );
        }
    }

    private function seedCmsAndSeo(): void
    {
        $cmsSlices = [
            'rules' => [
                'vatPct' => 10,
                'freeShippingThreshold' => 2500000,
                'minOrderAmount' => 150000,
                'maxOrderQtyPerItem' => 10,
                'codMaxAmount' => 5000000,
                'returnWindowDays' => 7,
                'taxInvoicePrefix' => 'BL-INV-',
            ],
            'maintenanceMode' => ['value' => false],
            'brandConfig' => [
                'brandName' => 'بیوتی لند',
                'brandTagline' => 'تخصصی‌ترین فروشگاه اینترنتی لوازم آرایشی و مراقبت پوست اورجینال',
                'supportPhone' => '021-88990011',
                'supportEmail' => 'support@beautyland.ir',
            ],
            'heroSlides' => [
                ['id' => 'slide-1', 'title' => 'روتین درخشان پوست شیشه‌ای', 'subtitle' => 'تخفیف ویژه سرم‌های تخصصی آبرسان و ضد لک', 'ctaText' => 'مشاهده محصولات', 'ctaLink' => '/shop?category=skincare', 'image' => '/dow-assets/hero-care.webp'],
            ],
            'homeSections' => [
                ['id' => 'hero', 'enabled' => true, 'order' => 1],
                ['id' => 'usp', 'enabled' => true, 'order' => 2],
                ['id' => 'flashDeals', 'enabled' => true, 'order' => 3],
                ['id' => 'categories', 'enabled' => true, 'order' => 4],
                ['id' => 'featuredProducts', 'enabled' => true, 'order' => 5],
                ['id' => 'routineQuiz', 'enabled' => true, 'order' => 6],
            ],
            'quizQuestions' => [
                ['id' => 'skin_type', 'title' => 'نوع پوست شما کدام است؟', 'options' => ['خشک', 'چرب', 'مختلط', 'حساس', 'نرمال']],
                ['id' => 'concern', 'title' => 'اصلی‌ترین دغدغه پوستی شما چیست؟', 'options' => ['کم‌آبی و خشکی', 'لک و تیرگی', 'چین‌وچروک', 'منافذ باز و آکنه']],
            ],
        ];

        foreach ($cmsSlices as $key => $payload) {
            CmsSetting::query()->updateOrCreate(['key' => $key], ['payload' => $payload]);
        }

        SeoSetting::query()->updateOrCreate(
            ['key' => 'global'],
            [
                'payload' => [
                    'siteTitle' => 'بیوتی لند | فروشگاه تخصصی لوازم آرایشی و بهداشتی اورجینال',
                    'metaDescription' => 'خرید اینترنتی محصولات مراقبت پوست، ضد آفتاب و آرایشی اورجینال با تضمین اصالت و ارسال سریع.',
                    'disallowPaths' => ['/admin', '/checkout', '/cart', '/profile', '/api/'],
                ],
            ]
        );
    }

    private function seedEditorialAndReviews(): void
    {
        BlogPost::query()->updateOrCreate(
            ['slug' => 'how-to-layer-hyaluronic-acid'],
            [
                'external_id' => 'post-1',
                'title' => 'راهنمای کامل استفاده از سرم هیالورونیک اسید در روتین روزانه',
                'excerpt' => 'نحوه صحیح لایه‌گذاری سرم‌های آبرسان برای بیشترین جذب بدون احساس چسبندگی.',
                'content' => ['پوست مرطوب بهترین بستر برای جذب هیالورونیک اسید است.'],
                'body_html' => '<p>پوست مرطوب بهترین بستر برای جذب <strong>هیالورونیک اسید</strong> است.</p>',
                'read_time' => '۵ دقیقه',
                'category' => 'مراقبت پوست',
                'date_label' => '1405/09/01',
                'author' => 'دکتر مریم رضایی',
                'image' => '/dow-assets/article-skin.webp',
                'tags' => ['هیالورونیک اسید', 'آبرسانی', 'روتین پوست'],
                'seo_meta' => ['metaTitle' => 'راهنمای سرم هیالورونیک اسید | مجله بیوتی لند', 'metaDescription' => 'نکات علمی لایه‌گذاری سرم هیالورونیک اسید در روتین صبح و شب.'],
                'publish_status' => PublishStatus::Published,
            ]
        );

        CustomPage::query()->updateOrCreate(
            ['slug' => 'authenticity-guarantee'],
            [
                'external_id' => 'page-auth',
                'title' => 'ضمانت اصالت کالا و بچ‌کد بیوتی لند',
                'subtitle' => 'تضمین ۷ روزه بازگشت وجه در صورت مغایرت',
                'status' => 'published',
                'template' => 'blocks',
                'route_mode' => 'page',
                'show_in_footer' => true,
                'blocks' => [['type' => 'rich_text', 'html' => '<p>تمامی محصولات با بچ‌کد قابل استعلام عرضه می‌شوند.</p>']],
                'seo_meta' => ['metaTitle' => 'ضمانت اصالت کالا | بیوتی لند', 'metaDescription' => 'استعلام بچ‌کد و گارانتی اصالت محصولات آرایشی بیوتی لند.'],
            ]
        );

        CtaTemplate::query()->updateOrCreate(
            ['external_id' => 'cta-quiz'],
            [
                'name' => 'بنر روتین شخصی پوست',
                'tone' => 'brand',
                'badge' => 'مشاوره رایگان',
                'title' => 'روتین اختصاصی پوستت رو بساز',
                'subtitle' => 'در کمتر از یک دقیقه بهترین محصولات متناسب با نوع پوستت رو پیدا کن.',
                'button_text' => 'شروع تست پوست',
                'button_url' => '/routine',
                'created_at_label' => '1405/09/01',
            ]
        );

        $firstProduct = Product::query()->first();
        $sara = User::query()->where('mobile', '09123456789')->first();
        if ($firstProduct !== null && ! Review::query()->where('external_id', 'rev-1')->exists()) {
            $rev = new Review([
                'external_id' => 'rev-1',
                'product_id' => $firstProduct->id,
                'author' => 'سارا محمدی',
                'rating' => 5,
                'date_label' => '1405/09/02',
                'comment' => 'بافت بسیار سبکی دارد و سریع جذب پوست می‌شود.',
            ]);
            $rev->user_id = $sara?->id;
            $rev->is_buyer_verified = true;
            $rev->status = ReviewStatus::Approved;
            $rev->save();
        }

        if (! ContactSubmission::query()->where('external_id', 'msg-1')->exists()) {
            $msg = new ContactSubmission([
                'external_id' => 'msg-1',
                'name' => 'الناز کریمی',
                'phone' => '09124445566',
                'note' => 'آیا سفارش‌های ثبتی بالای ۲.۵ میلیون ارسال رایگان دارند؟',
                'created_at_label' => '1405/09/02',
            ]);
            $msg->status = ContactStatus::Unread;
            $msg->save();
        }

        CustomerCrmNote::query()->updateOrCreate(
            ['mobile' => '09123456789'],
            [
                'skin_type' => 'مختلط و حساس',
                'tags' => ['VIP', 'خریدار دائمی'],
                'note' => 'علاقه‌مند به سرم‌های آبرسان فاقد الکل.',
            ]
        );

        CustomForm::query()->updateOrCreate(
            ['slug' => 'skin-consultation'],
            [
                'external_id' => 'form-consultation',
                'title' => 'فرم مشاوره تخصصی پوست',
                'description' => 'مشخصات پوست خود را وارد کنید تا کارشناس با شما تماس بگیرد.',
                'status' => 'active',
                'submit_label' => 'ثبت درخواست مشاوره',
                'success_message' => 'درخواست مشاوره شما ثبت شد و طی ۲۴ ساعت با شما تماس می‌گیریم.',
                'fields' => [
                    ['name' => 'full_name', 'label' => 'نام کامل', 'type' => 'text', 'required' => true],
                    ['name' => 'mobile', 'label' => 'شماره تماس', 'type' => 'tel', 'required' => true],
                    ['name' => 'skin_concern', 'label' => 'دغدغه پوستی', 'type' => 'textarea', 'required' => false],
                ],
            ]
        );
    }

    private function seedOrdersAndLedger(): void
    {
        $sara = User::query()->where('mobile', '09123456789')->first();
        $product = Product::query()->first();

        if ($product !== null && ! Order::query()->where('order_number', 'BL-1405-1001')->exists()) {
            $order = new Order([
                'external_id' => 'ord-seed-1',
                'customer_name' => 'سارا محمدی',
                'mobile' => '09123456789',
                'email' => 'sara@example.com',
                'province' => 'تهران',
                'city' => 'تهران',
                'address' => 'تهران، زعفرانیه، خیابان مقدس اردبیلی، پلاک ۲۴',
                'postal_code' => '1988812345',
                'payment_method' => 'online',
                'gateway_code' => PaymentGatewayCode::Sep,
                'gateway_title' => 'درگاه سامان (SEP)',
                'shipping_method' => 'pishtaz',
                'shipping_title' => 'پست پیشتاز سراسری',
                'notes' => 'لطفاً با بسته‌بندی کادویی ارسال شود.',
                'shamsi_created_at' => '1405/09/01 - ۱۴:۲۰',
            ]);
            $order->order_number = 'BL-1405-1001';
            $order->user_id = $sara?->id;
            $order->subtotal = $product->sale_price;
            $order->discount = 0;
            $order->shipping_cost = 85000;
            $order->total = $product->sale_price + 85000;
            $order->vat_amount = (int) round(($order->total * 10) / 110);
            $order->gateway_fee = (int) round(($order->total * 1) / 100);
            $order->status = OrderStatus::Delivered;
            $order->settlement_status = SettlementStatus::Settled;
            $order->tracking_code = '9912345678901234';
            $order->stock_restored = false;
            $order->source = 'checkout';
            $order->iso_date = now()->startOfDay();
            $order->save();

            OrderItem::query()->create([
                'order_id' => $order->id,
                'product_id' => $product->id,
                'title' => $product->title,
                'sku' => 'BL-'.$product->id,
                'qty' => 1,
                'unit_price' => $product->sale_price,
                'unit_cogs' => $product->effectiveCogs(),
                'thumbnail' => $product->thumbnail,
            ]);
        }

        LedgerEntry::query()->updateOrCreate(
            ['external_id' => 'ldg-seed-1'],
            [
                'date_label' => '1405/09/01',
                'iso_date' => now()->toDateString(),
                'type' => LedgerEntryType::Expense,
                'category' => 'بسته‌بندی و ارسال',
                'title' => 'خرید جعبه‌های هدیه و ضربه‌گیر',
                'amount' => 450000,
                'method' => 'حواله بانکی',
                'reference' => 'TRX-9001',
                'note' => 'فاکتور ماهانه بسته‌بندی',
            ]
        );
    }
}
