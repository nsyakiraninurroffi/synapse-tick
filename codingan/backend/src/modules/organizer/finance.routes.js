const express = require('express');
const { prisma, transaction, lockUser } = require('../../lib/prisma');
const { HttpError, route, parse, z, text } = require('../../lib/http');
const { ownEvent } = require('./ownership');

const router = express.Router();

/** Saldo organizer = penjualan lunas setelah diskon, dikurangi pencairan yang diajukan atau disetujui. */
async function balanceOf(db, organizerId) {
  const [sales, payouts] = await Promise.all([
    db.order.aggregate({ where: { status: 'paid', event: { organizerId } }, _sum: { subtotal: true, discount: true } }),
    db.payout.groupBy({ by: ['status'], where: { organizerId }, _sum: { amount: true } }),
  ]);
  const sumOf = (status) => payouts.find((p) => p.status === status)?._sum.amount ?? 0;
  const earned = (sales._sum.subtotal ?? 0) - (sales._sum.discount ?? 0);
  const pending = sumOf('pending');
  const paidOut = sumOf('approved');
  return { earned, pending, paidOut, available: earned - pending - paidOut };
}

router.get('/finance', route(async (req) => ({
  ...(await balanceOf(prisma, req.user.id)),
  payouts: await prisma.payout.findMany({ where: { organizerId: req.user.id }, orderBy: { createdAt: 'desc' } }),
})));

const payout = z.object({
  amount: z.coerce.number().int().min(100_000, 'minimal Rp100.000'),
  bankName: text(60, 2),
  accountNumber: z.string().trim().regex(/^\d{5,30}$/, 'hanya angka, 5-30 digit'),
  accountName: text(100, 3),
});

router.post('/payouts', route(async (req) => {
  const data = parse(payout, req.body);
  return transaction(async (tx) => {
    await lockUser(tx, req.user.id);
    const { available } = await balanceOf(tx, req.user.id);
    if (data.amount > available) throw new HttpError(409, 'Nominal melebihi saldo yang bisa dicairkan.');
    return tx.payout.create({ data: { ...data, organizerId: req.user.id } });
  });
}, 201));

router.get('/events/:id/analytics', route(async (req) => {
  const event = await ownEvent(req, { ticketTypes: { orderBy: { sortOrder: 'asc' } } });
  const eventId = event.id;
  const since = new Date(Date.now() - 13 * 24 * 60 * 60 * 1000);
  since.setHours(0, 0, 0, 0);

  const [orders, tickets, scans, booths] = await Promise.all([
    prisma.order.findMany({
      where: { eventId, status: 'paid' },
      select: { subtotal: true, discount: true, paidAt: true, _count: { select: { tickets: true } } },
    }),
    prisma.ticket.findMany({ where: { eventId, status: { in: ['active', 'used'] } }, select: { typeId: true, status: true } }),
    prisma.gateScan.groupBy({ by: ['result'], where: { eventId }, _count: true }),
    prisma.boothSale.groupBy({ by: ['boothId'], where: { booth: { eventId } }, _sum: { total: true }, _count: true }),
  ]);
  const boothNames = await prisma.booth.findMany({ where: { eventId }, select: { id: true, name: true } });

  const dayKey = (d) => d.toLocaleDateString('en-CA', { timeZone: 'Asia/Jakarta' });
  const daily = Array.from({ length: 14 }, (_, i) => ({ date: dayKey(new Date(since.getTime() + i * 86_400_000)), tickets: 0 }));
  for (const order of orders) {
    const day = order.paidAt && daily.find((d) => d.date === dayKey(order.paidAt));
    if (day) day.tickets += order._count.tickets;
  }

  return {
    event: { id: eventId, title: event.title, startsAt: event.startsAt },
    revenue: orders.reduce((sum, o) => sum + o.subtotal - o.discount, 0),
    ticketsSold: tickets.length,
    capacity: event.ticketTypes.reduce((sum, t) => sum + t.quota, 0),
    checkedIn: tickets.filter((t) => t.status === 'used').length,
    byType: event.ticketTypes.map((t) => ({
      name: t.name,
      quota: t.quota,
      sold: tickets.filter((x) => x.typeId === t.id).length,
    })),
    daily,
    scans: scans.map((s) => ({ result: s.result, count: s._count })),
    booths: booths.map((b) => ({
      name: boothNames.find((n) => n.id === b.boothId)?.name ?? '-',
      total: b._sum.total ?? 0,
      count: b._count,
    })),
  };
}));

module.exports = router;
