const express = require('express');
const {
  getDriverDashboard,
  updateAvailability
} = require('../controllers/drivercontroller');

const { protect, authorize } = require('../middleware/auth');

const router = express.Router();

router.get(
  '/dashboard',
  protect,
  authorize('driver'),
  getDriverDashboard
);

router.patch(
  '/availability',
  protect,
  authorize('driver'),
  updateAvailability
);

module.exports = router;