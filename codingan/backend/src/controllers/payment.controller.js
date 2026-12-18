const prisma = require('../config/prisma');
const { generateDynamicQRToken } = require('../utils/crypto.utils');
const { sendTicketReceipt } = require('../utils/emailService');
const { sendTicketPurchaseWhatsApp } = require('../utils/whatsappService');
const { createSnapTransaction, verifyNotification, checkTransactionStatus } = require('../utils/midtrans');
const { settleTransactionSplit } = require('../services/billing.service');

// ── Helper: process successful payment ──
const processSuccessPayment = async (transaction) => {
  if (transaction.expiredAt && new Date() > transaction.expiredAt) {
    await prisma.transaction.update({
      where: { id: transaction.id },
      data: { status: 'failed' },
    });
    await prisma.ticket.updateMany({
      where: { userId: transaction.userId, eventId: transaction.eventId, status: 'booking' },
      data: { status: 'expired' },
    });
    throw new Error('EXPIRED');
  }

  await prisma.transaction.update({
    where: { id: transaction.id },
    data: { status: 'success' },
  });

  let updatedTickets = [];

  if (transaction.tipeTransaksi === 'beli_tiket') {
    const tickets = await prisma.ticket.findMany({
      where: {
        userId: transaction.userId,
        eventId: transaction.eventId,
        status: 'booking',
      },
    });

    for (const ticket of tickets) {
      const newQrToken = generateDynamicQRToken(ticket.id, transaction.userId, transaction.eventId);
      const updated = await prisma.ticket.update({
        where: { id: ticket.id },
        data: { status: 'lunas', qrToken: newQrToken },
        include: {
          event: {
            select: {
              id: true,
              namaEvent: true,
              lokasi: true,
              tanggal: true,
              jamBuka: true,
              jamTutup: true,
              kategoriEvent: true,
              organizer: { select: { nama: true } },
            },
          },
          seat: { select: { id: true, kategori: true, harga: true, benefits: true } },
        },
      });
      updatedTickets.push(updated);
    }

    // Update promo code usage if applied
    if (transaction.promoCodeId) {
      await prisma.promoCode.update({
        where: { id: transaction.promoCodeId },
        data: { terpakai: { increment: 1 } },
      });
    }

    // Execute automated split settlement to Organizer Wallet
    try {
      await settleTransactionSplit(transaction.id);
    } catch (settleErr) {
      console.error('[SplitSettlement] Error in processSuccessPayment:', settleErr.message);
    }
  } else if (transaction.tipeTransaksi === 'topup_wallet') {
    await prisma.wallet.upsert({
      where: { userId: transaction.userId },
      update: { saldo: { increment: transaction.jumlah } },
      create: { userId: transaction.userId, saldo: transaction.jumlah },
    });
  }

  return updatedTickets;
};

