const express = require('express');
const router = express.Router();
const { authMiddleware } = require('../middlewares/auth.middleware');
const prisma = require('../config/prisma');
const {
  getMessagesByTicketId,
  getMessagesByUserId,
  sendTicketPurchaseWhatsApp,
  sendGateCheckInWhatsApp,
  sendRefundWhatsApp,
  SENDER_INFO,
} = require('../utils/whatsappService');

/**
 * GET /api/notifications/whatsapp/ticket/:ticketId
 * Fetch WhatsApp notifications associated with a specific ticket
 */
router.get('/whatsapp/ticket/:ticketId', authMiddleware, async (req, res) => {
  const { ticketId } = req.params;

  try {
    const messages = await getMessagesByTicketId(ticketId);

    return res.json({
      success: true,
      data: {
        sender: SENDER_INFO,
        messages,
      },
    });
  } catch (error) {
    console.error('[Notification Route] Error fetching ticket messages:', error);
    return res.status(500).json({ success: false, message: 'Gagal mengambil notifikasi WhatsApp.' });
  }
});

/**
 * GET /api/notifications/whatsapp/my
 * Fetch all WhatsApp notifications for the authenticated user
 */
router.get('/whatsapp/my', authMiddleware, async (req, res) => {
  try {
    const messages = await getMessagesByUserId(req.user.id);

    return res.json({
      success: true,
      data: {
        sender: SENDER_INFO,
        messages,
      },
    });
  } catch (error) {
    console.error('[Notification Route] Error fetching user messages:', error);
    return res.status(500).json({ success: false, message: 'Gagal mengambil daftar pesan WhatsApp.' });
  }
});

/**
 * POST /api/notifications/whatsapp/simulate-resend
 * Allows user or examiner to trigger a fresh WhatsApp notification dispatch for demo testing
 */
router.post('/whatsapp/simulate-resend', authMiddleware, async (req, res) => {
  const { ticketId, type = 'ticket_purchase' } = req.body;

  if (!ticketId) {
    return res.status(400).json({ success: false, message: 'ticketId diperlukan.' });
  }

  try {
    const ticket = await prisma.ticket.findUnique({
      where: { id: ticketId },
      include: {
        user: { select: { id: true, nama: true, email: true, noHp: true } },
        event: { select: { id: true, namaEvent: true, tanggal: true, lokasi: true } },
        seat: { select: { id: true, kategori: true, harga: true } },
      },
    });

    if (!ticket) {
      return res.status(404).json({ success: false, message: 'Tiket tidak ditemukan.' });
    }

    let dispatched = null;

    if (type === 'gate_checkin') {
      dispatched = await sendGateCheckInWhatsApp({
        ticket,
        event: ticket.event,
        seat: ticket.seat,
        user: ticket.user,
        staffName: `${req.user.nama || 'Staff'} (Simulator)`,
        gateName: 'Gate VIP 1 (Fast Track)',
      });
    } else if (type === 'refund_processed') {
      dispatched = await sendRefundWhatsApp({
        ticket,
        event: ticket.event,
        user: ticket.user,
        nominal: ticket.seat?.harga ? parseFloat(ticket.seat.harga.toString()) : 150000,
        kategori: ticket.seat?.kategori,
      });
    } else {
      dispatched = await sendTicketPurchaseWhatsApp({
        ticket,
        event: ticket.event,
        seat: ticket.seat,
        user: ticket.user,
      });
    }

    return res.json({
      success: true,
      message: 'Notifikasi WhatsApp berhasil dikirim ulang ke nomor terdaftar!',
      data: dispatched,
    });
  } catch (error) {
    console.error('[Notification Route] Simulate resend error:', error);
    return res.status(500).json({ success: false, message: 'Gagal mengirim ulang simulasi notifikasi.' });
  }
});

module.exports = router;
