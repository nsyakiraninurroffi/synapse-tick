const express = require('express');
const { prisma } = require('../../lib/prisma');
const { HttpError, route, parse, z } = require('../../lib/http');
const { requireRole } = require('../../lib/auth');

const router = express.Router();
router.use(requireRole('admin'));

router.get('/overview', route(async () => {
  const [sales, users, events, payouts, recentUsers] = await Promise.all([
    prisma.order.aggregate({ where: { status: 'paid' }, _sum: { total: true, fee: true }, _count: true }),
    prisma.user.groupBy({ by: ['role'], _count: true }),
    prisma.event.count({ where: { status: 'published' } }),
    prisma.payout.findMany({ include: { organizer: { select: { name: true, email: true } } }, orderBy: { createdAt: 'desc' } }),
    prisma.user.findMany({
      orderBy: { createdAt: 'desc' },
      take: 20,
      select: { id: true, name: true, email: true, role: true, createdAt: true },
    }),
  ]);
  return {
    gmv: sales._sum.total ?? 0,
    platformFee: sales._sum.fee ?? 0,
    paidOrders: sales._count,
    publishedEvents: events,
    users: users.map((u) => ({ role: u.role, count: u._count })),
    payouts,
    recentUsers,
  };
}));

router.post('/payouts/:id', route(async (req) => {
  const input = parse(z.object({ action: z.enum(['approve', 'reject']), note: z.string().trim().max(200).optional() }), req.body);
  const { count } = await prisma.payout.updateMany({
    where: { id: req.params.id, status: 'pending' },
    data: { status: input.action === 'approve' ? 'approved' : 'rejected', note: input.note || null, processedAt: new Date() },
  });
  if (!count) throw new HttpError(409, 'Pengajuan ini sudah diproses.');
}));

module.exports = router;
