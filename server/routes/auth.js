import { Router } from 'express';
import bcrypt from 'bcryptjs';
import crypto from 'node:crypto';
import { z } from 'zod';
import { prisma } from '../lib/prisma.js';
import { UserModel } from '../models/User.js';
import { ah, badRequest, parse, unauthorized } from '../lib/http.js';
import {
  REFRESH_COOKIE,
  issueSession,
  publicUser,
  refreshCookieOptions,
  requireAuth,
  verifyRefreshToken,
} from '../lib/auth.js';
import { INDIAN_STATES, isValidPhone, normalisePhone } from '../lib/pricing.js';

const router = Router();

const passwordSchema = z
  .string()
  .min(8, 'Password must be at least 8 characters')
  .max(72, 'Password is too long')
  .regex(/[A-Za-z]/, 'Include at least one letter')
  .regex(/[0-9]/, 'Include at least one number');

const registerSchema = z.object({
  name: z.string().min(2, 'Enter your full name').max(80),
  email: z.string().email('Enter a valid email address'),
  password: passwordSchema,
  phone: z.string().optional(),
});

router.post(
  '/register',
  ah(async (req, res) => {
    const data = parse(registerSchema, req.body);
    const email = data.email.toLowerCase().trim();
    const existing = await prisma.user.findUnique({ where: { email } });
    if (existing) throw badRequest('An account with this email already exists.', [{ path: 'email', message: 'Email already registered' }]);

    if (data.phone && !isValidPhone(data.phone)) {
      throw badRequest('Enter a valid 10-digit Indian mobile number.', [{ path: 'phone', message: 'Invalid mobile number' }]);
    }

    const passwordHash = await bcrypt.hash(data.password, 10);
    await UserModel.create({
      name: data.name.trim(),
      email,
      passwordHash,
      role: 'customer',
    });

    const user = await prisma.user.create({
      data: {
        name: data.name.trim(),
        email,
        passwordHash,
        phone: data.phone ? normalisePhone(data.phone) : null,
        cart: { create: {} },
      },
    });
    res.status(201).json(issueSession(res, user));
  }),
);

router.post(
  '/login',
  ah(async (req, res) => {
    const { email, password } = parse(
      z.object({ email: z.string().email('Enter a valid email address'), password: z.string().min(1, 'Enter your password') }),
      req.body,
    );
    const user = await prisma.user.findUnique({ where: { email: email.toLowerCase().trim() } });
    if (!user || !user.isActive) throw unauthorized('Email or password is incorrect.');
    const ok = await bcrypt.compare(password, user.passwordHash);
    if (!ok) throw unauthorized('Email or password is incorrect.');

    res.json(issueSession(res, user));
  }),
);

router.post(
  '/refresh',
  ah(async (req, res) => {
    const token = req.cookies?.[REFRESH_COOKIE];
    if (!token) throw unauthorized('Session expired.');
    try {
      const payload = verifyRefreshToken(token);
      const user = await prisma.user.findUnique({ where: { id: payload.sub } });
      if (!user || !user.isActive) throw unauthorized('Session expired.');
      res.json(issueSession(res, user));
    } catch {
      res.clearCookie(REFRESH_COOKIE, refreshCookieOptions());
      throw unauthorized('Session expired.');
    }
  }),
);

router.post('/logout', (req, res) => {
  res.clearCookie(REFRESH_COOKIE, refreshCookieOptions());
  res.json({ ok: true });
});

router.get(
  '/me',
  requireAuth,
  ah(async (req, res) => {
    res.json({ user: publicUser(req.user) });
  }),
);

router.patch(
  '/me',
  requireAuth,
  ah(async (req, res) => {
    const data = parse(
      z.object({
        name: z.string().min(2, 'Enter your full name').max(80).optional(),
        phone: z.string().optional().nullable(),
        password: passwordSchema.optional(),
      }),
      req.body,
    );
    if (data.phone && !isValidPhone(data.phone)) throw badRequest('Enter a valid 10-digit Indian mobile number.');
    const update = {};
    if (data.name) update.name = data.name.trim();
    if (data.phone !== undefined) update.phone = data.phone ? normalisePhone(data.phone) : null;
    if (data.password) update.passwordHash = await bcrypt.hash(data.password, 10);
    const user = await prisma.user.update({ where: { id: req.user.id }, data: update });
    res.json({ user: publicUser(user) });
  }),
);