// ── POST /api/payment/create-snap — Generate Midtrans Snap Token ──
const createSnap = async (req, res) => {
  const { referenceId } = req.body;

  if (!referenceId) {
    return res.status(400).json({ success: false, message: 'referenceId diperlukan.' });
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

    const totalBayar = parseFloat(transaction.totalBayar || transaction.jumlah);

    // Get ticket details for item_details
    const tickets = await prisma.ticket.findMany({
      where: { userId: transaction.userId, eventId: transaction.eventId, status: 'booking' },
      include: {
        seat: { select: { kategori: true, harga: true } },
        slot: { select: { section: true, row: true, number: true } },
      },
    });

    const items = tickets.map((t, i) => ({
      id: `ticket-${i + 1}`,
      name: `${transaction.event?.namaEvent || 'Event'} - ${t.seat.kategori}${t.slot ? ` ${t.slot.section}/${t.slot.row}/${t.slot.number}` : ''}`,
      price: parseFloat(t.seat.harga),
      quantity: 1,
    }));

    // Add discount as negative item if applicable
    const diskon = parseFloat(transaction.diskon || 0);
    if (diskon > 0) {
      items.push({
        id: 'discount',
        name: 'Diskon Promo',
        price: -diskon,
        quantity: 1,
      });
    }

    // Add platform service fee if paid by buyer
    if (transaction.feePayer === 'buyer' && parseFloat(transaction.platformFee || 0) > 0) {
      items.push({
        id: 'service-fee',
        name: 'Biaya Layanan Platform',
        price: parseFloat(transaction.platformFee),
        quantity: 1,
      });
    }

    const snapResult = await createSnapTransaction({
      orderId: referenceId,
      grossAmount: totalBayar,
      customer: {
        name: transaction.user.nama,
        email: transaction.user.email,
        phone: transaction.user.noHp || '',
      },
      items,
      eventName: transaction.event?.namaEvent || '',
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
    console.error('CreateSnap error:', error);
    return res.status(500).json({ success: false, message: error.message || 'Gagal membuat pembayaran.' });
  }
};

// ── POST /api/payment/midtrans-notification — Webhook from Midtrans ──
const midtransNotification = async (req, res) => {
  try {
    const verified = await verifyNotification(req.body);
    const { orderId, transactionStatus, fraudStatus } = verified;

    const transaction = await prisma.transaction.findUnique({ where: { referenceId: orderId } });
    if (!transaction) {
      console.warn(`[Midtrans Webhook] Transaction not found: ${orderId}`);
      return res.status(200).json({ success: true }); // Always return 200 to Midtrans
    }

    if (transaction.status !== 'pending') {
      return res.status(200).json({ success: true, message: 'Already processed' });
    }

    // Determine action based on Midtrans status
    if (transactionStatus === 'capture' || transactionStatus === 'settlement') {
      if (fraudStatus === 'accept' || !fraudStatus) {
        try {
          const updatedTickets = await processSuccessPayment(transaction);

          // Send email receipt async
          if (updatedTickets.length > 0 && transaction.tipeTransaksi === 'beli_tiket') {
            setImmediate(async () => {
              try {
                const user = await prisma.user.findUnique({
                  where: { id: transaction.userId },
                  select: { id: true, nama: true, email: true, noHp: true },
                });
                if (user) {
                  for (const ticket of updatedTickets) {
                    await sendTicketReceipt({ ticket: { id: ticket.id }, event: ticket.event, seat: ticket.seat, user });
                    try {
                      await sendTicketPurchaseWhatsApp({ ticket: { id: ticket.id }, event: ticket.event, seat: ticket.seat, user });
                    } catch (waErr) {
                      console.warn('[WhatsApp] Failed to send ticket purchase notice:', waErr.message);
                    }
                  }
                }
              } catch (emailErr) {
                console.error('[Email] Failed:', emailErr.message);
              }
            });
          }

          console.log(`[Midtrans] Payment SUCCESS: ${orderId} (${verified.paymentType})`);
        } catch (err) {
          if (err.message === 'EXPIRED') {
            console.warn(`[Midtrans] Transaction expired: ${orderId}`);
          } else {
            throw err;
          }
        }
      }
    } else if (['deny', 'cancel', 'expire'].includes(transactionStatus)) {
      await prisma.transaction.update({ where: { referenceId: orderId }, data: { status: 'failed' } });
      await prisma.ticket.updateMany({
        where: { userId: transaction.userId, eventId: transaction.eventId, status: 'booking' },
        data: { status: 'expired' },
      });
      console.log(`[Midtrans] Payment FAILED: ${orderId} (${transactionStatus})`);
    }
    // 'pending' status = do nothing, wait for settlement

    return res.status(200).json({ success: true });
  } catch (error) {
    console.error('[Midtrans Webhook] Error:', error);
    return res.status(200).json({ success: true }); // Always 200 for Midtrans
  }
};

// ── POST /api/payment/callback — Legacy webhook (keep for backward compat) ──
const paymentCallback = async (req, res) => {
  const { referenceId, status } = req.body;

  const webhookSecret = req.headers['x-webhook-secret'];
  if (process.env.NODE_ENV === 'production' && webhookSecret !== process.env.WEBHOOK_SECRET) {
    return res.status(401).json({ success: false, message: 'Unauthorized webhook.' });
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
        const updatedTickets = await processSuccessPayment(transaction);
        return res.json({ success: true, message: 'Pembayaran berhasil.', data: { referenceId, ticketsUpdated: updatedTickets.length } });
      } catch (err) {
        if (err.message === 'EXPIRED') return res.status(400).json({ success: false, message: 'Transaksi kadaluarsa.' });
        throw err;
      }
    } else if (status === 'failed') {
      await prisma.transaction.update({ where: { referenceId }, data: { status: 'failed' } });
      await prisma.ticket.updateMany({
        where: { userId: transaction.userId, eventId: transaction.eventId, status: 'booking' },
        data: { status: 'expired' },
      });
      return res.json({ success: true, message: 'Pembayaran gagal.' });
    }

    return res.status(400).json({ success: false, message: 'Status tidak valid.' });
  } catch (error) {
    console.error('PaymentCallback error:', error);
    return res.status(500).json({ success: false, message: 'Terjadi kesalahan server.' });
  }
};

