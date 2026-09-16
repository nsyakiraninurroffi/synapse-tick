const express = require('express');
const {
  requestRefund,
  getMyRefunds,
  getOrganizerRefunds,
} = require('../controllers/refund.controller');
const { authenticate, authorize } = require('../middlewares/auth.middleware');

const router = express.Router();

// POST /api/refunds/request — Pengunjung request refund
router.post('/request', authenticate, requestRefund);

// GET /api/refunds/my-refunds — Pengunjung lihat histori refund miliknya
router.get('/my-refunds', authenticate, getMyRefunds);

// GET /api/refunds/organizer — Organizer lihat daftar refund event miliknya
router.get('/organizer', authenticate, authorize('organizer', 'admin'), getOrganizerRefunds);

module.exports = router;
