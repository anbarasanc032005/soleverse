import { Router } from 'express';
import { z } from 'zod';
import { prisma } from '../lib/prisma.js';
import { ah, parse } from '../lib/http.js';
import { couponDiscount, validateCouponFor } from '../lib/pricing.js';

const router = Router();

router.post(
  '/validate',
  ah(async (req, res) => {
    const { code, subtotal } = parse(
      z.object({ code: z.string().min(1, 'Enter a coupon code'), subtotal: z.coerce.number().min(0) }),
      req.body,
    );
    const coupon = await prisma.coupon.findUnique({ where: { code: code.toUpperCase().trim() } });
    if (!coupon) {
      return res.status(200).json({ valid: false, discount: 0, message: 'That coupon code does not exist.' });
    }
    const result = validateCouponFor(coupon, subtotal);
    if (!result.ok) {
      return res.status(200).json({ valid: false, discount: 0, message: result.message });
    }
    res.json({
      valid: true,
      code: coupon.code,
      description: coupon.description,
      discount: couponDiscount(coupon, subtotal),
      message: result.message,
    });
  }),
);

export default router;
