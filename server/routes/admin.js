import { Router } from 'express';
import multer from 'multer';
import path from 'node:path';
import fs from 'node:fs';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { z } from 'zod';
import { prisma } from '../lib/prisma.js';
import { ah, badRequest, notFoundErr, parse } from '../lib/http.js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
import { requireAdmin, requireAuth } from '../lib/auth.js';
import { productInclude, serializeOrder, serializeProduct } from '../lib/serialize.js';

const router = Router();
router.use(requireAuth, requireAdmin);

const slugify = (s) =>
  String(s)
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '')
    .slice(0, 70);

async function uniqueSlug(model, base, ignoreId) {
  let slug = base || 'item';
  let n = 2;
  // Loop until an unused slug is found.
  // eslint-disable-next-line no-constant-condition
  while (true) {
    const existing = await prisma[model].findUnique({ where: { slug } });
    if (!existing || existing.id === ignoreId) return slug;
    slug = `${base}-${n}`;
    n += 1;
  }
}

/* ------------------------------------------------------------- dashboard */
router.get(
  '/stats',
  ah(async (req, res) => {
    const [orders, products, customers, reviews] = await Promise.all([
      prisma.order.findMany({ include: { items: true } }),
      prisma.product.findMany({ include: { sizes: true } }),
      prisma.user.count({ where: { role: 'CUSTOMER' } }),
      prisma.review.count(),
    ]);

    const paidOrDelivered = orders.filter((o) => o.paymentStatus === 'PAID' || o.status === 'DELIVERED');
    const revenue = paidOrDelivered.reduce((sum, o) => sum + o.total, 0);
    const pending = orders.filter((o) => ['CONFIRMED', 'PACKED'].includes(o.status)).length;
    const delivered = orders.filter((o) => o.status === 'DELIVERED').length;
    const lowStock = products.filter((p) => {
      const stock = p.sizes.reduce((s, x) => s + x.stock, 0);
      return stock > 0 && stock <= 10;
    }).length;
    const outOfStock = products.filter((p) => p.sizes.reduce((s, x) => s + x.stock, 0) === 0).length;

    const recentOrders = await prisma.order.findMany({
      orderBy: { createdAt: 'desc' },
      take: 6,
      include: { items: true, user: true },
    });

    res.json({
      stats: {
        revenue,
        totalOrders: orders.length,
        totalCustomers: customers,
        totalProducts: products.length,
        totalReviews: reviews,
        pendingOrders: pending,
        deliveredOrders: delivered,
        lowStockProducts: lowStock,
        outOfStockProducts: outOfStock,
        averageOrderValue: orders.length ? Math.round(revenue / Math.max(1, paidOrDelivered.length)) : 0,
      },
      recentOrders: recentOrders.map(serializeOrder),
    });
  }),
);

router.get(
  '/analytics',
  ah(async (req, res) => {
    const days = Math.min(365, Math.max(7, Number(req.query.days) || 30));
    const since = new Date(Date.now() - days * 864e5);
    const orders = await prisma.order.findMany({
      where: { createdAt: { gte: since } },
      include: { items: true },
    });

    const byDay = {};
    for (let i = days - 1; i >= 0; i -= 1) {
      const d = new Date(Date.now() - i * 864e5);
      byDay[d.toISOString().slice(0, 10)] = { date: d.toISOString().slice(0, 10), revenue: 0, orders: 0 };
    }
    for (const o of orders) {
      const key = o.createdAt.toISOString().slice(0, 10);
      if (byDay[key]) {
        byDay[key].revenue += o.total;
        byDay[key].orders += 1;
      }
    }

    const productSales = new Map();
    for (const o of orders) {
      for (const item of o.items) {
        const row = productSales.get(item.name) || { name: item.name, units: 0, revenue: 0 };
        row.units += item.quantity;
        row.revenue += item.price * item.quantity;
        productSales.set(item.name, row);
      }
    }
    const topProducts = [...productSales.values()].sort((a, b) => b.revenue - a.revenue).slice(0, 8);

    const statusCounts = {};
    for (const o of orders) statusCounts[o.status] = (statusCounts[o.status] || 0) + 1;

    const lowStock = await prisma.product.findMany({
      include: { sizes: true, images: true },
      where: { isActive: true },
    });

    res.json({
      series: Object.values(byDay),
      topProducts,
      statusCounts,
      lowStock: lowStock
        .map((p) => ({
          id: p.id,
          name: p.name,
          image: p.images[0]?.url || null,
          stock: p.sizes.reduce((s, x) => s + x.stock, 0),
        }))
        .filter((p) => p.stock <= 12)
        .sort((a, b) => a.stock - b.stock)
        .slice(0, 10),
      totals: {
        revenue: orders.reduce((s, o) => s + o.total, 0),
        orders: orders.length,
        units: orders.reduce((s, o) => s + o.items.reduce((x, i) => x + i.quantity, 0), 0),
      },
    });
  }),
);

