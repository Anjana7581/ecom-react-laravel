import React,{useEffect,useState,createContext,useContext} from 'react';
import axios from 'axios';
import {Link,useLocation,useNavigate} from 'react-router-dom';

export const api=axios.create({baseURL:'/api/store',withCredentials:true,headers:{'X-Requested-With':'XMLHttpRequest','Accept':'application/json'}});
api.interceptors.request.use(c=>{const t=document.querySelector('meta[name="csrf-token"]')?.content;if(t)c.headers['X-CSRF-TOKEN']=t;return c;});
export const C=createContext(null);
export const useStore=()=>useContext(C);
export const money=n=>'₹'+Number(n||0).toLocaleString('en-IN',{minimumFractionDigits:2,maximumFractionDigits:2});
export const img=p=>p?.image_url||p?.image||'/storefront/img/placeholder.svg';

export function StoreProvider({children}){
 const [boot,setBoot]=useState({site:{name:'Store'},categories:[],brands:[],user:null,cart_count:0});
 const [cart,setCart]=useState({items:[],totals:{subtotal:0,shipping:0,total:0}});
 const [busy,setBusy]=useState(false);
 const refresh=async()=>{try{const [b,c]=await Promise.all([api.get('/bootstrap'),api.get('/cart')]);setBoot(b.data);setCart(c.data)}catch(e){console.error('Store bootstrap failed',e)}};
 useEffect(()=>{refresh()},[]);
 const add=async(product_id,variant_id=null,qty=1)=>{setBusy(true);try{const r=await api.post('/cart',{product_id,variant_id,qty});setCart(r.data);setBoot(x=>({...x,cart_count:r.data.items.reduce((a,i)=>a+i.qty,0)}));window.oToast?.('Added to cart');return true}catch(e){window.oToast?.(e.response?.data?.message||'Unable to add this item.');return false}finally{setBusy(false)}};
 const update=async(items)=>{const r=await api.put('/cart',{items});setCart(r.data);setBoot(x=>({...x,cart_count:r.data.items.reduce((a,i)=>a+i.qty,0)}))};
 return <C.Provider value={{boot,cart,busy,refresh,add,update,setBoot}}>{children}</C.Provider>;
}

