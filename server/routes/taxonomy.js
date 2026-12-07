import { Router } from 'express';
import { prisma } from '../lib/prisma.js';
import { ah, notFoundErr, parse } from '../lib/http.js';
import { productInclude, serializeProduct } from '../lib/serialize.js';
import { checkPincode, INDIAN_STATES } from '../lib/pricing.js';
import { z } from 'zod';

const router = Router();

/** Categories; `?department=men` filters, `?portal=true` returns homepage cards. */
router.get(
  '/categories',
  ah(async (req, res) => {
    const department = String(req.query.department || '');
    const where = { isActive: true };
    if (department) where.department = department;
    const categories = await prisma.category.findMany({
      where,
      orderBy: { sortOrder: 'asc' },
      include: { _count: { select: { products: true } } },
    });
    res.json({
      categories: categories.map((c) => ({
        id: c.id,
        name: c.name,
        slug: c.slug,
        department: c.department,
        description: c.description,
        image: c.image,
        productCount: c._count.products,
      })),
    });
  }),
);

router.get(
  '/collections',
  ah(async (req, res) => {
    const collections = await prisma.collection.findMany({
      where: { isActive: true },
      orderBy: { sortOrder: 'asc' },
      include: { _count: { select: { products: true } } },
    });
    res.json({
      collections: collections.map((c) => ({
        id: c.id,
        title: c.title,
        slug: c.slug,
        subtitle: c.subtitle,
        description: c.description,
        image: c.image,
        tag: c.tag,
        isFeatured: c.isFeatured,
        productCount: c._count.products,
      })),
    });
  }),
);

router.get(
  '/collections/:slug',
  ah(async (req, res) => {
    const collection = await prisma.collection.findUnique({
      where: { slug: req.params.slug },
      include: { products: { where: { isActive: true }, include: productInclude, take: 24 } },
    });
    if (!collection || !collection.isActive) throw notFoundErr('Collection not found.');
    res.json({
      collection: {
        id: collection.id,
        title: collection.title,
        slug: collection.slug,
        subtitle: collection.subtitle,
        description: collection.description,
        image: collection.image,
        tag: collection.tag,
      },
      products: collection.products.map(serializeProduct),
    });
  }),
);

/** Homepage / banner advertisements, filtered by schedule window. */
router.get(
  '/ads',
  ah(async (req, res) => {
    const placement = String(req.query.placement || '').toUpperCase();
    const now = new Date();
    const where = {
      isActive: true,
      AND: [
        { OR: [{ startAt: null }, { startAt: { lte: now } }] },
        { OR: [{ endAt: null }, { endAt: { gte: now } }] },
      ],
    };
    if (placement) where.placement = placement;
    const ads = await prisma.advertisement.findMany({ where, orderBy: { sortOrder: 'asc' } });
    res.json({ ads });
  }),
);

router.post(
  '/pincode/check',
  ah(async (req, res) => {
    const { pincode } = parse(z.object({ pincode: z.string() }), req.body);
    res.json(checkPincode(pincode));
  }),
);

router.get('/states', (req, res) => res.json({ states: INDIAN_STATES }));

/** Public store settings used by the footer and checkout copy. */
router.get(
  '/settings',
  ah(async (req, res) => {
    const rows = await prisma.setting.findMany();
    const map = Object.fromEntries(rows.map((r) => [r.key, r.value]));
    res.json({
      settings: {
        name: map['store.name'] || 'SOLEVERSE',
        tagline: map['store.tagline'] || 'STEP INTO YOUR WORLD.',
        supportEmail: map['store.supportEmail'] || 'care@soleverse.in',
        supportPhone: map['store.supportPhone'] || '+91 90000 12345',
        address: map['store.address'] || '',
        freeShippingAbove: Number(map['shipping.freeAbove'] || 1499),
        flatShippingFee: Number(map['shipping.flatFee'] || 99),
        gstRate: Number(map['tax.gstRate'] || 18),
        returnWindowDays: Number(map['returns.windowDays'] || 7),
      },
    });
  }),
);

export default router;
