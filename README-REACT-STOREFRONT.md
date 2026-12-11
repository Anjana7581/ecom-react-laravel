# Laravel backend + React customer storefront

## Architecture
- React 19 + Vite owns every customer-facing page and interaction.
- Laravel remains the backend: MySQL/Eloquent, session authentication, inventory, cart pricing, checkout, Razorpay verification, order persistence and the complete admin panel.
- The TailAdmin/admin Blade views and admin routes are retained.
- Customer Blade storefront views were removed from the active project. `resources/views/storefront.blade.php` is only the Laravel mount shell for React.

## React pages
`resources/js/storefront/pages/` contains Home, Shop, Product, Cart, Checkout, Payment, Auth, Account, Wishlist, Contact, OrderSuccess and Page modules. Shared navigation, footer, context, API client and product components are in `resources/js/storefront/shared.jsx`.

## Setup
1. Copy `.env.example` to `.env` and configure MySQL.
2. Run `composer install`.
3. Run `php artisan key:generate`.
4. Run `php artisan migrate --seed` (only if this is a fresh database; back up an existing database first).
5. Run `php artisan storage:link`.
6. Run `npm install`.
7. Run `npm run dev` for development, or `npm run build` for production assets.
8. Run `php artisan serve`.

## Email
Set SMTP values in `.env` (`MAIL_MAILER`, `MAIL_HOST`, `MAIL_PORT`, `MAIL_USERNAME`, `MAIL_PASSWORD`, `MAIL_ENCRYPTION`, `MAIL_FROM_ADDRESS`, `MAIL_FROM_NAME`). Configure a recipient using `MAIL_FROM_ADDRESS` or the store setting `contact_email`.
- Contact form sends a notification to the configured store email.
- Successful Razorpay verification sends an order confirmation email to the customer's checkout email, falling back to their account email.
- Templates: `resources/views/emails/contact-admin.blade.php` and `resources/views/emails/order-confirmation.blade.php`.

## Payment
The React checkout submits to Laravel's existing `/checkout` endpoint with JSON headers. Laravel creates the Razorpay order and returns payment parameters. React opens Razorpay Checkout.js and submits the payment signature to `/checkout/razorpay/verify`. Server-side signature, Razorpay order, amount, currency and captured status checks remain in Laravel. COD's ₹50 confirmation fee is collected through Razorpay and remains included in the order total, not added on top.

## Notes
- Do not commit `.env` or production secrets.
- The original storefront CSS and image assets under `public/storefront/` are retained and loaded by the React mount shell.
- Run a production build after `npm install`. The source archive is not shipped with generated `node_modules`.
