<?php

declare(strict_types=1);

return [
    'paths' => ['api/*', 'sanctum/csrf-cookie'],

    'allowed_methods' => ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],

    'allowed_origins' => array_values(array_filter(array_map(
        static fn (string $origin): string => trim($origin),
        explode(',', (string) env('CORS_ALLOWED_ORIGINS', 'http://localhost:3000,http://127.0.0.1:3000,http://localhost:5173,http://127.0.0.1:5173'))
    ))),

    'allowed_origins_patterns' => filter_var(env('CORS_ALLOW_VERCEL_APP', false), FILTER_VALIDATE_BOOLEAN)
        ? ['#^https://[a-z0-9\-]+\.vercel\.app$#']
        : [],

    'allowed_headers' => [
        'Accept',
        'Authorization',
        'Content-Type',
        'Origin',
        'X-Requested-With',
        'X-XSRF-TOKEN',
        'X-Request-Id',
        'Idempotency-Key',
        'X-Client-Key',
        'X-Api-Key',
        'X-Timestamp',
        'X-Signature',
        'X-Guest-Token',
        'If-None-Match',
    ],

    'exposed_headers' => [
        'X-Request-Id',
        'ETag',
        'Cache-Control',
        'Retry-After',
        'X-RateLimit-Limit',
        'X-RateLimit-Remaining',
    ],

    'max_age' => 3600,

    'supports_credentials' => (bool) env('CORS_SUPPORTS_CREDENTIALS', true),
];