/* -------------------------------------------------------------- products */
const productSchema = z.object({
  name: z.string().min(2, 'Product name is required').max(120),
  brand: z.string().min(1, 'Brand is required').max(60),
  sku: z.string().min(2, 'SKU is required').max(40),
  description: z.string().min(10, 'Add a product description').max(4000),
  highlights: z.string().max(2000).optional().default(''),
  specifications: z.array(z.object({ label: z.string(), value: z.string() })).optional().default([]),
  material: z.string().min(1).max(40),
  department: z.enum(['men', 'women', 'kids']),
  gender: z.string().optional().default('unisex'),
  price: z.coerce.number().int().min(1, 'Price is required'),
  mrp: z.coerce.number().int().min(1, 'MRP is required'),
  isNew: z.boolean().optional().default(false),
  isBestseller: z.boolean().optional().default(false),
  isFeatured: z.boolean().optional().default(false),
  isActive: z.boolean().optional().default(true),
  categoryId: z.string().optional().nullable(),
  collectionId: z.string().optional().nullable(),
  images: z.array(z.string()).optional().default([]),
  sizes: z.array(z.object({ size: z.string().min(1), stock: z.coerce.number().int().min(0) })).optional().default([]),
  colors: z.array(z.object({ name: z.string().min(1), hex: z.string().min(3) })).optional().default([]),
});

router.get(
  '/products',
  ah(async (req, res) => {
    const q = String(req.query.q || '').trim();
    const where = {};
    if (q) {
      where.OR = [{ name: { contains: q } }, { brand: { contains: q } }, { sku: { contains: q } }];
    }
    if (req.query.department) where.department = String(req.query.department);
    if (req.query.status === 'active') where.isActive = true;
    if (req.query.status === 'inactive') where.isActive = false;

    const products = await prisma.product.findMany({
      where,
      include: productInclude,
      orderBy: { createdAt: 'desc' },
      take: 200,
    });
    res.json({ products: products.map(serializeProduct) });
  }),
);

router.get(
  '/products/:id',
  ah(async (req, res) => {
    const product = await prisma.product.findUnique({
      where: { id: req.params.id },
      include: productInclude,
    });
    if (!product) throw notFoundErr('Product not found.');
    res.json({ product: serializeProduct(product) });
  }),
);

function productData(body, slug) {
  return {
    name: body.name.trim(),
    slug,
    brand: body.brand.trim(),
    sku: body.sku.trim().toUpperCase(),
    description: body.description,
    highlights: body.highlights || '',
    specifications: JSON.stringify(body.specifications || []),
    material: body.material,
    department: body.department,
    gender: body.department === 'kids' ? 'unisex' : body.department === 'women' ? 'female' : 'male',
    price: body.price,
    mrp: body.mrp,
    isNew: Boolean(body.isNew),
    isBestseller: Boolean(body.isBestseller),
    isFeatured: Boolean(body.isFeatured),
    isActive: body.isActive === undefined ? true : Boolean(body.isActive),
    categoryId: body.categoryId || null,
    collectionId: body.collectionId || null,
  };
}

router.post(
  '/products',
  ah(async (req, res) => {
    const data = parse(productSchema, req.body);
    const slug = await uniqueSlug('product', slugify(`${data.name}-${data.department}`));

    const product = await prisma.product.create({
      data: {
        ...productData(data, slug),
        images: { create: data.images.map((url, i) => ({ url, sortOrder: i, alt: data.name })) },
        sizes: { create: data.sizes.map((s) => ({ size: s.size, stock: s.stock })) },
        colors: { create: data.colors.map((c) => ({ name: c.name, hex: c.hex })) },
      },
      include: productInclude,
    });
    res.status(201).json({ product: serializeProduct(product) });
  }),
);

