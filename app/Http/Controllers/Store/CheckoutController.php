<?php

namespace App\Http\Controllers\Store;

use App\Http\Controllers\Controller;
use App\Models\AdminNotification;
use App\Models\Order;
use App\Models\Product;
use App\Models\ProductVariant;
use App\Services\CartService;
use App\Services\StockService;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Http;
use Illuminate\Validation\ValidationException;
use Throwable;

class CheckoutController extends Controller
{
    public function show(CartService $cart)
    {
        $items = $cart->items();
        if ($items->isEmpty()) {
            return redirect()->route('store.cart')->with('error', 'Your cart is empty.');
        }

        // Saved addresses for logged-in user — default first
        $savedAddresses = auth()->check()
            ? auth()->user()->addresses()->orderByDesc('is_default')->latest()->get()
            : collect();

        $defaultAddress = $savedAddresses->firstWhere('is_default', true) ?? $savedAddresses->first();

        return view('store.checkout', [
            'items' => $items,
            'savedAddresses' => $savedAddresses,
            'defaultAddress' => $defaultAddress,
            'onlinePercent' => (float) config('store.online_discount_percent'),
        ] + $cart->totals($items));
    }


public function place(Request $request, CartService $cart, StockService $stock)
{
    $data = $request->validate([
        'name' => ['required', 'string', 'max:120'],
        'phone' => ['required', 'regex:/^[0-9+\-\s]{10,15}$/'],
        'email' => ['nullable', 'email', 'max:255'],
        'address' => ['required', 'string', 'max:500'],
        'post_name' => ['required', 'string', 'max:100'],
        'city' => ['required', 'string', 'max:100'],
        'state' => ['required', 'string', 'max:100'],
        'pincode' => ['required', 'digits:6'],
        'notes' => ['nullable', 'string', 'max:500'],
        'payment_method' => ['required', 'in:cod,razorpay'],
        'save_address' => ['nullable', 'boolean'],
        'saved_address_id' => ['nullable', 'integer'],
    ], [
        'phone.regex' => 'Please enter a valid phone number.',
        'pincode.digits' => 'Pincode must be 6 digits.',
    ]);

    // Determine whether this payment method requires Razorpay.
    $codFee = (float) config('store.cod_confirmation_fee', 50);

    $needsRazorpay = $data['payment_method'] === 'razorpay'
        || (
            $data['payment_method'] === 'cod'
            && $codFee > 0
        );

    // Check Razorpay configuration only when payment is actually required.
    if ($needsRazorpay && (
        !config('services.razorpay.key_id')
        || !config('services.razorpay.key_secret')
    )) {
        if ($request->expectsJson()) {
            return response()->json(['message' => 'Razorpay is not configured. Please contact the store before placing this order.'], 422);
        }
        return back()->withInput()->withErrors([
            'payment_method' => 'Razorpay is not configured. Please contact the store before placing this order.',
        ]);
    }

    // Create order and save its items.
    $order = DB::transaction(function () use ($data, $cart, $codFee) {

        $items = $cart->items();

        if ($items->isEmpty()) {
            return null;
        }

        // Lock and recheck product and variant stock.
        $products = Product::whereIn(
            'id',
            $items->pluck('product.id')->unique()->all()
        )->lockForUpdate()->get()->keyBy('id');

        $variants = ProductVariant::whereIn(
            'id',
            $items->pluck('variant_id')->filter()->unique()->all()
        )->lockForUpdate()->get()->keyBy('id');

        foreach ($items->groupBy(
            fn ($item) => $item->variant_id
                ? 'v' . $item->variant_id
                : 'p' . $item->product->id
        ) as $pool => $rows) {

            $need = (int) $rows->sum('qty');
            $first = $rows->first();

            $have = $first->variant_id
                ? (int) ($variants->get($first->variant_id)?->stock ?? 0)
                : (int) ($products->get($first->product->id)?->stock ?? 0);

            if ($have < $need) {
                throw ValidationException::withMessages([
                    'cart' => 'A product or selected option no longer has enough stock. Please update your cart.',
                ]);
            }
        }

        // Calculate totals. Online payment receives the configured discount.
        $totals = $cart->totals($items, $data['payment_method']);

        if (
            $data['payment_method'] === 'cod'
            && $codFee > 0
            && (float) $totals['total'] < $codFee
        ) {
            throw ValidationException::withMessages([
                'payment_method' => 'The order total must be at least ₹' . number_format($codFee, 2) . ' to use Cash on Delivery.',
            ]);
        }

        // Remove checkout-only fields before saving the order.
        $orderData = collect($data)
            ->except(['payment_method', 'save_address', 'saved_address_id'])
            ->all();

        $order = Order::create($orderData + $totals + [
            'order_number' => $this->makeNumber(),
            'user_id' => auth()->id(),
            'payment_method' => $data['payment_method'],
            'payment_status' => 'pending',
            'cod_confirmation_fee' => $data['payment_method'] === 'cod'
                ? $codFee
                : 0,
            'status' => 'pending',
        ]);

        // Save the exact selected product option as an order snapshot.
        foreach ($items as $item) {
            $order->items()->create([
                'product_id' => $item->product->id,
                'name' => $item->product->name,
                'sku' => $item->sku,
                'color' => $item->color,
                'variant_id' => $item->variant_id,
                'variant_name' => $item->variant_name ?? $item->color,
                'variant_image' => $item->variant_image,
                'unit' => $item->product->unit_label,
                'price' => $item->unit_price,
                'qty' => $item->qty,
                'line_total' => $item->line_total,
            ]);
        }

        return $order;
    });

    if (!$order) {
        return redirect()->route('store.cart')
            ->with('error', 'Your cart is empty.');
    }

    // Save address to the customer's account, if applicable.
    if (auth()->check()) {
        $user = auth()->user();

        $shouldSave = !empty($data['save_address'])
            || !$user->addresses()->exists();

        if ($shouldSave) {
            $exists = $user->addresses()->where([
                ['name', $data['name']],
                ['phone', $data['phone']],
                ['address', $data['address']],
                ['pincode', $data['pincode']],
            ])->exists();

            if (!$exists) {
                $isFirst = !$user->addresses()->exists();

                if ($isFirst) {
                    $user->addresses()->update(['is_default' => false]);
                }

                $user->addresses()->create([
                    'label' => 'Home',
                    'name' => $data['name'],
                    'phone' => $data['phone'],
                    'address' => $data['address'],
                    'post_name' => $data['post_name'],
                    'city' => $data['city'],
                    'state' => $data['state'],
                    'pincode' => $data['pincode'],
                    'is_default' => $isFirst,
                ]);
            }
        }
    }

    // CASE 1: COD with zero confirmation fee.
    // No Razorpay payment is needed.
    if (
        $order->payment_method === 'cod'
        && (float) $order->cod_confirmation_fee <= 0
    ) {
        DB::transaction(function () use ($order, $stock) {

            $locked = Order::whereKey($order->id)
                ->lockForUpdate()
                ->firstOrFail();

            if ($locked->status !== 'confirmed') {
                $stock->deduct(
                    $locked->items()->get(),
                    'Insufficient stock. Please contact the store.',
                    'stock'
                );

                $locked->update([
                    'payment_status' => 'pending',
                    'status' => 'confirmed',
                ]);
            }
        });

        AdminNotification::notifyAdmin(
            'order_placed',
            'New COD Order ' . $order->order_number,
            'COD order placed by ' . $order->name,
            '/admin/orders/' . $order->id
        );

        $cart->clear();

        session()->forget('pending_payment_order');
        session(['last_order' => $order->order_number]);

        if ($request->expectsJson()) {
            return response()->json(['redirect' => url('/order/' . $order->order_number)]);
        }
        return redirect()->route(
            'store.order.success',
            $order->order_number
        );
    }

    // CASE 2 and 3:
    // COD with a fee: collect only the fee.
    // Online payment: collect the full discounted order total.
    try {

        $paymentAmount = $order->payment_method === 'cod'
            ? (float) $order->cod_confirmation_fee
            : (float) $order->total;

        $response = Http::withBasicAuth(
            config('services.razorpay.key_id'),
            config('services.razorpay.key_secret')
        )
            ->acceptJson()
            ->asJson()
            ->timeout(20)
            ->post('https://api.razorpay.com/v1/orders', [
                'amount' => (int) round($paymentAmount * 100),
                'currency' => 'INR',
                'receipt' => $order->order_number,
                'notes' => [
                    'store_order_number' => $order->order_number,
                    'payment_type' => $order->payment_method === 'cod'
                        ? 'cod_confirmation_fee'
                        : 'full_order_payment',
                ],
            ]);

        if (!$response->successful() || !$response->json('id')) {
            throw new \RuntimeException(
                'Razorpay could not create a payment order.'
            );
        }

        $order->update([
            'razorpay_order_id' => $response->json('id'),
        ]);

        session(['pending_payment_order' => $order->order_number]);

        if ($request->expectsJson()) {
            return response()->json([
                'order_number' => $order->order_number,
                'razorpay_key' => config('services.razorpay.key_id'),
                'razorpay_order_id' => $order->razorpay_order_id,
                'amount' => (int) round($paymentAmount * 100),
                'currency' => 'INR',
                'customer' => ['name' => $order->name, 'email' => $order->email, 'phone' => $order->phone],
                'is_cod_confirmation' => $order->payment_method === 'cod',
                'description' => $order->payment_method === 'cod' ? 'Non-refundable COD confirmation fee' : 'Order payment',
            ]);
        }
        return view('store.razorpay', [
            'order' => $order->fresh(),
            'razorpayKey' => config('services.razorpay.key_id'),
            'paymentAmount' => $paymentAmount,
            'isCodConfirmation' => $order->payment_method === 'cod',
        ]);

    } catch (Throwable $e) {

        report($e);

        DB::transaction(function () use ($order) {
            $order->items()->delete();
            $order->delete();
        });

        session()->forget('pending_payment_order');

        return redirect()
            ->route('store.checkout')
            ->withInput()
            ->with('error', 'Unable to start Razorpay payment. Please try again.');
    }
}


