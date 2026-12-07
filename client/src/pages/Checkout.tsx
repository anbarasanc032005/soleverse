import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useApp } from '@/store/AppContext';
import { apiPost } from '@/lib/api';
import { formatINR } from '@/lib/format';
import { Button, Field, Input, Select } from '@/components/ui';

const STATES = ['Andhra Pradesh','Arunachal Pradesh','Assam','Bihar','Chandigarh','Chhattisgarh','Delhi','Goa','Gujarat','Haryana','Himachal Pradesh','Jammu & Kashmir','Jharkhand','Karnataka','Kerala','Ladakh','Madhya Pradesh','Maharashtra','Manipur','Meghalaya','Mizoram','Nagaland','Odisha','Puducherry','Punjab','Rajasthan','Sikkim','Tamil Nadu','Telangana','Tripura','Uttar Pradesh','Uttarakhand','West Bengal'];

export default function Checkout() {
  const { cart, user, clearCart, toast, coupon, applyCoupon, removeCoupon } = useApp();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [couponCode, setCouponCode] = useState(coupon?.code || '');
  const [form, setForm] = useState({
    fullName: user?.name || '', email: user?.email || '', phone: user?.phone || '',
    line1: '', line2: '', city: '', state: 'Maharashtra', pincode: '',
    paymentMethod: 'COD', notes: '',
  });
  const set = (k: string, v: string) => setForm((f) => ({ ...f, [k]: v }));

  if (cart.items.length === 0) {
    return (
      <div className="container-x py-16 text-center">
        <h1 className="font-sora text-2xl font-semibold">Your bag is empty</h1>
        <p className="mt-2 text-muted">Add items before checking out.</p>
        <Link to="/men" className="btn-primary mt-5 inline-flex">Shop now</Link>
      </div>
    );
  }

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      const data = await apiPost<any>('/orders', {
        items: cart.items.map((i) => ({
          productId: i.productId, size: i.size, color: i.color || null, quantity: i.quantity, designId: i.design?.id || null,
        })),
        address: {
          fullName: form.fullName, email: form.email, phone: form.phone,
          line1: form.line1, line2: form.line2 || null, city: form.city, state: form.state, pincode: form.pincode,
        },
        couponCode: coupon?.code || null,
        paymentMethod: form.paymentMethod,
        notes: form.notes || null,
      });
      await clearCart();
      toast(`Order ${data.order.orderNumber} placed successfully`);
      navigate(`/order-success/${data.order.orderNumber}`);
    } catch (err: any) {
      toast(err?.message || 'Could not place the order.', 'error');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="container-x py-10">
      <h1 className="font-sora text-2xl font-semibold">Checkout</h1>
      <div className="mt-8 grid gap-8 lg:grid-cols-[1fr_380px]">
        <form id="checkout-form" onSubmit={submit} className="space-y-6">
          <div className="rounded-3xl border border-line bg-white p-6">
            <h2 className="font-sora text-base font-semibold">Delivery details</h2>
            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              <Field label="Full name" required><Input value={form.fullName} onChange={(e) => set('fullName', e.target.value)} required /></Field>
              <Field label="Email" required><Input type="email" value={form.email} onChange={(e) => set('email', e.target.value)} required /></Field>
              <Field label="Phone" required><Input value={form.phone} onChange={(e) => set('phone', e.target.value)} required placeholder="10-digit mobile" /></Field>
              <Field label="PIN code" required><Input value={form.pincode} onChange={(e) => set('pincode', e.target.value.replace(/\D/g, '').slice(0, 6))} required inputMode="numeric" /></Field>
              <Field label="Address line 1" required className="sm:col-span-2"><Input value={form.line1} onChange={(e) => set('line1', e.target.value)} required placeholder="Building, street" /></Field>
              <Field label="Address line 2" className="sm:col-span-2"><Input value={form.line2} onChange={(e) => set('line2', e.target.value)} placeholder="Area, landmark (optional)" /></Field>
              <Field label="City" required><Input value={form.city} onChange={(e) => set('city', e.target.value)} required /></Field>
              <Field label="State" required>
                <Select value={form.state} onChange={(e) => set('state', e.target.value)}>
                  {STATES.map((s) => <option key={s} value={s}>{s}</option>)}
                </Select>
              </Field>
            </div>
          </div>

          <div className="rounded-3xl border border-line bg-white p-6">
            <h2 className="font-sora text-base font-semibold">Payment</h2>
            <div className="mt-4 grid gap-2 sm:grid-cols-2">
              {[
                ['COD', 'Cash on Delivery'],
                ['UPI', 'UPI (demo)'],
                ['CARD', 'Card (demo)'],
                ['NETBANKING', 'Net Banking (demo)'],
              ].map(([value, label]) => (
                <label key={value} className={`flex cursor-pointer items-center gap-2 rounded-xl border px-4 py-3 text-[13px] ${form.paymentMethod === value ? 'border-ink bg-bg-alt' : 'border-line'}`}>
                  <input type="radio" name="payment" value={value} checked={form.paymentMethod === value} onChange={(e) => set('paymentMethod', e.target.value)} className="accent-[#6C63FF]" />
                  {label}
                </label>
              ))}
            </div>
            <p className="mt-3 text-[11.5px] text-muted">Online payment modes are in demo mode unless Razorpay keys are configured.</p>
          </div>
        </form>

        <div className="h-fit rounded-3xl border border-line bg-white p-5">
          <h2 className="font-sora text-base font-semibold">Order summary</h2>
          <div className="mt-4 space-y-3">
            {cart.items.map((item) => (
              <div key={item.id} className="flex justify-between gap-3 text-[12.5px]">
                <span className="text-muted">{item.name} · {item.size} × {item.quantity}</span>
                <span className="shrink-0">{formatINR(item.price * item.quantity)}</span>
              </div>
            ))}
          </div>
          <div className="mt-4 border-t border-line pt-4">
            <div className="flex gap-2">
              <Input value={couponCode} onChange={(e) => setCouponCode(e.target.value.toUpperCase())} placeholder="Coupon code" className="py-2.5 text-[12.5px]" />
              {coupon ? (
                <Button type="button" variant="ghost" className="py-2.5" onClick={removeCoupon}>Remove</Button>
              ) : (
                <Button type="button" variant="ghost" className="py-2.5" onClick={() => applyCoupon(couponCode)}>Apply</Button>
              )}
            </div>
            {coupon && <p className="mt-2 text-[11.5px] text-[#2f6b56]">Applied: {coupon.code}</p>}
          </div>
          <div className="mt-4 space-y-2 border-t border-line pt-4 text-[13.5px]">
            <div className="flex justify-between text-muted"><span>Subtotal</span><span className="text-ink">{formatINR(cart.subtotal)}</span></div>
            {cart.discount > 0 && <div className="flex justify-between text-[#2f6b56]"><span>Discount</span><span>-{formatINR(cart.discount)}</span></div>}
            <div className="flex justify-between text-muted"><span>Delivery</span><span className={cart.shippingFee === 0 ? 'text-[#2f6b56]' : 'text-ink'}>{cart.shippingFee === 0 ? 'Free' : formatINR(cart.shippingFee)}</span></div>
            <div className="flex justify-between border-t border-line pt-3 font-medium"><span>Total</span><span className="font-sora text-lg">{formatINR(cart.total)}</span></div>
          </div>
          <Button form="checkout-form" type="submit" loading={loading} full className="mt-5 py-3">Place order</Button>
        </div>
      </div>
    </div>
  );
}
