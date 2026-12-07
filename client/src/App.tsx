import { Routes, Route } from 'react-router-dom';
import Layout from './components/Layout';
import Home from './pages/Home';
import Shop from './pages/Shop';
import Collections from './pages/Collections';
import CollectionDetail from './pages/CollectionDetail';
import ProductDetail from './pages/ProductDetail';
import Studio from './pages/Studio';
import Login from './pages/Login';
import Register from './pages/Register';
import CartPage from './pages/Cart';
import Checkout from './pages/Checkout';
import OrderSuccess from './pages/OrderSuccess';
import Account from './pages/Account';
import TrackOrder from './pages/TrackOrder';
import InfoPage from './pages/InfoPage';
import Admin from './pages/Admin';
import { Toaster } from './components/ui';

function NotFound() {
  return (
    <div className="container-x py-20 text-center">
      <h1 className="font-sora text-2xl font-semibold">Page not found</h1>
      <p className="mt-2 text-muted">The page you are looking for does not exist.</p>
      <a href="/" className="mt-4 inline-block text-accent underline">
        Go home
      </a>
    </div>
  );
}

export default function App() {
  return (
    <>
      <Routes>
        <Route element={<Layout />}>
          <Route path="/" element={<Home />} />
          <Route path="/men" element={<Shop department="men" />} />
          <Route path="/women" element={<Shop department="women" />} />
          <Route path="/kids" element={<Shop department="kids" />} />
          <Route path="/collections" element={<Collections />} />
          <Route path="/collection" element={<Collections />} />
          <Route path="/collections/:slug" element={<CollectionDetail />} />
          <Route path="/product/:slug" element={<ProductDetail />} />
          <Route path="/search" element={<Shop />} />
          <Route path="/studio" element={<Studio />} />
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />
          <Route path="/cart" element={<CartPage />} />
          <Route path="/checkout" element={<Checkout />} />
          <Route path="/order-success/:orderNumber" element={<OrderSuccess />} />
          <Route path="/account/*" element={<Account />} />
          <Route path="/track" element={<TrackOrder />} />
          <Route path="/pages/:slug" element={<InfoPage />} />
          <Route path="/admin/*" element={<Admin />} />
          <Route path="*" element={<NotFound />} />
        </Route>
      </Routes>
      <Toaster />
    </>
  );
}

