const prisma = require('../config/prisma');
const { sendRefundWhatsApp } = require('../utils/whatsappService');

/**
 * POST /api/refunds/request
 * Pengunjung mengajukan refund tiket.
 * Dana otomatis dikembalikan secara instan ke E-Wallet SynapseTick pengunjung.
 */
const requestRefund = async (req, res) => {
  const { ticketId, alasan, metodeRefund = 'wallet' } = req.body;
  const userId = req.user.id;

  if (!ticketId) {
    return res.status(400).json({ success: false, message: 'Ticket ID wajib disertakan.' });
  }

  try {
    const ticket = await prisma.ticket.findUnique({
      where: { id: ticketId },
      include: {
        user: { select: { id: true, nama: true, email: true, noHp: true } },
        event: { select: { id: true, namaEvent: true, tanggal: true, tanggalSelesai: true } },
        seat: { select: { id: true, kategori: true, harga: true } },
        refundRequest: true,
      },
    });

    if (!ticket) {
      return res.status(404).json({ success: false, message: 'Tiket tidak ditemukan.' });
    }

    if (ticket.userId !== userId && req.user.role !== 'admin') {
      return res.status(403).json({ success: false, message: 'Anda tidak memiliki hak akses atas tiket ini.' });
    }

    if (ticket.status === 'check_in') {
      return res.status(400).json({
        success: false,
        message: 'Tiket sudah digunakan untuk check-in masuk gate. Refund tidak dapat dilakukan.',
      });
    }

    if (ticket.status === 'refunded' || ticket.refundRequest) {
      return res.status(400).json({
        success: false,
        message: 'Tiket ini sudah pernah di-refund sebelumnya.',
      });
    }

    if (ticket.status !== 'lunas') {
      return res.status(400).json({
        success: false,
        message: `Tiket berstatus '${ticket.status}'. Hanya tiket lunas yang dapat di-refund.`,
      });
    }

    const refundAmount = parseFloat(ticket.seat.harga.toString());

    // Atomic transaction: update ticket, credit wallet, create refund request
    const result = await prisma.$transaction(async (tx) => {
      // 1. Update ticket status to refunded
      const updatedTicket = await tx.ticket.update({
        where: { id: ticket.id },
        data: { status: 'refunded' },
      });

      // 2. Find or create user wallet
      let wallet = await tx.wallet.findUnique({
        where: { userId: ticket.userId },
      });

      if (!wallet) {
        wallet = await tx.wallet.create({
          data: {
            userId: ticket.userId,
            saldo: refundAmount,
          },
        });
      } else {
        wallet = await tx.wallet.update({
          where: { id: wallet.id },
          data: { saldo: { increment: refundAmount } },
        });
      }

      // 3. Create RefundRequest record
      const refundRecord = await tx.refundRequest.create({
        data: {
          ticketId: ticket.id,
          userId: ticket.userId,
          eventId: ticket.eventId,
          nominal: refundAmount,
          alasan: alasan || 'Pengajuan pembatalan & refund oleh pengunjung',
          metodeRefund: metodeRefund || 'wallet',
          status: 'completed',
          processedAt: new Date(),
          catatanAdmin: 'Refund instan dikembalikan ke Saldo E-Wallet SynapseTick.',
        },
      });

      // 4. Update associated transaction status if exists
      await tx.transaction.updateMany({
        where: {
          userId: ticket.userId,
          eventId: ticket.eventId,
          status: 'success',
        },
        data: { status: 'refunded' },
      });

      return { updatedTicket, wallet, refundRecord };
    });

    const newSaldo = parseFloat(result.wallet.saldo.toString());

    // Async trigger WhatsApp Refund notification
    setImmediate(async () => {
      try {
        await sendRefundWhatsApp({
          ticket,
          event: ticket.event,
          user: ticket.user,
          nominal: refundAmount,
          kategori: ticket.seat.kategori,
        });
      } catch (waErr) {
        console.warn('[WhatsApp Gateway] Refund notification error:', waErr.message);
      }
    });

    return res.status(201).json({
      success: true,
      message: `✅ Refund Rp ${refundAmount.toLocaleString('id-ID')} berhasil diproses! Dana telah masuk ke Saldo E-Wallet Anda.`,
      data: {
        refundId: result.refundRecord.id,
        ticketId: ticket.id,
        eventName: ticket.event.namaEvent,
        kategori: ticket.seat.kategori,
        nominal: refundAmount,
        saldoWalletTerbaru: newSaldo,
        processedAt: result.refundRecord.processedAt,
      },
    });
  } catch (error) {
    console.error('RequestRefund error:', error);
    return res.status(500).json({ success: false, message: 'Terjadi kesalahan server saat memproses refund.' });
  }
};

/**
 * GET /api/refunds/my-refunds
 * Mengambil daftar riwayat refund milik pengunjung yang login
 */
const getMyRefunds = async (req, res) => {
  const userId = req.user.id;

  try {
    const refunds = await prisma.refundRequest.findMany({
      where: { userId },
      include: {
        ticket: {
          include: {
            seat: { select: { kategori: true, harga: true } },
          },
        },
        event: {
          select: { id: true, namaEvent: true, tanggal: true, lokasi: true, logoUrl: true },
        },
      },
      orderBy: { createdAt: 'desc' },
    });

    return res.json({ success: true, data: refunds });
  } catch (error) {
    console.error('GetMyRefunds error:', error);
    return res.status(500).json({ success: false, message: 'Terjadi kesalahan server.' });
  }
};

/**
 * GET /api/refunds/organizer
 * Mengambil daftar tiket yang di-refund pada seluruh event milik organizer
 */
const getOrganizerRefunds = async (req, res) => {
  const organizerId = req.user.id;

  try {
    const events = await prisma.event.findMany({
      where: { organizerId },
      select: { id: true },
    });

    const eventIds = events.map((e) => e.id);

    const [refunds, totalNominal] = await Promise.all([
      prisma.refundRequest.findMany({
        where: { eventId: { in: eventIds } },
        include: {
          user: { select: { id: true, nama: true, email: true } },
          event: { select: { id: true, namaEvent: true } },
          ticket: {
            include: {
              seat: { select: { kategori: true, harga: true } },
            },
          },
        },
        orderBy: { createdAt: 'desc' },
      }),
      prisma.refundRequest.aggregate({
        where: { eventId: { in: eventIds }, status: 'completed' },
        _sum: { nominal: true },
      }),
    ]);

    return res.json({
      success: true,
      data: {
        totalRefundCount: refunds.length,
        totalRefundAmount: parseFloat(totalNominal._sum.nominal?.toString() || '0'),
        refunds,
      },
    });
  } catch (error) {
    console.error('GetOrganizerRefunds error:', error);
    return res.status(500).json({ success: false, message: 'Terjadi kesalahan server.' });
  }
};

module.exports = {
  requestRefund,
  getMyRefunds,
  getOrganizerRefunds,
};
