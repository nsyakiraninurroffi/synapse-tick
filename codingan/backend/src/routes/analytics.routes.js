const express = require('express');
const {
  getOrganizerDashboard,
  getEventAnalytics,
  exportSalesReportCsv,
  exportSettlementPdf,
} = require('../controllers/analytics.controller');
const { authenticate, authorize } = require('../middlewares/auth.middleware');
const { requireFeature } = require('../middlewares/featureGating.middleware');

const router = express.Router();

router.get('/dashboard', authenticate, authorize('organizer', 'superadmin'), getOrganizerDashboard);
router.get('/export/csv', authenticate, authorize('organizer', 'superadmin'), exportSalesReportCsv);
router.get('/export/pdf', authenticate, authorize('organizer', 'superadmin'), exportSettlementPdf);
router.get('/events/:eventId', authenticate, authorize('organizer', 'superadmin'), requireFeature('AI_ANALYTICS'), getEventAnalytics);

module.exports = router;