router.put(
  '/products/:id',
  ah(async (req, res) => {
    const existing = await prisma.product.findUnique({ where: { id: req.params.id } });
    if (!existing) throw notFoundErr('Product not found.');
    const data = parse(productSchema, req.body);
    const slug = await uniqueSlug('product', slugify(`${data.name}-${data.department}`), existing.id);

    const product = await prisma.$transaction(async (tx) => {
      await tx.productImage.deleteMany({ where: { productId: existing.id } });
      await tx.productSize.deleteMany({ where: { productId: existing.id } });
      await tx.productColor.deleteMany({ where: { productId: existing.id } });
      return tx.product.update({
        where: { id: existing.id },
        data: {
          ...productData(data, slug),
          images: { create: data.images.map((url, i) => ({ url, sortOrder: i, alt: data.name })) },
          sizes: { create: data.sizes.map((s) => ({ size: s.size, stock: s.stock })) },
          colors: { create: data.colors.map((c) => ({ name: c.name, hex: c.hex })) },
        },
        include: productInclude,
      });
    });
    res.json({ product: serializeProduct(product) });
  }),
);

router.delete(
  '/products/:id',
  ah(async (req, res) => {
    const existing = await prisma.product.findUnique({ where: { id: req.params.id } });
    if (!existing) throw notFoundErr('Product not found.');
    // Keep historical order rows, but detach the product reference.
    await prisma.orderItem.updateMany({ where: { productId: existing.id }, data: { productId: null } });
    await prisma.product.delete({ where: { id: existing.id } });
    res.json({ ok: true });
  }),
);

router.patch(
  '/products/:id/flags',
  ah(async (req, res) => {
    const data = parse(
      z.object({
        isActive: z.boolean().optional(),
        isFeatured: z.boolean().optional(),
        isNew: z.boolean().optional(),
        isBestseller: z.boolean().optional(),
      }),
      req.body,
    );
    const product = await prisma.product.update({ where: { id: req.params.id }, data });
    res.json({ product: serializeProduct(product) });
  }),
);

/* ------------------------------------------------------------ inventory */
router.get(
  '/inventory',
  ah(async (req, res) => {
    const products = await prisma.product.findMany({
      include: { sizes: true, images: true },
      orderBy: { name: 'asc' },
    });
    res.json({
      inventory: products.map((p) => ({
        id: p.id,
        name: p.name,
        sku: p.sku,
        department: p.department,
        image: p.images[0]?.url || null,
        price: p.price,
        totalStock: p.sizes.reduce((s, x) => s + x.stock, 0),
        sizes: p.sizes.map((s) => ({ id: s.id, size: s.size, stock: s.stock })),
      })),
    });
  }),
);

router.patch(
  '/inventory/:productId',
  ah(async (req, res) => {
    const { sizes } = parse(
      z.object({ sizes: z.array(z.object({ size: z.string(), stock: z.coerce.number().int().min(0) })) }),
      req.body,
    );
    for (const row of sizes) {
      await prisma.productSize.updateMany({
        where: { productId: req.params.productId, size: row.size },
        data: { stock: row.stock },
      });
    }
    res.json({ ok: true });
  }),
);

/* ----------------------------------------------------------- categories */
router.get(
  '/categories',
  ah(async (req, res) => {
    const categories = await prisma.category.findMany({
      orderBy: { sortOrder: 'asc' },
      include: { _count: { select: { products: true } } },
    });
    res.json({ categories });
  }),
);

const categorySchema = z.object({
  name: z.string().min(2, 'Category name is required').max(60),
  department: z.string().min(2).max(20),
  description: z.string().max(300).optional().nullable(),
  image: z.string().max(300).optional().nullable(),
  sortOrder: z.coerce.number().int().optional().default(0),
  isActive: z.boolean().optional().default(true),
});

router.post(
  '/categories',
  ah(async (req, res) => {
    const data = parse(categorySchema, req.body);
    const slug = await uniqueSlug('category', slugify(`${data.department}-${data.name}`));
    const category = await prisma.category.create({ data: { ...data, slug } });
    res.status(201).json({ category });
  }),
);

router.put(
  '/categories/:id',
  ah(async (req, res) => {
    const existing = await prisma.category.findUnique({ where: { id: req.params.id } });
    if (!existing) throw notFoundErr('Category not found.');
    const data = parse(categorySchema, req.body);
    const slug = await uniqueSlug('category', slugify(`${data.department}-${data.name}`), existing.id);
    const category = await prisma.category.update({ where: { id: existing.id }, data: { ...data, slug } });
    res.json({ category });
  }),
);

