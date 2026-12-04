import { Navigate, Route, Routes } from 'react-router-dom';
import SiteLayout from './components/SiteLayout.jsx';
import Home from './pages/site/Home.jsx';
import Menu from './pages/site/Menu.jsx';
import Product from './pages/site/Product.jsx';
import Cart from './pages/site/Cart.jsx';
import Checkout from './pages/site/Checkout.jsx';
import { MyOrders, OrderConfirmed, Rate, Thanks, Track, TrackLookup } from './pages/site/OrderFlow.jsx';
import { Branches, NotFound, Offers, Terms } from './pages/site/SitePages.jsx';
import AdminLayout from './pages/admin/AdminLayout.jsx';
import { Dashboard, Kitchen, Orders } from './pages/admin/Operations.jsx';
import { Categories, Inventory, ProductForm, Products } from './pages/admin/Catalog.jsx';
import {
  CMS, Customers, Delivery, Logs, Notifications, OffersAdmin, Reports, Reviews, Settings, Staff,
} from './pages/admin/Management.jsx';

export default function App() {
  return (
    <Routes>
      {/* ---------- موقع العملاء ---------- */}
      <Route element={<SiteLayout />}>
        <Route index element={<Home />} />
        <Route path="menu" element={<Menu />} />
        <Route path="product/:id" element={<Product />} />
        <Route path="cart" element={<Cart />} />
        <Route path="checkout" element={<Checkout />} />
        <Route path="order/:token" element={<OrderConfirmed />} />
        <Route path="track" element={<TrackLookup />} />
        <Route path="track/:token" element={<Track />} />
        <Route path="orders" element={<MyOrders />} />
        <Route path="rate/:token" element={<Rate />} />
        <Route path="rate" element={<Navigate to="/orders" replace />} />
        <Route path="thanks" element={<Thanks />} />
        <Route path="account" element={<Navigate to="/orders" replace />} />
        <Route path="offers" element={<Offers />} />
        <Route path="branches" element={<Branches />} />
        <Route path="contact" element={<Branches />} />
        <Route path="login" element={<Navigate to="/orders" replace />} />
        <Route path="terms" element={<Terms />} />
        <Route path="*" element={<NotFound />} />
      </Route>

      {/* ---------- لوحة التحكم ---------- */}
      <Route path="admin" element={<AdminLayout />}>
        <Route index element={<Dashboard />} />
        <Route path="orders" element={<Orders />} />
        <Route path="kitchen" element={<Kitchen />} />
        <Route path="delivery" element={<Delivery />} />
        <Route path="products" element={<Products />} />
        <Route path="products/:id" element={<ProductForm />} />
        <Route path="categories" element={<Categories />} />
        <Route path="inventory" element={<Inventory />} />
        <Route path="offers" element={<OffersAdmin />} />
        <Route path="customers" element={<Customers />} />
        <Route path="reviews" element={<Reviews />} />
        <Route path="reports" element={<Reports />} />
        <Route path="cms" element={<CMS />} />
        <Route path="staff" element={<Staff />} />
        <Route path="notifications" element={<Notifications />} />
        <Route path="logs" element={<Logs />} />
        <Route path="settings" element={<Settings />} />
      </Route>
    </Routes>
  );
}
