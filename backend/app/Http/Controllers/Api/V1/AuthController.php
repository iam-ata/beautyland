<?php

declare(strict_types=1);

namespace App\Http\Controllers\Api\V1;

use App\Actions\Auth\AdminLoginAction;
use App\Actions\Auth\VerifyOtpAndMergeAction;
use App\Http\Controllers\Controller;
use App\Http\Requests\Auth\AdminLoginForm;
use App\Http\Requests\Auth\OtpRequestForm;
use App\Http\Requests\Auth\OtpVerifyForm;
use App\Http\Resources\UserResource;
use App\Models\User;
use App\Services\Auth\OtpService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;

final class AuthController extends Controller
{
    public function requestOtp(OtpRequestForm $request, OtpService $otpService): JsonResponse
    {
        $mobile = (string) $request->validated('mobile');
        $result = $otpService->requestOtp($mobile, $request);

        return response()->json(['data' => $result]);
    }

    public function verifyOtp(OtpVerifyForm $request, VerifyOtpAndMergeAction $action): JsonResponse
    {
        $guestToken = $request->attributes->get('guest_token');
        $result = $action->execute(
            mobile: (string) $request->validated('mobile'),
            code: (string) $request->validated('code'),
            guestToken: is_string($guestToken) ? $guestToken : null,
            request: $request,
        );

        return response()->json([
            'data' => [
                'user' => new UserResource($result['user']),
                'token' => $result['token'],
                'token_type' => $result['token_type'],
            ],
        ]);
    }

    public function adminLogin(AdminLoginForm $request, AdminLoginAction $action): JsonResponse
    {
        $result = $action->execute(
            identity: (string) $request->validated('identity'),
            password: (string) $request->validated('password'),
            request: $request,
        );

        return response()->json([
            'data' => [
                'user' => new UserResource($result['user']),
                'token' => $result['token'],
                'token_type' => $result['token_type'],
            ],
        ]);
    }

    public function me(Request $request): JsonResponse
    {
        /** @var User $user */
        $user = $request->user();

        return response()->json(['data' => new UserResource($user)]);
    }

    public function logout(Request $request): JsonResponse
    {
        /** @var User|null $user */
        $user = $request->user();
        $user?->currentAccessToken()?->delete();

        if ($request->hasSession()) {
            Auth::guard('web')->logout();
            $request->session()->invalidate();
            $request->session()->regenerateToken();
        }

        return response()->json(['data' => ['logged_out' => true]]);
    }
}
