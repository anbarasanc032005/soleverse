import { Router } from 'express';
import { z } from 'zod';
import { prisma } from '../lib/prisma.js';
import { ah, notFoundErr, parse } from '../lib/http.js';
import { optionalAuth, requireAuth } from '../lib/auth.js';
import { safeJson } from '../lib/serialize.js';

const router = Router();

const designSchema = z.object({
  name: z.string().min(1).max(60).default('My SOLEVERSE Design'),
  price: z.coerce.number().int().min(0).max(200000),
  config: z.record(z.any()),
});

router.post(
  '/',
  optionalAuth,
  ah(async (req, res) => {
    const data = parse(designSchema, req.body);
    const design = await prisma.sneakerDesign.create({
      data: {
        userId: req.user?.id || null,
        name: data.name,
        price: data.price,
        config: JSON.stringify(data.config),
      },
    });
    res.status(201).json({
      design: { id: design.id, name: design.name, price: design.price, config: safeJson(design.config, {}) },
    });
  }),
);

router.get(
  '/',
  requireAuth,
  ah(async (req, res) => {
    const designs = await prisma.sneakerDesign.findMany({
      where: { userId: req.user.id },
      orderBy: { createdAt: 'desc' },
    });
    res.json({
      designs: designs.map((d) => ({
        id: d.id,
        name: d.name,
        price: d.price,
        config: safeJson(d.config, {}),
        createdAt: d.createdAt,
      })),
    });
  }),
);

router.get(
  '/:id',
  ah(async (req, res) => {
    const design = await prisma.sneakerDesign.findUnique({ where: { id: req.params.id } });
    if (!design) throw notFoundErr('Design not found.');
    res.json({
      design: { id: design.id, name: design.name, price: design.price, config: safeJson(design.config, {}) },
    });
  }),
);

router.delete(
  '/:id',
  requireAuth,
  ah(async (req, res) => {
    await prisma.sneakerDesign.deleteMany({ where: { id: req.params.id, userId: req.user.id } });
    res.json({ ok: true });
  }),
);

export default router;
