const express = require('express');
const { bookTicket, getMyTickets, getTicketById, checkQueuePosition, refreshQrToken } = require('../controllers/ticket.controller');
const { bookSeats } = require('../controllers/seatmap.controller');
const { downloadTicketPdf } = require('../controllers/payment.controller');
const { authenticate, authorize } = require('../middlewares/auth.middleware');

const router = express.Router();

router.get('/my', authenticate, getMyTickets);
router.get('/queue/:eventId', authenticate, checkQueuePosition);
router.post('/book', authenticate, bookTicket);
// Pesan kursi tertentu dari denah 3D (event dengan Event.layout)
router.post('/book-seats', authenticate, bookSeats);
// FIX: Added route for dynamic 30s QR code refresh
router.post('/:id/refresh-qr', authenticate, refreshQrToken);
router.get('/:id/pdf', authenticate, (req, res, next) => {
  req.params.ticketId = req.params.id;
  return downloadTicketPdf(req, res, next);
});
router.get('/:id', authenticate, getTicketById);

// GET /api/tickets/:id/email-preview — Render HTML email preview in browser
router.get('/:id/email-preview', async (req, res) => {
  try {
    const prisma = require('../config/prisma');
    const { buildReceiptHTML } = require('../utils/emailService');
    const ticket = await prisma.ticket.findUnique({
      where: { id: req.params.id },
      include: {
        event: { include: { organizer: true } },
        seat: true,
        user: true,
      },
    });
    if (!ticket) return res.status(404).send('<h1>Tiket tidak ditemukan</h1>');
    const html = buildReceiptHTML({ ticket, event: ticket.event, seat: ticket.seat, user: ticket.user });
    res.setHeader('Content-Type', 'text/html; charset=utf-8');
    return res.send(html);
  } catch (err) {
    console.error('Email preview error:', err);
    return res.status(500).send('<h1>Gagal memuat preview email</h1>');
  }
});

module.exports = router;
