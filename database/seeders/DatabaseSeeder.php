<?php

namespace Database\Seeders;

use App\Models\Brand;
use App\Models\Category;
use App\Models\Product;
use App\Models\Setting;
use App\Models\User;
use Illuminate\Database\Seeder;

class DatabaseSeeder extends Seeder
{
    /**
     * Safe, repeatable demo seed data for a fresh/local installation.
     * Existing products and user passwords are not overwritten.
     */
    public function run(): void
    {
        $adminEmail = env('ADMIN_EMAIL', 'admin@example.com');
        $adminPassword = env('ADMIN_PASSWORD', 'ChangeMe123!');

        User::firstOrCreate(
            ['email' => $adminEmail],
            ['name' => 'Store Administrator', 'password' => $adminPassword, 'is_admin' => true]
        );
        User::where('email', $adminEmail)->update(['is_admin' => true]);

        $setting = Setting::first();
        if (!$setting) {
            Setting::create([
                'site_name' => 'JSS Electronics',
                'tagline' => 'Everyday essentials, thoughtfully selected.',
                'marquee_text' => "FREE SHIPPING ON ALL ORDERS 🚚\nEXTRA 5% OFF ON ONLINE PAYMENT 💳\nCASH ON DELIVERY 💵\nDISPATCH WITHIN 48 HOURS 💗\nEASY 7-DAY RETURNS 🔁\nNEW DROPS EVERY WEEK ✨",
                'footer_about' => 'Discover carefully selected electronics, accessories and everyday essentials.',
                'footer_copyright' => '© ' . date('Y') . ' JSS Electronics. All Rights Reserved.',
            ]);
        }

        $categoryNames = ['Accessories', 'Audio', 'Mobile Phones', 'Unisex glasses', 'Wearables'];
        $categories = [];
        foreach ($categoryNames as $name) {
            $categories[$name] = Category::firstOrCreate(
                ['slug' => str($name)->slug()->toString()],
                ['name' => $name, 'is_active' => true]
            );
        }

        $brandNames = ['boAt', 'Noise', 'Samsung', 'Fastrack', 'JBL'];
        $brands = [];
        foreach ($brandNames as $name) {
            $brands[$name] = Brand::firstOrCreate(
                ['slug' => str($name)->slug()->toString()],
                ['name' => $name, 'is_active' => true]
            );
        }

        $products = [
            ['Wireless Bluetooth Earbuds', 'AUD-BOAT-001', 'Audio', 'boAt', 2499, 1799, 35, 'Wireless earbuds with a compact charging case and clear everyday sound.', 'Bestseller'],
            ['Portable Bluetooth Speaker', 'AUD-JBL-002', 'Audio', 'JBL', 3499, 2999, 20, 'Portable wireless speaker for music at home and on the go.', 'Popular'],
            ['Smart Watch Series Active', 'WEA-NOI-003', 'Wearables', 'Noise', 4999, 3299, 18, 'Smart watch with activity tracking, notifications and a bright display.', 'New'],
            ['Classic Analog Watch', 'WEA-FAS-004', 'Wearables', 'Fastrack', 2995, 2399, 14, 'Classic everyday analog watch with a clean dial and comfortable strap.', null],
            ['USB-C Fast Charging Cable', 'ACC-SAM-005', 'Accessories', 'Samsung', 799, 499, 60, 'Durable USB-C charging and data cable for compatible devices.', null],
            ['65W Fast Wall Charger', 'ACC-BOAT-006', 'Accessories', 'boAt', 1999, 1499, 25, 'Compact fast wall charger for supported phones and accessories.', 'Hot'],
            ['Universal Phone Stand', 'ACC-NOI-007', 'Accessories', 'Noise', 999, null, 40, 'Adjustable desktop stand for hands-free viewing and video calls.', null],
            ['Unisex Classic Sunglasses', 'GLA-FAS-008', 'Unisex glasses', 'Fastrack', 1599, 1199, 22, 'Lightweight everyday sunglasses with a timeless unisex frame.', 'Trending'],
            ['Samsung Galaxy Smartphone', 'MOB-SAM-009', 'Mobile Phones', 'Samsung', 18999, 17499, 8, 'Samsung smartphone with a vivid display and dependable everyday performance.', 'Featured'],
            ['Wireless Neckband Earphones', 'AUD-NOI-010', 'Audio', 'Noise', 1999, 1399, 30, 'Comfortable wireless neckband earphones for calls, music and commuting.', 'Value'],
        ];

        foreach ($products as [$name, $sku, $category, $brand, $price, $salePrice, $stock, $description, $badge]) {
            Product::firstOrCreate(
                ['sku' => $sku],
                [
                    'category_id' => $categories[$category]->id,
                    'brand_id' => $brands[$brand]->id,
                    'name' => $name,
                    'slug' => str($name)->slug()->toString(),
                    'description' => $description,
                    'price' => $price,
                    'sale_price' => $salePrice,
                    'stock' => $stock,
                    'unit' => 'pcs',
                    'badge' => $badge,
                    'is_active' => true,
                ]
            );
        }
    }
}