// ── POST /api/payment/mock-success — Dev-only ──
const mockPaymentSuccess = async (req, res) => {
  if (process.env.NODE_ENV === 'production') {
    return res.status(403).json({ success: false, message: 'Endpoint ini hanya untuk testing.' });
  }

  const { referenceId, metodePembayaran } = req.body;
  if (!referenceId) return res.status(400).json({ success: false, message: 'referenceId diperlukan.' });

  try {
    let transaction = await prisma.transaction.findUnique({ where: { referenceId } });
    if (!transaction) return res.status(404).json({ success: false, message: 'Transaksi tidak ditemukan.' });
    if (transaction.status !== 'pending') return res.status(409).json({ success: false, message: `Sudah diproses: ${transaction.status}` });

    if (metodePembayaran) {
      // If paying with internal wallet, verify and deduct balance
      if (metodePembayaran === 'wallet' && transaction.tipeTransaksi === 'beli_tiket') {
        const wallet = await prisma.wallet.findUnique({ where: { userId: transaction.userId } });
        const currentBalance = wallet ? Number(wallet.saldo) : 0;
        const requiredAmount = Number(transaction.totalBayar || transaction.jumlah);
        if (currentBalance < requiredAmount) {
          return res.status(400).json({ success: false, message: 'Saldo wallet tidak mencukupi untuk pembayaran ini.' });
        }
        await prisma.wallet.update({
          where: { userId: transaction.userId },
          data: { saldo: { decrement: requiredAmount } },
        });
      }

      transaction = await prisma.transaction.update({
        where: { referenceId },
        data: { metodePembayaran },
      });
    }

    try {
      const updatedTickets = await processSuccessPayment(transaction);

      // Send email receipt async
      if (updatedTickets.length > 0) {
        setImmediate(async () => {
          try {
            const user = await prisma.user.findUnique({
              where: { id: transaction.userId },
              select: { id: true, nama: true, email: true, noHp: true },
            });
            if (user) {
              for (const ticket of updatedTickets) {
                await sendTicketReceipt({ ticket: { id: ticket.id, qrToken: ticket.qrToken }, event: ticket.event, seat: ticket.seat, user, transaction });
                try {
                  await sendTicketPurchaseWhatsApp({ ticket: { id: ticket.id }, event: ticket.event, seat: ticket.seat, user });
                } catch (waErr) {
                  console.warn('[WhatsApp] Failed to send ticket purchase notice:', waErr.message);
                }
              }
            }
          } catch (emailErr) {
            console.error('[Email] Failed:', emailErr.message);
          }
        });
      }

      return res.json({
        success: true,
        message: 'Pembayaran berhasil dikonfirmasi! Tiket aktif.',
        data: { referenceId, status: 'success', tickets: updatedTickets.map(t => ({ id: t.id, status: t.status })) },
      });
    } catch (err) {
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

    // Auto-expire check
    if (transaction.expiredAt && new Date() > transaction.expiredAt && transaction.status === 'pending') {
      await prisma.transaction.update({ where: { referenceId }, data: { status: 'failed' } });
      await prisma.ticket.updateMany({
        where: { userId: transaction.userId, eventId: transaction.eventId, status: 'booking' },
        data: { status: 'expired' },
      });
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

  if (!amount || parseFloat(amount) < 10000) {
    return res.status(400).json({ success: false, message: 'Minimum top-up Rp 10.000.' });
  }

  try {
    const { v4: uuidv4 } = require('uuid');
    const referenceId = `TOPUP-${Date.now().toString().slice(-6)}-${uuidv4().substring(0, 4).toUpperCase()}`;
    const parsedAmount = parseFloat(amount);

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
  createSnap,
  midtransNotification,
  paymentCallback,
  mockPaymentSuccess,
  checkPaymentStatus,
  topUpWallet,
  downloadTicketPdf,
};
