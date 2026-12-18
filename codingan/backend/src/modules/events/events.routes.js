const express = require('express');
const { prisma } = require('../../lib/prisma');
const { HttpError, route, parse, z } = require('../../lib/http');
const { authenticate } = require('../../lib/auth');
const { presentEvent } = require('./events.presenter');
const queue = require('../orders/queue.service');

const router = express.Router();
const include = { ticketTypes: true, organizer: { select: { name: true } } };

const filters = z.object({
  q: z.string().trim().max(80).optional(),
  city: z.string().trim().max(80).optional(),
  category: z.enum(['konser', 'festival', 'olahraga', 'teater', 'seminar', 'lainnya']).optional(),
});

router.get('/', route(async (req) => {
  const { q, city, category } = parse(filters, req.query);
  const events = await prisma.event.findMany({
    where: {
      status: 'published',
      startsAt: { gte: new Date(Date.now() - 6 * 60 * 60 * 1000) },
      ...(category && { category }),
      ...(city && { city }),
      ...(q && { OR: [{ title: { contains: q } }, { venue: { contains: q } }, { city: { contains: q } }] }),
    },
    include,
    orderBy: { startsAt: 'asc' },
    take: 60,
  });
  return events.map(presentEvent);
}));

router.get('/:id', route(async (req) => {
  const event = await prisma.event.findUnique({ where: { id: req.params.id }, include });
  if (!event || event.status === 'draft') throw new HttpError(404, 'Event tidak ditemukan.');
  return presentEvent(event);
}));

/** Denah dan kursi yang sudah terjual, cukup untuk menggambar pemilih kursi. */
router.get('/:id/seats', route(async (req) => {
  const event = await prisma.event.findUnique({ where: { id: req.params.id }, select: { id: true, status: true, layout: true } });
  if (!event || event.status === 'draft' || !event.layout) throw new HttpError(404, 'Event ini tidak memakai kursi bernomor.');
  const [taken, left] = await Promise.all([
    prisma.seat.findMany({ where: { eventId: event.id, ticketId: { not: null } }, select: { section: true, row: true, number: true } }),
    prisma.seat.groupBy({ by: ['section'], where: { eventId: event.id, ticketId: null }, _count: { _all: true } }),
  ]);
  const available = Object.fromEntries(left.map((l) => [l.section, l._count._all]));
  return {
    layout: event.layout,
    available,
    taken: taken.map((s) => `${s.section}:${s.row}:${s.number}`),
  };
}));

router.post('/:id/queue', authenticate, route((req) => queue.join(req.params.id, req.user.id)));

module.exports = router;
