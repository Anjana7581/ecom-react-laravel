import React from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import Storefront from './storefront/App.jsx';

createRoot(document.getElementById('storefront-root')).render(
  <React.StrictMode><BrowserRouter><Storefront /></BrowserRouter></React.StrictMode>
);
