import { Link, useParams } from 'react-router-dom';
import { CheckCircle2, Package } from 'lucide-react';
import { Button } from '@/components/ui';

export default function OrderSuccess() {
  const { orderNumber } = useParams();
  return (
    <div className="container-x py-16">
      <div className="mx-auto max-w-lg rounded-3xl border border-line bg-white p-8 text-center shadow-soft">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-mint/30 text-[#2f6b56]">
          <CheckCircle2 className="h-7 w-7" />
        </div>
        <h1 className="mt-5 font-sora text-2xl font-semibold">Order confirmed</h1>
        <p className="mt-2 text-[13.5px] text-muted">Thanks for shopping with SOLEVERSE. Your order is being prepared.</p>
        {orderNumber && (
          <div className="mt-5 rounded-2xl bg-bg px-4 py-3">
            <p className="font-grotesk text-[10px] uppercase tracking-[0.16em] text-muted">Order number</p>
            <p className="mt-1 font-sora text-lg font-semibold">{orderNumber}</p>
          </div>
        )}
        <div className="mt-6 flex flex-col gap-2">
          <Button to={`/account/orders`} className="py-3"><Package className="h-4 w-4" /> View my orders</Button>
          <Link to="/" className="btn-ghost py-3">Continue shopping</Link>
        </div>
      </div>
    </div>
  );
}
