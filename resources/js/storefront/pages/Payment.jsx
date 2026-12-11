
import React, { useEffect, useRef, useState } from 'react';
import axios from 'axios';
import { Link } from 'react-router-dom';

function Payment() {
    const [paymentData, setPaymentData] = useState(null);
    const [status, setStatus] = useState('');
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');

    const loadingRef = useRef(false);
    const razorpayRef = useRef(null);

    const isCOD = paymentData?.payment_method === 'cod';

    useEffect(() => {
        try {
            const data = JSON.parse(
                sessionStorage.getItem('pendingReactPayment') || 'null'
            );

            if (!data) {
                setError('No pending payment was found.');
                return;
            }

            setPaymentData(data);

            // IMPORTANT:
            // COD must NEVER open Razorpay automatically.
            // The customer must click the Pay button.
            if (data.payment_method === 'cod') {
                setStatus('');
                return;
            }

            // Online payment can open automatically.
            setStatus('Preparing secure payment...');
            openRazorpay(data);
        } catch (e) {
            setError('Unable to load payment details.');
        }

        return () => {
            if (razorpayRef.current) {
                razorpayRef.current.close();
                razorpayRef.current = null;
            }
        };
    }, []);

    const loadRazorpay = () => {
        return new Promise((resolve, reject) => {
            if (window.Razorpay) {
                resolve(true);
                return;
            }

            const scriptUrl =
                'https://checkout.razorpay.com/v1/checkout.js';

            let script = document.querySelector(
                `script[src="${scriptUrl}"]`
            );

            if (script) {
                script.addEventListener('load', () => {
                    window.Razorpay ? resolve(true) : reject(
                        new Error('Razorpay could not be initialized.')
                    );
                }, { once: true });

                script.addEventListener('error', () => {
                    reject(new Error('Unable to load Razorpay checkout.'));
                }, { once: true });

                return;
            }

            script = document.createElement('script');
            script.src = scriptUrl;
            script.async = true;

            script.onload = () => {
                if (window.Razorpay) {
                    resolve(true);
                } else {
                    reject(new Error('Razorpay could not be initialized.'));
                }
            };

            script.onerror = () => {
                reject(new Error('Unable to load Razorpay checkout.'));
            };

            document.body.appendChild(script);
        });
    };

    const openRazorpay = async (data) => {
        if (loadingRef.current) return;

        loadingRef.current = true;
        setLoading(true);
        setError('');
        setStatus('Preparing secure payment...');

        try {
            if (!data.razorpay_key || !data.razorpay_order_id || !data.amount) {
                throw new Error('Payment details are incomplete. Please return to checkout.');
            }

            await loadRazorpay();

            const token = document.querySelector(
                'meta[name="csrf-token"]'
            )?.content;

            const options = {
                key: data.razorpay_key,
                amount: Number(data.amount),
                currency: data.currency || 'INR',
                name: document.title || 'JSS Electronics',
                description: data.description || (
                    data.payment_method === 'cod'
                        ? 'COD Order Confirmation Fee'
                        : 'Online Order Payment'
                ),
                order_id: data.razorpay_order_id,

                prefill: data.customer || {},

                theme: {
                    color: '#111111'
                },

                handler: async function (response) {
                    setStatus('Verifying your payment...');
                    setError('');

                    try {
                        const result = await axios.post(
                            '/checkout/razorpay/verify',
                            response,
                            {
                                withCredentials: true,
                                headers: {
                                    Accept: 'application/json',
                                    'X-Requested-With': 'XMLHttpRequest',
                                    'X-CSRF-TOKEN': token
                                }
                            }
                        );

                        sessionStorage.removeItem('pendingReactPayment');

                        if (result.data.redirect) {
                            window.location.href = result.data.redirect;
                        } else {
                            window.location.href = '/order-success';
                        }
                    } catch (e) {
                        setError(
                            e.response?.data?.message ||
                            'Payment verification failed. Please contact the store.'
                        );
                        setStatus('');
                    }
                },

                modal: {
                    ondismiss: function () {
                        setStatus('');
                        setLoading(false);
                        loadingRef.current = false;
                        razorpayRef.current = null;
                    }
                }
            };

            const razorpay = new window.Razorpay(options);
            razorpayRef.current = razorpay;

            razorpay.on('payment.failed', function (response) {
                setError(
                    response.error?.description ||
                    'Payment failed. Please try again.'
                );

                setStatus('');
                setLoading(false);
                loadingRef.current = false;
                razorpayRef.current = null;
            });

            razorpay.open();
            setStatus('');
        } catch (e) {
            setError(
                e.message || 'Unable to open Razorpay checkout.'
            );

            setStatus('');
            setLoading(false);
            loadingRef.current = false;
        }
    };

    if (!paymentData) {
        return (
            <main className="o-payment-page">
                <div className="o-payment-heading">
                    <div className="o-breadcrumb">
                        <Link to="/">Home</Link>
                        <span>›</span>
                        <Link to="/checkout">Checkout</Link>
                        <span>›</span>
                        Payment
                    </div>

                    <h1>Payment</h1>
                </div>

                <div className="o-payment-card">
                    <p>{error || 'Loading payment details...'}</p>

                    <Link to="/checkout" className="o-payment-back">
                        Return to checkout
                    </Link>
                </div>
            </main>
        );
    }

    const confirmationFee = Number(
        paymentData.confirmation_fee ?? 50
    );

    const orderTotal = Number(
        paymentData.order_total ?? 0
    );

    const balanceDue = Number(
        paymentData.balance_due ??
        Math.max(0, orderTotal - confirmationFee)
    );

    const amountToPay = isCOD
        ? confirmationFee
        : Number(paymentData.amount || 0) / 100;

    return (
        <main className="o-payment-page">

            <div className="o-payment-heading">
                <div className="o-breadcrumb">
                    <Link to="/">Home</Link>
                    <span>›</span>
                    <Link to="/checkout">Checkout</Link>
                    <span>›</span>
                    Payment
                </div>

                <h1>
                    {isCOD
                        ? 'Confirm your COD order'
                        : 'Complete your payment'}
                </h1>

                <p>
                    {paymentData.order_number
                        ? `Order ${paymentData.order_number}`
                        : 'Pay securely using Razorpay.'}
                    {' · '}
                    Pay securely using Razorpay.
                </p>
            </div>

            <section className="o-payment-content">
                <div className="o-payment-card">

                    {isCOD ? (
                        <>
                            <p className="o-payment-label">
                                Non-refundable COD confirmation fee
                            </p>

                            <h2>{formatMoney(confirmationFee)}</h2>

                            <p>
                                Pay {formatMoney(confirmationFee)} now to
                                confirm your Cash on Delivery order. This
                                confirmation fee is non-refundable and is
                                included in the order total. The remaining
                                {` ${formatMoney(balanceDue)} `}
                                will be collected at delivery.
                            </p>

                            <p>
                                Your order is created. Click below to open
                                the secure Razorpay payment window.
                            </p>
                        </>
                    ) : (
                        <>
                            <p className="o-payment-label">
                                Secure online payment
                            </p>

                            <h2>{formatMoney(amountToPay)}</h2>

                            <p>
                                Complete your order payment securely
                                through Razorpay.
                            </p>
                        </>
                    )}

                    {error && (
                        <div className="o-payment-error">
                            {error}
                        </div>
                    )}

                    <button
                        type="button"
                        className="o-payment-button"
                        disabled={loading}
                        onClick={() => openRazorpay(paymentData)}
                    >
                        {loading
                            ? 'Opening secure payment...'
                            : isCOD
                                ? `Pay ${formatMoney(confirmationFee)} securely`
                                : 'Pay securely'}
                    </button>

                    <Link
                        to="/checkout"
                        className="o-payment-back"
                    >
                        Return to checkout
                    </Link>

                    <small className="o-payment-note">
                        Do not refresh or close this page while payment
                        is being verified.
                    </small>

                    {status && (
                        <p className="o-payment-status">
                            {status}
                        </p>
                    )}
                </div>
            </section>
        </main>
    );
}

function formatMoney(value) {
    return new Intl.NumberFormat('en-IN', {
        style: 'currency',
        currency: 'INR',
        maximumFractionDigits: 2
    }).format(Number(value || 0));
}

export default Payment;
