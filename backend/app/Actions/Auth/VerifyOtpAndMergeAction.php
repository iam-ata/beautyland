<?php

declare(strict_types=1);

namespace App\Actions\Auth;

use App\Models\User;
use App\Services\Auth\OtpService;
use App\Services\Checkout\CartService;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;

final class VerifyOtpAndMergeAction
{
    public function __construct(
        private readonly OtpService $otpService,
        private readonly CartService $cartService,
    ) {
    }

    /**
     * @return array{user: User, token: string|null, token_type: string}
     */
    public function execute(string $mobile, string $code, ?string $guestToken, Request $request): array
    {
        $user = $this->otpService->verifyOtp($mobile, $code, $request);

        if ($guestToken !== null && $guestToken !== '') {
            $this->cartService->mergeGuestStateIntoUser($guestToken, $user);
        }

        if ($request->hasSession()) {
            Auth::guard('web')->login($user);
            $request->session()->regenerate();
        }

        $plainToken = $user->createToken('customer-api', ['customer'])->plainTextToken;

        return [
            'user' => $user,
            'token' => $plainToken,
            'token_type' => 'Bearer',
        ];
    }
}
