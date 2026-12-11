<?php

use App\Http\Controllers\Admin\AuthController as AdminAuthController;
use App\Http\Controllers\Admin\BrandController;
use App\Http\Controllers\Admin\CategoryController;
use App\Http\Controllers\Admin\DashboardController;
use App\Http\Controllers\Admin\OrderController;
use App\Http\Controllers\Admin\ProductController;
use App\Http\Controllers\Admin\ReviewController as AdminReviewController;
use App\Http\Controllers\Admin\SubCategoryController;
use App\Http\Controllers\Store\WishlistController;
use App\Http\Controllers\Admin\UserController;
use App\Http\Controllers\AuthController;
use App\Http\Controllers\Store\AccountController;
use App\Http\Controllers\Store\CartController;
use App\Http\Controllers\Store\CheckoutController;
use App\Http\Controllers\Store\HomeController;
use App\Http\Controllers\Store\PageController;
use App\Http\Controllers\Store\ReviewController as StoreReviewController;
use App\Http\Controllers\Store\ShopController;
use App\Http\Controllers\Admin\BannerController;
use App\Http\Controllers\Admin\SettingController;

use Illuminate\Support\Facades\Route;

// ================= STOREFRONT (public) =================

// cart
Route::post('/cart/add', [CartController::class, 'add'])->name('store.cart.add');
Route::patch('/cart', [CartController::class, 'update'])->name('store.cart.update');
Route::delete('/cart', [CartController::class, 'remove'])->name('store.cart.remove');

// checkout
Route::post('/checkout', [CheckoutController::class, 'place'])->middleware('throttle:10,1')->name('store.checkout.place');
Route::post('/checkout/razorpay/verify', [CheckoutController::class, 'verifyPayment'])->middleware('throttle:10,1')->name('store.checkout.razorpay.verify');

// ================= CUSTOMER AUTH (sign in + sign up) =================
Route::middleware('guest')->group(function () {
    Route::post('/signin', [AuthController::class, 'signin'])->name('signin.post');
    Route::post('/signup', [AuthController::class, 'signup'])->name('signup.post');
});
// ================= CUSTOMER WISHLIST =================

Route::middleware('auth')->group(function () {

    
    Route::post('/wishlist/{product}', [WishlistController::class, 'toggle'])
        ->name('store.wishlist.toggle');

    Route::delete('/wishlist/{product}', [WishlistController::class, 'destroy'])
        ->name('store.wishlist.remove');

    // ================= CUSTOMER PRODUCT REVIEW =================
    Route::post('/product/{product}/review', [StoreReviewController::class, 'store'])
        ->name('store.review.store');

});

// Customer Account Routes
Route::middleware('auth')->prefix('account')->name('store.account.')->group(function () {

    Route::patch('/profile', [AccountController::class, 'updateProfile'])
        ->name('profile.update');

    Route::patch('/password', [AccountController::class, 'updatePassword'])
        ->name('password.update');

    // Addresses

    Route::post('/addresses', [AccountController::class, 'storeAddress'])
        ->name('addresses.store');

    Route::patch('/addresses/{address}', [AccountController::class, 'updateAddress'])
        ->name('addresses.update');

    Route::patch('/addresses/{address}/default', [AccountController::class, 'setDefaultAddress'])
        ->name('addresses.default');

    Route::delete('/addresses/{address}', [AccountController::class, 'deleteAddress'])
        ->name('addresses.delete');

    // Orders
});

// logout (works for both admin and customer)
Route::post('/logout', [AuthController::class, 'logout'])->name('logout');

// ================= ADMIN LOGIN (login only) =================
Route::prefix('admin')->name('admin.')->middleware('guest')->group(function () {
    Route::get('login', [AdminAuthController::class, 'showLogin'])->name('login');
    Route::post('login', [AdminAuthController::class, 'login'])->middleware('throttle:10,1')->name('login.post');
});