router.delete(
  '/categories/:id',
  ah(async (req, res) => {
    await prisma.product.updateMany({ where: { categoryId: req.params.id }, data: { categoryId: null } });
    await prisma.category.delete({ where: { id: req.params.id } });
    res.json({ ok: true });
  }),
);

/* ---------------------------------------------------------- collections */
router.get(
  '/collections',
  ah(async (req, res) => {
    const collections = await prisma.collection.findMany({
      orderBy: { sortOrder: 'asc' },
      include: { _count: { select: { products: true } } },
    });
    res.json({ collections });
  }),
);

const collectionSchema = z.object({
  title: z.string().min(2, 'Title is required').max(80),
  subtitle: z.string().max(120).optional().nullable(),
  description: z.string().max(600).optional().nullable(),
  image: z.string().max(300).optional().nullable(),
  tag: z.string().max(20).optional().nullable(),
  isFeatured: z.boolean().optional().default(false),
  isActive: z.boolean().optional().default(true),
  sortOrder: z.coerce.number().int().optional().default(0),
});

router.post(
  '/collections',
  ah(async (req, res) => {
    const data = parse(collectionSchema, req.body);
    const slug = await uniqueSlug('collection', slugify(data.title));
    const collection = await prisma.collection.create({ data: { ...data, slug } });
    res.status(201).json({ collection });
  }),
);

router.put(
  '/collections/:id',
  ah(async (req, res) => {
    const existing = await prisma.collection.findUnique({ where: { id: req.params.id } });
    if (!existing) throw notFoundErr('Collection not found.');
    const data = parse(collectionSchema, req.body);
    const slug = await uniqueSlug('collection', slugify(data.title), existing.id);
    const collection = await prisma.collection.update({ where: { id: existing.id }, data: { ...data, slug } });
    res.json({ collection });
  }),
);

router.delete(
  '/collections/:id',
  ah(async (req, res) => {
    await prisma.product.updateMany({ where: { collectionId: req.params.id }, data: { collectionId: null } });
    await prisma.collection.delete({ where: { id: req.params.id } });
    res.json({ ok: true });
  }),
);

/* --------------------------------------------------------------- ads */
router.get(
  '/ads',
  ah(async (req, res) => {
    const ads = await prisma.advertisement.findMany({ orderBy: [{ placement: 'asc' }, { sortOrder: 'asc' }] });
    res.json({ ads });
  }),
);

const adSchema = z.object({
  title: z.string().min(2, 'Title is required').max(140),
  subtitle: z.string().max(120).optional().nullable(),
  description: z.string().max(600).optional().nullable(),
  ctaLabel: z.string().max(40).optional().nullable(),
  ctaHref: z.string().max(300).optional().nullable(),
  secondaryLabel: z.string().max(40).optional().nullable(),
  secondaryHref: z.string().max(300).optional().nullable(),
  image: z.string().max(300).optional().nullable(),
  accent: z.enum(['lavender', 'peach', 'mint', 'ivory']).optional().default('lavender'),
  placement: z.enum(['ANNOUNCEMENT', 'HERO', 'PROMO']).optional().default('HERO'),
  startAt: z.string().optional().nullable(),
  endAt: z.string().optional().nullable(),
  isActive: z.boolean().optional().default(true),
  sortOrder: z.coerce.number().int().optional().default(0),
});

const adData = (data) => ({
  ...data,
  startAt: data.startAt ? new Date(data.startAt) : null,
  endAt: data.endAt ? new Date(data.endAt) : null,
});

router.post(
  '/ads',
  ah(async (req, res) => {
    const data = parse(adSchema, req.body);
    const ad = await prisma.advertisement.create({ data: adData(data) });
    res.status(201).json({ ad });
  }),
);

router.put(
  '/ads/:id',
  ah(async (req, res) => {
    const data = parse(adSchema, req.body);
    const ad = await prisma.advertisement.update({ where: { id: req.params.id }, data: adData(data) });
    res.json({ ad });
  }),
);

