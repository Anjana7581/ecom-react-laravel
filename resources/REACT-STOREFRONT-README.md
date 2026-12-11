# React customer storefront resources

This directory is the updated Laravel `resources/` directory.

## Customer frontend
All customer-facing interactive pages are React JSX modules:
- `js/storefront.jsx`: React entry point
- `js/storefront/App.jsx`: React Router
- `js/storefront/shared.jsx`: shared layout, header, footer, API client and product components
- `js/storefront/pages/`: Home, Shop, Product, Cart, Checkout, Payment, Auth, Account, Wishlist, Contact, OrderSuccess and Page
- `js/storefront/storefront.css`: React storefront styles

`views/storefront.blade.php` is intentionally retained as a minimal Laravel mount shell. It does not render customer page UI; it provides the CSRF token and Vite entry point for React.

## Laravel views intentionally retained
Admin panel Blade templates remain under `views/pages/admin`, `views/components`, and admin layouts. Email templates remain under `views/emails` because Laravel sends transactional emails server-side. `views/pages/auth/admin-login.blade.php` remains for admin authentication.

Customer Blade sign-in, sign-up and account layout templates have been removed; those pages are handled by React.

## Integration
Replace your existing project `resources/` directory with this one after backing up your current resources directory. Do not overwrite `routes/`, `app/`, `database/`, `.env`, or other Laravel backend files with this archive.

The project root must already have React, React DOM, React Router and Vite dependencies configured. The root `vite.config.js` must include `resources/js/storefront.jsx` as a Vite input.
