import { useState } from 'react';
import { apiPost } from '@/lib/api';
import { formatDate, formatINR, orderStatusLabel } from '@/lib/format';
import type { Order } from '@/lib/types';
import { Button, Field, Input } from '@/components/ui';

export default function TrackOrder() {
  const [orderNumber, setOrderNumber] = useState('');
  const [email, setEmail] = useState('');
  const [order, setOrder] = useState<Order | null>(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setOrder(null);
    setLoading(true);
    try {
      const data = await apiPost<{ order: Order }>('/orders/track', { orderNumber, email });
      setOrder(data.order);
    } catch (err: any) {
      setError(err?.message || 'Could not find that order.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="container-x py-12">
      <div className="mx-auto max-w-2xl">
        <p className="label mb-2">Order tracking</p>
        <h1 className="font-sora text-2xl font-semibold">Track your order</h1>
        <p className="mt-2 text-[13.5px] text-muted">Enter your order number and the email used at checkout.</p>
        <form onSubmit={submit} className="mt-6 grid gap-4 rounded-3xl border border-line bg-white p-6 sm:grid-cols-2">
          <Field label="Order number" required><Input value={orderNumber} onChange={(e) => setOrderNumber(e.target.value)} placeholder="SV2026..." required /></Field>
          <Field label="Email" required><Input type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@example.com" required /></Field>
          {error && <p className="sm:col-span-2 text-[12.5px] text-coral">{error}</p>}
          <div className="sm:col-span-2"><Button type="submit" loading={loading} className="py-3">Track order</Button></div>
        </form>

        {order && (
          <div className="mt-6 rounded-3xl border border-line bg-white p-6">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <p className="font-sora text-lg font-semibold">{order.orderNumber}</p>
                <p className="text-[12.5px] text-muted">Placed on {formatDate(order.createdAt)}</p>
              </div>
              <div className="text-right">
                <p className="font-outfit font-semibold">{formatINR(order.total)}</p>
                <p className="text-[11px] uppercase tracking-[0.14em] text-muted">{orderStatusLabel[order.status] || order.status}</p>
              </div>
            </div>
            <div className="mt-4 border-t border-line pt-4">
              <p className="label mb-2">Delivery to</p>
              <p className="text-[13px] text-muted">{order.address.fullName}, {order.address.line1}{order.address.line2 ? `, ${order.address.line2}` : ''}, {order.address.city}, {order.address.state} - {order.address.pincode}</p>
            </div>
            <div className="mt-4 space-y-2 border-t border-line pt-4">
              {order.items.map((it) => (
                <div key={it.id} className="flex items-center justify-between gap-3 text-[13px]">
                  <span className="text-muted">{it.name} · {it.size} × {it.quantity}</span>
                  <span>{formatINR(it.price * it.quantity)}</span>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