    public function verifyPayment(Request $request, CartService $cart, StockService $stock)
    {
        $data = $request->validate([
            'razorpay_payment_id' => ['required', 'string', 'max:100'],
            'razorpay_order_id' => ['required', 'string', 'max:100'],
            'razorpay_signature' => ['required', 'string', 'size:64'],
        ]);

        $number = session('pending_payment_order');
        $order = Order::with('items')->where('order_number', $number)->whereIn('payment_method', ['razorpay', 'cod'])->firstOrFail();
        abort_unless(hash_equals((string) $order->razorpay_order_id, $data['razorpay_order_id']), 403);

        $expected = hash_hmac('sha256', $order->razorpay_order_id.'|'.$data['razorpay_payment_id'], config('services.razorpay.key_secret'));
        $expectedAmount = $order->payment_method === 'cod' ? (float) $order->cod_confirmation_fee : (float) $order->total;
        $expectedAmountPaise = (int) round($expectedAmount * 100);
        if (! hash_equals($expected, $data['razorpay_signature'])) {
            return response()->json(['message' => 'Payment verification failed. No order confirmation was made.'], 422);
        }

        $paymentResponse = Http::withBasicAuth(config('services.razorpay.key_id'), config('services.razorpay.key_secret'))
            ->acceptJson()->timeout(20)->get('https://api.razorpay.com/v1/payments/'.$data['razorpay_payment_id']);
        if (! $paymentResponse->successful()) return response()->json(['message' => 'Could not confirm payment with Razorpay. Please contact the store before retrying.'], 503);

        $payment = $paymentResponse->json();
        if (($payment['order_id'] ?? null) !== $order->razorpay_order_id || (int) ($payment['amount'] ?? 0) !== $expectedAmountPaise || ($payment['currency'] ?? null) !== 'INR') {
            return response()->json(['message' => 'Payment details do not match this order.'], 422);
        }

        if (($payment['status'] ?? null) === 'authorized') {
            $capture = Http::withBasicAuth(config('services.razorpay.key_id'), config('services.razorpay.key_secret'))
                ->acceptJson()->asJson()->timeout(20)->post('https://api.razorpay.com/v1/payments/'.$data['razorpay_payment_id'].'/capture', [
                    'amount' => $expectedAmountPaise, 'currency' => 'INR',
                ]);
            if (! $capture->successful() || $capture->json('status') !== 'captured') {
                return response()->json(['message' => 'Payment is authorised but not yet captured. Please contact the store for confirmation.'], 409);
            }
            $payment = $capture->json();
        }
        if (($payment['status'] ?? null) !== 'captured') {
            return response()->json(['message' => 'Razorpay has not marked this payment as captured.'], 422);
        }

        $settledNow = DB::transaction(function () use ($order, $data, $stock) {
            $locked = Order::whereKey($order->id)->lockForUpdate()->firstOrFail();
            $alreadySettled = $locked->payment_method === 'cod'
                ? in_array($locked->payment_status, ['partially_paid', 'paid'], true)
                : $locked->payment_status === 'paid';
            if ($alreadySettled) {
                return false;
            }

            $lines = $locked->items()->get();
            $stock->deduct($lines, 'Payment was received, but stock needs manual review. Please contact the store.', 'stock');
            $locked->update([
                'payment_status' => $locked->payment_method === 'cod' ? 'partially_paid' : 'paid',
                'razorpay_payment_id' => $data['razorpay_payment_id'],
                'cod_confirmation_paid_at' => $locked->payment_method === 'cod' ? now() : null,
                'status' => 'confirmed',
            ]);

            return true;
        });

        if ($settledNow) {
            $order->refresh()->load('items');
            $customerEmail = $order->email ?: $order->user?->email;
            if ($customerEmail) {
                try {
                    \Illuminate\Support\Facades\Mail::send('emails.order-confirmation', ['order' => $order], function ($mail) use ($customerEmail, $order) {
                        $mail->to($customerEmail)->subject('Order confirmed — ' . $order->order_number);
                    });
                } catch (\Throwable $e) {
                    \Illuminate\Support\Facades\Log::warning('Order confirmation email failed: ' . $e->getMessage(), ['order_id' => $order->id]);
                }
            }
            $isCod = $order->payment_method === 'cod';
            AdminNotification::notifyAdmin(
                'order_placed',
                'New Order ' . $order->order_number,
                ($isCod ? 'COD order confirmed after Rs.' . number_format($order->cod_confirmation_fee, 2) . ' fee' : 'Online order of Rs.' . number_format($order->total) . ($order->discount > 0 ? ' (after Rs.' . number_format($order->discount) . ' online discount)' : '')) . ' by ' . $order->name,
                '/admin/orders/' . $order->id
            );
            AdminNotification::notifyAdmin(
                'payment',
                ($isCod ? 'COD Confirmation Fee Received — ' : 'Payment Received — ') . $order->order_number,
                'Rs.' . number_format($expectedAmountPaise / 100, 2) . ' received via Razorpay',
                '/admin/orders/' . $order->id
            );
        }

        $cart->clear();
        session()->forget('pending_payment_order');
        session(['last_order' => $order->order_number]);
        return response()->json(['redirect' => route('store.order.success', $order->order_number)]);
    }

    public function success(string $number)
    {
        abort_unless(session('last_order') === $number, 404);
        $order = Order::with(['items.product', 'items.variant'])->where('order_number', $number)->firstOrFail();
        return view('store.order-success', ['order' => $order]);
    }

    private function makeNumber(): string
    {
        do {
            $number = config('store.order_prefix', 'ORD').'-'.now()->format('ymd').'-'.random_int(1000, 9999);
        } while (Order::where('order_number', $number)->exists());
        return $number;
    }
}