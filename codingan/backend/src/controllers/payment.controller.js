const prisma = require('../config/prisma');
const { createSnapTransaction, verifyNotification, isMidtransActive, publicConfig } = require('../utils/midtrans');
const { settleTransaction, failTransaction, syncWithMidtrans } = require('../services/payment.service');

// ── GET /api/payment/config — mode pembayaran untuk web (Client Key memang publik) ──
const getPaymentConfig = (req, res) => res.json({ success: true, data: publicConfig() });

// ── POST /api/payment/verify — tanyakan status langsung ke Midtrans ──
const verifyPayment = async (req, res) => {
  const { referenceId } = req.body;
  if (!referenceId) return res.status(400).json({ success: false, message: 'referenceId diperlukan.' });

  try {
    const model = referenceId.startsWith('SUB-') ? prisma.billingHistory : prisma.transaction;
    const record = await model.findFirst({ where: { referenceId }, select: { userId: true } });
    if (!record) return res.status(404).json({ success: false, message: 'Transaksi tidak ditemukan.' });
    if (record.userId !== req.user.id) return res.status(403).json({ success: false, message: 'Akses ditolak.' });

    const { status } = await syncWithMidtrans(referenceId);
    return res.json({ success: true, data: { referenceId, status } });
  } catch (error) {
    console.error('VerifyPayment error:', error.message);
    return res.status(502).json({ success: false, message: 'Status belum bisa dicek ke Midtrans. Coba lagi sebentar.' });
  }
};

// ── POST /api/payment/create-snap — Generate Midtrans Snap Token ──
const createSnap = async (req, res) => {
  const { referenceId } = req.body;

  if (!referenceId) {
    return res.status(400).json({ success: false, message: 'referenceId diperlukan.' });
  }
  if (!isMidtransActive()) {
    return res.status(400).json({ success: false, message: 'Midtrans belum aktif. Isi kunci lewat: npm run midtrans' });
  }

  try {
    const transaction = await prisma.transaction.findUnique({
      where: { referenceId },
      include: {
        user: { select: { nama: true, email: true, noHp: true } },
        event: { select: { namaEvent: true } },
      },
    });

    if (!transaction) {
      return res.status(404).json({ success: false, message: 'Transaksi tidak ditemukan.' });
    }
    if (transaction.userId !== req.user.id) {
      return res.status(403).json({ success: false, message: 'Akses ditolak.' });
    }
    if (transaction.status !== 'pending') {
      return res.status(409).json({ success: false, message: `Transaksi sudah diproses: ${transaction.status}` });
    }

    // If snap token already exists, return it
    if (transaction.snapToken) {
      return res.json({
        success: true,
        data: {
          snapToken: transaction.snapToken,
          snapUrl: transaction.snapUrl,
          referenceId,
        },
      });
    }

    const totalBayar = Math.round(parseFloat(transaction.totalBayar || transaction.jumlah));
    const topUp = transaction.tipeTransaksi === 'topup_wallet';

    // Total nol (tiket gratis atau promo 100%) tidak perlu lewat Midtrans.
    if (totalBayar <= 0) {
      await settleTransaction(transaction);
      return res.json({ success: true, data: { referenceId, status: 'success' } });
    }

    // Batas bayar di Midtrans disamakan dengan sisa waktu tiket ditahan.
    const minutes = transaction.expiredAt ? Math.ceil((transaction.expiredAt - Date.now()) / 60000) : 15;
    if (minutes <= 0) {
      await failTransaction(transaction);
      return res.status(400).json({ success: false, message: 'Transaksi kadaluarsa. Silakan pesan ulang.' });
    }

    const label = topUp ? 'Top up saldo SynapseTick' : `Tiket ${transaction.event?.namaEvent || 'Event'}`;
    const snapResult = await createSnapTransaction({
      orderId: referenceId,
      grossAmount: totalBayar,
      customer: {
        name: transaction.user.nama,
        email: transaction.user.email,
        phone: transaction.user.noHp || '',
      },
      // Satu baris berisi total, agar selalu sama dengan gross_amount (diskon dan biaya layanan sudah dihitung).
      items: [{ id: transaction.tipeTransaksi, name: label, price: totalBayar, quantity: 1 }],
      eventName: transaction.event?.namaEvent || '',
      minutes,
      returnPath: topUp ? '/wallet' : `/checkout/${referenceId}`,
    });

    // Save snap token to transaction
    await prisma.transaction.update({
      where: { id: transaction.id },
      data: {
        snapToken: snapResult.token,
        snapUrl: snapResult.redirect_url,
      },
    });

    return res.json({
      success: true,
      data: {
        snapToken: snapResult.token,
        snapUrl: snapResult.redirect_url,
        referenceId,
      },
    });
  } catch (error) {
    console.error('CreateSnap error:', error.message);
    return res.status(error.midtrans ? 502 : 500).json({ success: false, message: error.message || 'Gagal membuat pembayaran.' });
  }
};