router.post(
  '/forgot-password',
  ah(async (req, res) => {
    const { email } = parse(z.object({ email: z.string().email('Enter a valid email address') }), req.body);
    const user = await prisma.user.findUnique({ where: { email: email.toLowerCase().trim() } });
    // Always respond identically so the endpoint cannot be used to enumerate accounts.
    const generic = {
      ok: true,
      message: 'If an account exists for that email, a reset link has been created.',
    };
    if (!user) return res.json(generic);

    const rawToken = crypto.randomBytes(32).toString('hex');
    await prisma.user.update({
      where: { id: user.id },
      data: {
        resetToken: crypto.createHash('sha256').update(rawToken).digest('hex'),
        resetExpires: new Date(Date.now() + 30 * 60 * 1000),
      },
    });

    // No mail provider is configured in this build, so in development the
    // reset token is returned directly so the flow can be completed.
    const devToken = process.env.NODE_ENV === 'production' ? undefined : rawToken;
    res.json({ ...generic, devResetToken: devToken });
  }),
);

router.post(
  '/reset-password',
  ah(async (req, res) => {
    const { token, password } = parse(
      z.object({ token: z.string().min(10, 'Reset token is invalid'), password: passwordSchema }),
      req.body,
    );
    const hashed = crypto.createHash('sha256').update(token).digest('hex');
    const user = await prisma.user.findFirst({
      where: { resetToken: hashed, resetExpires: { gt: new Date() } },
    });
    if (!user) throw badRequest('This reset link is invalid or has expired.');
    await prisma.user.update({
      where: { id: user.id },
      data: { passwordHash: await bcrypt.hash(password, 10), resetToken: null, resetExpires: null },
    });
    res.json({ ok: true, message: 'Password updated. You can sign in now.' });
  }),
);

/* ------------------------------------------------------------- addresses */
const addressSchema = z.object({
  label: z.string().max(30).optional().default('Home'),
  fullName: z.string().min(2, 'Enter the recipient name').max(80),
  phone: z.string().refine(isValidPhone, 'Enter a valid 10-digit Indian mobile number'),
  line1: z.string().min(4, 'Enter the building and street').max(160),
  line2: z.string().max(160).optional().nullable(),
  city: z.string().min(2, 'Enter the city').max(60),
  state: z.string().refine((s) => INDIAN_STATES.includes(s), 'Select a valid Indian state'),
  pincode: z.string().regex(/^[1-9][0-9]{5}$/, 'Enter a valid 6-digit PIN code'),
  isDefault: z.boolean().optional(),
});

router.get(
  '/addresses',
  requireAuth,
  ah(async (req, res) => {
    const addresses = await prisma.address.findMany({
      where: { userId: req.user.id },
      orderBy: [{ isDefault: 'desc' }, { createdAt: 'desc' }],
    });
    res.json({ addresses });
  }),
);

router.post(
  '/addresses',
  requireAuth,
  ah(async (req, res) => {
    const data = parse(addressSchema, req.body);
    if (data.isDefault) {
      await prisma.address.updateMany({ where: { userId: req.user.id }, data: { isDefault: false } });
    }
    const count = await prisma.address.count({ where: { userId: req.user.id } });
    const address = await prisma.address.create({
      data: {
        ...data,
        phone: normalisePhone(data.phone),
        line2: data.line2 || null,
        isDefault: data.isDefault ?? count === 0,
        userId: req.user.id,
      },
    });
    res.status(201).json({ address });
  }),
);

router.put(
  '/addresses/:id',
  requireAuth,
  ah(async (req, res) => {
    const data = parse(addressSchema, req.body);
    const owned = await prisma.address.findFirst({ where: { id: req.params.id, userId: req.user.id } });
    if (!owned) throw badRequest('Address not found.');
    if (data.isDefault) {
      await prisma.address.updateMany({ where: { userId: req.user.id }, data: { isDefault: false } });
    }
    const address = await prisma.address.update({
      where: { id: owned.id },
      data: { ...data, phone: normalisePhone(data.phone), line2: data.line2 || null },
    });
    res.json({ address });
  }),
);

router.delete(
  '/addresses/:id',
  requireAuth,
  ah(async (req, res) => {
    const owned = await prisma.address.findFirst({ where: { id: req.params.id, userId: req.user.id } });
    if (!owned) throw badRequest('Address not found.');
    await prisma.address.delete({ where: { id: owned.id } });
    res.json({ ok: true });
  }),
);

export default router;
