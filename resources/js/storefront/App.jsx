import React from 'react';
import {Routes,Route} from 'react-router-dom';
import {StoreProvider,Layout} from './shared.jsx';
import Home from './pages/Home.jsx';
import Shop from './pages/Shop.jsx';
import Product from './pages/Product.jsx';
import Cart from './pages/Cart.jsx';
import Checkout from './pages/Checkout.jsx';
import Payment from './pages/Payment.jsx';
import Auth from './pages/Auth.jsx';
import Account from './pages/Account.jsx';
import Wishlist from './pages/Wishlist.jsx';
import Contact from './pages/Contact.jsx';
import OrderSuccess from './pages/OrderSuccess.jsx';
import Page from './pages/Page.jsx';
export default function Storefront(){return <StoreProvider><Layout><Routes>
<Route path="/" element={<Home/>}/><Route path="/shop" element={<Shop/>}/>
<Route path="/product/:slug" element={<Product/>}/><Route path="/cart" element={<Cart/>}/>
<Route path="/checkout" element={<Checkout/>}/><Route path="/payment" element={<Payment/>}/>
<Route path="/signin" element={<Auth/>}/><Route path="/signup" element={<Auth signup/>}/>
<Route path="/account/*" element={<Account/>}/><Route path="/wishlist" element={<Wishlist/>}/>
<Route path="/contact" element={<Contact/>}/><Route path="/order/:number" element={<OrderSuccess/>}/>
<Route path="/page/:slug" element={<Page/>}/><Route path="*" element={<Home/>}/>
</Routes></Layout></StoreProvider>}
