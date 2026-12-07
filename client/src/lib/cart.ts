import type { CartItem } from './types';

export const FREE_SHIPPING_ABOVE = 1499;
export const FLAT_SHIPPING_FEE = 99;
export const GST_RATE = 18;

/** Totals mirror the server calculation in server/lib/pricing.js. */
export function computeTotals(items: CartItem[], discount = 0) {
  const subtotal = items.reduce((sum, item) => sum + item.price * item.quantity, 0);
  const safeDiscount = Math.min(discount, subtotal);
  const afterDiscount = Math.max(0, subtotal - safeDiscount);
  const shippingFee = afterDiscount <= 0 || afterDiscount >= FREE_SHIPPING_ABOVE ? 0 : FLAT_SHIPPING_FEE;
  const total = afterDiscount + shippingFee;
  return {
    subtotal,
    discount: safeDiscount,
    shippingFee,
    tax: Math.round((total * GST_RATE) / (100 + GST_RATE)),
    total,
  };
}

export const emptyCart = () => ({
  items: [] as CartItem[],
  subtotal: 0,
  discount: 0,
  shippingFee: 0,
  tax: 0,
  total: 0,
});

export const lineKey = (productId: string, size: string, color?: string | null) =>
  `${productId}::${size}::${color || ''}`;
