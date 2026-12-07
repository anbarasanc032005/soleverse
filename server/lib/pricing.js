/**
 * Money, shipping, tax, coupon and Indian PIN code helpers.
 * All monetary values are integers in INR (₹), never floats.
 */

export const GST_RATE = 18;
export const FREE_SHIPPING_ABOVE = 1499;
export const FLAT_SHIPPING_FEE = 99;
export const COD_FEE = 0;
export const MAX_CART_QTY = 10;

export function shippingFeeFor(subtotal) {
  if (subtotal <= 0) return 0;
  return subtotal >= FREE_SHIPPING_ABOVE ? 0 : FLAT_SHIPPING_FEE;
}

/** GST is included in displayed prices; report the component. */
export function gstComponent(total) {
  return Math.round((total * GST_RATE) / (100 + GST_RATE));
}

export function computeTotals({ items, coupon }) {
  const subtotal = items.reduce((sum, item) => sum + item.price * item.quantity, 0);
  const discount = coupon ? couponDiscount(coupon, subtotal) : 0;
  const afterDiscount = Math.max(0, subtotal - discount);
  const shippingFee = shippingFeeFor(afterDiscount);
  const total = afterDiscount + shippingFee;
  return {
    subtotal,
    discount,
    shippingFee,
    tax: gstComponent(total),
    total,
  };
}

export function couponDiscount(coupon, subtotal) {
  if (!coupon || !coupon.isActive) return 0;
  const now = new Date();
  if (coupon.startsAt && now < new Date(coupon.startsAt)) return 0;
  if (coupon.endsAt && now > new Date(coupon.endsAt)) return 0;
  if (coupon.usageLimit != null && coupon.usedCount >= coupon.usageLimit) return 0;
  if (subtotal < coupon.minOrder) return 0;

  let discount =
    coupon.type === 'PERCENT'
      ? Math.round((subtotal * coupon.value) / 100)
      : coupon.value;

  if (coupon.maxDiscount) discount = Math.min(discount, coupon.maxDiscount);
  return Math.min(discount, subtotal);
}

/** Returns { ok, message } explaining why a coupon is or is not applicable. */
export function validateCouponFor(coupon, subtotal) {
  if (!coupon || !coupon.isActive) return { ok: false, message: 'This coupon is not valid.' };
  const now = new Date();
  if (coupon.startsAt && now < new Date(coupon.startsAt))
    return { ok: false, message: 'This coupon is not active yet.' };
  if (coupon.endsAt && now > new Date(coupon.endsAt))
    return { ok: false, message: 'This coupon has expired.' };
  if (coupon.usageLimit != null && coupon.usedCount >= coupon.usageLimit)
    return { ok: false, message: 'This coupon has reached its usage limit.' };
  if (subtotal < coupon.minOrder)
    return { ok: false, message: `Add ₹${(coupon.minOrder - subtotal).toLocaleString('en-IN')} more to use this coupon.` };
  return { ok: true, message: 'Coupon applied.', discount: couponDiscount(coupon, subtotal) };
}

/* ------------------------------------------------------------- PIN codes */
// First digit of an Indian PIN code maps to a postal region.
const PIN_REGIONS = {
  1: { region: 'Delhi, Haryana, Punjab, Himachal Pradesh, Jammu & Kashmir', metro: ['110'] },
  2: { region: 'Uttar Pradesh, Uttarakhand', metro: ['208', '226', '201'] },
  3: { region: 'Rajasthan, Gujarat', metro: ['380', '302', '360'] },
  4: { region: 'Maharashtra, Madhya Pradesh, Chhattisgarh', metro: ['400', '411', '440', '452'] },
  5: { region: 'Telangana, Andhra Pradesh, Karnataka', metro: ['560', '500', '520'] },
  6: { region: 'Tamil Nadu, Kerala', metro: ['600', '682', '641'] },
  7: { region: 'West Bengal, Odisha, Assam, North East', metro: ['700', '751', '781'] },
  8: { region: 'Bihar, Jharkhand', metro: ['800', '834'] },
  9: { region: 'Army Postal Service', metro: [] },
};

export const INDIAN_STATES = [
  'Andhra Pradesh', 'Arunachal Pradesh', 'Assam', 'Bihar', 'Chandigarh', 'Chhattisgarh',
  'Dadra & Nagar Haveli and Daman & Diu', 'Delhi', 'Goa', 'Gujarat', 'Haryana',
  'Himachal Pradesh', 'Jammu & Kashmir', 'Jharkhand', 'Karnataka', 'Kerala', 'Ladakh',
  'Lakshadweep', 'Madhya Pradesh', 'Maharashtra', 'Manipur', 'Meghalaya', 'Mizoram',
  'Nagaland', 'Odisha', 'Puducherry', 'Punjab', 'Rajasthan', 'Sikkim', 'Tamil Nadu',
  'Telangana', 'Tripura', 'Uttar Pradesh', 'Uttarakhand', 'West Bengal',
];

export function isValidPincode(pin) {
  return typeof pin === 'string' && /^[1-9][0-9]{5}$/.test(pin.trim());
}

export function isValidPhone(phone) {
  const digits = String(phone || '').replace(/[^0-9]/g, '').replace(/^91(?=\d{10}$)/, '');
  return /^[6-9]\d{9}$/.test(digits);
}

export function normalisePhone(phone) {
  return String(phone || '')
    .replace(/[^0-9]/g, '')
    .replace(/^91(?=\d{10}$)/, '');
}

export function checkPincode(rawPin) {
  const pin = String(rawPin || '').trim();
  if (!isValidPincode(pin)) {
    return { serviceable: false, pincode: pin, message: 'Enter a valid 6-digit Indian PIN code.' };
  }
  const region = PIN_REGIONS[Number(pin[0])];
  if (!region) {
    return { serviceable: false, pincode: pin, message: 'We do not deliver to this PIN code yet.' };
  }
  const isMetro = region.metro.some((prefix) => pin.startsWith(prefix));
  const days = isMetro ? 2 : 4;
  return {
    serviceable: true,
    pincode: pin,
    region: region.region,
    city: null,
    estimatedDays: days,
    message: `Delivery available · arrives in ${days}-${days + 2} days`,
    codAvailable: true,
  };
}

/* --------------------------------------------------------------- orders */
export function generateOrderNumber() {
  const now = new Date();
  const y = now.getFullYear();
  const rand = Math.floor(100000 + Math.random() * 899999);
  return `SV${y}${rand}`;
}

export function formatINR(value) {
  return '₹' + Number(value || 0).toLocaleString('en-IN');
}
