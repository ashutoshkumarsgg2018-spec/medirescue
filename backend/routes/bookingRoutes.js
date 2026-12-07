
const express = require('express');

const {
  createBooking,
  getPatientBookings,
  getDriverBookings,
  respondToBooking,
  updateBookingStatus,
  cancelBooking,
  cancelDriverBooking
} = require('../controllers/bookingController');

const { protect, authorize } = require('../middleware/auth');

const router = express.Router();

// ==========================================
// PATIENT ROUTES
// ==========================================

// Create normal or emergency ambulance booking
router.post(
  '/',
  protect,
  authorize('patient'),
  createBooking
);

// Get patient's booking history
router.get(
  '/patient',
  protect,
  authorize('patient'),
  getPatientBookings
);

// Patient cancels a booking
router.patch(
  '/:bookingId/cancel',
  protect,
  authorize('patient'),
  cancelBooking
);

// ==========================================
// DRIVER ROUTES
// ==========================================

// Get incoming and previous bookings
router.get(
  '/driver',
  protect,
  authorize('driver'),
  getDriverBookings
);

// Accept or reject a booking
router.patch(
  '/:bookingId/respond',
  protect,
  authorize('driver'),
  respondToBooking
);

// Update booking progress
router.patch(
  '/:bookingId/status',
  protect,
  authorize('driver'),
  updateBookingStatus
);

// Driver cancels an assignment
router.patch(
  '/:bookingId/driver-cancel',
  protect,
  authorize('driver'),
  cancelDriverBooking
);

// ==========================================
// DEBUG: REGISTERED ROUTES
// ==========================================

console.log(
  'REGISTERED BOOKING ROUTES:',
  router.stack
    .filter((layer) => layer.route)
    .map((layer) => ({
      path: layer.route.path,
      methods: Object.keys(layer.route.methods)
    }))
);

module.exports = router;
