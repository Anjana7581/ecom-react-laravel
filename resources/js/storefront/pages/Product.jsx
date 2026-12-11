
import React, { useEffect, useMemo, useState } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import {
  api,
  useStore,
  money,
  img,
  ProductGrid,
  Loading,
} from '../shared';

function Icon({ children, size = 18 }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {children}
    </svg>
  );
}

function getImages(product) {
  const images = [];

  if (product?.image_url) {
    images.push(product.image_url);
  }

  if (Array.isArray(product?.gallery_urls)) {
    product.gallery_urls.forEach((item) => {
      const url = typeof item === 'string'
        ? item
        : item?.url || item?.image_url;

      if (url) images.push(url);
    });
  }

  (product?.variants || []).forEach((variant) => {
    if (variant?.image_url) images.push(variant.image_url);
  });

  return [...new Set(images.filter(Boolean))];
}

function getPrice(product, variant) {
  if (!variant) {
    return {
      price: Number(product?.final_price ?? product?.sale_price ?? product?.price ?? 0),
      original: Number(product?.price || 0),
    };
  }

  const basePrice = Number(variant.price ?? product.price ?? 0);
  const salePrice = variant.sale_price !== null && variant.sale_price !== undefined
    ? Number(variant.sale_price)
    : null;

  return {
    price: Number(variant.final_price ?? salePrice ?? basePrice),
    original: basePrice,
  };
}

function getSpecifications(product, variant) {
  const specs = variant?.specifications || product?.specifications || [];

  if (Array.isArray(specs)) {
    return specs.map((item, index) => {
      if (typeof item === 'string') {
        return { name: `Specification ${index + 1}`, value: item };
      }

      return {
        name: item.name || item.label || item.key || `Specification ${index + 1}`,
        value: item.value ?? item.description ?? '',
      };
    }).filter((item) => item.value !== '');
  }

  if (specs && typeof specs === 'object') {
    return Object.entries(specs).map(([name, value]) => ({
      name,
      value: typeof value === 'object' ? JSON.stringify(value) : String(value ?? ''),
    })).filter((item) => item.value !== '');
  }

  return [];
}

function StarRating({ rating = 0 }) {
  return (
    <span className="pdp-stars" aria-label={`${rating} out of 5 stars`}>
      {[1, 2, 3, 4, 5].map((star) => (
        <span key={star} className={star <= Number(rating) ? 'filled' : ''}>★</span>
      ))}
    </span>
  );
}

