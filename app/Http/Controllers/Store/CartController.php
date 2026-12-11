<?php

namespace App\Http\Controllers\Store;

use App\Http\Controllers\Controller;
use App\Models\Product;
use App\Services\CartService;
use Illuminate\Http\Request;

class CartController extends Controller
{
    public function index(CartService $cart)
    {
        $items = $cart->items();

        return view('store.cart', ['items' => $items] + $cart->totals($items));
    }

    public function add(Request $request, CartService $cartService)
    {
        $data = $request->validate([
            'product_id' => ['required', 'exists:products,id'],
            'variant_id' => ['nullable', 'integer'],
            'qty' => ['nullable', 'integer', 'min:1', 'max:99'],
            'color' => ['nullable', 'string', 'max:40'], // old text colours (products without variants)
        ]);

        $product = Product::active()->with('variants')->findOrFail($data['product_id']);
        $bag = session('cart', []);

        $variant = null;
        $variantId = (int) ($data['variant_id'] ?? 0);

        if ($variantId > 0) {
            // An explicitly selected additional option.
            $variant = $product->variants->firstWhere('id', $variantId);

            if (! $variant) {
                return back()->with('error', 'The selected product option is invalid.');
            }

            if ((int) $variant->stock < 1) {
                return back()->with('error', 'Sorry, the selected option is out of stock.');
            }

            $key = $product->id . '|v' . $variant->id;
            $limit = (int) $variant->stock;

            $inCart = collect($bag)
                ->filter(fn ($qty, $k) => (string) $k === $key)
                ->sum();

            $label = $product->name . ' (' . ($variant->name ?: 'Selected option') . ')';
        } else {
            // Default product is always a separate purchasable option.
            if ((int) $product->stock < 1) {
                return back()->with('error', 'Sorry, the default product is out of stock.');
            }

            $key = $product->id . '|default';
            $limit = (int) $product->stock;

            $inCart = (int) ($bag[$key] ?? 0);
            $label = $product->name . ' (Default product)';
        }

        $allowed = $limit - (int) $inCart;

        if ($allowed < 1) {
            return back()->with('error', 'You already have the maximum available quantity in your cart.');
        }

        $bag[$key] = ($bag[$key] ?? 0) + min($data['qty'] ?? 1, $allowed);
        session(['cart' => $bag]);

        if ($request->filled('buy_now')) {
            return redirect()->route('store.cart');
        }

        return back()->with('success', $label . ' added to cart.');
    }

    public function update(Request $request)
    {
        $bag = [];

        foreach ((array) $request->input('items', []) as $row) {
            $key = (string) ($row['key'] ?? '');
            $qty = (int) ($row['qty'] ?? 0);

            if ($key !== '' && $qty > 0) {
                $bag[$key] = min($qty, 99);
            }
        }

        session(['cart' => $bag]);

        return back()->with('success', 'Cart updated.');
    }

    public function remove(Request $request)
    {
        $bag = session('cart', []);
        unset($bag[(string) $request->input('key')]);
        session(['cart' => $bag]);

        return back()->with('success', 'Item removed.');
    }
}