const express = require('express');
const router = express.Router();
const { authMiddleware } = require('../middlewares/auth.middleware');
const {
  createSnap,
  midtransNotification,
  paymentCallback,
  mockPaymentSuccess,
  checkPaymentStatus,
  topUpWallet,
  downloadTicketPdf,
} = require('../controllers/payment.controller');

// ── Midtrans Routes ──
router.post('/create-snap', authMiddleware, createSnap);
router.post('/midtrans-notification', midtransNotification); // No auth — Midtrans webhook

// ── Legacy Routes ──
router.post('/callback', authMiddleware, paymentCallback);
router.post('/mock-success', authMiddleware, mockPaymentSuccess);

// ── Authenticated Routes ──
router.get('/status/:referenceId', authMiddleware, checkPaymentStatus);
router.get('/ticket-pdf/:ticketId', authMiddleware, downloadTicketPdf);
router.post('/topup', authMiddleware, topUpWallet);

module.exports = router;
