const express = require('express');
const { body } = require('express-validator');
const {
  getAllEvents,
  getEventById,
  createEvent,
  updateEvent,
  deleteEvent,
  getMyEvents,
  togglePublish,
} = require('../controllers/event.controller');
const { getSeatMap } = require('../controllers/seatmap.controller');
const { authenticate } = require('../middlewares/auth.middleware');
const {
  requireRole,
  requireVerifiedOrganizer,
  requireFeatureOrQuota,
} = require('../middlewares/security.middleware');
const { validateEventCreationFeatures } = require('../middlewares/featureGating.middleware');

const router = express.Router();

// Public routes
router.get('/', getAllEvents);
// '/my' harus didaftarkan SEBELUM '/:id', kalau tidak 'my' dianggap sebagai id event (404).
router.get('/my', authenticate, requireRole('organizer'), getMyEvents);
router.get('/:id/seat-map', getSeatMap);
router.get('/:id', getEventById);

// Organizer only routes

router.post(
  '/',
  authenticate,
  requireRole('organizer'),
  requireVerifiedOrganizer,
  requireFeatureOrQuota('CREATE_EVENT'),
  validateEventCreationFeatures,
  [
    body('namaEvent').trim().notEmpty().withMessage('Nama event wajib diisi.'),
    body('lokasi').trim().notEmpty().withMessage('Lokasi wajib diisi.'),
    body('tanggal').isISO8601().withMessage('Format tanggal tidak valid.'),
    body('kapasitas').isInt({ min: 1 }).withMessage('Kapasitas harus bilangan positif.'),
  ],
  createEvent
);

router.put('/:id', authenticate, requireRole('organizer'), validateEventCreationFeatures, updateEvent);
router.delete('/:id', authenticate, requireRole('organizer'), deleteEvent);
router.patch('/:id/publish', authenticate, requireRole('organizer'), togglePublish);

module.exports = router;
