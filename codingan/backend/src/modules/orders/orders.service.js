const env = require('../../config/env');
const { prisma, transaction, lockUser } = require('../../lib/prisma');
const { HttpError } = require('../../lib/http');
const { newSecret, randomCode } = require('../../lib/codes');
const { endsAt } = require('../events/events.presenter');
const queue = require('./queue.service');
const { findPromo, priceLines } = require('./pricing');
const { randomUUID } = require('node:crypto');

const HELD = ['pending', 'active', 'used'];

/** Naikkan stok terpakai hanya jika masih muat. Satu pernyataan SQL, sehingga tidak bisa oversell. */
const reserveSeats = async (tx, typeId, quantity) =>
  (await tx.$executeRaw`
    UPDATE TicketType SET reserved = reserved + ${quantity}
    WHERE id = ${typeId} AND reserved + ${quantity} <= quota`) === 1;

async function assertWithinLimit(tx, event, userId, adding) {
  const held = await tx.ticket.count({ where: { eventId: event.id, userId, status: { in: HELD } } });
  if (held + adding > event.maxPerUser) {
    throw new HttpError(409, `Maksimal ${event.maxPerUser} tiket per akun. Sudah ada ${held} tiket di akun ini.`);
  }
}

const seatName = (seat) => `${seat.section} baris ${seat.row} kursi ${seat.number}`;

/** Kursi yang diminta pembeli, lengkap dengan harga kategorinya. */
async function findSeats(tx, eventId, wanted) {
  const keys = new Set(wanted.map((s) => `${s.section}:${s.row}:${s.number}`));
  if (keys.size !== wanted.length) throw new HttpError(400, 'Ada kursi yang dipilih dua kali.');
  const seats = await tx.seat.findMany({
    where: { eventId, OR: wanted.map(({ section, row, number }) => ({ section, row, number })) },
    include: { type: true },
  });
  if (seats.length !== wanted.length) throw new HttpError(404, 'Ada kursi yang tidak ada di denah.');
  const taken = seats.find((s) => s.ticketId);
  if (taken) throw new HttpError(409, `Kursi ${seatName(taken)} sudah dipesan orang lain.`);
  return seats;
}

/**
 * Pesanan baru. Tiket tanpa kursi memakai { typeId }, tiket bernomor memakai { eventId, seats }.
 * Kursi diklaim dengan UPDATE bersyarat; jika dua orang berebut, satu pasti kalah dan transaksinya batal utuh.
 */
async function createOrder(user, { typeId, eventId, seats: wantedSeats, holderNames, promoCode }) {
  const quantity = holderNames.length;
  if (wantedSeats && wantedSeats.length !== quantity) throw new HttpError(400, 'Jumlah nama harus sama dengan jumlah kursi.');

  return transaction(async (tx) => {
    await lockUser(tx, user.id);

    const type = typeId ? await tx.ticketType.findUnique({ where: { id: typeId }, include: { event: true } }) : null;
    const event = type ? type.event : await tx.event.findUnique({ where: { id: eventId ?? '' } });
    if (!event || event.status !== 'published') throw new HttpError(404, 'Tiket tidak tersedia.');
    if (event.layout && !wantedSeats) throw new HttpError(400, 'Event ini memakai kursi bernomor. Pilih kursimu dulu.');
    if (!event.layout && !type) throw new HttpError(400, 'Pilih kategori tiket.');

    const now = new Date();
    if (now < event.salesStartAt) throw new HttpError(409, 'Penjualan belum dibuka.');
    if (now > endsAt(event)) throw new HttpError(409, 'Event sudah selesai.');
    await queue.assertAdmitted(tx, event, user.id);

    const open = await tx.order.findFirst({
      where: { userId: user.id, eventId: event.id, status: 'pending', expiresAt: { gt: now } },
    });
    if (open) throw new HttpError(409, 'Selesaikan atau batalkan pesananmu yang masih menunggu bayar.', { code: open.code });

    await assertWithinLimit(tx, event, user.id, quantity);

    const seats = wantedSeats ? await findSeats(tx, event.id, wantedSeats) : [];
    // Satu baris per tiket: kategori dan harganya.
    const lines = wantedSeats ? seats.map((seat) => ({ typeId: seat.typeId, price: seat.type.price, seat })) : holderNames.map(() => ({ typeId: type.id, price: type.price }));

    const perType = new Map();
    for (const line of lines) perType.set(line.typeId, (perType.get(line.typeId) ?? 0) + 1);
    for (const [id, count] of [...perType].sort(([a], [b]) => (a < b ? -1 : 1))) {
      if (!(await reserveSeats(tx, id, count))) throw new HttpError(409, 'Tiket kategori ini tidak cukup lagi.');
    }

    const promo = await findPromo(tx, event.id, promoCode);
    if (promo) {
      const taken = await tx.$executeRaw`UPDATE Promo SET used = used + 1 WHERE id = ${promo.id} AND used < quota`;
      if (!taken) throw new HttpError(409, 'Kuota kode promo sudah habis.');
    }

    const tickets = lines.map((line, i) => ({ id: randomUUID(), line, holderName: holderNames[i] }));
    const order = await tx.order.create({
      data: {
        code: randomCode('ST'),
        userId: user.id,
        eventId: event.id,
        promoId: promo?.id,
        ...priceLines(lines.map((l) => l.price), promo),
        expiresAt: new Date(Date.now() + env.ORDER_HOLD_MINUTES * 60_000),
        tickets: {
          create: tickets.map(({ id, line, holderName }) => ({
            id, eventId: event.id, typeId: line.typeId, userId: user.id, holderName, secret: newSecret(),
          })),
        },
      },
    });

    for (const { id, line } of [...tickets].filter((t) => t.line.seat).sort((a, b) => (a.line.seat.id < b.line.seat.id ? -1 : 1))) {
      const claimed = await tx.$executeRaw`UPDATE Seat SET ticketId = ${id} WHERE id = ${line.seat.id} AND ticketId IS NULL`;
      if (claimed !== 1) throw new HttpError(409, `Kursi ${seatName(line.seat)} baru saja dipesan orang lain.`);
    }
    await tx.queueEntry.deleteMany({ where: { eventId: event.id, userId: user.id } });
    return order;
  });
}

/** Lepas stok dan kuota promo dari pesanan yang belum dibayar. Aman dipanggil berkali-kali. */
async function releaseOrder(orderId) {
  return transaction(async (tx) => {
    const { count } = await tx.order.updateMany({
      where: { id: orderId, status: 'pending' },
      data: { status: 'expired' },
    });
    if (!count) return false;
    const order = await tx.order.findUnique({ where: { id: orderId }, include: { tickets: true } });
    for (const ticket of order.tickets) {
      await tx.ticketType.update({ where: { id: ticket.typeId }, data: { reserved: { decrement: 1 } } });
    }
    await tx.ticket.updateMany({ where: { orderId }, data: { status: 'void' } });
    // Kursi kembali dijual.
    await tx.seat.updateMany({ where: { ticketId: { in: order.tickets.map((t) => t.id) } }, data: { ticketId: null } });
    if (order.promoId) await tx.promo.update({ where: { id: order.promoId }, data: { used: { decrement: 1 } } });
    return true;
  });
}

async function expireStaleOrders() {
  const stale = await prisma.order.findMany({
    where: { status: 'pending', expiresAt: { lt: new Date() } },
    select: { id: true },
    take: 200,
  });
  for (const { id } of stale) await releaseOrder(id);
  return stale.length;
}

module.exports = { createOrder, releaseOrder, expireStaleOrders, reserveSeats, assertWithinLimit, findSeats };
