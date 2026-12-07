import { Router } from 'express';
import { z } from 'zod';
import { prisma } from '../lib/prisma.js';
import { ah, parse } from '../lib/http.js';
import { requireAuth } from '../lib/auth.js';
import { productInclude, serializeProduct } from '../lib/serialize.js';

const router = Router();
router.use(requireAuth);

router.get(
  '/',
  ah(async (req, res) => {
    const rows = await prisma.wishlistItem.findMany({
      where: { userId: req.user.id },
      orderBy: { createdAt: 'desc' },
      include: { product: { include: productInclude } },
    });
    res.json({
      items: rows
        .filter((r) => r.product)
        .map((r) => ({ id: r.id, createdAt: r.createdAt, product: serializeProduct(r.product) })),
      productIds: rows.map((r) => r.productId),
    });
  }),
);

router.post(
  '/toggle',
  ah(async (req, res) => {
    const { productId } = parse(z.object({ productId: z.string().min(1) }), req.body);
    const existing = await prisma.wishlistItem.findUnique({
      where: { userId_productId: { userId: req.user.id, productId } },
    });
    if (existing) {
      await prisma.wishlistItem.delete({ where: { id: existing.id } });
      return res.json({ wishlisted: false, productId });
    }
    await prisma.wishlistItem.create({ data: { userId: req.user.id, productId } });
    res.json({ wishlisted: true, productId });
  }),
);

router.post(
  '/sync',
  ah(async (req, res) => {
    const { productIds } = parse(z.object({ productIds: z.array(z.string()).max(100) }), req.body);
    const valid = await prisma.product.findMany({
      where: { id: { in: productIds } },
      select: { id: true },
    });
    for (const { id } of valid) {
      await prisma.wishlistItem
        .create({ data: { userId: req.user.id, productId: id } })
        .catch(() => {});
    }
    const rows = await prisma.wishlistItem.findMany({
      where: { userId: req.user.id },
      include: { product: { include: productInclude } },
    });
    res.json({
      items: rows
        .filter((r) => r.product)
        .map((r) => ({ id: r.id, createdAt: r.createdAt, product: serializeProduct(r.product) })),
      productIds: rows.map((r) => r.productId),
    });
  }),
);

export default router;
