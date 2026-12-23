/**
 * Satu-satunya tempat yang mengubah status pembayaran.
 * Dipakai oleh konfirmasi simulasi, webhook Midtrans, dan pengecekan status ke Midtrans
 * (perlu karena webhook Midtrans tidak bisa menjangkau localhost).
 */
const prisma = require('../config/prisma');
const { generateDynamicQRToken } = require('../utils/crypto.utils');
const { sendTicketReceipt } = require('../utils/emailService');
const { sendTicketPurchaseWhatsApp } = require('../utils/whatsappService');
const { checkTransactionStatus, isMidtransActive } = require('../utils/midtrans');
const { settleTransactionSplit } = require('./billing.service');

/** Tiket milik satu pesanan: dibuat sejak pesanan ini sampai pesanan berikutnya untuk event yang sama. */
const ticketsOfOrder = async (transaction) => {
  const next = await prisma.transaction.findFirst({
    where: {
      userId: transaction.userId,
      eventId: transaction.eventId,
      tipeTransaksi: 'beli_tiket',
      createdAt: { gt: transaction.createdAt },
    },
    orderBy: { createdAt: 'asc' },
    select: { createdAt: true },
  });
  return {
    userId: transaction.userId,
    eventId: transaction.eventId,
    status: 'booking',
    createdAt: { gte: transaction.createdAt, ...(next && { lt: next.createdAt }) },
  };
};

const failTransaction = async (transaction) => {
  const claim = await prisma.transaction.updateMany({
    where: { id: transaction.id, status: 'pending' },
    data: { status: 'failed' },
  });
  if (claim.count && transaction.tipeTransaksi === 'beli_tiket') {
    await prisma.ticket.updateMany({ where: await ticketsOfOrder(transaction), data: { status: 'expired' } });
  }
};

const sendReceipts = (transaction, tickets) => {
  if (!tickets.length) return;
  setImmediate(async () => {
    try {
      const user = await prisma.user.findUnique({
        where: { id: transaction.userId },
        select: { id: true, nama: true, email: true, noHp: true },
      });
      if (!user) return;
      for (const ticket of tickets) {
        await sendTicketReceipt({ ticket: { id: ticket.id, qrToken: ticket.qrToken }, event: ticket.event, seat: ticket.seat, user, transaction });
        try {
          await sendTicketPurchaseWhatsApp({ ticket: { id: ticket.id }, event: ticket.event, seat: ticket.seat, user });
        } catch (waErr) {
          console.warn('[WhatsApp] Failed to send ticket purchase notice:', waErr.message);
        }
      }
    } catch (emailErr) {
      console.error('[Email] Failed:', emailErr.message);
    }
  });
};

/**
 * Tandai lunas dan jalankan akibatnya, tepat satu kali.
 * Mengembalikan daftar tiket yang aktif, atau null kalau pesanan sudah diproses sebelumnya.
 * @param {boolean} paidByGateway  uang sudah diterima Midtrans, jadi batas waktu lokal tidak membatalkan.
 */
const settleTransaction = async (transaction, { paidByGateway = false } = {}) => {
  if (!paidByGateway && transaction.expiredAt && new Date() > transaction.expiredAt) {
    await failTransaction(transaction);
    throw new Error('EXPIRED');
  }

  // Klaim atomik: webhook dan pengecekan status bisa datang bersamaan.
  const claim = await prisma.transaction.updateMany({
    where: { id: transaction.id, status: 'pending' },
    data: { status: 'success' },
  });
  if (!claim.count) return null;

  const credit = (amount) => prisma.wallet.upsert({
    where: { userId: transaction.userId },
    update: { saldo: { increment: amount } },
    create: { userId: transaction.userId, saldo: amount },
  });

  if (transaction.tipeTransaksi === 'topup_wallet') {
    await credit(transaction.jumlah);
    return [];
  }
  if (transaction.tipeTransaksi !== 'beli_tiket') return [];

  const bookings = await prisma.ticket.findMany({ where: await ticketsOfOrder(transaction) });
  if (!bookings.length) {
    // Dibayar setelah tiketnya dilepas: uang tidak boleh hilang.
    console.warn(`[Pembayaran] ${transaction.referenceId} lunas tanpa tiket tersisa, dikembalikan ke e-wallet.`);
    await credit(transaction.totalBayar);
    return [];
  }

  const tickets = [];
  for (const ticket of bookings) {
    tickets.push(await prisma.ticket.update({
      where: { id: ticket.id },
      data: { status: 'lunas', qrToken: generateDynamicQRToken(ticket.id, transaction.userId, transaction.eventId) },
      include: {
        event: {
          select: {
            id: true, namaEvent: true, lokasi: true, tanggal: true, jamBuka: true, jamTutup: true,
            kategoriEvent: true, organizer: { select: { nama: true } },
          },
        },
        seat: { select: { id: true, kategori: true, harga: true, benefits: true } },
      },
    }));
  }

  if (transaction.promoCodeId) {
    await prisma.promoCode.update({ where: { id: transaction.promoCodeId }, data: { terpakai: { increment: 1 } } });
  }
  try {
    await settleTransactionSplit(transaction.id);
  } catch (error) {
    console.error('[SplitSettlement]', error.message);
  }
  sendReceipts(transaction, tickets);
  return tickets;
};

