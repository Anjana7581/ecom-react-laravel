import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api, ProductGrid, Loading } from '../shared.jsx';

const defaults = {
  slides: [
    { title: 'Bold style, made for everyday.', text: 'Fresh drops in shoes, watches and more — at offer prices.', cta: 'Shop Now', link: '/shop' },
    { title: 'Time that defines your style.', text: 'Statement pieces picked to complete your look.', cta: 'View Offers', link: '/shop?on_sale=1' },
    { title: 'New arrivals, every single week.', text: 'Be the first to grab the latest drops.', cta: 'New Arrivals', link: '/shop?sort=newest' },
  ],
  banner: { title: 'Beyond the basics.', text: 'Highlight your best work in one place so your visitors can find exactly what they need.', cta: 'Explore', link: '/shop' },
  split: [
    { title: 'JSS Electronics Collection', text: 'Explore our carefully selected collection of watches, shoes, accessories and trending fashion — designed for those who want to stand out with confidence.' },
    { title: 'Time that defines your style', text: 'Discover stylish watches and modern statement pieces. Find the perfect watch to complete your everyday look.' },
  ],
  feature: { eyebrow: 'Just arrived', title: 'The Collective', text: 'Fresh in store and ready to ship. Be the first to get it — limited stock available.', cta: 'Shop Now', link: '/shop' },
};

const testimonials = [
  ['The perfect blend of form and function. It is exactly what I was looking for and has quickly become a staple in my daily routine. Highly recommended for anyone who values true craftsmanship.', 'Sidharth Ravi'],
  ['Delivery was quick and the quality honestly beats what I paid for. Packaging was neat and the colour matched the photos perfectly.', 'Aswin K.'],
  ['Ordered on Cash on Delivery, got it in 3 days. Great value — will be ordering again for sure.', 'Nikhil M.'],
  ['Customer support on WhatsApp helped me pick the right size within minutes. Loved the experience.', 'Fathima S.'],
  ['Stylish, comfortable and well priced. My friends keep asking where I got it from.', 'Arjun P.'],
];
const faqs = [
  ['Is there a shipping fee?', 'No. Delivery charges are already included in the product price, so you pay nothing extra at checkout.'],
  ['How long will it take to receive my order?', 'Orders are dispatched within 24–48 hours and usually reach you in 3–7 working days depending on your location.'],
  ['How do I return a product?', 'Contact us on WhatsApp within 7 days of delivery with your order number and photos. We will arrange a pickup or replacement.'],
  ['How long will it take to receive my refund?', 'Refunds are processed within 5–7 working days after the returned product reaches us.'],
];

function SliderDots({ count, active, onSelect }) {
  return <div className="o-dots">{Array.from({ length: count }).map((_, i) => <button key={i} type="button" aria-label={`Slide ${i + 1}`} className={active === i ? 'is-on' : ''} onClick={() => onSelect(i)} />)}</div>;
}

function ProductSection({ title, products, link = '/shop' }) {
  return <section className="o-section"><div className="o-wrap">
    <div className="o-head"><h2>{title}</h2><Link to={link} className="o-btn" style={{ padding: '10px 18px', borderColor: '#d1d5db', borderRadius: 99 }}>View All <span aria-hidden="true">›</span></Link></div>
    {products?.length ? <ProductGrid products={products} /> : <p style={{ color: 'var(--o-mute)' }}>No products yet. Add categories and products from the admin panel.</p>}
  </div></section>;
}

export function NewArrivalsSection({ products }) {
  return <ProductSection title="New Arrivals" products={products} link="/shop?sort=newest" />;
}

