const express = require('express');
const { requireRole } = require('../../lib/auth');

const router = express.Router();
router.use(requireRole('organizer'));
router.use(require('./events.routes'));
router.use(require('./team.routes'));
router.use(require('./finance.routes'));

module.exports = router;
