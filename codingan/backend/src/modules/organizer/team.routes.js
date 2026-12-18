/** Promo, petugas gate, dan booth vendor per event. */
const express = require('express');
const bcrypt = require('bcryptjs');
const { prisma } = require('../../lib/prisma');
const { HttpError, route, parse, z, text, email, rupiah } = require('../../lib/http');
const { ownEvent } = require('./ownership');

const router = express.Router();

router.get('/events/:id/promos', route(async (req) => {
  const event = await ownEvent(req);
  return prisma.promo.findMany({ where: { eventId: event.id }, orderBy: { code: 'asc' } });
}));

const promo = z
  .object({
    code: z.string().trim().toUpperCase().regex(/^[A-Z0-9]{3,20}$/, '3-20 huruf atau angka'),
    type: z.enum(['percent', 'fixed']),
    value: rupiah.min(1),
    quota: z.coerce.number().int().min(1).max(100_000),
    endsAt: z.coerce.date(),
  })
  .refine((v) => v.type !== 'percent' || v.value <= 100, 'diskon persen maksimal 100');

router.post('/events/:id/promos', route(async (req) => {
  const event = await ownEvent(req);
  const data = parse(promo, req.body);
  const exists = await prisma.promo.findUnique({ where: { eventId_code: { eventId: event.id, code: data.code } } });
  if (exists) throw new HttpError(409, 'Kode ini sudah ada untuk event tersebut.');
  return prisma.promo.create({ data: { ...data, eventId: event.id } });
}, 201));

router.patch('/events/:id/promos/:promoId', route(async (req) => {
  const event = await ownEvent(req);
  const { active } = parse(z.object({ active: z.boolean() }), req.body);
  await prisma.promo.updateMany({ where: { id: req.params.promoId, eventId: event.id }, data: { active } });
}));

const account = z.object({ name: text(100, 2), email, password: z.string().min(8, 'minimal 8 karakter').max(72).optional() });

/** Pakai akun tim yang sudah ada, atau buat baru dengan password sementara dari organizer. */
async function teamAccount(input, role) {
  const existing = await prisma.user.findUnique({ where: { email: input.email } });
  if (existing) {
    if (existing.role !== role) throw new HttpError(409, `Email ini sudah dipakai akun ${existing.role}.`);
    return existing;
  }
  if (!input.password) throw new HttpError(422, 'Isi password sementara untuk akun baru.');
  return prisma.user.create({
    data: { name: input.name, email: input.email, role, passwordHash: await bcrypt.hash(input.password, 12) },
  });
}

router.get('/events/:id/staff', route(async (req) => {
  const event = await ownEvent(req);
  const rows = await prisma.eventStaff.findMany({
    where: { eventId: event.id },
    include: { user: { select: { id: true, name: true, email: true } } },
  });
  return rows.map((r) => r.user);
}));

router.post('/events/:id/staff', route(async (req) => {
  const event = await ownEvent(req);
  const user = await teamAccount(parse(account, req.body), 'staff');
  await prisma.eventStaff.upsert({
    where: { eventId_userId: { eventId: event.id, userId: user.id } },
    update: {},
    create: { eventId: event.id, userId: user.id },
  });
}, 201));

router.delete('/events/:id/staff/:userId', route(async (req) => {
  const event = await ownEvent(req);
  await prisma.eventStaff.deleteMany({ where: { eventId: event.id, userId: req.params.userId } });
}));

router.get('/events/:id/booths', route(async (req) => {
  const event = await ownEvent(req);
  return prisma.booth.findMany({
    where: { eventId: event.id },
    include: { owner: { select: { name: true, email: true } } },
  });
}));

router.post('/events/:id/booths', route(async (req) => {
  const event = await ownEvent(req);
  const input = parse(account.extend({ boothName: text(100, 2) }), req.body);
  const user = await teamAccount(input, 'vendor');
  return prisma.booth.create({ data: { eventId: event.id, ownerId: user.id, name: input.boothName } });
}, 201));

module.exports = router;
