<?php

declare(strict_types=1);

return [
    'auth_topology' => env('AUTH_TOPOLOGY', 'spa_cookie'),

    'frontend_url' => env('FRONTEND_URL', 'http://localhost:5173'),

    'spa_client_key' => env('SPA_CLIENT_KEY', ''),

    'admin_initial_password' => env('ADMIN_INITIAL_PASSWORD'),

    'otp' => [
        'ttl_seconds' => (int) env('OTP_TTL_SECONDS', 120),
        'max_attempts' => (int) env('OTP_MAX_ATTEMPTS', 5),
        'lockout_seconds' => (int) env('OTP_LOCKOUT_SECONDS', 300),
    ],

    'hmac' => [
        'timestamp_skew_seconds' => (int) env('HMAC_SKEW_SECONDS', 300),
    ],

    'checkout' => [
        'enable_live_payments' => env('BEAUTYLAND_ENABLE_LIVE_PAYMENTS', false),
        'reservation_ttl_minutes' => (int) env('CHECKOUT_RESERVATION_TTL_MINUTES', 15),
        'idempotency_ttl_hours' => (int) env('IDEMPOTENCY_TTL_HOURS', 24),
        'stale_payment_reconcile_minutes' => (int) env('STALE_PAYMENT_RECONCILE_MINUTES', 10),
    ],

    'search' => [
        'driver' => env('BEAUTYLAND_SEARCH_DRIVER', 'sql'),
        'meilisearch_host' => env('MEILISEARCH_HOST', 'http://127.0.0.1:7700'),
        'meilisearch_key' => env('MEILISEARCH_KEY', ''),
    ],

    'sms' => [
        'driver' => env('SMS_DRIVER', 'log'),
        'kavenegar_api_key' => env('KAVENEGAR_API_KEY', ''),
        'kavenegar_sender' => env('KAVENEGAR_SENDER', '10008663'),
        'melipayamak_username' => env('MELIPAYAMAK_USERNAME', ''),
        'melipayamak_password' => env('MELIPAYAMAK_PASSWORD', ''),
        'melipayamak_from' => env('MELIPAYAMAK_FROM', ''),
    ],

    'circuit_breaker' => [
        'failure_threshold' => (int) env('CIRCUIT_BREAKER_THRESHOLD', 5),
        'cooldown_seconds' => (int) env('CIRCUIT_BREAKER_COOLDOWN_SECONDS', 60),
    ],

    'media' => [
        'max_upload_kb' => (int) env('MEDIA_MAX_UPLOAD_KB', 5120),
        'variants' => [
            'thumb' => 150,
            'card' => 400,
            'detail' => 900,
        ],
    ],

    'slow_query_threshold_ms' => (int) env('SLOW_QUERY_THRESHOLD_MS', 300),
];