function Icon({children}){return <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{children}</svg>}
export function Header(){
 const {boot,cart}=useStore(); const [q,setQ]=useState(''); const [drawer,setDrawer]=useState(false); const location=useLocation();
 const cats=boot.categories||[], count=cart.items?.reduce((n,i)=>n+i.qty,0)||boot.cart_count||0;
 const track='/account/orders';
 const announce=(boot.site?.marquee||'Free shipping on all orders\nCash on Delivery available\nDispatch within 24 hours').split(/\r?\n/).filter(Boolean);
 return <>
  <div className="o-announce" id="announce">{announce.map((m,i)=><span className={i===0?'is-on':''} key={i}>{m}</span>)}</div>
  <header className="o-header"><div className="o-wrap o-header__row">
   <button className="o-icon o-burger nav-toggle" aria-label="Open menu" aria-expanded={drawer} onClick={()=>setDrawer(true)}><Icon><path d="M3 6h18M3 12h18M3 18h18"/></Icon></button>
   <Link to="/" className="o-logo" aria-label={boot.site?.name}>{boot.site?.logo?<img src={boot.site.logo} alt={boot.site.name}/>:boot.site?.name||'Store'}</Link>
   <form className="o-search" role="search" onSubmit={e=>{e.preventDefault();location.pathname='/shop';window.location.href='/shop?q='+encodeURIComponent(q)}}><button type="submit" aria-label="Search"><Icon><circle cx="11" cy="11" r="7"/><path d="m21 21-4.3-4.3"/></Icon></button><input value={q} onChange={e=>setQ(e.target.value)} placeholder="Search products..." aria-label="Search the store"/></form>
   <div className="o-actions"><Link to={boot.user?track:'/signin'} className="o-track"><Icon><path d="M20 10c0 6-8 12-8 12S4 16 4 10a8 8 0 1 1 16 0z"/><circle cx="12" cy="10" r="3"/></Icon><span>Track Order</span></Link><Link to={boot.user?'/account':'/signin'} className="o-icon" aria-label="Account"><Icon><circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/></Icon></Link><Link to="/cart" className="o-icon" aria-label="Cart"><Icon><path d="M6 7h12l1 13H5L6 7z"/><path d="M9 7a3 3 0 0 1 6 0"/></Icon>{count>0&&<span className="o-count">{count}</span>}</Link></div>
  </div></header>
  <nav className="o-nav" aria-label="Primary"><div className="o-wrap o-nav__in"><Link to="/" aria-current={location.pathname==='/'?'page':undefined}>Home</Link>{cats.slice(0,4).map(c=><Link key={c.id} to={'/shop?category='+c.slug}>{c.name}</Link>)}<div className="o-more"><button type="button">More <Icon><path d="m6 9 6 6 6-6"/></Icon></button><div className="o-more__menu">{cats.slice(4).map(c=><Link key={c.id} to={'/shop?category='+c.slug}>{c.name}</Link>)}<Link to="/shop">All Products</Link><Link to="/shop?on_sale=1">Offers</Link><Link to="/shop?sort=newest">New Arrivals</Link><Link to="/wishlist">Wishlist</Link><Link to="/contact">Contact</Link></div></div></div></nav>
  {drawer&&<><aside className="o-drawer is-open" id="drawer" aria-hidden="false"><div className="o-drawer__head"><button type="button" className="drawer-close o-drawer__close" onClick={()=>setDrawer(false)} aria-label="Close menu">×</button></div><nav className="o-drawer__nav"><Link to="/" onClick={()=>setDrawer(false)}>Home</Link>{cats.map(c=><Link key={c.id} to={'/shop?category='+c.slug} onClick={()=>setDrawer(false)}>{c.name}</Link>)}<Link to="/shop?on_sale=1" onClick={()=>setDrawer(false)}>Offers</Link><Link to="/contact" onClick={()=>setDrawer(false)}>Contact</Link></nav><div className="o-drawer__acc"><Link to="/signin" onClick={()=>setDrawer(false)}>Sign in</Link><Link to="/signup" onClick={()=>setDrawer(false)}>Create account</Link></div></aside><button className="o-scrim" aria-label="Close menu" onClick={()=>setDrawer(false)}></button></>}
 </>;
}
function SocialIcon({name}){
 const key=String(name||'').toLowerCase().replace(/[\s-]+/g,'_');
 if(key==='facebook') return <svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M14 8V6.5c0-.8.2-1.2 1.3-1.2H17V2.1C16.6 2 15.6 2 14.6 2 12.2 2 10.5 3.5 10.5 6.2V8H8v3.4h2.5V22H14V11.4h2.7L17 8z"/></svg>;
 if(key==='instagram') return <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4"/><circle cx="17.5" cy="6.5" r="1" fill="currentColor"/></svg>;
 if(key==='youtube') return <svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M21.6 7.2a2.5 2.5 0 0 0-1.8-1.8C18.2 5 12 5 12 5s-6.2 0-7.8.4A2.5 2.5 0 0 0 2.4 7.2C2 8.8 2 12 2 12s0 3.2.4 4.8a2.5 2.5 0 0 0 1.8 1.8C5.8 19 12 19 12 19s6.2 0 7.8-.4a2.5 2.5 0 0 0 1.8-1.8c.4-1.6.4-4.8.4-4.8s0-3.2-.4-4.8zM10 15V9l5.2 3z"/></svg>;
 if(['x','x_link','twitter'].includes(key)) return <svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M17.8 3h3.1l-6.8 7.7L22 21h-6.2l-4.9-6.4L5.3 21H2.2l7.3-8.3L2 3h6.4l4.4 5.9zm-1.1 16.2h1.7L7.4 4.7H5.6z"/></svg>;
 if(key==='whatsapp') return <svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M12 2a10 10 0 0 0-8.6 15L2 22l5.1-1.3A10 10 0 1 0 12 2zm5.2 14.2c-.2.6-1.3 1.2-1.8 1.2-.5.1-1 .2-3.3-.7-2.8-1.2-4.6-4-4.7-4.2-.1-.2-1.1-1.5-1.1-2.8s.7-2 1-2.3c.2-.3.5-.3.7-.3h.5c.2 0 .4 0 .6.5l.8 2c.1.2.1.3 0 .5l-.3.5-.4.4c-.1.2-.3.3-.1.6.2.3.7 1.2 1.5 1.9 1 .9 1.9 1.2 2.2 1.3.3.1.4.1.6-.1l.8-1c.2-.2.4-.2.6-.1l1.9.9c.3.1.5.2.5.3 0 .2 0 .6-.1 1.2z"/></svg>;
 if(key==='linkedin') return <svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M5.2 3a2.2 2.2 0 1 0 0 4.4 2.2 2.2 0 0 0 0-4.4ZM3.3 9h3.8v12H3.3zm6.1 0H13v1.6h.1A4 4 0 0 1 16.7 8c3.9 0 4.6 2.5 4.6 5.8V21h-3.8v-6.4c0-1.5 0-3.5-2.1-3.5s-2.4 1.6-2.4 3.4V21H9.4z"/></svg>;
 if(key==='telegram') return <svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="m21.8 3.3-3.3 17c-.2 1.2-.9 1.5-1.8.9l-5-3.7-2.4 2.3c-.3.3-.5.5-1 .5l.4-5.1 9.3-8.4c.4-.4-.1-.6-.6-.2L6 17.8l-5-1.6c-1.1-.4-1.1-1.1.2-1.6L20.6 2c.9-.3 1.6.2 1.2 1.3z"/></svg>;
 if(key==='pinterest') return <svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M12 2a10 10 0 0 0-3.6 19.3c0-.8 0-1.8.2-2.7l1.3-5.4s-.3-.6-.3-1.5c0-1.4.8-2.5 1.9-2.5.9 0 1.3.7 1.3 1.5 0 .9-.6 2.3-.9 3.6-.3 1.1.5 2 1.6 2 1.9 0 3.3-2.4 3.3-5.2 0-2.1-1.4-3.7-3.9-3.7-2.8 0-4.6 2.1-4.6 4.5 0 .8.2 1.4.6 1.9.2.2.2.3.1.6l-.2.8c-.1.3-.3.4-.6.3-1.3-.5-1.9-1.9-1.9-3.5 0-2.6 2.2-5.8 6.7-5.8 3.6 0 6 2.6 6 5.4 0 3.7-2.1 6.5-5.2 6.5-1 0-2-.6-2.3-1.2l-.7 2.8c-.2 1-.8 1.9-1.2 2.7A10 10 0 1 0 12 2z"/></svg>;
 return <span className="o-social__fallback" aria-hidden="true">{String(name||'?').replace(/_link$/,'').charAt(0).toUpperCase()}</span>;
}
function whatsappHref(value){const digits=String(value||'').replace(/\D/g,'');return digits?`https://wa.me/${digits}`:''}
export function Footer(){
 const {boot}=useStore(); const cats=boot.categories||[]; const site=boot.site||{};
 const socialFields=[['facebook',site.facebook,'Facebook'],['instagram',site.instagram,'Instagram'],['youtube',site.youtube,'YouTube'],['x_link',site.x_link||site.twitter,'X'],['whatsapp',whatsappHref(site.whatsapp),'WhatsApp'],['linkedin',site.linkedin,'LinkedIn'],['telegram',site.telegram,'Telegram'],['pinterest',site.pinterest,'Pinterest']];
 const social=socialFields.map(([key,value,label])=>[key,value,label]).filter(([,value])=>Boolean(value));
 const wa=whatsappHref(site.whatsapp);
 return <>
 <section className="o-trust"><div className="o-wrap o-trust__in">
  <div className="o-trust__item"><Icon><rect x="2" y="6" width="20" height="12" rx="2"/><circle cx="12" cy="12" r="2.5"/></Icon><b>Cash On Delivery</b><span>You can choose to pay after you receive your order.</span></div>
  <div className="o-trust__item"><Icon><path d="M3 7h11v9H3zM14 10h4l3 3v3h-7z"/><circle cx="7" cy="18" r="1.6"/><circle cx="17" cy="18" r="1.6"/></Icon><b>Free Shipping</b><span>Free delivery on every order, no extra charges.</span></div>
  <div className="o-trust__item"><Icon><path d="M12 3 4 6v6c0 5 3.5 8 8 9 4.5-1 8-4 8-9V6z"/><path d="m9 12 2 2 4-4"/></Icon><b>Secure Payment</b><span>Your payment information is processed securely.</span></div>
  <div className="o-trust__accept"><b>We accept:</b><div className="o-chips"><span className="o-chip">Cash on delivery</span><span className="o-chip"><i>UPI</i></span></div></div>
 </div></section>
 <footer className="o-footer"><div className="o-wrap"><div className="o-footer__grid">
  <Link to="/" className="o-logo">{site.logo?<img src={site.logo} alt={site.name}/>:site.name||'Store'}</Link>
  <div><h4>Categories</h4><ul>{cats.slice(0,6).map(c=><li key={c.id}><Link to={'/shop?category='+c.slug}>{c.name}</Link></li>)}{!cats.length&&<li><Link to="/shop">All products</Link></li>}</ul></div>
  <div><h4>Support</h4><ul><li><Link to="/page/privacy-policy">Privacy Policy</Link></li><li><Link to="/page/terms-and-conditions">Terms &amp; Conditions</Link></li><li><Link to="/page/refund-policy">Refund Policy</Link></li><li><Link to="/page/shipping-policy">Shipping Policy</Link></li><li><Link to="/contact">Contact us</Link></li></ul></div>
  {social.length>0&&<div><h4>Follow us:</h4><div className="o-social">{social.map(([key,url,label])=><a key={key} href={url} className={'o-social__'+key} target="_blank" rel="noopener noreferrer" aria-label={label}><SocialIcon name={key}/></a>)}</div></div>}
 </div><div className="o-footer__bottom">{site.footer_copyright||`© ${new Date().getFullYear()} ${site.name||'Store'}. All Rights Reserved.`}</div></div></footer>
 <nav className="o-tabbar" aria-label="Quick navigation"><Link to="/">Home</Link><Link to="/shop">Shop</Link><Link to="/wishlist">Wishlist</Link><Link to="/cart">Cart</Link><Link to={boot.user?'/account':'/signin'}>Account</Link></nav>
 {wa&&<a href={wa} target="_blank" rel="noopener noreferrer" className="o-wa" aria-label="Chat on WhatsApp"><SocialIcon name="whatsapp"/></a>}
 <div className="o-toast" id="oToast" role="status"></div>
 </>;
}
export function Layout({children}){return <><Header/><main id="main">{children}</main><Footer/></>}
export function ProductCard({p}){
 const {add,boot}=useStore();
 const [wishlisted,setWishlisted]=useState(Boolean(p.is_wishlisted));
 const [wishBusy,setWishBusy]=useState(false);
 const vars=p.variants||[];
const available = Number(
    p.available_stock ??
    (
        vars.length
            ? vars.reduce((n, v) => n + Number(v.stock ?? 0), 0)
            : (p.stock ?? 0)
    )
); const lowStock=available>0&&available<=5;
 const isNew=Boolean(p.is_new)||(p.created_at&&((Date.now()-new Date(p.created_at).getTime())<30*86400000));
 const toggleWish=async(e)=>{
  e.preventDefault();e.stopPropagation();
  if(!boot.user){window.location.href='/signin';return;}
  if(wishBusy)return;
  setWishBusy(true);
  try{const r=await api.post(`/wishlist/${p.id}`);setWishlisted(Boolean(r.data.saved));window.oToast?.(r.data.saved?'Added to wishlist':'Removed from wishlist');}
  catch(err){if(err.response?.status===401)window.location.href='/signin';else window.oToast?.(err.response?.data?.message||'Unable to update wishlist');}
  finally{setWishBusy(false);}
 };
 return <article className="o-card">
  <div className="o-card__img">
   <div className="o-badges">{p.on_sale&&<span className="o-badge">{p.discount_percent||0}% OFF</span>}{isNew&&<span className="o-badge o-badge--new">NEW!</span>}{!p.on_sale&&!isNew&&p.badge&&<span className="o-badge">{p.badge}</span>}</div>
   <button type="button" className={'o-heart '+(wishlisted?'is-on':'')} onClick={toggleWish} disabled={wishBusy} aria-label={wishlisted?'Remove from wishlist':'Add to wishlist'} aria-pressed={wishlisted}><svg width="18" height="18" viewBox="0 0 24 24" fill={wishlisted?'currentColor':'none'} stroke="currentColor" strokeWidth="2" strokeLinejoin="round"><path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1-1.1a5.5 5.5 0 0 0-7.8 7.8l1 1.1L12 21l7.8-7.5 1-1.1a5.5 5.5 0 0 0 0-7.8z"/></svg></button>
   <Link to={'/product/'+p.slug} className="o-card__image-link"><img src={img(p)} alt={p.name} loading="lazy"/></Link>
   {available<=0&&<div className="o-oos">Out of stock</div>}
  </div>
  <Link to={'/product/'+p.slug} className="o-card__name">{p.name}</Link>
  <div className="o-card__brand">{p.brand?.name||p.category?.name||''}</div>
  <div className="o-card__price"><b>{money(p.final_price??p.price)}</b>{p.on_sale&&<s>{money(p.price)}</s>}</div>
  {vars.length>0&&<Link to={'/product/'+p.slug} className="o-card__vars" aria-label={`${vars.length} colour options`}><span className="o-card__dots">{vars.slice(0,4).map(v=><span className={'o-card__dot '+(v.stock<=0?'is-out':'')} key={v.id} title={v.name}>{v.image_url?<img src={v.image_url} alt={v.name}/>:String(v.name||'•').slice(0,1)}</span>)}{vars.length>4&&<span className="o-card__dot o-card__dot--more">+{vars.length-4}</span>}</span><span className="o-card__vtext">{vars.length} {vars.length===1?'colour':'colours'}</span></Link>}
  {lowStock&&<div className="o-card__low">Only {available} left</div>}
 </article>;
}
export function ProductGrid({products}){return <div className="o-grid">{(products||[]).map(p=><ProductCard key={p.id} p={p}/>)}</div>}
export function SectionTitle({eyebrow,title,link='/shop'}){return <div className="o-head"><h2>{title}</h2><Link to={link} className="o-btn">View All ›</Link></div>}
export function Loading(){return <div className="o-wrap" style={{padding:'80px 16px',textAlign:'center'}}>Loading…</div>}
