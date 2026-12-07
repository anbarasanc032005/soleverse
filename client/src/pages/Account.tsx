import { useEffect, useState } from 'react';
import { Link, Navigate, Route, Routes } from 'react-router-dom';
import { Heart, Package, User as UserIcon } from 'lucide-react';
import { useApp } from '@/store/AppContext';
import { apiGet, apiPost } from '@/lib/api';
import type { Order, Product } from '@/lib/types';
import { formatDate, formatINR, orderStatusLabel } from '@/lib/format';
import { Button, EmptyState, Spinner } from '@/components/ui';
import ProductCard from '@/components/ProductCard';

function AccountHome() {
  const { user, logout } = useApp();
  if (!user) return null;
  return (
    <div>
      <h1 className="font-sora text-2xl font-semibold">My account</h1>
      <p className="mt-2 text-[13.5px] text-muted">Signed in as {user.email}</p>
      <div className="mt-6 grid gap-4 sm:grid-cols-3">
        <Link to="/account/orders" className="rounded-2xl border border-line bg-white p-5 hover:shadow-soft">
          <Package className="h-5 w-5 text-accent" />
          <p className="mt-3 font-outfit font-medium">Orders</p>
          <p className="mt-1 text-[12px] text-muted">Track and view your orders</p>
        </Link>
        <Link to="/account/wishlist" className="rounded-2xl border border-line bg-white p-5 hover:shadow-soft">
          <Heart className="h-5 w-5 text-coral" />
          <p className="mt-3 font-outfit font-medium">Wishlist</p>
          <p className="mt-1 text-[12px] text-muted">Pairs you saved for later</p>
        </Link>
        <div className="rounded-2xl border border-line bg-white p-5">
          <UserIcon className="h-5 w-5 text-muted" />
          <p className="mt-3 font-outfit font-medium">{user.name}</p>
          <p className="mt-1 text-[12px] text-muted">{user.phone || 'No phone added'}</p>
          <button onClick={logout} className="mt-3 text-[12.5px] text-coral hover:underline">Sign out</button>
          {user.role === 'ADMIN' && <Link to="/admin" className="mt-2 block text-[12.5px] text-accent hover:underline">Open admin dashboard</Link>}
        </div>
      </div>
    </div>
  );
}

function Orders() {
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  useEffect(() => {
    apiGet<{ orders: Order[] }>('/orders').then((d) => setOrders(d.orders)).catch(() => {}).finally(() => setLoading(false));
  }, []);
  if (loading) return <div className="flex items-center gap-2 text-muted"><Spinner className="h-4 w-4" /> Loading orders...</div>;
  if (!orders.length) return <EmptyState icon={<Package className="h-5 w-5" />} title="No orders yet" message="Your placed orders will appear here." action={<Button to="/men">Start shopping</Button>} />;
  return (
    <div>
      <h1 className="font-sora text-2xl font-semibold">My orders</h1>
      <div className="mt-6 space-y-4">
        {orders.map((o) => (
          <div key={o.id} className="rounded-2xl border border-line bg-white p-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="font-outfit font-medium">{o.orderNumber}</p>
                <p className="text-[12px] text-muted">{formatDate(o.createdAt)} · {o.items.length} item(s)</p>
              </div>
              <div className="text-right">
                <p className="font-outfit font-semibold">{formatINR(o.total)}</p>
                <p className="text-[11px] uppercase tracking-[0.12em] text-muted">{orderStatusLabel[o.status] || o.status}</p>
              </div>
            </div>
            <div className="mt-4 space-y-2">
              {o.items.map((it) => (
                <div key={it.id} className="flex items-center gap-3 text-[13px]">
                  <div className="h-12 w-12 overflow-hidden rounded-lg bg-bg-alt">{it.image && <img src={it.image} alt={it.name} className="h-full w-full object-cover" />}</div>
                  <div className="min-w-0 flex-1"><p className="truncate">{it.name}</p><p className="text-[11px] text-muted">Size {it.size} · Qty {it.quantity}</p></div>
                  <span>{formatINR(it.price * it.quantity)}</span>
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

function Wishlist() {
  const { wishlistIds } = useApp();
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  useEffect(() => {
    if (!wishlistIds.length) { setProducts([]); setLoading(false); return; }
    apiGet<{ items: Product[] }>('/products', { ids: wishlistIds.join(','), perPage: 48 })
      .then((d) => setProducts(d.items))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [wishlistIds.join(',')]);
  if (loading) return <div className="flex items-center gap-2 text-muted"><Spinner className="h-4 w-4" /> Loading wishlist...</div>;
  if (!products.length) return <EmptyState icon={<Heart className="h-5 w-5" />} title="Your wishlist is empty" message="Save pairs you like and they will show up here." action={<Button to="/men">Browse footwear</Button>} />;
  return (
    <div>
      <h1 className="font-sora text-2xl font-semibold">Wishlist</h1>
      <div className="mt-6 grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
        {products.map((p, i) => <ProductCard key={p.id} product={p} index={i} />)}
      </div>
    </div>
  );
}

export default function Account() {
  const { user, authLoading } = useApp();
  if (authLoading) return <div className="container-x flex items-center gap-2 py-16 text-muted"><Spinner className="h-4 w-4" /> Loading...</div>;
  if (!user) return <Navigate to="/login?next=/account" replace />;
  return (
    <div className="container-x py-10">
      <div className="mb-6 flex gap-3 border-b border-line pb-4 text-[13px]">
        <Link to="/account" className="text-muted hover:text-ink">Overview</Link>
        <Link to="/account/orders" className="text-muted hover:text-ink">Orders</Link>
        <Link to="/account/wishlist" className="text-muted hover:text-ink">Wishlist</Link>
      </div>
      <Routes>
        <Route index element={<AccountHome />} />
        <Route path="orders" element={<Orders />} />
        <Route path="wishlist" element={<Wishlist />} />
      </Routes>
    </div>
  );
}

