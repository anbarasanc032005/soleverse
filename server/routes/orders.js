import { Router } from 'express';
import crypto from 'node:crypto';
import { z } from 'zod';
import { prisma } from '../lib/prisma.js';
import { ah, badRequest, notFoundErr, parse } from '../lib/http.js';
import { optionalAuth, requireAuth } from '../lib/auth.js';
import {
  INDIAN_STATES,
  computeTotals,
  generateOrderNumber,
  isValidPhone,
  normalisePhone,
  validateCouponFor,
} from '../lib/pricing.js';
import { serializeOrder } from '../lib/serialize.js';

const router = Router();

const PAYMENT_METHODS = ['COD', 'UPI', 'CARD', 'NETBANKING', 'WALLET'];

const addressSchema = z.object({
  fullName: z.string().min(2, 'Enter the recipient name').max(80),
  email: z.string().email('Enter a valid email address'),
  phone: z.string().refine(isValidPhone, 'Enter a valid 10-digit Indian mobile number'),
  line1: z.string().min(4, 'Enter the building and street').max(160),
  line2: z.string().max(160).optional().nullable(),
  city: z.string().min(2, 'Enter the city').max(60),
  state: z.string().refine((s) => INDIAN_STATES.includes(s), 'Select a valid Indian state'),
  pincode: z.string().regex(/^[1-9][0-9]{5}$/, 'Enter a valid 6-digit PIN code'),
});

const orderSchema = z.object({
  items: z
    .array(
      z.object({
        productId: z.string().min(1),
        size: z.string().min(1),
        color: z.string().optional().nullable(),
        quantity: z.coerce.number().int().min(1).max(10),
        designId: z.string().optional().nullable(),
      }),
    )
    .min(1, 'Your cart is empty')
    .max(20),
  address: addressSchema,
  couponCode: z.string().optional().nullable(),
  paymentMethod: z.enum(PAYMENT_METHODS).default('COD'),
  notes: z.string().max(400).optional().nullable(),
});

const razorpayConfigured = () =>
  Boolean(process.env.RAZORPAY_KEY_ID && process.env.RAZORPAY_KEY_SECRET);

router.get('/payment-config', (req, res) => {
  res.json({
    razorpay: razorpayConfigured(),
    keyId: razorpayConfigured() ? process.env.RAZORPAY_KEY_ID : null,
    methods: PAYMENT_METHODS,
  });
});