/** Aktifkan paket langganan penyelenggara selama 30 hari. */
const activatePlan = (userId, plan, validUntil) => {
  const data = {
    planId: plan.id,
    tier: plan.tier,
    activeEventLimit: plan.eventLimit,
    serviceFeePercent: plan.feePercent,
    allowNumberedSeats: plan.allowNumberedSeats,
    allowCustomBranding: plan.allowCustomBranding,
    allowCustomDomain: plan.allowCustomDomain,
    allowRemoveWatermark: plan.allowRemoveWatermark,
    allowAiAnalytics: plan.allowAiAnalytics,
    validUntil,
    isActive: true,
  };
  return prisma.subscription.upsert({ where: { userId }, update: data, create: { userId, ...data } });
};

/** Jawaban Midtrans untuk satu order, atau null kalau pembeli belum memilih metode bayar. */
const askMidtrans = async (orderId) => {
  try {
    const res = await checkTransactionStatus(orderId);
    return String(res.status_code) === '404' ? null : res;
  } catch (error) {
    if (String(error.httpStatusCode) === '404') return null;
    throw error;
  }
};

const isPaid = (res) => res.transaction_status === 'settlement'
  || (res.transaction_status === 'capture' && (!res.fraud_status || res.fraud_status === 'accept'));
// "deny" tidak termasuk: di popup Snap pembeli masih bisa mencoba metode lain.
const isDead = (res) => ['cancel', 'expire', 'failure'].includes(res.transaction_status);
const sameAmount = (res, amount) => Math.round(Number(res.gross_amount)) === Math.round(Number(amount));

const syncOrder = async (transaction, res) => {
  if (isDead(res)) return failTransaction(transaction);
  if (!isPaid(res)) return null;
  if (!sameAmount(res, transaction.totalBayar)) {
    console.error(`[Midtrans] Nominal tidak cocok untuk ${transaction.referenceId}: ${res.gross_amount}`);
    return null;
  }
  if (res.payment_type) {
    await prisma.transaction.updateMany({ where: { id: transaction.id, status: 'pending' }, data: { metodePembayaran: res.payment_type } });
  }
  return settleTransaction(transaction, { paidByGateway: true });
};

const syncSubscription = async (invoice, res) => {
  const where = { id: invoice.id, status: 'pending' };
  if (isDead(res)) return prisma.billingHistory.updateMany({ where, data: { status: 'failed' } });
  if (!isPaid(res) || !sameAmount(res, invoice.amount)) return null;
  const claim = await prisma.billingHistory.updateMany({ where, data: { status: 'success', paidAt: new Date() } });
  if (!claim.count) return null;
  const plan = await prisma.subscriptionPlan.findFirst({ where: { tier: invoice.tier } });
  const subscription = await activatePlan(invoice.userId, plan, invoice.periodEnd);
  return prisma.billingHistory.update({ where: { id: invoice.id }, data: { subscriptionId: subscription.id } });
};

/**
 * Samakan status satu pesanan dengan Midtrans.
 * @returns {Promise<{status: string, userId: string}|null>} null kalau referensinya tidak ada.
 */
const syncWithMidtrans = async (referenceId) => {
  const subscription = referenceId.startsWith('SUB-');
  const model = subscription ? prisma.billingHistory : prisma.transaction;
  const record = await model.findFirst({ where: { referenceId } });
  if (!record) return null;

  if (record.status === 'pending' && record.snapToken && isMidtransActive()) {
    const res = await askMidtrans(referenceId);
    if (res) await (subscription ? syncSubscription : syncOrder)(record, res);
  }
  const fresh = await model.findFirst({ where: { referenceId }, select: { status: true, userId: true } });
  return fresh;
};

/** Cek berkala pesanan yang masih menunggu, kalau-kalau pembeli menutup halaman setelah membayar. */
const startPaymentWatcher = (intervalMs = 10000) => {
  if (!isMidtransActive()) return null;
  let running = false;
  const timer = setInterval(async () => {
    if (running) return;
    running = true;
    try {
      const where = { status: 'pending', snapToken: { not: null }, createdAt: { gt: new Date(Date.now() - 2 * 60 * 60 * 1000) } };
      const pick = { where, select: { referenceId: true }, orderBy: { createdAt: 'desc' }, take: 10 };
      const pending = [...await prisma.transaction.findMany(pick), ...await prisma.billingHistory.findMany(pick)];
      for (const { referenceId } of pending) await syncWithMidtrans(referenceId);
    } catch (error) {
      console.warn('[Midtrans] Cek status otomatis gagal:', error.message);
    } finally {
      running = false;
    }
  }, intervalMs);
  timer.unref();
  return timer;
};

module.exports = { settleTransaction, failTransaction, activatePlan, syncWithMidtrans, startPaymentWatcher };