// ── POST /api/payment/midtrans-notification — Webhook from Midtrans ──
const midtransNotification = async (req, res) => {
  try {
    // Isi webhook tidak dipercaya begitu saja: status diambil ulang dari Midtrans.
    const verified = await verifyNotification(req.body);
    await syncWithMidtrans(verified.orderId);
  } catch (error) {
    console.error('[Midtrans Webhook] Error:', error.message);
  }
  return res.status(200).json({ success: true }); // Always 200 for Midtrans
};

// ── POST /api/payment/callback — Legacy webhook (keep for backward compat) ──
const paymentCallback = async (req, res) => {
  const { referenceId, status } = req.body;

  const webhookSecret = req.headers['x-webhook-secret'];
  if (process.env.NODE_ENV === 'production' && webhookSecret !== process.env.WEBHOOK_SECRET) {
    return res.status(401).json({ success: false, message: 'Unauthorized webhook.' });
  }

  // Endpoint lama ini menerima status tanpa bukti, jadi ditutup selama Midtrans asli aktif.
  if (isMidtransActive() && (!process.env.WEBHOOK_SECRET || webhookSecret !== process.env.WEBHOOK_SECRET)) {
    return res.status(403).json({ success: false, message: 'Pembayaran dikonfirmasi oleh Midtrans.' });
  }

  if (!referenceId || !status) {
    return res.status(400).json({ success: false, message: 'referenceId dan status diperlukan.' });
  }

  try {
    const transaction = await prisma.transaction.findUnique({ where: { referenceId } });
    if (!transaction) {
      return res.status(404).json({ success: false, message: 'Transaksi tidak ditemukan.' });
    }
    if (transaction.status !== 'pending') {
      return res.status(409).json({ success: false, message: `Transaksi sudah: ${transaction.status}` });
    }

    if (status === 'success') {
      try {
        const updatedTickets = (await settleTransaction(transaction)) || [];
        return res.json({ success: true, message: 'Pembayaran berhasil.', data: { referenceId, ticketsUpdated: updatedTickets.length } });
      } catch (err) {
        if (err.message === 'EXPIRED') return res.status(400).json({ success: false, message: 'Transaksi kadaluarsa.' });
        throw err;
      }
    } else if (status === 'failed') {
      await failTransaction(transaction);
      return res.json({ success: true, message: 'Pembayaran gagal.' });
    }

    return res.status(400).json({ success: false, message: 'Status tidak valid.' });
  } catch (error) {
    console.error('PaymentCallback error:', error);
    return res.status(500).json({ success: false, message: 'Terjadi kesalahan server.' });
  }
};

