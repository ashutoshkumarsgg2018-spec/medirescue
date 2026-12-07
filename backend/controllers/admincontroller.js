const DriverProfile = require('../models/DriverProfile');


// Get all registered drivers
async function getAllDrivers(req, res, next) {
  try {
    const drivers = await DriverProfile.find()
      .populate('user', 'name email phone isActive')
      .sort({ createdAt: -1 });

    return res.status(200).json({
      success: true,
      count: drivers.length,
      drivers
    });
  } catch (error) {
    next(error);
  }
}

// Get pending driver verification requests
async function getPendingDrivers(req, res, next) {
  try {
    const drivers = await DriverProfile.find({
      verificationStatus: 'pending'
    })
      .populate('user', 'name email phone')
      .sort({ createdAt: -1 });

    return res.status(200).json({
      success: true,
      count: drivers.length,
      drivers
    });
  } catch (error) {
    next(error);
  }
}

// Approve a driver
async function approveDriver(req, res, next) {
  try {
    const driver = await DriverProfile.findById(req.params.id);

    if (!driver) {
      return res.status(404).json({
        success: false,
        message: 'Driver not found.'
      });
    }

    if (driver.verificationStatus === 'approved') {
      return res.status(409).json({
        success: false,
        message: 'Driver is already approved.'
      });
    }

    driver.verificationStatus = 'approved';
driver.availability = 'offline';

await driver.save();

    return res.status(200).json({
      success: true,
      message: 'Driver approved successfully.',
      driver
    });
  } catch (error) {
    next(error);
  }
}

// Reject a driver
async function rejectDriver(req, res, next) {
  try {
    const driver = await DriverProfile.findById(req.params.id);

    if (!driver) {
      return res.status(404).json({
        success: false,
        message: 'Driver not found.'
      });
    }

    if (driver.availability === 'busy') {
      return res.status(409).json({
        success: false,
        message: 'Cannot reject a driver handling an assignment.'
      });
    }

    driver.verificationStatus = 'rejected';
    driver.availability = 'offline';

    await driver.save();

    return res.status(200).json({
      success: true,
      message: 'Driver rejected successfully.',
      driver
    });
  } catch (error) {
    next(error);
  }
}

module.exports = {
  getAllDrivers,
  getPendingDrivers,
  approveDriver,
  rejectDriver
};