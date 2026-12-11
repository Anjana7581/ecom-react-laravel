
import React, { useEffect, useMemo, useState } from 'react';
import { Link, useParams, useLocation } from 'react-router-dom';
import { money, img } from '../shared.jsx';

function OrderSuccess() {
    const { number } = useParams();
    const location = useLocation();

    const [order, setOrder] = useState(
        location.state?.order || null
    );

    useEffect(() => {
        if (location.state?.order) {
            setOrder(location.state.order);
            sessionStorage.setItem(
                'completedReactOrder',
                JSON.stringify(location.state.order)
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
        return order?.items || order?.order_items || [];
    }, [order]);

    const customer = order?.customer || order?.shipping_address || order || {};

    const orderNumber =
        order?.order_number ||
        order?.number ||
        number ||
        '';

    const customerName =
        customer?.name ||
        order?.customer_name ||
        'Customer';

    const subtotal = Number(
        order?.subtotal ??
        order?.total ??
        order?.order_total ??
        0
    );

    const confirmationFee = Number(
        order?.confirmation_fee ??
        order?.cod_confirmation_fee ??
        0
    );

    const balanceDue = Number(
        order?.balance_due ??
        (subtotal - confirmationFee)
    );

    const isCOD =
        order?.payment_method === 'cod' ||
        order?.payment_method === 'cash_on_delivery';

    const paymentStatus =
        order?.confirmation_fee_status ||
        order?.cod_payment_status ||
        (isCOD ? 'Pending' : 'Paid');

    const phone =
        customer?.phone ||
        order?.phone ||
        '';

    const whatsappMessage = encodeURIComponent(
        `Hello, I would like to know the details of my order ${orderNumber}.`
    );

    const whatsappNumber = phone.replace(/\D/g, '');

    const whatsappUrl = whatsappNumber
        ? `https://wa.me/${whatsappNumber}?text=${whatsappMessage}`
        : `https://wa.me/?text=${whatsappMessage}`;

    const addressLines = [
        customer?.address,
        customer?.post_name ? `Post: ${customer.post_name}` : null,
        customer?.city,
        customer?.state,
        customer?.pincode
    ].filter(Boolean);

    return (
        <main className="o-success-page">

            <section className="o-success-main">

                <div className="o-success-icon">
                    ✓
                </div>

                <h1>Thank you, {customerName}!</h1>

                <p className="o-success-message">
                    Your order <strong>{orderNumber}</strong> has been placed.
                    {isCOD
                        ? ` Your ${money(confirmationFee)} COD confirmation fee has been received. We will contact you if needed.`
                        : ' Your payment has been received successfully.'}
                </p>

                <div className="o-success-card">

                    <h2>Order details</h2>

                    {items.length > 0 && (
                        <div className="o-success-items">
                            {items.map((item, index) => {
                                const product =
                                    item.product || item;

                                const quantity = Number(
                                    item.quantity || item.qty || 1
                                );

                                const price = Number(
                                    item.price ??
                                    product.price ??
                                    item.line_total ??
                                    0
                                );

                                const lineTotal = Number(
                                    item.line_total ??
                                    item.total ??
                                    price * quantity
                                );

                                const image =
                                    item.image ||
                                    product.image ||
                                    product.thumbnail;

                                return (
                                    <div
                                        className="o-success-product"
                                        key={item.id || item.key || index}
                                    >
                                        <div className="o-success-product-info">
                                            {image && (
                                                <img
                                                    src={img(image)}
                                                    alt={product.name || 'Product'}
                                                />
                                            )}

                                            <div>
                                                <strong>
                                                    {product.name ||
                                                        item.product_name ||
                                                        'Product'}
                                                </strong>

                                                <small>
                                                    {quantity} × {money(price)}
                                                </small>
                                            </div>
                                        </div>

                                        <strong>
                                            {money(lineTotal)}
                                        </strong>
                                    </div>
                                );
                            })}
                        </div>
                    )}

                    <div className="o-success-row">
                        <span>Subtotal</span>
                        <strong>{money(subtotal)}</strong>
                    </div>

                    {order?.shipping !== undefined && (
                        <div className="o-success-row">
                            <span>Shipping</span>
                            <strong>{money(order.shipping)}</strong>
                        </div>
                    )}

                    <div className="o-success-row">
                        <span>Payment method</span>
                        <strong>
                            {isCOD ? 'Cash on Delivery' : 'Online Payment'}
                        </strong>
                    </div>

                    {isCOD && (
                        <>
                            <div className="o-success-row">
                                <span>
                                    COD confirmation fee (paid, non-refundable)
                                </span>
                                <strong>{money(confirmationFee)}</strong>
                            </div>

                            <div className="o-success-row">
                                <span>Confirmation fee payment status</span>
                                <strong>{paymentStatus}</strong>
                            </div>

                            <div className="o-success-total">
                                <span>Remaining amount to pay on delivery</span>
                                <strong>{money(balanceDue)}</strong>
                            </div>
                        </>
                    )}

                    {!isCOD && (
                        <div className="o-success-total">
                            <span>Payment status</span>
                            <strong>
                                {order?.payment_status || 'Paid'}
                            </strong>
                        </div>
                    )}

                    {addressLines.length > 0 && (
                        <div className="o-success-address">
                            <strong>Delivery address</strong>

                            {addressLines.map((line, index) => (
                                <p key={index}>{line}</p>
                            ))}
                        </div>
                    )}

                </div>

                <div className="o-success-actions">

                    <a
                        href={whatsappUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="o-success-whatsapp"
                    >
                        <span>●</span>
                        Send order details on WhatsApp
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