// ── POST /api/payment/mock-success — simulasi (dev) dan bayar pakai saldo ──
const mockPaymentSuccess = async (req, res) => {
  if (process.env.NODE_ENV === 'production') {
    return res.status(403).json({ success: false, message: 'Endpoint ini hanya untuk testing.' });
  }

  const { referenceId, metodePembayaran } = req.body;
  if (!referenceId) return res.status(400).json({ success: false, message: 'referenceId diperlukan.' });

  try {
    const transaction = await prisma.transaction.findUnique({ where: { referenceId } });
    if (!transaction) return res.status(404).json({ success: false, message: 'Transaksi tidak ditemukan.' });
    if (transaction.userId !== req.user.id) return res.status(403).json({ success: false, message: 'Akses ditolak.' });
    if (transaction.status !== 'pending') return res.status(409).json({ success: false, message: `Sudah diproses: ${transaction.status}` });

    const withWallet = metodePembayaran === 'wallet';
    if (withWallet && transaction.tipeTransaksi !== 'beli_tiket') {
      return res.status(400).json({ success: false, message: 'Saldo hanya bisa dipakai untuk membeli tiket.' });
    }
    if (!withWallet && isMidtransActive()) {
      return res.status(403).json({ success: false, message: 'Midtrans aktif: bayar lewat popup Midtrans, bukan simulasi.' });
    }

    const amount = transaction.totalBayar || transaction.jumlah;
    if (withWallet) {
      // Potong saldo secara atomik, hanya kalau cukup.
      const debit = await prisma.wallet.updateMany({
        where: { userId: transaction.userId, saldo: { gte: amount } },
        data: { saldo: { decrement: amount } },
      });
      if (!debit.count) {
        return res.status(400).json({ success: false, message: 'Saldo wallet tidak mencukupi untuk pembayaran ini.' });
      }
    }
    const refund = () => (withWallet
      ? prisma.wallet.update({ where: { userId: transaction.userId }, data: { saldo: { increment: amount } } })
      : null);

    try {
      if (metodePembayaran) {
        await prisma.transaction.update({ where: { referenceId }, data: { metodePembayaran } });
      }
      const tickets = await settleTransaction({ ...transaction, ...(metodePembayaran && { metodePembayaran }) });
      if (tickets === null) {
        await refund();
        return res.status(409).json({ success: false, message: 'Sudah diproses.' });
      }
      return res.json({
        success: true,
        message: transaction.tipeTransaksi === 'topup_wallet' ? 'Top up berhasil.' : 'Pembayaran berhasil dikonfirmasi! Tiket aktif.',
        data: { referenceId, status: 'success', tickets: tickets.map((t) => ({ id: t.id, status: t.status })) },
      });
    } catch (err) {
      await refund();
      if (err.message === 'EXPIRED') return res.status(400).json({ success: false, message: 'Transaksi kadaluarsa.' });
      throw err;
    }
  } catch (error) {
    console.error('MockPaymentSuccess error:', error);
    return res.status(500).json({ success: false, message: 'Terjadi kesalahan server.' });
  }
};

// ── GET /api/payment/status/:referenceId ──
const checkPaymentStatus = async (req, res) => {
  const { referenceId } = req.params;
  try {
    let midtransReachable = true;
    try {
      await syncWithMidtrans(referenceId);
    } catch {
      midtransReachable = false;
    }

    const transaction = await prisma.transaction.findUnique({
      where: { referenceId },
      include: {
        user: { select: { id: true, nama: true, email: true } },
        event: {
          select: {
            id: true,
            namaEvent: true,
            lokasi: true,
            tanggal: true,
            jamBuka: true,
            jamTutup: true,
            bannerUrl: true,
            kategoriEvent: true,
          },
        },
      },
    });

    if (!transaction) return res.status(404).json({ success: false, message: 'Transaksi tidak ditemukan.' });
    if (transaction.userId !== req.user.id && req.user.role !== 'organizer' && req.user.role !== 'superadmin') {
      return res.status(403).json({ success: false, message: 'Akses ditolak.' });
    }

    // Auto-expire check (ditunda kalau Midtrans tidak bisa dihubungi: bisa jadi sudah dibayar)
    const unsure = transaction.snapToken && !midtransReachable;
    if (!unsure && transaction.expiredAt && new Date() > transaction.expiredAt && transaction.status === 'pending') {
      await failTransaction(transaction);
      return res.json({ success: true, data: { ...transaction, status: 'failed' } });
    }

    // Include tickets if successful
    let tickets = [];
    if (transaction.status === 'success' && transaction.tipeTransaksi === 'beli_tiket' && transaction.eventId) {
      tickets = await prisma.ticket.findMany({
        where: { userId: transaction.userId, eventId: transaction.eventId, status: 'lunas' },
        include: { seat: { select: { id: true, kategori: true, harga: true } } },
        orderBy: { updatedAt: 'desc' },
      });
    }

    return res.json({ success: true, data: { ...transaction, tickets } });
  } catch (error) {
    console.error('CheckPaymentStatus error:', error);
    return res.status(500).json({ success: false, message: 'Terjadi kesalahan server.' });
  }
};

