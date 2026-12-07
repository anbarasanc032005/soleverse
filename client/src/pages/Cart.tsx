import { Link } from 'react-router-dom';
import { ArrowRight, ShoppingBag, Trash2 } from 'lucide-react';
import { useApp } from '@/store/AppContext';
import { formatINR } from '@/lib/format';
import { Button, EmptyState, QuantityStepper } from '@/components/ui';

export default function CartPage() {
  const { cart, updateQuantity, removeItem } = useApp();

  if (cart.items.length === 0) {
    return (
      <div className="container-x py-16">
        <EmptyState
          icon={<ShoppingBag className="h-5 w-5" />}
          title="Your bag is empty"
          message="Add a pair you love and come back here to checkout."
          action={<Button to="/men">Start shopping</Button>}
        />
      </div>
    );
  }

  return (
    <div className="container-x py-10">
      <h1 className="font-sora text-2xl font-semibold">Your bag</h1>
      <p className="mt-1 text-[13px] text-muted">{cart.items.reduce((s, i) => s + i.quantity, 0)} items</p>
      <div className="mt-8 grid gap-8 lg:grid-cols-[1fr_360px]">
        <div className="space-y-3">
          {cart.items.map((item) => (
            <div key={item.id} className="flex gap-4 rounded-2xl border border-line bg-white p-4">
              <Link to={item.slug ? `/product/${item.slug}` : '#'} className="h-28 w-28 shrink-0 overflow-hidden rounded-xl bg-bg-alt">
                {item.image && <img src={item.image} alt={item.name} className="h-full w-full object-cover" />}
              </Link>
              <div className="min-w-0 flex-1">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="font-outfit text-[15px] font-medium">{item.name}</p>
                    <p className="mt-0.5 font-grotesk text-[10px] uppercase tracking-[0.14em] text-muted">
                      {item.brand} · {item.size}{item.color ? ` · ${item.color}` : ''}
                    </p>
                    {item.isCustom && <p className="mt-1 text-[11px] text-accent">Custom studio pair</p>}
                  </div>
                  <button onClick={() => removeItem(item.id)} className="rounded-full p-2 text-muted hover:bg-peach hover:text-coral" aria-label="Remove">
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
                <div className="mt-4 flex items-center justify-between">
                  <QuantityStepper value={item.quantity} onChange={(q) => updateQuantity(item.id, q)} max={Math.max(1, Math.min(10, item.stock || 10))} />
                  <div className="text-right">
                    <p className="font-outfit text-[15px] font-semibold">{formatINR(item.price * item.quantity)}</p>
                    {item.mrp > item.price && <p className="text-[11px] text-muted line-through">{formatINR(item.mrp * item.quantity)}</p>}
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>

        <div className="h-fit rounded-3xl border border-line bg-white p-5">
          <h2 className="font-sora text-base font-semibold">Order summary</h2>
          <div className="mt-4 space-y-2 text-[13.5px]">
            <div className="flex justify-between text-muted"><span>Subtotal</span><span className="text-ink">{formatINR(cart.subtotal)}</span></div>
            {cart.discount > 0 && <div className="flex justify-between text-[#2f6b56]"><span>Discount</span><span>-{formatINR(cart.discount)}</span></div>}
            <div className="flex justify-between text-muted"><span>Delivery</span><span className={cart.shippingFee === 0 ? 'text-[#2f6b56]' : 'text-ink'}>{cart.shippingFee === 0 ? 'Free' : formatINR(cart.shippingFee)}</span></div>
            <div className="flex justify-between border-t border-line pt-3 font-medium"><span>Total</span><span className="font-sora text-lg">{formatINR(cart.total)}</span></div>
            <p className="text-right font-grotesk text-[9.5px] uppercase tracking-[0.12em] text-muted">incl. GST {formatINR(cart.tax)}</p>
          </div>
          <Link to="/checkout" className="btn-primary mt-5 w-full py-3">Checkout <ArrowRight className="h-3.5 w-3.5" /></Link>
          <Link to="/men" className="btn-ghost mt-2 w-full py-2.5 text-[12.5px]">Continue shopping</Link>
        </div>
      </div>
    </div>
  );
}
