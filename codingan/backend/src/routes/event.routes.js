const express = require('express');
const { resolveMapsLink } = require('../utils/mapsLink');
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
router.post('/resolve-map', authenticate, requireRole('organizer'), async (req, res) => {
  try {
    const point = await resolveMapsLink(req.body.url);
    if (!point) {
      return res.status(422).json({ success: false, message: 'Titik lokasi tidak terbaca dari link itu. Peta akan memakai nama venue.' });
    }
    return res.json({ success: true, data: point });
  } catch (error) {
    const known = error.message.startsWith('Itu bukan');
    return res.status(known ? 422 : 502).json({ success: false, message: known ? error.message : 'Link pendek tidak bisa dibuka. Cek internet, atau tempel link panjangnya.' });
  }
});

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
