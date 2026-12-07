import { Router } from 'express';
import { z } from 'zod';
import { prisma } from '../lib/prisma.js';
import { ah, badRequest, parse } from '../lib/http.js';
import { requireAuth } from '../lib/auth.js';

const router = Router();

async function recomputeProductRating(productId) {
  const agg = await prisma.review.aggregate({
    where: { productId, isApproved: true },
    _avg: { rating: true },
    _count: { rating: true },
  });
  await prisma.product.update({
    where: { id: productId },
    data: {
      rating: Math.round((agg._avg.rating || 0) * 10) / 10,
      reviewCount: agg._count.rating || 0,
    },
  });
}

/** Public feed of recent verified reviews for the homepage. */
router.get(
  '/featured',
  ah(async (req, res) => {
    const limit = Math.min(12, Math.max(3, Number(req.query.limit) || 6));
    const reviews = await prisma.review.findMany({
      where: { isApproved: true, isVerified: true },
      orderBy: { createdAt: 'desc' },
      include: { product: { select: { name: true, slug: true, images: { take: 1, orderBy: { sortOrder: 'asc' } } } } },
      take: limit,
    });
    res.json({
      reviews: reviews.map((r) => ({
        id: r.id,
        name: r.name,
        rating: r.rating,
        title: r.title,
        body: r.body,
        isVerified: r.isVerified,
        createdAt: r.createdAt,
        product: r.product
          ? { name: r.product.name, slug: r.product.slug, image: r.product.images[0]?.url || null }
          : null,
      })),
    });
  }),
);

router.post(
  '/',
  requireAuth,
  ah(async (req, res) => {
    const data = parse(
      z.object({
        productId: z.string().min(1),
        rating: z.coerce.number().int().min(1, 'Select a rating').max(5),
        title: z.string().max(90).optional(),
        body: z.string().min(10, 'Tell us at least a sentence').max(1200),
      }),
      req.body,
    );

    const product = await prisma.product.findUnique({ where: { id: data.productId } });
    if (!product) throw badRequest('Product not found.');

    const existing = await prisma.review.findFirst({
      where: { productId: data.productId, userId: req.user.id },
    });
    if (existing) throw badRequest('You have already reviewed this product.');

    const purchased = await prisma.orderItem.findFirst({
      where: { productId: data.productId, order: { userId: req.user.id, status: { not: 'CANCELLED' } } },
    });

    const review = await prisma.review.create({
      data: {
        productId: data.productId,
        userId: req.user.id,
        name: req.user.name,
        rating: data.rating,
        title: data.title || null,
        body: data.body,
        isVerified: Boolean(purchased),
        isApproved: true,
      },
    });

    await recomputeProductRating(data.productId);
    res.status(201).json({ review });
  }),
);

export default router;
