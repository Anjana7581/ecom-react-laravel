import React,{useEffect,useMemo,useState} from 'react';
import axios from 'axios';
import {Link,useNavigate,useParams,useSearchParams} from 'react-router-dom';
import {api,useStore,money,img,ProductGrid,SectionTitle,Loading} from '../shared.jsx';
function Wishlist(){const [items,setItems]=useState([]);useEffect(()=>{api.get('/wishlist').then(r=>setItems(r.data.data)).catch(()=>location.href='/signin')},[]);return <div className="o-wrap"><div className="o-pagehead"><h1>My Wishlist</h1></div><ProductGrid products={items}/></div>}
export default Wishlist;
