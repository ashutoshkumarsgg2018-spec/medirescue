const express = require('express');

const {
  getNearbyAmbulances
} = require('../controllers/ambulanceController');

const { protect, authorize } = require('../middleware/auth');

const router = express.Router();

// Find nearby available ambulances
router.get(
  '/nearby',
  protect,
  authorize('patient'),
  getNearbyAmbulances
);

module.exports = router;