// ================= ADMIN PANEL (logged-in admins only) =================
Route::middleware(['auth', 'admin'])->group(function () {

    Route::get('/admin', function () {
        return redirect()->route('admin.dashboard');
    });

Route::get('/dashboard', [DashboardController::class, 'index'])->name('admin.dashboard');
Route::get('/notifications', [\App\Http\Controllers\Admin\NotificationController::class, 'index'])->name('admin.notifications.index');
Route::post('/notifications/read-all', [\App\Http\Controllers\Admin\NotificationController::class, 'readAll'])->name('admin.notifications.read-all');
Route::get('/notifications/{notification}/read', [\App\Http\Controllers\Admin\NotificationController::class, 'read'])->name('admin.notifications.read');
Route::prefix('admin')->name('admin.')->group(function () {
        Route::resource('orders', OrderController::class)->only(['index', 'show', 'update', 'destroy']);
        Route::get('orders/{order}/invoice', [OrderController::class, 'invoice'])->name('orders.invoice');
        Route::get('orders/{order}/label', [OrderController::class, 'label'])->name('orders.label');
        Route::delete('products/{product}/gallery', [ProductController::class, 'deleteGalleryImage'])
        ->name('products.gallery.destroy');
        Route::resource('products', ProductController::class);
        Route::resource('categories', CategoryController::class);
        Route::resource('sub-categories', SubCategoryController::class);
        Route::resource('brands', BrandController::class);
        Route::resource('banners', BannerController::class)->except(['show']);
        Route::resource('users', UserController::class);

        // ================= ADMIN PRODUCT REVIEWS =================
        Route::get('reviews', [AdminReviewController::class, 'index'])->name('reviews.index');
        Route::post('reviews/{review}/approve', [AdminReviewController::class, 'approve'])->name('reviews.approve');
        Route::post('reviews/{review}/reject', [AdminReviewController::class, 'reject'])->name('reviews.reject');
        Route::delete('reviews/{review}', [AdminReviewController::class, 'destroy'])->name('reviews.destroy');

        Route::get('settings', [SettingController::class, 'edit'])->name('settings.edit');
        Route::put('settings', [SettingController::class, 'update'])->name('settings.update');
    });
        Route::get('/profile', [App\Http\Controllers\Admin\ProfileController::class, 'show'])->name('admin.profile.show');
        Route::put('/profile', [App\Http\Controllers\Admin\ProfileController::class, 'update'])->name('admin.profile.update');
    // template pages (kept so existing links such as /profile still work)
    $pages = [
        'calendar' => ['pages.calendar', 'Calendar'],
        'form-elements' => ['pages.forms.form-elements', 'Form Elements'],
        'basic-tables' => ['pages.tables.basic-tables', 'Basic Tables'],
        'blank' => ['pages.pages.blank', 'Blank'],
        'error-404' => ['pages.errors.error-404', 'Error 404'],
        'line-chart' => ['pages.chart.line-chart', 'Line Chart'],
        'bar-chart' => ['pages.chart.bar-chart', 'Bar Chart'],
        'alerts' => ['pages.ui-elements.alerts', 'Alerts'],
        'avatars' => ['pages.ui-elements.avatars', 'Avatars'],
        'badge' => ['pages.ui-elements.badge', 'Badges'],
        'buttons' => ['pages.ui-elements.buttons', 'Buttons'],
        'images' => ['pages.ui-elements.images', 'Images'],
        'videos' => ['pages.ui-elements.videos', 'Videos'],
    ];

    foreach ($pages as $uri => [$view, $title]) {
        Route::get('/' . $uri, fn () => view($view, ['title' => $title]))->name($uri);
    }

    Route::redirect('/badges', '/badge');
});

// ================= REACT CUSTOMER STOREFRONT API =================
Route::prefix('api/store')->name('api.store.')->group(function () {
    $controller = \App\Http\Controllers\Api\StorefrontController::class;
    Route::get('/bootstrap', [$controller, 'bootstrap']);
    Route::get('/home', [$controller, 'home']);
    Route::get('/products', [$controller, 'products']);
    Route::get('/products/{slug}', [$controller, 'product']);
    Route::get('/cart', [$controller, 'cart']);
    Route::post('/cart', [$controller, 'addCart'])->middleware('throttle:30,1');
    Route::put('/cart', [$controller, 'updateCart']);
    Route::get('/wishlist', [$controller, 'wishlist']);
    Route::post('/wishlist/{product}', [$controller, 'toggleWishlist']);
    Route::post('/signin', [$controller, 'signin'])->middleware('throttle:10,1');
    Route::post('/signup', [$controller, 'signup'])->middleware('throttle:5,1');
    Route::post('/logout', [$controller, 'logout']);
    Route::get('/account', [$controller, 'account']);
    Route::patch('/account/profile', [$controller, 'updateProfile']);
    Route::post('/account/addresses', [$controller, 'storeAddress']);
    Route::delete('/account/addresses/{address}', [$controller, 'deleteAddress']);
    Route::get('/account/orders/{number}', [$controller, 'orderDetail']);
    Route::post('/contact', [$controller, 'contact'])->middleware('throttle:5,1');
});

// React owns every customer-facing GET page. Admin routes above remain Laravel Blade.
Route::view('/', 'storefront')->name('store.home');
Route::view('/shop', 'storefront')->name('store.shop');
Route::view('/product/{slug}', 'storefront')->name('store.product');
Route::view('/cart', 'storefront')->name('store.cart');
Route::view('/checkout', 'storefront')->name('store.checkout');
Route::view('/contact', 'storefront')->name('store.contact');
Route::view('/wishlist', 'storefront')->name('store.wishlist');
Route::view('/signin', 'storefront')->name('signin');
Route::view('/signup', 'storefront')->name('signup');
Route::view('/account', 'storefront')->name('store.account.index');
Route::view('/account/addresses', 'storefront')->name('store.account.addresses');
Route::view('/account/orders', 'storefront')->name('store.account.orders');
Route::view('/account/orders/{number}', 'storefront')->name('store.account.orders.show');
Route::view('/account/{path?}', 'storefront')->where('path', '.*');
Route::view('/order/{number}', 'storefront')->name('store.order.success');
Route::view('/page/{slug}', 'storefront')->name('store.page');
Route::view('/payment', 'storefront')->name('store.payment');
Route::view('/{path?}', 'storefront')->where('path', '^(?!admin|dashboard|notifications|storage|build|api|login).*$');
