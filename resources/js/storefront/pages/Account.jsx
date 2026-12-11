import React,{useEffect,useState} from 'react';
import {Link,useLocation} from 'react-router-dom';
import {api,money,Loading} from '../shared.jsx';
export default function Account(){
 const [data,setData]=useState(null),[message,setMessage]=useState(''),[form,setForm]=useState({});
 const loc=useLocation();const path=loc.pathname;
 const load=()=>api.get('/account').then(r=>setData(r.data)).catch(()=>location.href='/signin');
 useEffect(()=>{load()},[]);
 const set=(k,v)=>setForm(x=>({...x,[k]:v}));
 const saveProfile=async e=>{e.preventDefault();try{await api.patch('/account/profile',form);setMessage('Profile updated.');load()}catch(x){setMessage(x.response?.data?.message||'Unable to update profile.')}};
 const addAddress=async e=>{e.preventDefault();try{await api.post('/account/addresses',form);setForm({});setMessage('Address saved.');load()}catch(x){setMessage(x.response?.data?.message||'Unable to save address.')}};
 const removeAddress=async id=>{if(!confirm('Delete this address?'))return;await api.delete('/account/addresses/'+id);load()};
 if(!data)return <Loading/>;
 const orderNumber=path.match(/\/account\/orders\/([^/]+)/)?.[1];
 return <div className="o-wrap"><div className="o-pagehead"><h1>My Account</h1><p>Hello, {data.user.name}</p></div>
 <nav className="o-account-nav"><Link to="/account">Overview</Link><Link to="/account/orders">My Orders</Link><Link to="/account/addresses">Addresses</Link><Link to="/account/profile">Profile</Link></nav>
 {message&&<p>{message}</p>}
 {orderNumber?<OrderView number={orderNumber}/>:
 path.endsWith('/orders')?<section className="o-account-panel"><h2>My Orders</h2>{data.orders.map(o=><div className="o-account-row" key={o.id}><Link to={'/account/orders/'+o.order_number}>{o.order_number}</Link><span>{o.status}</span><strong>{money(o.total)}</strong></div>)}</section>:
 path.endsWith('/addresses')?<div className="o-account-grid"><section className="o-account-panel"><h2>Saved Addresses</h2>{data.addresses.map(a=><div className="o-account-row" key={a.id}><span>{a.label}: {a.name}, {a.address}, {a.city}, {a.state} - {a.pincode} {a.is_default?'(Default)':''}</span><button onClick={()=>removeAddress(a.id)}>Delete</button></div>)}</section><form className="contact-form" onSubmit={addAddress}><h2>Add Address</h2>{[['label','Label'],['name','Full name'],['phone','Phone'],['address','Address'],['post_name','Post office'],['city','City'],['state','State'],['pincode','Pincode']].map(([k,l])=><label className="field" key={k}>{l}<input required={k!=='label'} value={form[k]||''} onChange={e=>set(k,e.target.value)}/></label>)}<button className="o-btn o-btn--solid">Save Address</button></form></div>:
 path.endsWith('/profile')?<form className="contact-form o-contact" onSubmit={saveProfile}><h2>Profile Information</h2><label className="field">Name<input required value={form.name??data.user.name} onChange={e=>set('name',e.target.value)}/></label><label className="field">Email<input required type="email" value={form.email??data.user.email} onChange={e=>set('email',e.target.value)}/></label><button className="o-btn o-btn--solid">Save Changes</button></form>:
 <div className="o-account-grid"><section><h2>Recent Orders</h2>{data.orders.slice(0,5).map(o=><div className="o-account-row" key={o.id}><Link to={'/account/orders/'+o.order_number}>{o.order_number}</Link><span>{o.status}</span><strong>{money(o.total)}</strong></div>)}</section><section><h2>Saved Addresses</h2>{data.addresses.slice(0,3).map(a=><div className="o-account-row" key={a.id}>{a.name}, {a.address}, {a.city} {a.pincode}</div>)}</section></div>}
 </div>
}
function OrderView({number}){const [order,setOrder]=useState(null);useEffect(()=>{api.get('/account/orders/'+number).then(r=>setOrder(r.data.order)).catch(()=>setOrder(false))},[number]);if(order===null)return <Loading/>;if(!order)return <p>Order not found.</p>;return <section className="o-account-panel"><h2>Order {order.order_number}</h2><p>Status: {order.status} · Payment: {order.payment_status}</p>{order.items?.map(i=><div className="o-account-row" key={i.id}><span>{i.name} × {i.qty}</span><strong>{money(i.line_total)}</strong></div>)}<div className="cart-line is-total"><span>Total</span><b>{money(order.total)}</b></div><Link to="/account/orders">← Back to orders</Link></section>}
