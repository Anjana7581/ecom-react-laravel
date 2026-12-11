
import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useStore, money, img } from '../shared';

export default function Cart() {
  const { cart, update, busy } = useStore();
  const navigate = useNavigate();
  const [updatingKey, setUpdatingKey] = useState(null);
  const [error, setError] = useState('');

  const items = cart?.items || [];
  const totals = cart?.totals || {};

  const subtotal = Number(totals.subtotal || 0);
  const shipping = Number(totals.shipping || 0);
  const total = Number(totals.total ?? subtotal + shipping);

  async function changeQuantity(item, nextQty) {
    const qty = Number(nextQty);

    if (qty < 0) return;
    if (qty > Number(item.max || 99)) {
      setError(`Only ${item.max} units are currently available for ${item.product?.name || 'this product'}.`);
      return;
    }

    setError('');
    setUpdatingKey(item.key);

    try {
      const nextItems = items.map((line) => ({
        key: line.key,
        qty: line.key === item.key ? qty : Number(line.qty),
      }));

      await update(nextItems);
    } catch (err) {
      setError(
        err?.response?.data?.message ||
        'Unable to update your cart. Please try again.'
      );
    } finally {
      setUpdatingKey(null);
    }
  }

  async function removeItem(item) {
    await changeQuantity(item, 0);
  }

  if (!items.length) {
    return (
      <section className="o-cart-page">
        <div className="o-wrap">
          <div className="o-cart-empty">
            <div className="o-cart-empty__icon">🛍</div>
            <h1>Your Cart</h1>
            <p>Your shopping bag is currently empty.</p>
            <Link to="/shop" className="o-cart-continue">
              Continue Shopping
            </Link>
          </div>
        </div>
      </section>
    );
  }

  return (
    <section className="o-cart-page">
      <div className="o-wrap">
        <div className="o-cart-heading">
          <div>
            <p className="o-cart-eyebrow">YOUR SHOPPING BAG</p>
            <h1>Your Cart</h1>
            <p>{items.length} {items.length === 1 ? 'item' : 'items'} in your cart</p>
          </div>
          <Link to="/shop" className="o-cart-continue-link">
            Continue Shopping →
          </Link>
        </div>

        {error && (
          <div className="o-cart-error" role="alert">
            {error}
          </div>
        )}

        <div className="o-cart-layout">
          <div className="o-cart-list">
            <div className="o-cart-list__header">
              <span>Product</span>
              <span>Price</span>
              <span>Quantity</span>
              <span>Total</span>
            </div>

            {items.map((item) => {
              const product = item.product || {};
              const image = item.image || img(product);
              const name = product.name || 'Product';
              const price = Number(item.unit_price || 0);
              const lineTotal = Number(item.line_total ?? price * item.qty);
              const max = Number(item.max || 99);
              const isUpdating = updatingKey === item.key;

              return (
                <article className="o-cart-item" key={item.key}>
                  <div className="o-cart-product">
                    <Link
                      to={`/product/${product.slug || ''}`}
                      className="o-cart-product__image"
                    >
                      <img src={image} alt={name} />
                    </Link>

                    <div className="o-cart-product__details">
                      <Link
                        to={`/product/${product.slug || ''}`}
                        className="o-cart-product__name"
                      >
                        {name}
                      </Link>

                      {product.brand?.name && (
                        <span className="o-cart-product__brand">
                          {product.brand.name}
                        </span>
                      )}

                      {item.variant_name && (
                        <span className="o-cart-product__variant">
                          Option: {item.variant_name}
                        </span>
                      )}

                      <span className="o-cart-product__mobile-price">
                        {money(price)}
                      </span>

                      <button
                        type="button"
                        className="o-cart-remove"
                        onClick={() => removeItem(item)}
                        disabled={isUpdating || busy}
                      >
                        Remove
                      </button>
                    </div>
                  </div>

                  <div className="o-cart-unit-price">
                    <span className="o-cart-mobile-label">Price</span>
                    {money(price)}
                  </div>

                  <div className="o-cart-quantity">
                    <span className="o-cart-mobile-label">Quantity</span>

                    <div className="o-qty-control">
                      <button
                        type="button"
                        aria-label={`Decrease quantity of ${name}`}
                        disabled={isUpdating || busy}
                        onClick={() => changeQuantity(item, Number(item.qty) - 1)}
                      >
                        −
                      </button>

                      <span aria-live="polite">
                        {isUpdating ? '…' : item.qty}
                      </span>

                      <button
                        type="button"
                        aria-label={`Increase quantity of ${name}`}
                        disabled={isUpdating || busy || Number(item.qty) >= max}
                        onClick={() => changeQuantity(item, Number(item.qty) + 1)}
                      >
                        +
                      </button>
                    </div>

                    <small className="o-cart-stock">
                      {max > 0 ? `${max} available` : 'Stock unavailable'}
                    </small>
                  </div>

                  <div className="o-cart-line-total">
                    <span className="o-cart-mobile-label">Total</span>
                    <strong>{money(lineTotal)}</strong>
                  </div>
                </article>
              );
            })}

            <div className="o-cart-bottom-link">
              <Link to="/shop">← Continue shopping</Link>
            </div>
          </div>

          <aside className="o-cart-summary">
            <h2>Order Summary</h2>

            <div className="o-cart-summary__row">
              <span>Subtotal</span>
              <strong>{money(subtotal)}</strong>
            </div>

            <div className="o-cart-summary__row">
              <span>Shipping</span>
              {shipping > 0 ? (
                <strong>{money(shipping)}</strong>
              ) : (
                <strong className="o-cart-free">Free</strong>
              )}
            </div>

            <div className="o-cart-summary__divider" />

            <div className="o-cart-summary__total">
              <span>Total</span>
              <strong>{money(total)}</strong>
            </div>

            <p className="o-cart-summary__note">
              Shipping charges and applicable payment offers are confirmed at checkout.
            </p>

            <button
              type="button"
              className="o-cart-checkout"
              disabled={busy || !items.length}
              onClick={() => navigate('/checkout')}
            >
              Proceed to checkout <span>→</span>
            </button>

            <div className="o-cart-secure">
              <span>♧</span>
              Secure checkout
            </div>
          </aside>
        </div>
      </div>
    </section>
  );
}
