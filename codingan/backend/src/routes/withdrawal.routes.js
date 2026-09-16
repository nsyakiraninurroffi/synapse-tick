const express = require('express');
const { requestWithdrawal, getMyWithdrawals, getAllWithdrawals, processWithdrawal } = require('../controllers/withdrawal.controller');
const { authenticate, authorize } = require('../middlewares/auth.middleware');

const router = express.Router();

// Organizer/Vendor routes
router.post('/', authenticate, authorize('organizer', 'vendor'), requestWithdrawal);
router.get('/my', authenticate, authorize('organizer', 'vendor'), getMyWithdrawals);

// Super Admin routes
router.get('/all', authenticate, authorize('superadmin'), getAllWithdrawals);
router.put('/:id/approve', authenticate, authorize('superadmin'), processWithdrawal);

module.exports = router;
