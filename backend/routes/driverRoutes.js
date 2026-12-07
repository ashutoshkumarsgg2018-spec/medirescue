const express = require('express');

const {
  getDriverDashboard,
  updateAvailability,
  updateDriverProfile,
  updateDriverLocation
} = require('../controllers/drivercontroller');

const { protect, authorize } = require('../middleware/auth');

const router = express.Router();
// Update driver GPS location
router.patch(
  '/location',
  protect,
  authorize('driver'),
  updateDriverLocation
);

// Get driver dashboard
router.get(
  '/dashboard',
  protect,
  authorize('driver'),
  getDriverDashboard
);

// Update driver availability
router.patch(
  '/availability',
  protect,
  authorize('driver'),
  updateAvailability
);

// Update driver profile
router.patch(
  '/profile',
  protect,
  authorize('driver'),
  updateDriverProfile
);

module.exports = router;