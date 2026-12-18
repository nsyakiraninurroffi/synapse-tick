const express = require('express');
const { prisma } = require('../../lib/prisma');
const { HttpError, route, parse, z, text } = require('../../lib/http');
const { authenticate } = require('../../lib/auth');
const orders = require('./orders.service');
const payments = require('../payments/payments.service');
const { findPromo, priceLines } = require('./pricing');

const router = express.Router();
router.use(authenticate);

const include = {
  event: { select: { id: true, title: true, startsAt: true, venue: true, city: true, posterUrl: true } },
  tickets: {
    select: {
      id: true, holderName: true, status: true,
      type: { select: { name: true, price: true } },
      seat: { select: { section: true, row: true, number: true } },
    },
  },
};

async function ownOrder(req) {
  const order = await prisma.order.findUnique({ where: { code: req.params.code }, include });
  if (!order || order.userId !== req.user.id) throw new HttpError(404, 'Pesanan tidak ditemukan.');
  if (order.status === 'pending' && order.expiresAt < new Date()) {
    await orders.releaseOrder(order.id);
    return prisma.order.findUnique({ where: { id: order.id }, include });
  }
  return order;
}

const present = ({ snapToken, userId, promoId, ...order }) => order;

const seatInput = z.object({ section: z.string().min(1).max(8), row: z.number().int().min(1), number: z.number().int().min(1) });
const promoInput = z.string().max(30).optional();

router.post('/quote', route(async (req) => {
  const input = parse(
    z.object({
      typeId: z.string().optional(),
      quantity: z.number().int().min(1).max(10).optional(),
      eventId: z.string().optional(),
      seats: z.array(seatInput).min(1).max(10).optional(),
      promoCode: promoInput,
    }),
    req.body,
  );
  if (input.seats) {
    const seats = await orders.findSeats(prisma, input.eventId ?? '', input.seats);
    return priceLines(seats.map((s) => s.type.price), await findPromo(prisma, input.eventId, input.promoCode));
  }
  const type = await prisma.ticketType.findUnique({ where: { id: input.typeId ?? '' } });
  if (!type || !input.quantity) throw new HttpError(404, 'Tiket tidak tersedia.');
  return priceLines(Array(input.quantity).fill(type.price), await findPromo(prisma, type.eventId, input.promoCode));
}));

router.post('/', route(async (req) => {
  const input = parse(
    z.object({
      typeId: z.string().optional(),
      eventId: z.string().optional(),
      seats: z.array(seatInput).min(1).max(10).optional(),
      holderNames: z.array(text(100, 2)).min(1, 'isi minimal satu nama').max(10),
      promoCode: promoInput,
    }),
    req.body,
  );
  const order = await orders.createOrder(req.user, input);
  // Tiket gratis tidak perlu pembayaran.
  if (order.total === 0) await payments.settleOrder(order.code, 'gratis');
  return { code: order.code, total: order.total };
}, 201));

router.get('/', route(async (req) => {
  const list = await prisma.order.findMany({ where: { userId: req.user.id }, include, orderBy: { createdAt: 'desc' } });
  return list.map(present);
}));

router.get('/:code', route(async (req) => present(await ownOrder(req))));

router.post('/:code/pay', route(async (req) => {
  const order = await ownOrder(req);
  if (order.status !== 'pending') throw new HttpError(409, 'Pesanan ini sudah tidak menunggu pembayaran.');
  return payments.startPayment({ kind: 'order', record: order, user: req.user });
}));

/** Tanya status langsung ke Midtrans; dipakai saat webhook tidak bisa menjangkau server (localhost). */
router.post('/:code/sync', route(async (req) => {
  await ownOrder(req);
  await payments.syncFromGateway(req.params.code);
  return present(await ownOrder(req));
}));

router.post('/:code/cancel', route(async (req) => {
  const order = await ownOrder(req);
  if (!(await orders.releaseOrder(order.id))) throw new HttpError(409, 'Pesanan ini tidak bisa dibatalkan.');
}));

module.exports = router;