router.patch(
  '/ads/:id/toggle',
  ah(async (req, res) => {
    const existing = await prisma.advertisement.findUnique({ where: { id: req.params.id } });
    if (!existing) throw notFoundErr('Advertisement not found.');
    const ad = await prisma.advertisement.update({
      where: { id: existing.id },
      data: { isActive: !existing.isActive },
    });
    res.json({ ad });
  }),
);

router.delete(
  '/ads/:id',
  ah(async (req, res) => {
    await prisma.advertisement.delete({ where: { id: req.params.id } });
    res.json({ ok: true });
  }),
);

/* ------------------------------------------------------------- orders */
router.get(
  '/orders',
  ah(async (req, res) => {
    const q = String(req.query.q || '').trim();
    const where = {};
    if (req.query.status) where.status = String(req.query.status);
    if (req.query.paymentStatus) where.paymentStatus = String(req.query.paymentStatus);
    if (q) {
      where.OR = [
        { orderNumber: { contains: q } },
        { email: { contains: q } },
        { fullName: { contains: q } },
        { phone: { contains: q } },
      ];
    }
    const orders = await prisma.order.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      include: { items: true, user: true },
      take: 200,
    });
    res.json({ orders: orders.map(serializeOrder) });
  }),
);

router.get(
  '/orders/:id',
  ah(async (req, res) => {
    const order = await prisma.order.findUnique({
      where: { id: req.params.id },
      include: { items: true, user: true, payment: true },
    });
    if (!order) throw notFoundErr('Order not found.');
    res.json({ order: serializeOrder(order) });
  }),
);

router.patch(
  '/orders/:id',
  ah(async (req, res) => {
    const data = parse(
      z.object({
        status: z.enum(['CONFIRMED', 'PACKED', 'SHIPPED', 'DELIVERED', 'CANCELLED']).optional(),
        paymentStatus: z.enum(['PENDING', 'PAID', 'FAILED', 'REFUNDED', 'CANCELLED']).optional(),
        trackingId: z.string().max(80).optional().nullable(),
        notes: z.string().max(400).optional().nullable(),
      }),
      req.body,
    );
    const order = await prisma.order.update({
      where: { id: req.params.id },
      data,
      include: { items: true, user: true, payment: true },
    });
    res.json({ order: serializeOrder(order) });
  }),
);

/* ---------------------------------------------------------- customers */
router.get(
  '/customers',
  ah(async (req, res) => {
    const q = String(req.query.q || '').trim();
    const where = { role: 'CUSTOMER' };
    if (q) where.OR = [{ name: { contains: q } }, { email: { contains: q } }, { phone: { contains: q } }];
    const customers = await prisma.user.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      include: { orders: { select: { total: true, status: true } }, _count: { select: { orders: true } } },
      take: 200,
    });
    res.json({
      customers: customers.map((c) => ({
        id: c.id,
        name: c.name,
        email: c.email,
        phone: c.phone,
        isActive: c.isActive,
        createdAt: c.createdAt,
        orderCount: c._count.orders,
        lifetimeValue: c.orders
          .filter((o) => o.status !== 'CANCELLED')
          .reduce((s, o) => s + o.total, 0),
      })),
    });
  }),
);

router.patch(
  '/customers/:id',
  ah(async (req, res) => {
    const data = parse(z.object({ isActive: z.boolean() }), req.body);
    const user = await prisma.user.update({ where: { id: req.params.id }, data });
    res.json({ ok: true, isActive: user.isActive });
  }),
);

/* ------------------------------------------------------------ coupons */
router.get(
  '/coupons',
  ah(async (req, res) => {
    const coupons = await prisma.coupon.findMany({ orderBy: { createdAt: 'desc' } });
    res.json({ coupons });
  }),
);

const couponSchema = z.object({
  code: z.string().min(3, 'Code is required').max(24).transform((v) => v.toUpperCase().trim()),
  description: z.string().max(160).optional().nullable(),
  type: z.enum(['PERCENT', 'FLAT']),
  value: z.coerce.number().int().min(1, 'Value is required'),
  minOrder: z.coerce.number().int().min(0).optional().default(0),
  maxDiscount: z.coerce.number().int().min(0).optional().nullable(),
  usageLimit: z.coerce.number().int().min(0).optional().nullable(),
  startsAt: z.string().optional().nullable(),
  endsAt: z.string().optional().nullable(),
  isActive: z.boolean().optional().default(true),
});

