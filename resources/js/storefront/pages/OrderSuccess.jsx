
import React, { useEffect, useMemo, useState } from 'react';
import { Link, useParams, useLocation } from 'react-router-dom';
import { money, img } from '../shared.jsx';

function OrderSuccess() {
    const { number } = useParams();
    const location = useLocation();

    const [order, setOrder] = useState(
        location.state?.order ||
        location.state?.data?.order ||
        null
    );

    useEffect(() => {
        const incomingOrder =
            location.state?.order ||
            location.state?.data?.order ||
            location.state?.data ||
            null;

        if (incomingOrder) {
            setOrder(incomingOrder);

            sessionStorage.setItem(
                'completedReactOrder',
                JSON.stringify(incomingOrder)
            );

            return;
        }

        try {
            const saved = JSON.parse(
                sessionStorage.getItem('completedReactOrder') || 'null'
            );

            if (saved) {
                setOrder(saved);
            }
        } catch {
            setOrder(null);
        }
    }, [location.state]);

    const items = useMemo(() => {
        return (
            order?.items ||
            order?.order_items ||
            order?.orderItems ||
            []
        );
    }, [order]);

    const customer =
        order?.customer ||
        order?.shipping_address ||
        order?.shippingAddress ||
        order ||
        {};

    const orderNumber =
        order?.order_number ||
        order?.number ||
        number ||
        '';

    const customerName =
        order?.name ||
        customer?.name ||
        order?.customer_name ||
        'Customer';

    const phone =
        order?.phone ||
        customer?.phone ||
        '';

    const subtotal = Number(order?.subtotal ?? 0);
    const shipping = Number(order?.shipping ?? 0);
    const discount = Number(order?.discount ?? 0);
    const total = Number(
        order?.total ??
        order?.order_total ??
        subtotal + shipping - discount
    );

    const confirmationFee = Number(
        order?.cod_confirmation_fee ??
        order?.confirmation_fee ??
        0
    );

    const balanceDue = Number(
        order?.cod_balance ??
        order?.balance_due ??
        Math.max(0, total - confirmationFee)
    );

    const isCOD = [
        'cod',
        'cash_on_delivery'
    ].includes(
        String(order?.payment_method || '').toLowerCase()
    );

    const paymentStatus = String(
        order?.payment_status || 'pending'
    );

    const feePaymentStatus =
        paymentStatus === 'partially_paid'
            ? 'Paid via Razorpay'
            : paymentStatus.charAt(0).toUpperCase() +
              paymentStatus.slice(1);

    // Match the Laravel WhatsApp message format.
    const waItems = items.map(item => {
        const qty = Number(item.qty ?? item.quantity ?? 1);

        const name =
            item.display_name ||
            item.product_name ||
            item.product?.name ||
            item.name ||
            'Product';

        const variant =
            item.variant_label ||
            item.variant?.name ||
            '';

        return (
            `${qty} x ${name}` +
            (variant ? ` (${variant})` : '')
        );
    }).join(', ');

    const waText =
        `Hi, I placed order ${orderNumber} ` +
        `(total ₹${total.toFixed(2)}). ` +
        `Name: ${customerName}. ` +
        `Items: ${waItems}.`;

    // Set your store WhatsApp number on window.storeConfig.whatsapp.
    // Falls back to the customer's number if no store number is configured.
    const storeWhatsApp =
        window.storeConfig?.whatsapp ||
        window.STORE_WHATSAPP ||
        phone;

    const whatsappNumber = String(storeWhatsApp || '')
        .replace(/\D/g, '');

    const whatsappUrl = whatsappNumber
        ? `https://wa.me/${whatsappNumber}?text=${encodeURIComponent(waText)}`
        : `https://wa.me/?text=${encodeURIComponent(waText)}`;

    const addressLines = [
        order?.address || customer?.address,
        (order?.post_name || customer?.post_name)
            ? `Post: ${order?.post_name || customer?.post_name}`
            : null,
        [
            order?.city || customer?.city,
            order?.state || customer?.state
        ].filter(Boolean).join(', '),
        (order?.pincode || customer?.pincode)
            ? `- ${order?.pincode || customer?.pincode}`
            : null
    ].filter(Boolean);

    if (!order) {
        return (
            <main className="o-success-page">
                <section className="o-success-main">
                    <h1>Order details unavailable</h1>

                    <p>
                        Your order may have been placed, but its details
                        could not be loaded on this page.
                    </p>

                    <Link to="/shop" className="o-success-shopping">
                        Continue shopping
                    </Link>
                </section>
            </main>
        );
    }

    return (
        <main className="o-success-page">
            <section className="o-success-main">

                {/* Success heading */}
                <div className="o-success-icon">
                    ✓
                </div>

                <h1>
                    Thank you, {customerName}!
                </h1>

                <p className="o-success-message">
                    Your order <strong>{orderNumber}</strong> has been placed.

                    {isCOD ? (
                        <>
                            {' '}Your{' '}
                            {money(confirmationFee)} COD confirmation fee
                            has been received. We will contact you on{' '}
                            {phone || 'your registered phone number'}
                            {' '}if needed.
                        </>
                    ) : (
                        ' Your online payment is confirmed.'
                    )}
                </p>

                {/* Order details card */}
                <div className="o-success-card">

                    <h2>Order details</h2>

                    {/* Purchased products */}
                    {items.map((item, index) => {
                        const product = item.product || {};

                        const name =
                            item.display_name ||
                            item.product_name ||
                            product.name ||
                            item.name ||
                            'Product';

                        const qty = Number(
                            item.qty ?? item.quantity ?? 1
                        );

                        const price = Number(
                            item.price ?? product.price ?? 0
                        );

                        const lineTotal = Number(
                            item.line_total ??
                            item.total ??
                            price * qty
                        );

                        const variant =
                            item.variant_label ||
                            item.variant?.name ||
                            '';

                        const image =
                            item.display_image ||
                            item.image ||
                            product.image ||
                            product.thumbnail ||
                            product.featured_image;

                        return (
                            <div
                                className="o-success-product"
                                key={item.id || item.key || index}
                            >
                                <div className="o-success-product-info">

                                    {image && (
                                        <img
                                            src={img(image)}
                                            alt={name}
                                        />
                                    )}

                                    <div>
                                        <span>{name}</span>

                                        {variant && (
                                            <small className="o-success-variant">
                                                Colour: {variant}
                                            </small>
                                        )}

                                        <small>
                                            {qty} × {money(price)}
                                        </small>
                                    </div>
                                </div>

                                <strong>
                                    {money(lineTotal)}
                                </strong>
                            </div>
                        );
                    })}

                    {/* Order calculation */}
                    <div className="o-success-row">
                        <span>Subtotal</span>
                        <span>{money(subtotal)}</span>
                    </div>

                    {shipping > 0 && (
                        <div className="o-success-row">
                            <span>Shipping</span>
                            <span>{money(shipping)}</span>
                        </div>
                    )}

                    {discount > 0 && (
                        <div className="o-success-row o-success-discount">
                            <span>Online payment discount</span>
                            <span>− {money(discount)}</span>
                        </div>
                    )}

                    <div className="o-success-row">
                        <span>Payment method</span>

                        <span>
                            {isCOD
                                ? 'Cash on Delivery'
                                : 'Razorpay (Online)'}
                        </span>
                    </div>

                    {/* COD details */}
                    {isCOD ? (
                        <>
                            <div className="o-success-row">
                                <span>
                                    COD confirmation fee (paid, non-refundable)
                                </span>

                                <span>
                                    {money(confirmationFee)}
                                </span>
                            </div>

                            <div className="o-success-row">
                                <span>Confirmation fee payment status</span>

                                <span>{feePaymentStatus}</span>
                            </div>

                            <div className="o-success-total">
                                <span>
                                    Remaining amount to pay on delivery
                                </span>

                                <strong>
                                    {money(balanceDue)}
                                </strong>
                            </div>
                        </>
                    ) : (
                        <>
                            <div className="o-success-row">
                                <span>Payment status</span>

                                <span>
                                    {paymentStatus === 'paid'
                                        ? 'Paid'
                                        : paymentStatus.charAt(0).toUpperCase() +
                                          paymentStatus.slice(1)}
                                </span>
                            </div>

                            <div className="o-success-total">
                                <span>Order total (paid)</span>

                                <strong>{money(total)}</strong>
                            </div>
                        </>
                    )}

                    {/* Delivery address */}
                    {addressLines.length > 0 && (
                        <div className="o-success-address">
                            <strong>Delivery address</strong>

                            {addressLines.map((line, index) => (
                                <p key={index}>{line}</p>
                            ))}
                        </div>
                    )}

                </div>

                {/* Actions */}
                <div className="o-success-actions">

                    <a
                        href={whatsappUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="o-success-whatsapp"
                    >
                        💬 Send order details on WhatsApp
                    </a>

                    <Link
                        to="/shop"
                        className="o-success-shopping"
                    >
                        Continue shopping
                    </Link>

                </div>

            </section>
        </main>
    );
}

export default OrderSuccess;