export default function Product() {
  const { slug } = useParams();
  const navigate = useNavigate();
  const { add, busy, boot } = useStore();

  const [product, setProduct] = useState(null);
  const [related, setRelated] = useState([]);
  const [reviews, setReviews] = useState([]);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [selectedImage, setSelectedImage] = useState('');
  const [selectedVariant, setSelectedVariant] = useState(null);
  const [quantity, setQuantity] = useState(1);

  const [wishlisted, setWishlisted] = useState(false);
  const [wishBusy, setWishBusy] = useState(false);

  const [reviewFilter, setReviewFilter] = useState(0);

  useEffect(() => {
    let cancelled = false;

    async function loadProduct() {
      setLoading(true);
      setError('');

      try {
        const response = await api.get(
          `/products/${encodeURIComponent(slug)}`
        );

        if (cancelled) return;

        const data = response.data || {};
        const item = data.product;

        if (!item) {
          throw new Error('Product details could not be loaded.');
        }

        setProduct(item);
        setRelated(Array.isArray(data.related) ? data.related : []);
        setReviews(Array.isArray(data.reviews) ? data.reviews : []);

        setSelectedVariant(null);
        setSelectedImage(item.image_url || '');
        setQuantity(1);
        setReviewFilter(0);
      } catch (err) {
        if (!cancelled) {
          setError(
            err.response?.data?.message ||
            err.message ||
            'Unable to load this product.'
          );
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    loadProduct();

    return () => {
      cancelled = true;
    };
  }, [slug]);

  const variants = product?.variants || [];

  const images = useMemo(() => {
    if (!product) return [];

    const all = getImages(product);
    const selectedVariantImage = selectedVariant?.image_url;

    if (selectedVariantImage) {
      return [
        selectedVariantImage,
        ...all.filter((image) => image !== selectedVariantImage),
      ];
    }

    return all;
  }, [product, selectedVariant]);

  useEffect(() => {
    if (images.length && !images.includes(selectedImage)) {
      setSelectedImage(images[0]);
    }
  }, [images, selectedImage]);

  if (loading) return <Loading />;

  if (error || !product) {
    return (
      <div className="o-wrap pdp-error">
        <h2>Product unavailable</h2>
        <p>{error || 'This product could not be found.'}</p>
        <Link to="/shop" className="o-btn">Continue shopping</Link>
      </div>
    );
  }

  const priceData = getPrice(product, selectedVariant);
  const availableStock = selectedVariant
    ? Number(selectedVariant.stock || 0)
    : Number(product.stock || 0);

  const discount = priceData.original > priceData.price
    ? Math.round(
        ((priceData.original - priceData.price) / priceData.original) * 100
      )
    : 0;

  const outOfStock = availableStock <= 0;
  const lowStock = availableStock > 0 && availableStock <= 5;

  const averageRating = reviews.length
    ? reviews.reduce((total, review) => total + Number(review.rating || 0), 0) / reviews.length
    : Number(product.reviews_average || 0);

  const reviewCounts = [5, 4, 3, 2, 1].reduce((result, rating) => {
    result[rating] = reviews.filter(
      (review) => Number(review.rating) === rating
    ).length;
    return result;
  }, {});

  const filteredReviews = reviewFilter
    ? reviews.filter((review) => Number(review.rating) === reviewFilter)
    : reviews;

  const specifications = getSpecifications(product, selectedVariant);

  const handleVariant = (variant) => {
    setSelectedVariant(variant);
    setQuantity(1);

    if (variant.image_url) {
      setSelectedImage(variant.image_url);
    }
  };

  const handleQuantity = (next) => {
    const value = Math.max(1, Math.min(Number(next) || 1, availableStock || 1));
    setQuantity(value);
  };

  const handleAddToCart = async (goToCheckout = false) => {
    if (outOfStock) {
      window.oToast?.('This product is currently out of stock.');
      return;
    }

    if (quantity > availableStock) {
      window.oToast?.('Requested quantity is not available.');
      return;
    }

    const success = await add(
      product.id,
      selectedVariant?.id || null,
      quantity
    );

    if (success && goToCheckout) {
      navigate('/checkout');
    } else if (success) {
      navigate('/cart');
    }
  };

  const handleWishlist = async () => {
    if (!boot.user) {
      navigate('/signin');
      return;
    }

    if (wishBusy) return;

    setWishBusy(true);

    try {
      const response = await api.post(`/wishlist/${product.id}`);
      setWishlisted(Boolean(response.data.saved));

      window.oToast?.(
        response.data.saved
          ? 'Added to wishlist'
          : 'Removed from wishlist'
      );
    } catch (err) {
      if (err.response?.status === 401) {
        navigate('/signin');
      } else {
        window.oToast?.(
          err.response?.data?.message || 'Unable to update wishlist.'
        );
      }
    } finally {
      setWishBusy(false);
    }
  };

  const whatsappNumber = String(boot.site?.whatsapp || '').replace(/\D/g, '');
  const whatsappMessage = encodeURIComponent(
    `Hello, I am interested in ${product.name}. Product code: ${product.sku || product.id}`
  );

  const whatsappUrl = whatsappNumber
    ? `https://wa.me/${whatsappNumber}?text=${whatsappMessage}`
    : '';

  const breadcrumbCategory = product.category?.name || 'Products';
  const productCode = product.sku || `PRD-${product.id}`;

  return (
    <div className="o-wrap pdp-page">

      {/* Breadcrumb and product code */}
      <div className="pdp-breadcrumb">
        <div className="pdp-crumb-links">
          <Link to="/">Home</Link>
          <span>/</span>
          <Link to="/shop">{breadcrumbCategory}</Link>
          <span>/</span>
          <strong>{product.name}</strong>
        </div>

        <span className="pdp-code">Product Code: {productCode}</span>
      </div>

      {/* Main product area */}
      <section className="o-pdp pdp-main">

        {/* Product gallery */}
        <div className="o-gal pdp-gallery">

          <div className="gallery-thumbs">
            {images.length ? (
              images.map((image, index) => (
                <button
                  type="button"
                  key={`${image}-${index}`}
                  className={selectedImage === image ? 'is-active' : ''}
                  onClick={() => setSelectedImage(image)}
                  aria-label={`View product image ${index + 1}`}
                >
                  <img src={image} alt={`${product.name} ${index + 1}`} />
                </button>
              ))
            ) : (
              <div className="pdp-no-thumb">No images</div>
            )}
          </div>

          <figure className="o-gal__main">
            {discount > 0 && (
              <span className="pdp-discount-badge">{discount}% OFF</span>
            )}

            <img
              src={selectedImage || img(product)}
              alt={product.name}
            />

            <div className="pdp-image-actions">
              <button
                type="button"
                onClick={handleWishlist}
                disabled={wishBusy}
                className={wishlisted ? 'is-active' : ''}
                aria-label="Add to wishlist"
              >
                <Icon>
                  <path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1-1.1a5.5 5.5 0 0 0-7.8 7.8l1 1.1L12 21l7.8-7.5 1-1.1a5.5 5.5 0 0 0 0-7.8z" />
                </Icon>
              </button>
            </div>
          </figure>
        </div>

        {/* Product information */}
        <div className="o-info pdp-info">

          <div className="pdp-title-row">
            <div>
              <h1>{product.name}</h1>
              {product.brand?.name && (
                <p className="brand">{product.brand.name}</p>
              )}
            </div>

            <button
              type="button"
              className="pdp-wishlist-button"
              onClick={handleWishlist}
              disabled={wishBusy}
            >
              {wishlisted ? '♥ Saved' : '♡ Save to wishlist'}
            </button>
          </div>

          <div className="o-priceline">
            <strong className="now">{money(priceData.price)}</strong>

            {priceData.original > priceData.price && (
              <s>{money(priceData.original)}</s>
            )}

            {discount > 0 && (
              <span className="off">{discount}% OFF</span>
            )}
          </div>

          {/* Product variants */}
          {variants.length > 0 && (
            <div className="pdp-variants">
              <div className="pdp-variant-heading">
                <strong>Available options</strong>
                {selectedVariant && (
                  <span> — {selectedVariant.name}</span>
                )}
              </div>

              <div className="pdp-variant-grid">
                {variants.map((variant) => {
                  const variantPrice = getPrice(product, variant);
                  const isSelected = selectedVariant?.id === variant.id;
                  const variantOut = Number(variant.stock || 0) <= 0;

                  return (
                    <button
                      type="button"
                      key={variant.id}
                      className={[
                        'pdp-variant-card',
                        isSelected ? 'is-selected' : '',
                        variantOut ? 'is-out' : '',
                      ].join(' ')}
                      onClick={() => handleVariant(variant)}
                      disabled={variantOut}
                    >
                      <span className="pdp-variant-image">
                        <img
                          src={variant.image_url || product.image_url || img(product)}
                          alt={variant.name}
                        />
                      </span>

                      <strong className="pdp-variant-name">
                        {variant.name}
                      </strong>

                      <span className="pdp-variant-price">
                        {money(variantPrice.price)}
                      </span>

                      {variantPrice.original > variantPrice.price && (
                        <s>{money(variantPrice.original)}</s>
                      )}

                      <span className={variantOut ? 'out' : 'in'}>
                        {variantOut ? 'Out of stock' : 'In stock'}
                      </span>
                    </button>
                  );
                })}
              </div>

              {!selectedVariant && (
                <p className="pdp-option-hint">
                  Select an option to continue.
                </p>
              )}
            </div>
          )}

          {/* Availability */}
          <div className={`pdp-stock ${outOfStock ? 'out' : lowStock ? 'limited' : 'in'}`}>
            {outOfStock
              ? 'Currently unavailable'
              : lowStock
                ? `Only ${availableStock} available`
                : `${availableStock} available`}
          </div>

          {/* Delivery and payment notes */}
          <div className="o-feats pdp-features">
            <div>
              <Icon>
                <path d="M3 7h11v9H3zM14 10h4l3 3v3h-7z" />
                <circle cx="7" cy="18" r="1.5" />
                <circle cx="17" cy="18" r="1.5" />
              </Icon>
              <span>Free Delivery on all orders</span>
            </div>

            <div>
              <Icon>
                <path d="M12 2 4 5v6c0 5 3.5 8 8 10 4.5-2 8-5 8-10V5z" />
                <path d="m9 12 2 2 4-4" />
              </Icon>
              <span>Extra 5% OFF on online payment</span>
            </div>

            <div>
              <Icon>
                <rect x="3" y="6" width="18" height="12" rx="2" />
                <circle cx="12" cy="12" r="2.5" />
              </Icon>
              <span>Pay on Delivery</span>
            </div>
          </div>

          {/* Quantity and add to cart */}
          <div className="o-cta pdp-cta">
            <div className="qty">
              <button
                type="button"
                onClick={() => handleQuantity(quantity - 1)}
                disabled={quantity <= 1}
                aria-label="Decrease quantity"
              >
                −
              </button>

              <input
                type="number"
                min="1"
                max={availableStock || 1}
                value={quantity}
                onChange={(event) => handleQuantity(event.target.value)}
                aria-label="Quantity"
              />

              <button
                type="button"
                onClick={() => handleQuantity(quantity + 1)}
                disabled={quantity >= availableStock}
                aria-label="Increase quantity"
              >
                +
              </button>
            </div>

            <button
              type="button"
              className="o-btn pdp-add-button"
              onClick={() => handleAddToCart(false)}
              disabled={busy || outOfStock}
            >
              {busy ? 'PLEASE WAIT...' : '♧ ADD TO CART'}
            </button>
          </div>

          <button
            type="button"
            className="o-btn o-btn--primary pdp-buy-button"
            onClick={() => handleAddToCart(true)}
            disabled={busy || outOfStock}
          >
            › BUY NOW
          </button>

          {whatsappUrl && (
            <a
              href={whatsappUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="pdp-whatsapp"
            >
              <span>●</span> ENQUIRE VIA WHATSAPP
            </a>
          )}

          <div className="pdp-payment">
            <span>Pay Securely Using:</span>
            <div className="pdp-payment-chips">
              <span>CASH ON DELIVERY</span>
              <span>UPI</span>
              <span>CARDS</span>
            </div>
          </div>

          {product.warranty && (
            <p className="pdp-warranty">
              <strong>Warranty:</strong> {product.warranty}
            </p>
          )}
        </div>
      </section>

      {/* Description */}
      <section className="pdp-description pdp-content-section">
        <h2>About this product</h2>
        {product.description ? (
          <div className="pdp-description-text">
            {product.description}
          </div>
        ) : (
          <p className="pdp-muted">No product description has been added yet.</p>
        )}
      </section>

      {/* Specifications */}
      <section className="pdp-specifications pdp-content-section">
        <h2>Product Specifications</h2>

        {specifications.length > 0 ? (
          <table>
            <tbody>
              {specifications.map((spec, index) => (
                <tr key={`${spec.name}-${index}`}>
                  <td>{spec.name}</td>
                  <td>{spec.value}</td>
                </tr>
              ))}
            </tbody>
          </table>
        ) : (
          <p className="pdp-muted">
            Product specifications have not been added yet.
          </p>
        )}
      </section>

      {/* Related products */}
      {related.length > 0 && (
        <section className="o-related pdp-related">
          <div className="pdp-section-heading">
            <h2>You May Also Like</h2>
            <Link to="/shop" className="o-btn">View All ›</Link>
          </div>

          <ProductGrid products={related} />
        </section>
      )}

      {/* Customer reviews */}
      <section className="o-reviews pdp-reviews">
        <h2>Customer Reviews</h2>

        <div className="o-rv">

          {/* Rating summary */}
          <div className="o-rv__box">
            <div className="o-rv__avg">
              {Number(averageRating || 0).toFixed(1)}
            </div>

            <div className={`o-rv__stars ${reviews.length ? 'has' : ''}`}>
              <StarRating rating={averageRating} />
            </div>

            <p className="pdp-review-count">
              Based on {reviews.length} reviews
            </p>

            <small>Verified Purchases Only</small>

            <div className="pdp-rating-bars">
              {[5, 4, 3, 2, 1].map((rating) => {
                const count = reviewCounts[rating] || 0;
                const percent = reviews.length
                  ? (count / reviews.length) * 100
                  : 0;

                return (
                  <div className="o-bar" key={rating}>
                    <span>{rating} ★</span>
                    <i>
                      <b style={{ width: `${percent}%` }} />
                    </i>
                    <span>{count}</span>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Review filter and review list */}
          <div className="pdp-review-results">
            <div className="o-rv__chips">
              {[0, 5, 4, 3, 2, 1].map((rating) => (
                <button
                  type="button"
                  key={rating}
                  className={reviewFilter === rating ? 'is-on' : ''}
                  onClick={() => setReviewFilter(rating)}
                >
                  {rating === 0 ? 'All' : `${rating} stars`}
                </button>
              ))}
            </div>

            <div className="o-rv__list">
              {filteredReviews.length > 0 ? (
                filteredReviews.map((review, index) => (
                  <article className="o-rv__item" key={index}>
                    <div className="pdp-review-author">
                      <strong>{review.name || 'Customer'}</strong>
                      <StarRating rating={review.rating} />
                    </div>

                    {review.title && <h4>{review.title}</h4>}

                    {review.review && <p>{review.review}</p>}
                  </article>
                ))
              ) : (
                <div className="o-rv__empty">
                  No reviews found for this filter.
                </div>
              )}
            </div>
          </div>
        </div>
      </section>

    </div>
  );
}
