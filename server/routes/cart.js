import { Router } from 'express';
import { z } from 'zod';
import { prisma } from '../lib/prisma.js';
import { ah, badRequest, parse } from '../lib/http.js';
import { requireAuth } from '../lib/auth.js';
import { computeTotals, MAX_CART_QTY } from '../lib/pricing.js';
import { productInclude, serializeProduct, safeJson } from '../lib/serialize.js';

const router = Router();
router.use(requireAuth);

const itemSchema = z.object({
  productId: z.string().min(1),
  size: z.string().min(1, 'Select a size'),
  color: z.string().optional().nullable(),
  quantity: z.coerce.number().int().min(1).max(MAX_CART_QTY).default(1),
  designId: z.string().optional().nullable(),
});

async function getOrCreateCart(userId) {
  let cart = await prisma.cart.findUnique({ where: { userId } });
  if (!cart) cart = await prisma.cart.create({ data: { userId } });
  return cart;
}

async function loadCart(userId) {
  const cart = await getOrCreateCart(userId);
  const rows = await prisma.cartItem.findMany({
    where: { cartId: cart.id },
    orderBy: { createdAt: 'asc' },
    include: { product: { include: productInclude } },
  });

  const designs = rows.filter((r) => r.designId).length
    ? await prisma.sneakerDesign.findMany({
        where: { id: { in: rows.filter((r) => r.designId).map((r) => r.designId) } },
      })
    : [];
  const designMap = Object.fromEntries(designs.map((d) => [d.id, d]));

  const items = rows.map((row) => {
    const product = serializeProduct(row.product);
    const design = row.designId ? designMap[row.designId] : null;
    const sizeRow = product.sizes.find((s) => s.size === row.size);
    return {
      id: row.id,
      productId: row.productId,
      slug: product.slug,
      name: product.name,
      brand: product.brand,
      image: product.image,
      size: row.size,
      color: row.color,
      quantity: row.quantity,
      price: design ? design.price : product.price,
      mrp: design ? product.mrp : product.mrp,
      stock: design ? 99 : sizeRow?.stock ?? 0,
      isCustom: Boolean(design),
      design: design
        ? { id: design.id, name: design.name, config: safeJson(design.config, {}) }
        : null,
    };
  });

  return { id: cart.id, items, ...computeTotals({ items }) };
}

router.get(
  '/',
  ah(async (req, res) => {
    res.json(await loadCart(req.user.id));
  }),
);

router.post(
  '/items',
  ah(async (req, res) => {
    const data = parse(itemSchema, req.body);
    const product = await prisma.product.findFirst({
      where: { id: data.productId, isActive: true },
      include: productInclude,
    });
    if (!product) throw badRequest('This product is no longer available.');

    if (data.designId) {
      const design = await prisma.sneakerDesign.findFirst({
        where: { id: data.designId, OR: [{ userId: req.user.id }, { userId: null }] },
      });
      if (!design) throw badRequest('That saved design could not be found.');
    } else {
      const sizeRow = product.sizes.find((s) => s.size === data.size);
      if (!sizeRow) throw badRequest('Select an available size.');
      if (sizeRow.stock <= 0) throw badRequest('That size is out of stock. Pick another size.');
    }

    const cart = await getOrCreateCart(req.user.id);
    const existing = await prisma.cartItem.findFirst({
      where: {
        cartId: cart.id,
        productId: data.productId,
        size: data.size,
        color: data.color || null,
        designId: data.designId || null,
      },
    });

    if (existing) {
      const nextQty = Math.min(MAX_CART_QTY, existing.quantity + data.quantity);
      await prisma.cartItem.update({ where: { id: existing.id }, data: { quantity: nextQty } });
    } else {
      await prisma.cartItem.create({
        data: {
          cartId: cart.id,
          productId: data.productId,
          size: data.size,
          color: data.color || null,
          quantity: data.quantity,
          designId: data.designId || null,
        },
      });
    }

    res.status(201).json(await loadCart(req.user.id));
  }),
);

router.patch(
  '/items/:id',
  ah(async (req, res) => {
    const data = parse(
      z.object({
        quantity: z.coerce.number().int().min(0).max(MAX_CART_QTY).optional(),
        size: z.string().optional(),
        color: z.string().optional().nullable(),
      }),
      req.body,
    );
    const cart = await getOrCreateCart(req.user.id);
    const row = await prisma.cartItem.findFirst({
      where: { id: req.params.id, cartId: cart.id },
      include: { product: { include: productInclude } },
    });
    if (!row) throw badRequest('Item not found in your cart.');

    if (data.size && data.size !== row.size) {
      const sizeRow = row.product.sizes.find((s) => s.size === data.size);
      if (!sizeRow) throw badRequest('That size is not available for this product.');
      if (sizeRow.stock <= 0) throw badRequest('That size is out of stock.');
    }

    if (data.quantity === 0) {
      await prisma.cartItem.delete({ where: { id: row.id } });
      return res.json(await loadCart(req.user.id));
    }

    await prisma.cartItem.update({
      where: { id: row.id },
      data: {
        quantity: data.quantity ?? row.quantity,
        size: data.size ?? row.size,
        color: data.color !== undefined ? data.color : row.color,
      },
    });

    res.json(await loadCart(req.user.id));
  }),
);

router.delete(
  '/items/:id',
  ah(async (req, res) => {
    const cart = await getOrCreateCart(req.user.id);
    const row = await prisma.cartItem.findFirst({ where: { id: req.params.id, cartId: cart.id } });
    if (row) await prisma.cartItem.delete({ where: { id: row.id } });
    res.json(await loadCart(req.user.id));
  }),
);

router.delete(
  '/',
  ah(async (req, res) => {
    const cart = await getOrCreateCart(req.user.id);
    await prisma.cartItem.deleteMany({ where: { cartId: cart.id } });
    res.json(await loadCart(req.user.id));
  }),
);

/** Merge a guest (localStorage) cart into the signed-in user's cart. */
router.post(
  '/merge',
  ah(async (req, res) => {
    const { items } = parse(
      z.object({
        items: z
          .array(
            z.object({
              productId: z.string(),
              size: z.string(),
              color: z.string().optional().nullable(),
              quantity: z.coerce.number().int().min(1).max(MAX_CART_QTY),
            }),
          )
          .max(30),
      }),
      req.body,
    );

    const cart = await getOrCreateCart(req.user.id);
    for (const item of items) {
      const product = await prisma.product.findFirst({
        where: { id: item.productId, isActive: true },
        include: { sizes: true },
      });
      if (!product) continue;
      const sizeRow = product.sizes.find((s) => s.size === item.size);
      if (!sizeRow || sizeRow.stock <= 0) continue;

      const existing = await prisma.cartItem.findFirst({
        where: {
          cartId: cart.id,
          productId: item.productId,
          size: item.size,
          color: item.color || null,
          designId: null,
        },
      });
      if (existing) {
        await prisma.cartItem.update({
          where: { id: existing.id },
          data: { quantity: Math.min(MAX_CART_QTY, existing.quantity + item.quantity) },
        });
      } else {
        await prisma.cartItem.create({
          data: {
            cartId: cart.id,
            productId: item.productId,
            size: item.size,
            color: item.color || null,
            quantity: item.quantity,
          },
        });
      }
    }
    res.json(await loadCart(req.user.id));
  }),
);

export default router;
