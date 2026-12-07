import { Router } from 'express';
import { prisma } from '../lib/prisma.js';
import { ah, notFoundErr, parse } from '../lib/http.js';
import { productInclude, serializeProduct } from '../lib/serialize.js';
import { z } from 'zod';

const router = Router();

const SORTS = ['featured', 'newest', 'price-asc', 'price-desc', 'rating', 'discount', 'popular'];

const csv = (value) =>
  String(value || '')
    .split(',')
    .map((v) => v.trim())
    .filter(Boolean);

function decorate(p) {
  const s = serializeProduct(p);
  s.sizes = s.sizes.sort((a, b) => sizeOrder(a.size) - sizeOrder(b.size));
  return s;
}

function sizeOrder(size) {
  const n = Number(String(size).replace(/[^0-9.]/g, ''));
  const isC = /C/i.test(String(size));
  return (isC ? n + 0.5 : n) + (String(size).toLowerCase().includes('uk') ? 0 : 0);
}

/** Shared catalogue query used by the listings, collections and search. */
export async function queryProducts(query) {
  const where = { isActive: true };

  if (query.department && query.department !== 'all') where.department = query.department;
  if (query.category) where.category = { slug: query.category };
  if (query.collection) where.collection = { slug: query.collection };

  const brands = csv(query.brand ?? query.brands);
  if (brands.length) where.brand = { in: brands };

  const materials = csv(query.material ?? query.materials);
  if (materials.length) where.material = { in: materials };

  const sizes = csv(query.size ?? query.sizes);
  if (sizes.length) where.sizes = { some: { size: { in: sizes }, stock: { gt: 0 } } };

  const colors = csv(query.color ?? query.colors);
  if (colors.length) where.colors = { some: { name: { in: colors } } };

  const minPrice = Number(query.minPrice);
  const maxPrice = Number(query.maxPrice);
  if (!Number.isNaN(minPrice) || !Number.isNaN(maxPrice)) {
    where.price = {};
    if (!Number.isNaN(minPrice)) where.price.gte = minPrice;
    if (!Number.isNaN(maxPrice) && maxPrice > 0) where.price.lte = maxPrice;
  }

  if (query.ids) where.id = { in: csv(query.ids) };
  if (query.isNew === 'true') where.isNew = true;
  if (query.isBestseller === 'true') where.isBestseller = true;
  if (query.isFeatured === 'true') where.isFeatured = true;

  const q = String(query.q || '').trim();
  if (q) {
    where.OR = [
      { name: { contains: q } },
      { brand: { contains: q } },
      { description: { contains: q } },
      { material: { contains: q } },
      { sku: { contains: q } },
    ];
  }

  let rows = await prisma.product.findMany({ where, include: productInclude, take: 400 });
  let items = rows.map(decorate);

  // Derived filters that Prisma cannot express against two columns.
  const minDiscount = Number(query.discount);
  if (!Number.isNaN(minDiscount) && minDiscount > 0) {
    items = items.filter((p) => p.discountPercent >= minDiscount);
  }
  if (query.inStock === 'true') items = items.filter((p) => p.inStock);

  const sort = SORTS.includes(query.sort) ? query.sort : 'featured';
  const rank = { featured: 0, newest: 1, bestseller: 2 };
  items.sort((a, b) => {
    switch (sort) {
      case 'price-asc':
        return a.price - b.price;
      case 'price-desc':
        return b.price - a.price;
      case 'newest':
        return new Date(b.createdAt) - new Date(a.createdAt) || rank[b.isNew ? 1 : 0] - rank[a.isNew ? 1 : 0];
      case 'rating':
        return b.rating - a.rating || b.reviewCount - a.reviewCount;
      case 'discount':
        return b.discountPercent - a.discountPercent;
      case 'popular':
        return b.soldCount - a.soldCount;
      default:
        return (
          Number(b.isFeatured) - Number(a.isFeatured) ||
          b.soldCount - a.soldCount ||
          b.rating - a.rating
        );
    }
  });

  const page = Math.max(1, Number(query.page) || 1);
  const perPage = Math.min(48, Math.max(1, Number(query.perPage) || 12));
  const total = items.length;
  const paged = items.slice((page - 1) * perPage, page * perPage);

  return {
    items: paged,
    total,
    page,
    perPage,
    totalPages: Math.max(1, Math.ceil(total / perPage)),
    sort,
  };
}

router.get(
  '/',
  ah(async (req, res) => {
    const result = await queryProducts(req.query);
    res.json(result);
  }),
);

router.get(
  '/facets',
  ah(async (req, res) => {
    const where = { isActive: true };
    if (req.query.department && req.query.department !== 'all') where.department = req.query.department;
    if (req.query.collection) where.collection = { slug: String(req.query.collection) };

    const rows = await prisma.product.findMany({
      where,
      include: { colors: true, sizes: true, category: true },
    });

    const count = (map, key) => map.set(key, (map.get(key) || 0) + 1);
    const brands = new Map();
    const materials = new Map();
    const colors = new Map();
    const sizes = new Map();
    const categories = new Map();
    let min = Infinity;
    let max = 0;

    for (const p of rows) {
      count(brands, p.brand);
      count(materials, p.material);
      for (const c of p.colors) count(colors, c.name);
      for (const s of p.sizes) if (s.stock > 0) count(sizes, s.size);
      if (p.category) count(categories, `${p.category.slug}|${p.category.name}`);
      min = Math.min(min, p.price);
      max = Math.max(max, p.price);
    }

    const toList = (map) =>
      [...map.entries()]
        .map(([value, n]) => ({ value, count: n }))
        .sort((a, b) => a.value.localeCompare(b.value, 'en', { numeric: true }));

    res.json({
      brands: toList(brands),
      materials: toList(materials),
      colors: toList(colors).map((c) => ({
        ...c,
        hex:
          rows.flatMap((p) => p.colors).find((pc) => pc.name === c.value)?.hex || '#20242A',
      })),
      sizes: toList(sizes),
      categories: [...categories.entries()]
        .map(([key, n]) => {
          const [slug, name] = key.split('|');
          return { slug, name, count: n };
        })
        .sort((a, b) => a.name.localeCompare(b.name)),
      priceRange: { min: Number.isFinite(min) ? min : 0, max: max || 15000 },
      total: rows.length,
    });
  }),
);

router.get(
  '/:slug',
  ah(async (req, res) => {
    const product = await prisma.product.findFirst({
      where: { slug: req.params.slug, isActive: true },
      include: {
        ...productInclude,
        reviews: { where: { isApproved: true }, orderBy: { createdAt: 'desc' }, take: 8 },
      },
    });
    if (!product) throw notFoundErr('This product could not be found.');

    const related = await prisma.product.findMany({
      where: {
        isActive: true,
        id: { not: product.id },
        OR: [
          product.categoryId ? { categoryId: product.categoryId } : {},
          { department: product.department },
        ],
      },
      include: productInclude,
      take: 8,
    });

    const ratingBreakdown = [5, 4, 3, 2, 1].map((star) => ({
      star,
      count: product.reviews.filter((r) => r.rating === star).length,
    }));

    res.json({
      product: decorate(product),
      reviews: product.reviews,
      ratingBreakdown,
      related: related.map(decorate),
    });
  }),
);

router.post(
  '/check-delivery',
  ah(async (req, res) => {
    const { pincode } = parse(z.object({ pincode: z.string() }), req.body);
    const { checkPincode } = await import('../lib/pricing.js');
    res.json(checkPincode(pincode));
  }),
);

export default router;
