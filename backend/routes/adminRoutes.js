const express = require('express');

const {
  getAllDrivers,
  getPendingDrivers,
  approveDriver,
  rejectDriver
} = require('../controllers/admincontroller');

const { protect, authorize } = require('../middleware/auth');

const router = express.Router();

// All routes require admin authentication
router.use(protect, authorize('admin'));

// Get all registered drivers
router.get('/drivers', getAllDrivers);

// Get pending drivers
router.get('/drivers/pending', getPendingDrivers);

// Approve a driver
router.patch('/drivers/:id/approve', approveDriver);

// Reject a driver
router.patch('/drivers/:id/reject', rejectDriver);

module.exports = router;