async function createRazorpayOrder(order, totalInRupees) {
  const auth = Buffer.from(
    `${process.env.RAZORPAY_KEY_ID}:${process.env.RAZORPAY_KEY_SECRET}`,
  ).toString('base64');
  const response = await fetch('https://api.razorpay.com/v1/orders', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Basic ${auth}` },
    body: JSON.stringify({
      amount: totalInRupees * 100, // Razorpay expects paise
      currency: 'INR',
      receipt: order.orderNumber,
      notes: { orderNumber: order.orderNumber },
    }),
  });
  if (!response.ok) {
    const text = await response.text();
    throw new Error(`Razorpay order creation failed: ${response.status} ${text}`);
  }
  return response.json();
}

router.post(
  '/',
  optionalAuth,
  ah(async (req, res) => {
    const data = parse(orderSchema, req.body);

    // 1. Resolve pricing from the database — never trust prices from the client.
    const resolved = [];
    for (const item of data.items) {
      const product = await prisma.product.findFirst({
        where: { id: item.productId, isActive: true },
        include: { images: { orderBy: { sortOrder: 'asc' } }, sizes: true },
      });
      if (!product) throw badRequest('One of the items in your cart is no longer available.');

      let price = product.price;
      let customDesign = null;
      if (item.designId) {
        const design = await prisma.sneakerDesign.findFirst({
          where: { id: item.designId, OR: [{ userId: req.user?.id || '__none' }, { userId: null }] },
        });
        if (!design) throw badRequest('A custom design in your cart could not be found.');
        price = design.price;
        customDesign = design.config;
      } else {
        const sizeRow = product.sizes.find((s) => s.size === item.size);
        if (!sizeRow) throw badRequest(`Size ${item.size} is not available for ${product.name}.`);
        if (sizeRow.stock < item.quantity)
          throw badRequest(`Only ${sizeRow.stock} left of ${product.name} in ${item.size}.`);
      }

      resolved.push({
        product,
        size: item.size,
        color: item.color || null,
        quantity: item.quantity,
        price,
        customDesign,
        designId: item.designId || null,
      });
    }

    // 2. Coupon + totals.
    let coupon = null;
    if (data.couponCode) {
      coupon = await prisma.coupon.findUnique({ where: { code: data.couponCode.toUpperCase().trim() } });
      const subtotal = resolved.reduce((s, r) => s + r.price * r.quantity, 0);
      const check = validateCouponFor(coupon, subtotal);
      if (!check.ok) throw badRequest(check.message);
    }

    const totals = computeTotals({ items: resolved, coupon });

    // 3. Persist the order atomically.
    const orderNumber = generateOrderNumber();
    const order = await prisma.$transaction(async (tx) => {
      const created = await tx.order.create({
        data: {
          orderNumber,
          userId: req.user?.id || null,
          email: data.address.email.toLowerCase().trim(),
          ...data.address,
          phone: normalisePhone(data.address.phone),
          line2: data.address.line2 || null,
          subtotal: totals.subtotal,
          discount: totals.discount,
          shippingFee: totals.shippingFee,
          tax: totals.tax,
          total: totals.total,
          couponCode: coupon ? coupon.code : null,
          paymentMethod: data.paymentMethod,
          paymentStatus: 'PENDING',
          status: 'CONFIRMED',
          notes: data.notes || null,
          items: {
            create: resolved.map((r) => ({
              productId: r.product.id,
              name: r.product.name,
              brand: r.product.brand,
              image: r.product.images[0]?.url || null,
              size: r.size,
              color: r.color,
              price: r.price,
              quantity: r.quantity,
              customDesign: r.customDesign,
            })),
          },
          payment: {
            create: {
              provider: 'RAZORPAY',
              amount: totals.total,
              status: data.paymentMethod === 'COD' ? 'COD' : 'PENDING',
            },
          },
        },
        include: { items: true, payment: true },
      });

      // Stock + sales counters.
      for (const r of resolved) {
        if (!r.designId) {
          await tx.productSize.updateMany({
            where: { productId: r.product.id, size: r.size },
            data: { stock: { decrement: r.quantity } },
          });
        }
        await tx.product.update({
          where: { id: r.product.id },
          data: { soldCount: { increment: r.quantity } },
        });
      }

      if (coupon) {
        await tx.coupon.update({ where: { id: coupon.id }, data: { usedCount: { increment: 1 } } });
      }

      return created;
    });

    // 4. Online payment hand-off.
    let payment = null;
    if (data.paymentMethod !== 'COD') {
      if (razorpayConfigured()) {
        try {
          const rzp = await createRazorpayOrder(order, totals.total);
          await prisma.payment.update({
            where: { orderId: order.id },
            data: { providerOrderId: rzp.id },
          });
          payment = {
            provider: 'razorpay',
            configured: true,
            keyId: process.env.RAZORPAY_KEY_ID,
            razorpayOrderId: rzp.id,
            amount: totals.total * 100,
            currency: 'INR',
          };
        } catch (err) {
          console.error('[razorpay]', err.message);
          payment = {
            provider: 'razorpay',
            configured: false,
            error: 'Could not reach the payment gateway. Your order is saved as payment pending.',
          };
        }
      } else {
        payment = {
          provider: 'razorpay',
          configured: false,
          error:
            'Online payments are not configured on this deployment. Your order is saved with payment pending — pay on delivery or contact support.',
        };
      }
    }

    res.status(201).json({ order: serializeOrder(order), payment });
  }),
);

router.post(
  '/verify-payment',
  optionalAuth,
  ah(async (req, res) => {
    const data = parse(
      z.object({
        orderId: z.string().min(1),
        razorpay_order_id: z.string().min(1),
        razorpay_payment_id: z.string().min(1),
        razorpay_signature: z.string().min(1),
      }),
      req.body,
    );

    if (!razorpayConfigured()) throw badRequest('Payment gateway is not configured.');

    const expected = crypto
      .createHmac('sha256', process.env.RAZORPAY_KEY_SECRET)
      .update(`${data.razorpay_order_id}|${data.razorpay_payment_id}`)
      .digest('hex');

    const a = Buffer.from(expected);
    const b = Buffer.from(data.razorpay_signature);
    const valid = a.length === b.length && crypto.timingSafeEqual(a, b);

    if (!valid) {
      await prisma.payment.updateMany({
        where: { orderId: data.orderId },
        data: { status: 'FAILED', providerPaymentId: data.razorpay_payment_id },
      });
      throw badRequest('Payment signature verification failed. You have not been charged.');
    }

    await prisma.$transaction([
      prisma.order.update({
        where: { id: data.orderId },
        data: { paymentStatus: 'PAID' },
      }),
      prisma.payment.update({
        where: { orderId: data.orderId },
        data: {
          status: 'PAID',
          providerPaymentId: data.razorpay_payment_id,
          signature: data.razorpay_signature,
        },
      }),
    ]);

    res.json({ ok: true, message: 'Payment verified successfully.' });
  }),
);

router.get(
  '/',
  requireAuth,
  ah(async (req, res) => {
    const orders = await prisma.order.findMany({
      where: { userId: req.user.id },
      orderBy: { createdAt: 'desc' },
      include: { items: true },
    });
    res.json({ orders: orders.map(serializeOrder) });
  }),
);

router.post(
  '/track',
  ah(async (req, res) => {
    const { orderNumber, email } = parse(
      z.object({ orderNumber: z.string().min(4), email: z.string().email() }),
      req.body,
    );
    const order = await prisma.order.findFirst({
      where: {
        orderNumber: orderNumber.trim().toUpperCase(),
        email: email.toLowerCase().trim(),
      },
      include: { items: true, payment: true },
    });
    if (!order) throw notFoundErr('No order found for that order ID and email.');
    res.json({ order: serializeOrder(order) });
  }),
);

router.get(
  '/:orderNumber',
  requireAuth,
  ah(async (req, res) => {
    const order = await prisma.order.findFirst({
      where: { orderNumber: req.params.orderNumber, userId: req.user.id },
      include: { items: true, payment: true },
    });
    if (!order) throw notFoundErr('Order not found.');
    res.json({ order: serializeOrder(order) });
  }),
);

router.post(
  '/:orderNumber/cancel',
  requireAuth,
  ah(async (req, res) => {
    const order = await prisma.order.findFirst({
      where: { orderNumber: req.params.orderNumber, userId: req.user.id },
      include: { items: true },
    });
    if (!order) throw notFoundErr('Order not found.');
    if (!['CONFIRMED', 'PACKED'].includes(order.status))
      throw badRequest('This order can no longer be cancelled. Please contact support.');

    await prisma.$transaction(async (tx) => {
      await tx.order.update({
        where: { id: order.id },
        data: {
          status: 'CANCELLED',
          paymentStatus: order.paymentStatus === 'PAID' ? 'REFUNDED' : 'CANCELLED',
        },
      });
      for (const item of order.items) {
        if (!item.productId || item.customDesign) continue;
        await tx.productSize.updateMany({
          where: { productId: item.productId, size: item.size },
          data: { stock: { increment: item.quantity } },
        });
        await tx.product.update({
          where: { id: item.productId },
          data: { soldCount: { decrement: item.quantity } },
        });
      }
    });

    res.json({ ok: true, message: 'Order cancelled. Any payment will be refunded in 5-7 working days.' });
  }),
);

export default router;
