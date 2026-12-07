const express = require('express');
const rateLimit = require('express-rate-limit');

const {
  createEmergency,
  getMyEmergencies,
  getAllEmergencies,
  updateEmergencyStatus,
  dispatchEmergency
} = require('../controllers/emergencyController');

const { protect, authorize } = require('../middleware/auth');

const router = express.Router();

const sosLimiter = rateLimit({
  windowMs: 10 * 60 * 1000,
  limit: 5,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  message: {
    success: false,
    message: 'Too many SOS attempts. If this is a real emergency, call 112 now.'
  }
});

router.use(protect);

// PATIENT ROUTES
router.post(
  '/',
  authorize('patient'),
  sosLimiter,
  createEmergency
);

router.get(
  '/my',
  authorize('patient'),
  getMyEmergencies
);

// ADMIN / DISPATCHER ROUTES
router.get(
  '/',
  authorize('admin', 'dispatcher'),
  getAllEmergencies
);

router.patch(
  '/:id/status',
  authorize('admin', 'dispatcher'),
  updateEmergencyStatus
);

// Assign an available ambulance to an SOS request
router.post(
  '/:id/dispatch',
  authorize('admin', 'dispatcher'),
  dispatchEmergency
);

module.exports = router;