const express = require('express');
const {
  getSubscriptionPlans,
  getMySubscription,
  upgradeSubscription,
  getBillingHistory,
} = require('../controllers/subscription.controller');
const { authenticate } = require('../middlewares/auth.middleware');
const { requireRole } = require('../middlewares/security.middleware');

const router = express.Router();

// Public plan discovery
router.get('/plans', getSubscriptionPlans);

// Organizer routes
router.get('/my-tier', authenticate, requireRole('organizer'), getMySubscription);
router.post('/upgrade', authenticate, requireRole('organizer'), upgradeSubscription);
router.get('/billing-history', authenticate, requireRole('organizer'), getBillingHistory);

module.exports = router;
