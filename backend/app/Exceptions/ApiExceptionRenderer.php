<?php

declare(strict_types=1);

namespace App\Exceptions;

final class ApiExceptionRenderer
{
    public function render(\Throwable $e, \Illuminate\Http\Request $request): \Symfony\Component\HttpFoundation\Response
    {
        $requestId = (string) ($request->attributes->get('request_id') ?? $request->header('X-Request-Id') ?? '');
        $instance = '/'.ltrim($request->path(), '/');

        if ($e instanceof \Illuminate\Http\Exceptions\HttpResponseException) {
            return $e->getResponse();
        }

        if ($e instanceof DomainException) {
            $headers = $this->baseHeaders($requestId);
            if ($e->retryAfterSeconds > 0) {
                $headers['Retry-After'] = (string) $e->retryAfterSeconds;
            }

            return $this->problemJson(
                type: $e->errorType,
                title: $e->title,
                status: $e->status,
                detail: $e->getMessage(),
                instance: $instance,
                errors: $e->errors,
                requestId: $requestId,
                headers: $headers,
            );
        }

        if ($e instanceof \Illuminate\Validation\ValidationException) {
            $errors = [];
            foreach ($e->errors() as $field => $messages) {
                foreach ($messages as $message) {
                    $errors[] = ['field' => (string) $field, 'message' => (string) $message];
                }
            }

            return $this->problemJson(
                type: 'https://beautyland.ir/probs/validation-error',
                title: 'Validation Failed',
                status: $e->status,
                detail: $e->getMessage(),
                instance: $instance,
                errors: $errors,
                requestId: $requestId,
                headers: $this->baseHeaders($requestId),
            );
        }

        if ($e instanceof \Illuminate\Auth\AuthenticationException) {
            return $this->problemJson(
                type: 'https://beautyland.ir/probs/unauthenticated',
                title: 'Unauthenticated',
                status: 401,
                detail: 'احراز هویت برای دسترسی به این منبع الزامی است.',
                instance: $instance,
                errors: [],
                requestId: $requestId,
                headers: $this->baseHeaders($requestId),
            );
        }

        if ($e instanceof \Illuminate\Auth\Access\AuthorizationException
            || $e instanceof \Symfony\Component\HttpKernel\Exception\AccessDeniedHttpException) {
            return $this->problemJson(
                type: 'https://beautyland.ir/probs/forbidden',
                title: 'Forbidden',
                status: 403,
                detail: 'شما مجوز انجام این عملیات را ندارید.',
                instance: $instance,
                errors: [],
                requestId: $requestId,
                headers: $this->baseHeaders($requestId),
            );
        }

        if ($e instanceof \Illuminate\Database\Eloquent\ModelNotFoundException
            || $e instanceof \Symfony\Component\HttpKernel\Exception\NotFoundHttpException) {
            return $this->problemJson(
                type: 'https://beautyland.ir/probs/not-found',
                title: 'Resource Not Found',
                status: 404,
                detail: 'منبع یا مسیر درخواستی یافت نشد.',
                instance: $instance,
                errors: [],
                requestId: $requestId,
                headers: $this->baseHeaders($requestId),
            );
        }

        if ($e instanceof \Illuminate\Http\Exceptions\ThrottleRequestsException) {
            $headers = array_merge($this->baseHeaders($requestId), $e->getHeaders());

            return $this->problemJson(
                type: 'https://beautyland.ir/probs/rate-limit-exceeded',
                title: 'Too Many Requests',
                status: 429,
                detail: 'تعداد درخواست‌های شما از حد مجاز فراتر رفته است.',
                instance: $instance,
                errors: [],
                requestId: $requestId,
                headers: $headers,
            );
        }

        if ($e instanceof \Symfony\Component\HttpKernel\Exception\HttpExceptionInterface) {
            $headers = array_merge($this->baseHeaders($requestId), $e->getHeaders());

            return $this->problemJson(
                type: 'https://beautyland.ir/probs/http-error',
                title: \Symfony\Component\HttpFoundation\Response::$statusTexts[$e->getStatusCode()] ?? 'HTTP Error',
                status: $e->getStatusCode(),
                detail: $e->getMessage() !== '' ? $e->getMessage() : 'خطای درخواست رخ داده است.',
                instance: $instance,
                errors: [],
                requestId: $requestId,
                headers: $headers,
            );
        }

        \Illuminate\Support\Facades\Log::error('API_500_SUMMARY', [
            'exception' => $e::class,
            'message' => $e->getMessage(),
            'file' => $e->getFile(),
            'line' => $e->getLine(),
            'path' => $instance,
            'request_id' => $requestId,
        ]);

        $detail = config('app.debug') ? $e->getMessage() : 'خطای داخلی سرور رخ داد.';

        return $this->problemJson(
            type: 'https://beautyland.ir/probs/internal-error',
            title: 'Internal Server Error',
            status: 500,
            detail: $detail,
            instance: $instance,
            errors: [],
            requestId: $requestId,
            headers: $this->baseHeaders($requestId),
        );
    }

    /**
     * @param  list<array{field?: string, code?: string, message: string}>  $errors
     * @param  array<string, string|int>  $headers
     */
    private function problemJson(
        string $type,
        string $title,
        int $status,
        string $detail,
        string $instance,
        array $errors,
        string $requestId,
        array $headers,
    ): \Illuminate\Http\JsonResponse {
        return response()->json([
            'type' => $type,
            'title' => $title,
            'status' => $status,
            'detail' => $detail,
            'instance' => $instance,
            'errors' => $errors,
            'request_id' => $requestId,
        ], $status, $headers);
    }

    /**
     * @return array<string, string>
     */
    private function baseHeaders(string $requestId): array
    {
        $headers = ['Content-Type' => 'application/problem+json'];
        if ($requestId !== '') {
            $headers['X-Request-Id'] = $requestId;
        }

        return $headers;
    }
}
