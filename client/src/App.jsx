// App.js ya App.jsx
import { Routes, Route } from 'react-router-dom';
import Dashboard from './pages/Dashboard';
import AddProduct from './pages/AddProduct';
import ViewProducts from './pages/ViewProducts';
import OrderScreen from './pages/OrderScreen';
import TestOrder from './pages/TestOrder';
import Login from './pages/Login';

import React from 'react';

export default function App() {
  return (
    <Routes>
      <Route path="/dashboard" element={<Dashboard />}>
        {/* Ye "add-product" Dashboard ke andar Outlet mein khule ga */}
        <Route path="add-product" element={<AddProduct />} />
        <Route path="view-products" element={<ViewProducts />} />
        <Route path="orders" element={<OrderScreen />} />
        <Route path="test-order" element={<TestOrder />} />
      </Route>

      {/* Login etc. routes */}
      <Route path="/login" element={<Login />} />
    </Routes>
  );
}



