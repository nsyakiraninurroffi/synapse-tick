const express = require('express');
const { prisma } = require('../../lib/prisma');
const { route, parse, z } = require('../../lib/http');
const { requireRole } = require('../../lib/auth');
const gate = require('./gate.service');

const router = express.Router();
router.use(requireRole('staff', 'organizer'));

router.get('/events', route((req) =>
  prisma.event.findMany({
    where: {
      status: 'published',
      startsAt: { gte: new Date(Date.now() - 24 * 60 * 60 * 1000) },
      ...(req.user.role === 'organizer' ? { organizerId: req.user.id } : { staff: { some: { userId: req.user.id } } }),
    },
    select: { id: true, title: true, venue: true, startsAt: true },
    orderBy: { startsAt: 'asc' },
  })));

router.post('/scan', route(async (req) => {
  const input = parse(z.object({ eventId: z.string(), code: z.string().min(1).max(200) }), req.body);
  await gate.assertGateAccess(req.user, input.eventId);
  return gate.admit({ ...input, staffId: req.user.id });
}));

router.get('/events/:id/stats', route(async (req) => {
  await gate.assertGateAccess(req.user, req.params.id);
  return gate.stats(req.params.id);
}));

/** Unduhan untuk mode offline. Berisi secret, jadi hanya untuk petugas event tersebut. */
router.get('/events/:id/manifest', route(async (req, res) => {
  await gate.assertGateAccess(req.user, req.params.id);
  const tickets = await prisma.ticket.findMany({
    where: { eventId: req.params.id, status: { in: ['active', 'used'] } },
    include: { type: { select: { name: true } } },
  });
  res.set('Cache-Control', 'no-store');
  return {
    downloadedAt: new Date(),
    tickets: tickets.map((t) => ({ id: t.id, secret: t.secret, holderName: t.holderName, type: t.type.name, status: t.status })),
  };
}));

router.post('/sync', route(async (req) => {
  const input = parse(
    z.object({
      eventId: z.string(),
      scans: z.array(z.object({ code: z.string().max(200), scannedAt: z.coerce.date() })).max(2000),
    }),
    req.body,
  );
  await gate.assertGateAccess(req.user, input.eventId);

  const results = [];
  for (const scan of [...input.scans].sort((a, b) => a.scannedAt - b.scannedAt)) {
    const age = Date.now() - scan.scannedAt.getTime();
    // Jam perangkat yang meleset jauh ditolak agar kode lama tidak bisa dipakai dengan tanggal mundur.
    const at = age < -60_000 || age > 48 * 60 * 60 * 1000 ? new Date() : scan.scannedAt;
    const outcome = await gate.admit({ eventId: input.eventId, staffId: req.user.id, code: scan.code, at, offline: true });
    results.push({ code: scan.code, result: outcome.result });
  }
  return { results };
}));

module.exports = router;
