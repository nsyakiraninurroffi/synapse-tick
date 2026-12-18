/**
 * Semua perubahan "uang masuk" lewat sini. Setiap fungsi settle bersifat idempoten:
 * webhook yang terkirim dua kali tidak menghasilkan tiket atau saldo ganda.
 */
const env = require('../../config/env');
const { prisma, transaction } = require('../../lib/prisma');
const { HttpError } = require('../../lib/http');
const { reserveSeats } = require('../orders/orders.service');
const { credit } = require('../wallet/wallet.service');
const midtrans = require('./midtrans');

/** Bayar setelah waktu habis: pakai lagi kursinya jika masih ada, kalau tidak kembalikan ke saldo. */
async function settleLate(tx, order, method) {
  const { layout } = await tx.event.findUnique({ where: { id: order.eventId }, select: { layout: true } });
  // Kursi bernomor sudah dilepas saat pesanan kedaluwarsa dan mungkin sudah dibeli orang lain, jadi langsung kembalikan dana.
  if (!layout && (await reserveSeats(tx, order.tickets[0].typeId, order.tickets.length))) {
    await tx.order.update({ where: { id: order.id }, data: { status: 'paid', paidAt: new Date(), paymentMethod: method } });
    await tx.ticket.updateMany({ where: { orderId: order.id }, data: { status: 'active' } });
    return 'paid';
  }
  await tx.order.update({ where: { id: order.id }, data: { status: 'refunded', paymentMethod: method } });
  await credit(tx, order.userId, order.total, 'refund', `Pengembalian dana ${order.code} (tiket habis)`);
  return 'refunded';
}

async function settleOrder(code, method) {
  return transaction(async (tx) => {
    await tx.$queryRaw`SELECT id FROM \`Order\` WHERE code = ${code} FOR UPDATE`;
    const order = await tx.order.findUnique({ where: { code }, include: { tickets: true } });
    if (!order) return null;
    if (order.status === 'expired') return settleLate(tx, order, method);
    if (order.status !== 'pending') return order.status;
    await tx.order.update({ where: { id: order.id }, data: { status: 'paid', paidAt: new Date(), paymentMethod: method } });
    await tx.ticket.updateMany({ where: { orderId: order.id }, data: { status: 'active' } });
    return 'paid';
  });
}

async function settleTopUp(code) {
  return transaction(async (tx) => {
    const { count } = await tx.topUp.updateMany({ where: { code, paidAt: null }, data: { paidAt: new Date() } });
    if (!count) return;
    const topUp = await tx.topUp.findUnique({ where: { code } });
    await credit(tx, topUp.userId, topUp.amount, 'topup', `Isi saldo ${code}`);
  });
}

const isTopUp = (code) => code.startsWith('TU-');
const settle = (code, method) => (isTopUp(code) ? settleTopUp(code) : settleOrder(code, method));

async function startPayment({ kind, record, user }) {
  if (env.PAYMENT_MODE === 'simulator') {
    await settle(record.code, 'simulator');
    return { mode: 'simulator', status: 'paid' };
  }
  let token = record.snapToken;
  if (!token) {
    token = await midtrans.createSnapToken({ orderId: record.code, amount: record.total ?? record.amount, user });
    const model = kind === 'order' ? prisma.order : prisma.topUp;
    await model.update({ where: { code: record.code }, data: { snapToken: token } });
  }
  return { mode: 'midtrans', status: 'pending', snapToken: token };
}

/** Terapkan status Midtrans (dari webhook bertanda tangan atau dari API status). */
async function applyGatewayStatus(payload) {
  const { order_id: code, transaction_status: status, fraud_status: fraud, gross_amount: gross } = payload;
  if (!code) return;
  const record = isTopUp(code)
    ? await prisma.topUp.findUnique({ where: { code } })
    : await prisma.order.findUnique({ where: { code } });
  if (!record) return;

  const paid = status === 'settlement' || (status === 'capture' && fraud !== 'challenge' && fraud !== 'deny');
  if (paid) {
    if (Math.round(Number(gross)) !== (record.total ?? record.amount)) {
      throw new HttpError(400, 'Nominal pembayaran tidak cocok.');
    }
    await settle(code, payload.payment_type || 'midtrans');
  } else if (!isTopUp(code) && ['deny', 'cancel', 'expire'].includes(status)) {
    await require('../orders/orders.service').releaseOrder(record.id);
  }
}

async function syncFromGateway(code) {
  if (env.PAYMENT_MODE !== 'midtrans') return;
  await applyGatewayStatus(await midtrans.fetchStatus(code));
}

module.exports = { settleOrder, settleTopUp, startPayment, applyGatewayStatus, syncFromGateway };
