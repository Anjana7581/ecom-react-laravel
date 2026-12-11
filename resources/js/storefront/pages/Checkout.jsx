
import React, { useState } from 'react';
import axios from 'axios';
import { Link } from 'react-router-dom';
import { useStore, money, img } from '../shared.jsx';

function Checkout() {
    const { cart } = useStore();

    const [method, setMethod] = useState('cod');
    const [error, setError] = useState('');
    const [loading, setLoading] = useState(false);

    const [fields, setFields] = useState({
        name: '',
        phone: '',
        email: '',
        address: '',
        post_name: '',
        city: '',
        pincode: '',
        state: 'Kerala',
        notes: ''
    });

    const set = (key, value) => {
        setFields(previous => ({
            ...previous,
            [key]: value
        }));
    };

    const items = cart?.items || [];
    const totals = cart?.totals || {};

    const subtotal = Number(totals.subtotal || 0);
    const shipping = Number(totals.shipping || 0);
    const total = Number(totals.total || 0);

    const codFee = Math.min(50, total);
    const balanceOnDelivery = Math.max(0, total - codFee);

    const submit = async (e) => {
        e.preventDefault();

        setError('');
        setLoading(true);

        try {
            const token = document.querySelector(
                'meta[name="csrf-token"]'
            )?.content;

            const response = await axios.post(
                '/checkout',
                {
                    ...fields,
                    payment_method: method
                },
                {
                    withCredentials: true,
                    headers: {
                        Accept: 'application/json',
                        'X-Requested-With': 'XMLHttpRequest',
                        'X-CSRF-TOKEN': token
                    }
                }
            );

            if (response.data.redirect) {
                window.location.href = response.data.redirect;
                return;
            }

            sessionStorage.setItem(
                'pendingReactPayment',
                JSON.stringify(response.data)
            );

            window.location.href = '/payment';

        } catch (err) {
            setError(
                err.response?.data?.message ||
                Object.values(err.response?.data?.errors || {})
                    .flat()
                    .join(' ') ||
                'Unable to start checkout. Please try again.'
            );
        } finally {
            setLoading(false);
        }
    };

    if (!items.length) {
        return (
            <div className="o-wrap o-checkout-empty">
                <h2>Your cart is empty</h2>
                <Link to="/shop" className="o-btn o-btn--solid">
                    Continue shopping
                </Link>
            </div>
        );
    }

    return (
        <div className="o-checkout-page">

            {/* Breadcrumb and page heading */}
            <div className="o-checkout-heading">
                <div className="o-checkout-container">

                    <div className="o-checkout-breadcrumb">
                        <Link to="/">Home</Link>
                        <span>›</span>
                        <Link to="/cart">Cart</Link>
                        <span>›</span>
                        <span>Checkout</span>
                    </div>

                    <h1>Checkout</h1>

                    <p>
                        Enter your delivery details and choose your
                        preferred payment method.
                    </p>

                </div>
            </div>

            <div className="o-checkout-container">

                <form
                    className="o-checkout-layout"
                    onSubmit={submit}
                >

                    {/* LEFT: Delivery form */}
                    <section className="o-checkout-form-card">

                        <h2>Delivery details</h2>

                        {error && (
                            <div className="o-checkout-error">
                                {error}
                            </div>
                        )}

                        <div className="o-checkout-fields">

                            <label className="o-checkout-field">
                                <span>Full name</span>
                                <input
                                    type="text"
                                    name="name"
                                    placeholder="Enter your full name"
                                    value={fields.name}
                                    onChange={e => set('name', e.target.value)}
                                    required
                                    autoComplete="name"
                                />
                            </label>

                            <label className="o-checkout-field">
                                <span>Phone / WhatsApp</span>
                                <input
                                    type="tel"
                                    name="phone"
                                    placeholder="10 digit mobile number"
                                    value={fields.phone}
                                    onChange={e => set('phone', e.target.value)}
                                    required
                                    autoComplete="tel"
                                    maxLength="15"
                                />
                            </label>

                            <label className="o-checkout-field full">
                                <span>Email (optional)</span>
                                <input
                                    type="email"
                                    name="email"
                                    placeholder="Enter your email address"
                                    value={fields.email}
                                    onChange={e => set('email', e.target.value)}
                                    autoComplete="email"
                                />
                            </label>

                            <label className="o-checkout-field full">
                                <span>Full address</span>
                                <textarea
                                    name="address"
                                    placeholder="House / building, street, landmark"
                                    value={fields.address}
                                    onChange={e => set('address', e.target.value)}
                                    required
                                    rows="3"
                                    autoComplete="street-address"
                                />
                            </label>

                            <label className="o-checkout-field full">
                                <span>Post name (Post Office)</span>
                                <input
                                    type="text"
                                    name="post_name"
                                    placeholder="e.g. Thennhipalam"
                                    value={fields.post_name}
                                    onChange={e => set('post_name', e.target.value)}
                                    required
                                />
                            </label>

                            <label className="o-checkout-field">
                                <span>City / town</span>
                                <input
                                    type="text"
                                    name="city"
                                    placeholder="Enter city or town"
                                    value={fields.city}
                                    onChange={e => set('city', e.target.value)}
                                    required
                                    autoComplete="address-level2"
                                />
                            </label>

                            <label className="o-checkout-field">
                                <span>Pincode</span>
                                <input
                                    type="text"
                                    name="pincode"
                                    placeholder="6 digit pincode"
                                    value={fields.pincode}
                                    onChange={e => set('pincode', e.target.value)}
                                    required
                                    maxLength="6"
                                    inputMode="numeric"
                                    autoComplete="postal-code"
                                />
                            </label>

                            <label className="o-checkout-field full">
                                <span>State</span>
                                <input
                                    type="text"
                                    name="state"
                                    value={fields.state}
                                    onChange={e => set('state', e.target.value)}
                                    required
                                    autoComplete="address-level1"
                                />
                            </label>

                            <label className="o-checkout-field full">
                                <span>Order notes (optional)</span>
                                <textarea
                                    name="notes"
                                    placeholder="Anything we should know? e.g. preferred colour"
                                    value={fields.notes}
                                    onChange={e => set('notes', e.target.value)}
                                    rows="2"
                                />
                            </label>

                        </div>

                        {/* Payment method */}
                        <div className="o-checkout-payment">

                            <h3>Choose payment method</h3>

                            <label className={`o-checkout-pay-option ${method === 'cod' ? 'selected' : ''}`}>
                                <input
                                    type="radio"
                                    name="payment_method"
                                    value="cod"
                                    checked={method === 'cod'}
                                    onChange={() => setMethod('cod')}
                                />

                                <span className="o-checkout-pay-content">
                                    <strong>Cash on Delivery</strong>
                                    <small>
                                        Pay a non-refundable ₹50 confirmation
                                        fee now via Razorpay. Pay the remaining
                                        balance when your order is delivered.
                                    </small>
                                </span>
                            </label>

                            <label className={`o-checkout-pay-option ${method === 'razorpay' ? 'selected' : ''}`}>
                                <input
                                    type="radio"
                                    name="payment_method"
                                    value="razorpay"
                                    checked={method === 'razorpay'}
                                    onChange={() => setMethod('razorpay')}
                                />

                                <span className="o-checkout-pay-content">
                                    <strong>
                                        Pay Online with Razorpay
                                        <span className="o-checkout-offer">
                                            EXTRA 5% OFF
                                        </span>
                                    </strong>

                                    <small>
                                        UPI, cards, net banking and supported
                                        payment options.
                                    </small>
                                </span>
                            </label>

                        </div>

                    </section>

                    {/* RIGHT: Order summary */}
                    <aside className="o-checkout-summary">

                        <h2>Your order</h2>

                        <div className="o-checkout-products">

                            {items.map((item, index) => {
                                const product = item.product || {};
                                const image = product.image ||
                                    product.thumbnail ||
                                    product.images?.[0];

                                return (
                                    <div
                                        className="o-checkout-product"
                                        key={item.key || product.id || index}
                                    >
                                        <div className="o-checkout-product-image">
                                            {image ? (
                                                <img
                                                    src={img(image)}
                                                    alt={product.name || 'Product'}
                                                />
                                            ) : (
                                                <div className="o-checkout-no-image">
                                                    No image
                                                </div>
                                            )}
                                        </div>

                                        <div className="o-checkout-product-info">
                                            <strong>
                                                {product.name || 'Product'}
                                            </strong>
                                            <small>
                                                {item.qty} × {money(item.unit_price ?? product.price ?? 0)}
                                            </small>
                                        </div>

                                        <b>
                                            {money(item.line_total ?? 0)}
                                        </b>
                                    </div>
                                );
                            })}

                        </div>

                        <div className="o-checkout-summary-line">
                            <span>Subtotal</span>
                            <strong>{money(subtotal)}</strong>
                        </div>

                        <div className="o-checkout-summary-line">
                            <span>Shipping</span>
                            <strong>
                                {shipping === 0 ? 'Free' : money(shipping)}
                            </strong>
                        </div>

                        <div className="o-checkout-summary-divider" />

                        <div className="o-checkout-total">
                            <span>Order total</span>
                            <strong>{money(total)}</strong>
                        </div>

                        {method === 'cod' && (
                            <>
                                <div className="o-checkout-summary-line">
                                    <span>Pay now (non-refundable COD fee)</span>
                                    <strong>{money(codFee)}</strong>
                                </div>

                                <div className="o-checkout-summary-line">
                                    <span>Balance on delivery</span>
                                    <strong>{money(balanceOnDelivery)}</strong>
                                </div>

                                <p className="o-checkout-note">
                                    The ₹50 confirmation fee is included in
                                    the order total, not added on top.
                                </p>
                            </>
                        )}

                        {method === 'razorpay' && (
                            <p className="o-checkout-note">
                                Complete your payment securely through Razorpay.
                                The online payment offer is subject to the
                                discount configured by the store.
                            </p>
                        )}

                        <button
                            type="submit"
                            className="o-checkout-submit"
                            disabled={loading}
                        >
                            {loading
                                ? 'Processing...'
                                : 'Continue to payment / Place order →'}
                        </button>

                        <Link to="/cart" className="o-checkout-back">
                            ← Back to cart
                        </Link>

                    </aside>

                </form>
            </div>

        </div>
    );
}

export default Checkout;
