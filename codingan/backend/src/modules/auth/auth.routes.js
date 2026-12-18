const express = require('express');
const bcrypt = require('bcryptjs');
const rateLimit = require('express-rate-limit');
const env = require('../../config/env');
const { prisma } = require('../../lib/prisma');
const { HttpError, route, parse, z, text, email } = require('../../lib/http');
const { signToken, authenticate } = require('../../lib/auth');

const router = express.Router();

const limiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 20,
  skipSuccessfulRequests: true,
  skip: () => env.NODE_ENV === 'test',
  message: { error: { message: 'Terlalu banyak percobaan. Coba lagi dalam 15 menit.' } },
});

const password = z.string().min(8, 'minimal 8 karakter').max(72, 'maksimal 72 karakter');

const session = (user) => ({
  token: signToken(user),
  user: { id: user.id, name: user.name, email: user.email, role: user.role },
});

// Akun staff dan vendor hanya dibuat oleh organizer, admin hanya lewat seed.
const registration = z.object({
  name: text(100, 2),
  email,
  password,
  phone: z.string().trim().max(20).optional(),
  role: z.enum(['pengunjung', 'organizer']).default('pengunjung'),
});

router.post('/register', limiter, route(async (req) => {
  const input = parse(registration, req.body);
  if (await prisma.user.findUnique({ where: { email: input.email } })) {
    throw new HttpError(409, 'Email sudah terdaftar.');
  }
  const { password: plain, ...data } = input;
  const user = await prisma.user.create({
    data: {
      ...data,
      passwordHash: await bcrypt.hash(plain, 12),
      wallet: data.role === 'pengunjung' ? { create: {} } : undefined,
    },
  });
  return session(user);
}, 201));

router.post('/login', limiter, route(async (req) => {
  const input = parse(z.object({ email, password: z.string().min(1).max(72) }), req.body);
  const user = await prisma.user.findUnique({ where: { email: input.email } });
  if (!user || !(await bcrypt.compare(input.password, user.passwordHash))) {
    throw new HttpError(401, 'Email atau password salah.');
  }
  return session(user);
}));

router.get('/me', authenticate, route((req) => req.user));

module.exports = router;