const couponData = (d) => ({
  ...d,
  maxDiscount: d.maxDiscount || null,
  usageLimit: d.usageLimit || null,
  startsAt: d.startsAt ? new Date(d.startsAt) : null,
  endsAt: d.endsAt ? new Date(d.endsAt) : null,
});

router.post(
  '/coupons',
  ah(async (req, res) => {
    const data = parse(couponSchema, req.body);
    const coupon = await prisma.coupon.create({ data: couponData(data) });
    res.status(201).json({ coupon });
  }),
);

router.put(
  '/coupons/:id',
  ah(async (req, res) => {
    const data = parse(couponSchema, req.body);
    const coupon = await prisma.coupon.update({ where: { id: req.params.id }, data: couponData(data) });
    res.json({ coupon });
  }),
);

router.delete(
  '/coupons/:id',
  ah(async (req, res) => {
    await prisma.coupon.delete({ where: { id: req.params.id } });
    res.json({ ok: true });
  }),
);

/* ------------------------------------------------------------ reviews */
router.get(
  '/reviews',
  ah(async (req, res) => {
    const reviews = await prisma.review.findMany({
      orderBy: { createdAt: 'desc' },
      include: { product: { select: { name: true, slug: true } } },
      take: 200,
    });
    res.json({ reviews });
  }),
);

router.patch(
  '/reviews/:id',
  ah(async (req, res) => {
    const data = parse(z.object({ isApproved: z.boolean() }), req.body);
    const review = await prisma.review.update({ where: { id: req.params.id }, data });
    res.json({ review });
  }),
);

router.delete(
  '/reviews/:id',
  ah(async (req, res) => {
    const review = await prisma.review.findUnique({ where: { id: req.params.id } });
    if (review) {
      await prisma.review.delete({ where: { id: review.id } });
      const agg = await prisma.review.aggregate({
        where: { productId: review.productId, isApproved: true },
        _avg: { rating: true },
        _count: { rating: true },
      });
      await prisma.product.update({
        where: { id: review.productId },
        data: {
          rating: Math.round((agg._avg.rating || 0) * 10) / 10,
          reviewCount: agg._count.rating || 0,
        },
      });
    }
    res.json({ ok: true });
  }),
);

/* ------------------------------------------------------ 3D designs */
router.get(
  '/designs',
  ah(async (req, res) => {
    const designs = await prisma.sneakerDesign.findMany({
      orderBy: { createdAt: 'desc' },
      include: { user: { select: { name: true, email: true } } },
      take: 200,
    });
    res.json({ designs });
  }),
);

/* ----------------------------------------------------------- payments */
router.get(
  '/payments',
  ah(async (req, res) => {
    const payments = await prisma.payment.findMany({
      orderBy: { createdAt: 'desc' },
      include: { order: { select: { orderNumber: true, email: true, paymentMethod: true } } },
      take: 200,
    });
    res.json({ payments });
  }),
);

/* ----------------------------------------------------------- settings */
router.get(
  '/settings',
  ah(async (req, res) => {
    const rows = await prisma.setting.findMany();
    res.json({ settings: Object.fromEntries(rows.map((r) => [r.key, r.value])) });
  }),
);

router.put(
  '/settings',
  ah(async (req, res) => {
    const { settings } = parse(z.object({ settings: z.record(z.string()) }), req.body);
    for (const [key, value] of Object.entries(settings)) {
      await prisma.setting.upsert({
        where: { key },
        update: { value: String(value) },
        create: { key, value: String(value) },
      });
    }
    res.json({ ok: true });
  }),
);

/* ------------------------------------------------------------- upload */
const uploadDir = path.join(ROOT, 'uploads');
fs.mkdirSync(uploadDir, { recursive: true });

const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, uploadDir),
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();
    cb(null, `${Date.now()}-${crypto.randomBytes(6).toString('hex')}${ext}`);
  },
});

const upload = multer({
  storage,
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: (req, file, cb) => {
    const allowed = ['image/jpeg', 'image/png', 'image/webp', 'image/avif'];
    if (!allowed.includes(file.mimetype)) {
      return cb(new Error('Only JPG, PNG, WEBP or AVIF images are allowed.'));
    }
    cb(null, true);
  },
});

router.post(
  '/upload',
  upload.single('image'),
  ah(async (req, res) => {
    if (!req.file) throw badRequest('Choose an image to upload.');
    res.status(201).json({ url: `/uploads/${req.file.filename}` });
  }),
);

export default router;
