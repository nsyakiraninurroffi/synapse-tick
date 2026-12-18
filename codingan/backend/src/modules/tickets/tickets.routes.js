const express = require('express');
const { prisma, transaction, lockUser } = require('../../lib/prisma');
const { HttpError, route, parse, z, email } = require('../../lib/http');
const { authenticate } = require('../../lib/auth');
const { ticketCode, newSecret } = require('../../lib/codes');
const { assertWithinLimit } = require('../orders/orders.service');

const router = express.Router();
router.use(authenticate);

const include = {
  event: {
    select: {
      id: true, title: true, startsAt: true, doorsAt: true, venue: true, city: true,
      address: true, posterUrl: true, terms: true, status: true, minAge: true,
    },
  },
  type: { select: { name: true, color: true, price: true, benefits: true } },
  order: { select: { code: true, userId: true } },
  seat: { select: { section: true, row: true, number: true } },
};

// Secret tiket tidak pernah dikirim ke pembeli.
const present = ({ secret, userId, orderId, typeId, eventId, order, ...ticket }, viewerId) => ({
  ...ticket,
  orderCode: order.userId === viewerId ? order.code : null,
});

async function ownTicket(req) {
  const ticket = await prisma.ticket.findUnique({ where: { id: req.params.id }, include });
  if (!ticket || ticket.userId !== req.user.id) throw new HttpError(404, 'Tiket tidak ditemukan.');
  return ticket;
}

router.get('/', route(async (req) => {
  const tickets = await prisma.ticket.findMany({
    where: { userId: req.user.id, status: { in: ['active', 'used'] } },
    include,
    orderBy: { event: { startsAt: 'asc' } },
  });
  return tickets.map((t) => present(t, req.user.id));
}));

router.get('/:id', route(async (req) => present(await ownTicket(req), req.user.id)));

router.get('/:id/code', route(async (req, res) => {
  const ticket = await ownTicket(req);
  if (ticket.status !== 'active') throw new HttpError(409, 'Tiket ini tidak aktif.');
  res.set('Cache-Control', 'no-store');
  return ticketCode(ticket);
}));

/** Transfer resmi: pemegang berganti dan secret baru, sehingga QR lama mati. */
router.post('/:id/transfer', route(async (req) => {
  const input = parse(z.object({ email }), req.body);
  const recipient = await prisma.user.findUnique({ where: { email: input.email } });
  if (!recipient || recipient.role !== 'pengunjung') {
    throw new HttpError(404, 'Penerima harus sudah punya akun pengunjung SynapseTick.');
  }
  if (recipient.id === req.user.id) throw new HttpError(400, 'Tiket ini sudah milikmu.');

  await transaction(async (tx) => {
    await lockUser(tx, recipient.id);
    const ticket = await tx.ticket.findUnique({ where: { id: req.params.id }, include: { event: true } });
    if (!ticket || ticket.userId !== req.user.id) throw new HttpError(404, 'Tiket tidak ditemukan.');
    if (ticket.event.startsAt < new Date()) throw new HttpError(409, 'Transfer ditutup saat event dimulai.');
    await assertWithinLimit(tx, ticket.event, recipient.id, 1);
    const { count } = await tx.ticket.updateMany({
      where: { id: ticket.id, userId: req.user.id, status: 'active' },
      data: { userId: recipient.id, holderName: recipient.name, secret: newSecret() },
    });
    if (!count) throw new HttpError(409, 'Hanya tiket aktif yang bisa ditransfer.');
  });
  return { to: recipient.name };
}));

module.exports = router;