export default function Home() {
  const [data, setData] = useState(null);
  const [slide, setSlide] = useState(0);
  const [quote, setQuote] = useState(0);
  useEffect(() => { api.get('/home').then(r => setData(r.data)).catch(e => { console.error('Store homepage failed:', e); setData({}); }); }, []);
  const slides = data?.banners?.hero?.length ? data.banners.hero : defaults.slides.map((item, i) => ({ ...item, image: data?.new_arrivals?.[i]?.image_url || null }));
  const banner = data?.banners?.banner?.[0] || { ...defaults.banner, image: data?.featured?.[0]?.image_url || data?.new_arrivals?.[3]?.image_url || null };
  const split = data?.banners?.split?.length ? [...data.banners.split, ...defaults.split].slice(0, 2) : defaults.split.map((item, i) => ({ ...item, image: data?.new_arrivals?.[i + 4]?.image_url || null }));
  const feature = data?.banners?.feature?.[0] || { ...defaults.feature, title: data?.new_arrivals?.[0]?.name || defaults.feature.title, image: data?.new_arrivals?.[0]?.image_url || null, link: data?.new_arrivals?.[0]?.slug ? `/product/${data.new_arrivals[0].slug}` : '/shop' };
  useEffect(() => { if (slides.length < 2) return; const t = setInterval(() => setSlide(v => (v + 1) % slides.length), 5500); return () => clearInterval(t); }, [slides.length]);
  useEffect(() => { const t = setInterval(() => setQuote(v => (v + 1) % testimonials.length), 7000); return () => clearInterval(t); }, []);
  if (!data) return <Loading />;
  const href = value => value?.startsWith('http') ? value : (value || '/shop');
  const newest = data.new_arrivals || [];
  const categories = data.categories || [];
  return <>
    <section className="o-hero" data-hero>
      {slides.map((s, i) => <div key={`${s.title}-${i}`} className={`o-hero__slide o-bg ${slide === i ? 'is-on' : ''}`} style={s.image ? { '--bg': `url("${s.image}")` } : undefined}>
        {s.image && <img className="o-img" src={s.image} alt="" />}
        <div className="o-hero__in"><h2>{s.title}</h2><p>{s.text}</p><a href={href(s.link)} className="o-btn o-btn--light">{s.cta || 'Shop Now'} <span>›</span></a></div>
      </div>)}
      <SliderDots count={slides.length} active={slide} onSelect={setSlide} />
    </section>

    <NewArrivalsSection products={newest} />
    <ProductSection title="Featured Products" products={data.featured || []} />

    <section className="o-banner o-bg" style={banner.image ? { '--bg': `url("${banner.image}")` } : undefined}>
      {banner.image && <img className="o-img" src={banner.image} alt="" loading="lazy" />}
      <div><h2>{banner.title}</h2><p>{banner.text}</p><a href={href(banner.link)} className="o-btn o-btn--light">{banner.cta || 'Explore'} <span>›</span></a></div>
    </section>

    <section className="o-split">{split.map((item, i) => <div key={i} className={`o-half ${i === 0 ? 'o-half--brand' : ''} o-bg`} style={item.image ? { '--bg': `url("${item.image}")` } : undefined}>
      {item.image && <img className="o-img" src={item.image} alt="" loading="lazy" />}<div><h2>{item.title}</h2><p>{item.text}</p></div>
    </div>)}</section>

    {categories.length > 0 && <section className="o-section"><div className="o-wrap"><div className="o-center"><h2>Shop Favorite Collections</h2><p>Find exactly what you're looking for with our curated collections, organized for easy browsing.</p></div>
      <div className="o-collections">{categories.slice(0, 3).map(c => <Link key={c.id} to={`/shop?category=${c.slug}`} className="o-tile o-bg" style={c.image_url ? { '--bg': `url("${c.image_url}")` } : undefined}>
        {c.image_url && <img className="o-img" src={c.image_url} alt="" loading="lazy" />}<div><h3>{c.name}</h3><p>{c.products_count || 0} products — tap to explore the collection.</p></div>
      </Link>)}</div></div></section>}


{(data.brands || []).length > 0 && (
  <section className="o-section o-brands-section">
    <div className="o-wrap">
      <div className="o-center">
        <h2>Shop by Brand</h2>
        <p>Explore products from your favourite brands.</p>
      </div>

      <div
        className="o-brand-grid"
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))',
          gap: '18px',
          marginTop: '35px',
        }}
      >
        {data.brands.map((brand) => (
          <Link
            key={brand.id}
            to={`/shop?brand=${brand.slug}`}
            style={{
              minHeight: '125px',
              padding: '22px 16px',
              border: '1px solid #e8e8e8',
              borderRadius: '8px',
              background: '#fff',
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '12px',
              textAlign: 'center',
              color: '#171717',
              textDecoration: 'none',
              transition: 'all .25s ease',
            }}
            onMouseEnter={(e) => {
              e.currentTarget.style.borderColor = '#171717';
              e.currentTarget.style.transform = 'translateY(-3px)';
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.borderColor = '#e8e8e8';
              e.currentTarget.style.transform = 'translateY(0)';
            }}
          >
            {(brand.logo_url || brand.image_url) && (
              <img
                src={brand.logo_url || brand.image_url}
                alt={brand.name}
                loading="lazy"
                style={{
                  width: '100%',
                  height: '55px',
                  objectFit: 'contain',
                }}
              />
            )}

            <strong style={{ fontSize: '16px', fontWeight: 600 }}>
              {brand.name}
            </strong>

            <span style={{ fontSize: '12px', color: '#777' }}>
              Explore →
            </span>
          </Link>
        ))}
      </div>
    </div>
  </section>
)}

    <section className="o-feature"><div className="o-feature__img o-bg" style={feature.image ? { '--bg': `url("${feature.image}")` } : undefined}>{feature.image && <img className="o-img" src={feature.image} alt="" loading="lazy" />}</div>
      <div className="o-feature__txt"><small>{feature.eyebrow || 'Just arrived'}</small><h2>{feature.title}</h2><p>{feature.text}</p><a href={href(feature.link)} className="o-btn" style={{ borderColor: '#bbb' }}>{feature.cta || 'Shop Now'} <span>›</span></a></div>
    </section>

    <section className="o-section"><div className="o-wrap"><div className="o-quote" data-quotes>
      <div className="o-quote__slide is-on"><div className="o-stars">★★★★★</div><blockquote>{testimonials[quote][0]}</blockquote><cite>— {testimonials[quote][1]}</cite></div>
      <SliderDots count={testimonials.length} active={quote} onSelect={setQuote} />
    </div></div></section>

    <section className="o-section o-section--tight"><div className="o-wrap"><div className="o-center"><h2>Frequently Asked</h2></div><div className="o-faq">{faqs.map(([q, a]) => <details key={q}><summary>{q}</summary><p>{a}</p></details>)}</div></div></section>
    <section className="o-section" style={{ background: '#fafafa' }}><div className="o-wrap"><div className="o-story"><h2>Established in 2026</h2><p>We started with a simple goal: to create the things we couldn't find elsewhere. Today, we focus on functional design and premium quality, so you can focus on what matters most.</p></div></div></section>
  </>;
}
