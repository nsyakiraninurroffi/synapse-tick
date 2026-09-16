const express = require('express');
const {
  getAdminDashboard,
  getAllUsers,
  getOrganizerKycList,
  verifyOrganizerKyc,
  getAllTransactions,
} = require('../controllers/admin.controller');
const { authenticate } = require('../middlewares/auth.middleware');
const { requireRole } = require('../middlewares/security.middleware');

const router = express.Router();

// Super Admin Only
router.use(authenticate, requireRole('superadmin'));

router.get('/dashboard', getAdminDashboard);
router.get('/users', getAllUsers);
router.get('/organizers/kyc', getOrganizerKycList);
router.put('/organizers/:id/verify-kyc', verifyOrganizerKyc);
router.get('/transactions', getAllTransactions);

module.exports = router;
