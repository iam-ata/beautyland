<?php

declare(strict_types=1);

namespace App\Http\Controllers\Api\V1;

use App\Actions\Order\SubmitCancelReturnAction;
use App\Http\Controllers\Controller;
use App\Http\Requests\Storefront\AddressRequest;
use App\Http\Requests\Storefront\CancelReturnRequest;
use App\Http\Resources\OrderResource;
use App\Http\Resources\UserResource;
use App\Models\Order;
use App\Models\User;
use App\Models\UserAddress;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Str;

final class CustomerPortalController extends Controller
{
    public function updateProfile(Request $request): JsonResponse
    {
        /** @var User $user */
        $user = $request->user();
        $v = $request->validate([
            'name' => ['sometimes', 'string', 'min:2', 'max:120'],
            'email' => ['nullable', 'email', 'max:160'],
            'skin_type' => ['nullable', 'string', 'max:120'],
            'city' => ['nullable', 'string', 'max:80'],
            'address' => ['nullable', 'string', 'max:500'],
        ]);

        $user->fill($v);
        $user->save();

        return response()->json(['data' => new UserResource($user)]);
    }

    public function orders(Request $request): JsonResponse
    {
        /** @var User $user */
        $user = $request->user();
        $orders = Order::query()
            ->with('items')
            ->where('user_id', $user->id)
            ->orderByDesc('id')
            ->paginate(20);

        return response()->json(['data' => OrderResource::collection($orders->items()), 'meta' => ['total' => $orders->total()]]);
    }

    public function showOrder(Order $order): JsonResponse
    {
        $this->authorize('view', $order);

        return response()->json(['data' => new OrderResource($order->load('items'))]);
    }

    public function requestCancelReturn(
        CancelReturnRequest $request,
        Order $order,
        SubmitCancelReturnAction $action,
    ): JsonResponse {
        $this->authorize('cancelOrReturn', $order);

        /** @var User $user */
        $user = $request->user();
        $updated = $action->execute(
            order: $order,
            type: (string) $request->validated('type'),
            reason: (string) $request->validated('reason'),
            actor: $user,
            request: $request,
        );

        return response()->json(['data' => new OrderResource($updated)]);
    }

    public function addresses(Request $request): JsonResponse
    {
        /** @var User $user */
        $user = $request->user();

        return response()->json(['data' => $user->addresses()->orderByDesc('is_default')->orderBy('id')->get()]);
    }

    public function storeAddress(AddressRequest $request): JsonResponse
    {
        /** @var User $user */
        $user = $request->user();
        $dto = $request->toDto();

        if ($dto->isDefault) {
            UserAddress::query()->where('user_id', $user->id)->update(['is_default' => false]);
        }

        $address = UserAddress::query()->create([
            'user_id' => $user->id,
            'external_id' => 'addr-'.Str::uuid()->toString(),
            'label' => $dto->label,
            'full_name' => $dto->fullName,
            'mobile' => $dto->mobile,
            'province' => $dto->province,
            'city' => $dto->city,
            'address' => $dto->address,
            'postal_code' => $dto->postalCode,
            'is_default' => $dto->isDefault,
        ]);

        return response()->json(['data' => $address], 201);
    }

    public function updateAddress(AddressRequest $request, UserAddress $address): JsonResponse
    {
        $this->authorize('update', $address);
        $dto = $request->toDto();

        if ($dto->isDefault) {
            UserAddress::query()->where('user_id', $address->user_id)->update(['is_default' => false]);
        }

        $address->update([
            'label' => $dto->label,
            'full_name' => $dto->fullName,
            'mobile' => $dto->mobile,
            'province' => $dto->province,
            'city' => $dto->city,
            'address' => $dto->address,
            'postal_code' => $dto->postalCode,
            'is_default' => $dto->isDefault,
        ]);

        return response()->json(['data' => $address]);
    }

    public function destroyAddress(UserAddress $address): JsonResponse
    {
        $this->authorize('delete', $address);
        $address->delete();

        return response()->json(['data' => ['deleted' => true]]);
    }
}
