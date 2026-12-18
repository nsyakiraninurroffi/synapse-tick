const express = require('express');
const { prisma, transaction } = require('../../lib/prisma');
const { HttpError, route, parse, z, text, rupiah } = require('../../lib/http');
const { releaseOrder } = require('../orders/orders.service');
const { credit } = require('../wallet/wallet.service');
const { ownEvent } = require('./ownership');

const router = express.Router();

const optional = (max) => z.string().trim().max(max).optional().transform((v) => v || null);

const ticketType = z.object({
  id: z.string().optional(),
  name: text(60, 2),
  description: optional(255),
  price: rupiah,
  quota: z.coerce.number().int().min(1, 'minimal 1').max(200_000),
  benefits: z.array(text(80)).max(8).default([]),
  color: z.string().regex(/^#[0-9a-fA-F]{6}$/).default('#e4572e'),
});

const eventInput = z
  .object({
    title: text(150, 4),
    tagline: optional(200),
    description: text(5000, 20),
    category: z.enum(['konser', 'festival', 'olahraga', 'teater', 'seminar', 'lainnya']),
    lineup: z.array(text(80)).max(40).default([]),
    venue: text(150, 3),
    city: text(80, 3),
    address: optional(255),
    startsAt: z.coerce.date(),
    doorsAt: z.coerce.date().nullable().optional(),
    salesStartAt: z.coerce.date(),
    posterUrl: z
      .string()
      .trim()
      .max(500)
      .refine((v) => v === '' || v.startsWith('/') || v.startsWith('https://'), 'harus berupa URL https')
      .optional()
      .transform((v) => v || null),
    terms: optional(5000),
    minAge: z.coerce.number().int().min(0).max(30).nullable().optional(),
    maxPerUser: z.coerce.number().int().min(1).max(10).default(4),
    queueEnabled: z.boolean().default(false),
    ticketTypes: z.array(ticketType).min(1, 'minimal satu kategori tiket').max(12),
  })
  .refine((v) => v.salesStartAt < v.startsAt, 'penjualan harus dibuka sebelum event dimulai');

const include = { ticketTypes: { orderBy: { sortOrder: 'asc' } } };

router.get('/events', route((req) =>
  prisma.event.findMany({ where: { organizerId: req.user.id }, include, orderBy: { startsAt: 'desc' } })));

router.get('/events/:id', route((req) => ownEvent(req, include)));

router.post('/events', route(async (req) => {
  const { ticketTypes, ...data } = parse(eventInput, req.body);
  if (data.startsAt < new Date()) throw new HttpError(422, 'Tanggal event harus di masa depan.');
  return prisma.event.create({
    data: {
      ...data,
      organizerId: req.user.id,
      ticketTypes: { create: ticketTypes.map(({ id, ...t }, sortOrder) => ({ ...t, sortOrder })) },
    },
    include,
  });
}, 201));

router.put('/events/:id', route(async (req) => {
  const current = await ownEvent(req, include);
  if (current.status === 'cancelled') throw new HttpError(409, 'Event yang dibatalkan tidak bisa diubah.');
  const { ticketTypes, ...data } = parse(eventInput, req.body);

  await transaction(async (tx) => {
    await tx.event.update({ where: { id: current.id }, data });
    const keep = new Set(ticketTypes.map((t) => t.id).filter(Boolean));
    for (const type of current.ticketTypes.filter((t) => !keep.has(t.id))) {
      if (await tx.ticket.count({ where: { typeId: type.id } })) {
        throw new HttpError(409, `Kategori "${type.name}" sudah punya pesanan dan tidak bisa dihapus.`);
      }
      await tx.ticketType.delete({ where: { id: type.id } });
    }
    for (const [sortOrder, { id, ...type }] of ticketTypes.entries()) {
      if (!id) {
        await tx.ticketType.create({ data: { ...type, sortOrder, eventId: current.id } });
        continue;
      }
      // Kuota tidak boleh turun di bawah jumlah yang sudah dipesan.
      const { count } = await tx.ticketType.updateMany({
        where: { id, eventId: current.id, reserved: { lte: type.quota } },
        data: { ...type, sortOrder },
      });
      if (!count) throw new HttpError(409, `Kuota "${type.name}" lebih kecil dari tiket yang sudah dipesan.`);
    }
  });
  return ownEvent(req, include);
}));

router.post('/events/:id/publish', route(async (req) => {
  const event = await ownEvent(req);
  if (event.status === 'cancelled') throw new HttpError(409, 'Event sudah dibatalkan.');
  const { published } = parse(z.object({ published: z.boolean() }), req.body);
  await prisma.event.update({ where: { id: event.id }, data: { status: published ? 'published' : 'draft' } });
}));

/** Batalkan event: tiket hangus dan uang pembeli kembali ke saldo. */
router.post('/events/:id/cancel', route(async (req) => {
  const event = await ownEvent(req);
  await prisma.event.update({ where: { id: event.id }, data: { status: 'cancelled' } });

  const pending = await prisma.order.findMany({ where: { eventId: event.id, status: 'pending' } });
  for (const order of pending) await releaseOrder(order.id);

  const paid = await prisma.order.findMany({ where: { eventId: event.id, status: 'paid' } });
  let refunded = 0;
  for (const order of paid) {
    await transaction(async (tx) => {
      const { count } = await tx.order.updateMany({ where: { id: order.id, status: 'paid' }, data: { status: 'refunded' } });
      if (!count) return;
      await tx.ticket.updateMany({ where: { orderId: order.id }, data: { status: 'void' } });
      if (order.total > 0) await credit(tx, order.userId, order.total, 'refund', `Event batal: ${event.title}`);
      refunded += 1;
    });
  }
  return { refundedOrders: refunded };
}));

module.exports = router;
