import { AnimatePresence, motion } from 'framer-motion';
import { Link } from 'react-router-dom';
import { ArrowRight, ShieldCheck, ShoppingBag, Truck, X } from 'lucide-react';
import { useApp } from '@/store/AppContext';
import { formatINR } from '@/lib/format';
import { QuantityStepper } from './ui';

export default function CartDrawer() {
  const { cartOpen, setCartOpen, cart, updateQuantity, removeItem } = useApp();
  const count = cart.items.reduce((s, i) => s + i.quantity, 0);
  const remaining = 1499 - (cart.subtotal - cart.discount);

  return (
    <AnimatePresence>
      {cartOpen && (
        <div className="fixed inset-0 z-[80]">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setCartOpen(false)}
            className="absolute inset-0 bg-ink/40 backdrop-blur-sm"
          />
          <motion.aside
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ type: 'spring', damping: 32, stiffness: 300 }}
            className="absolute right-0 top-0 flex h-full w-full max-w-md flex-col bg-bg shadow-lift"
            aria-label="Shopping bag"
          >
            <div className="flex items-center justify-between border-b border-line px-5 py-4">
              <div>
                <h2 className="font-sora text-[17px] font-semibold">Your bag</h2>
                <p className="font-grotesk text-[10.5px] uppercase tracking-[0.16em] text-muted">
                  {count} {count === 1 ? 'pair' : 'pairs'}
                </p>
              </div>
              <button
                onClick={() => setCartOpen(false)}
                aria-label="Close bag"
                className="rounded-full p-2 text-muted transition-colors hover:bg-white hover:text-ink"
              >
                <X className="h-4.5 w-4.5" />
              </button>
            </div>

            {cart.items.length === 0 ? (
              <div className="flex flex-1 flex-col items-center justify-center px-8 text-center">
                <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-3xl bg-white text-muted">
                  <ShoppingBag className="h-6 w-6" />
                </div>
                <h3 className="font-sora text-base font-semibold">Your bag is empty</h3>
                <p className="mt-1.5 text-[13px] text-muted">
                  Add a pair you love and it will show up here.
                </p>
                <Link to="/men" onClick={() => setCartOpen(false)} className="btn-primary mt-6">
                  Start shopping
                </Link>
              </div>
            ) : (
              <>
                <div className="flex-1 space-y-3 overflow-y-auto px-5 py-4">
                  {cart.items.map((item) => (
                    <motion.div
                      layout
                      key={item.id}
                      className="flex gap-3 rounded-2xl border border-line bg-white p-3"
                    >
                      <Link
                        to={item.slug ? `/product/${item.slug}` : '/cart'}
                        onClick={() => setCartOpen(false)}
                        className="h-20 w-20 shrink-0 overflow-hidden rounded-xl bg-bg-alt"
                      >
                        {item.image && (
                          <img
                            src={item.image}
                            alt={item.name}
                            loading="lazy"
                            className="h-full w-full object-cover"
                          />
                        )}
                      </Link>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0">
                            <p className="truncate font-outfit text-[13px] font-medium">{item.name}</p>
                            <p className="mt-0.5 font-grotesk text-[10px] uppercase tracking-[0.12em] text-muted">
                              {item.brand} · {item.size}
                              {item.color ? ` · ${item.color}` : ''}
                            </p>
                            {item.isCustom && (
                              <p className="mt-1 text-[10.5px] font-medium text-accent">Custom studio pair</p>
                            )}
                          </div>
                          <button
                            onClick={() => removeItem(item.id)}
                            aria-label={`Remove ${item.name}`}
                            className="rounded-full p-1 text-muted hover:text-coral"
                          >
                            <X className="h-3.5 w-3.5" />
                          </button>
                        </div>
                        <div className="mt-2.5 flex items-center justify-between">
                          <QuantityStepper
                            size="sm"
                            value={item.quantity}
                            onChange={(q) => updateQuantity(item.id, q)}
                            max={Math.max(1, Math.min(10, item.stock || 10))}
                          />
                          <div className="text-right">
                            <p className="font-outfit text-[13px] font-semibold">
                              {formatINR(item.price * item.quantity)}
                            </p>
                            {item.mrp > item.price && (
                              <p className="font-grotesk text-[10px] text-muted line-through">
                                {formatINR(item.mrp * item.quantity)}
                              </p>
                            )}
                          </div>
                        </div>
                      </div>
                    </motion.div>
                  ))}

                  {remaining > 0 && (
                    <div className="rounded-2xl bg-mint/20 px-4 py-3 text-[11.5px] text-[#2f6b56]">
                      <Truck className="mr-1.5 inline h-3.5 w-3.5" />
                      Add <strong>{formatINR(remaining)}</strong> more for free delivery.
                    </div>
                  )}
                </div>

                <div className="border-t border-line bg-white px-5 py-4">
                  <div className="space-y-1.5 text-[13px]">
                    <div className="flex justify-between text-muted">
                      <span>Subtotal</span>
                      <span className="text-ink">{formatINR(cart.subtotal)}</span>
                    </div>
                    {cart.discount > 0 && (
                      <div className="flex justify-between text-[#2f6b56]">
                        <span>Coupon discount</span>
                        <span>-{formatINR(cart.discount)}</span>
                      </div>
                    )}
                    <div className="flex justify-between text-muted">
                      <span>Delivery</span>
                      <span className={cart.shippingFee === 0 ? 'text-[#2f6b56]' : 'text-ink'}>
                        {cart.shippingFee === 0 ? 'Free' : formatINR(cart.shippingFee)}
                      </span>
                    </div>
                    <div className="flex items-baseline justify-between border-t border-line pt-2.5">
                      <span className="font-outfit text-[13px] font-medium">Total</span>
                      <span className="font-sora text-lg font-semibold">{formatINR(cart.total)}</span>
                    </div>
                    <p className="text-right font-grotesk text-[9.5px] uppercase tracking-[0.12em] text-muted">
                      incl. GST {formatINR(cart.tax)}
                    </p>
                  </div>
                  <div className="mt-3 grid gap-2">
                    <Link
                      to="/checkout"
                      onClick={() => setCartOpen(false)}
                      className="btn-primary w-full py-3"
                    >
                      Checkout <ArrowRight className="h-3.5 w-3.5" />
                    </Link>
                    <Link
                      to="/cart"
                      onClick={() => setCartOpen(false)}
                      className="btn-ghost w-full py-2.5 text-[12.5px]"
                    >
                      View bag
                    </Link>
                  </div>
                  <p className="mt-3 flex items-center justify-center gap-1.5 font-grotesk text-[9.5px] uppercase tracking-[0.14em] text-muted">
                    <ShieldCheck className="h-3 w-3" /> Secure payments · 7-day returns
                  </p>
                </div>
              </>
            )}
          </motion.aside>
        </div>
      )}
    </AnimatePresence>
  );
}