// ── GET /api/payment/ticket-pdf/:ticketId ──
const downloadTicketPdf = async (req, res) => {
  const { ticketId } = req.params;
  try {
    const ticket = await prisma.ticket.findUnique({
      where: { id: ticketId },
      include: {
        event: {
          include: { organizer: { select: { nama: true } } },
        },
        seat: true,
        user: { select: { id: true, nama: true, email: true, nikKtp: true } },
      },
    });

    if (!ticket) {
      return res.status(404).json({ success: false, message: 'Tiket tidak ditemukan.' });
    }

    if (ticket.userId !== req.user.id && !['staff', 'organizer', 'superadmin'].includes(req.user.role)) {
      return res.status(403).json({ success: false, message: 'Akses ditolak.' });
    }

    const transaction = await prisma.transaction.findFirst({
      where: { eventId: ticket.eventId, userId: ticket.userId, status: 'success' },
      orderBy: { createdAt: 'desc' },
    });

    const { generateTicketPDF } = require('../utils/pdfTicketGenerator');
    const pdfBuffer = await generateTicketPDF({
      ticket,
      event: ticket.event,
      seat: ticket.seat,
      user: ticket.user,
      transaction,
    });

    const safeName = (ticket.event.namaEvent || 'Ticket').replace(/[^a-zA-Z0-9]/g, '_');
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename="SynapseTick-${safeName}-${ticket.id.slice(0, 8)}.pdf"`);
    return res.send(pdfBuffer);
  } catch (error) {
    console.error('DownloadTicketPdf error:', error);
    return res.status(500).json({ success: false, message: 'Gagal mengunduh PDF tiket.' });
  }
};

// ── POST /api/payment/topup ──
const topUpWallet = async (req, res) => {
  const { amount, metodePembayaran = 'gopay' } = req.body;
  const userId = req.user.id;

  const parsedAmount = Math.round(Number(amount));
  if (!(parsedAmount >= 10000)) {
    return res.status(400).json({ success: false, message: 'Minimum top-up Rp 10.000.' });
  }

  try {
    const { v4: uuidv4 } = require('uuid');
    const referenceId = `TOPUP-${Date.now().toString().slice(-6)}-${uuidv4().substring(0, 4).toUpperCase()}`;

    // Realistic channel identifiers
    let vaNumber = null;
    let qrPayload = null;

    if (metodePembayaran.includes('bca')) {
      vaNumber = `88012${req.user.noHp ? req.user.noHp.replace(/\D/g, '').slice(-9) : '081234567'}`;
    } else if (metodePembayaran.includes('mandiri')) {
      vaNumber = `89022${req.user.noHp ? req.user.noHp.replace(/\D/g, '').slice(-9) : '081234567'}`;
    } else if (metodePembayaran.includes('bni')) {
      vaNumber = `98812${req.user.noHp ? req.user.noHp.replace(/\D/g, '').slice(-9) : '081234567'}`;
    } else if (metodePembayaran.includes('bri')) {
      vaNumber = `12800${req.user.noHp ? req.user.noHp.replace(/\D/g, '').slice(-9) : '081234567'}`;
    } else if (['qris', 'gopay', 'dana', 'ovo', 'shopeepay'].includes(metodePembayaran)) {
      qrPayload = `00020101021226590014ID.LINKAJA.WWW0118936009180000000000520458125303360540${parsedAmount}5802ID5911SYNAPSETICK6007JAKARTA62070703A016304${referenceId.slice(-4)}`;
    }

    const transaction = await prisma.transaction.create({
      data: {
        userId,
        jumlah: parsedAmount,
        totalBayar: parsedAmount,
        metodePembayaran,
        status: 'pending',
        tipeTransaksi: 'topup_wallet',
        referenceId,
        expiredAt: new Date(Date.now() + 60 * 60 * 1000), // 1 hour
      },
    });

    return res.status(201).json({
      success: true,
      message: 'Instruksi pembayaran top-up berhasil dibuat.',
      data: {
        referenceId,
        jumlah: parsedAmount,
        metodePembayaran,
        vaNumber,
        qrPayload,
        expiredAt: transaction.expiredAt,
      },
    });
  } catch (error) {
    console.error('TopUpWallet error:', error);
    return res.status(500).json({ success: false, message: 'Terjadi kesalahan server.' });
  }
};

module.exports = {
  getPaymentConfig,
  verifyPayment,
  createSnap,
  midtransNotification,
  paymentCallback,
  mockPaymentSuccess,
  checkPaymentStatus,
  topUpWallet,
  downloadTicketPdf,
};
