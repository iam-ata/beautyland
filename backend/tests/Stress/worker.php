<?php

declare(strict_types=1);

use Illuminate\Contracts\Http\Kernel;
use Illuminate\Http\Request;

require __DIR__.'/../../vendor/autoload.php';

$stdin = stream_get_contents(STDIN);
/** @var array<string, mixed> $job */
$job = is_string($stdin) && $stdin !== '' ? json_decode($stdin, true, 512, JSON_THROW_ON_ERROR) : [];

$app = require __DIR__.'/../../bootstrap/app.php';
/** @var Kernel $kernel */
$kernel = $app->make(Kernel::class);

$method = strtoupper((string) ($job['method'] ?? 'GET'));
$uri = (string) ($job['uri'] ?? '/api/v1/health');
/** @var array<string, mixed> $body */
$body = is_array($job['body'] ?? null) ? $job['body'] : [];
/** @var array<string, string> $headers */
$headers = is_array($job['headers'] ?? null) ? $job['headers'] : [];

$content = $method === 'GET' ? null : json_encode($body, JSON_THROW_ON_ERROR);
$server = [
    'HTTP_ACCEPT' => 'application/json',
    'CONTENT_TYPE' => 'application/json',
];
foreach ($headers as $k => $v) {
    $serverKey = 'HTTP_'.strtoupper(str_replace('-', '_', $k));
    $server[$serverKey] = $v;
}

$request = Request::create($uri, $method, [], [], [], $server, $content);
$response = $kernel->handle($request);
$kernel->terminate($request, $response);

echo json_encode([
    'status' => $response->getStatusCode(),
    'headers' => [
        'x_idempotent_replayed' => $response->headers->get('X-Idempotent-Replayed'),
    ],
    'body' => json_decode((string) $response->getContent(), true),
], JSON_THROW_ON_ERROR);
