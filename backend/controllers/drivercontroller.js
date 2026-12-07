const DriverProfile = require('../models/DriverProfile');

const ALLOWED_AMBULANCE_TYPES = [
  'Basic Life Support',
  'Advanced Life Support',
  'Patient Transport'
];

const ALLOWED_EQUIPMENT = [
  'Oxygen Cylinder',
  'Ventilator',
  'Defibrillator',
  'First-Aid Kit',
  'Stretcher',
  'Suction Machine',
  'Basic Emergency Medicines'
];

const EDITABLE_PROFILE_FIELDS = [
  'licenseNumber',
  'vehicleRegistrationNumber',
  'ambulanceType',
  'ambulanceModel',
  'manufacturingYear',
  'patientCapacity',
  'equipment',
  'insuranceExpiry',
  'fitnessCertificateExpiry',
  'permitExpiry'
];

const DOCUMENT_FIELDS = [
  'insuranceExpiry',
  'fitnessCertificateExpiry',
  'permitExpiry'
];

// ==========================================
// GET DRIVER DASHBOARD
// ==========================================

async function getDriverDashboard(req, res, next) {
  try {
    const driverProfile = await DriverProfile.findOne({
      user: req.user._id
    });

    if (!driverProfile) {
      return res.status(404).json({
        success: false,
        message: 'Driver profile not found.'
      });
    }

    return res.status(200).json({
      success: true,
      message: 'Driver dashboard data retrieved successfully.',
      driver: {
        name: req.user.name,
        email: req.user.email,
        phone: req.user.phone,

        licenseNumber: driverProfile.licenseNumber,
        verificationStatus: driverProfile.verificationStatus,
        availability: driverProfile.availability,

        ambulanceType: driverProfile.ambulanceType,
        vehicleRegistrationNumber:
          driverProfile.vehicleRegistrationNumber,

        ambulanceModel: driverProfile.ambulanceModel,
        manufacturingYear: driverProfile.manufacturingYear,
        patientCapacity: driverProfile.patientCapacity,
        equipment: driverProfile.equipment,

        insuranceExpiry: driverProfile.insuranceExpiry,
        fitnessCertificateExpiry:
          driverProfile.fitnessCertificateExpiry,
        permitExpiry: driverProfile.permitExpiry
      }
    });

  } catch (error) {
    next(error);
  }
}

// ==========================================
// UPDATE DRIVER AVAILABILITY
// ==========================================

async function updateAvailability(req, res, next) {
  try {
    const { availability } = req.body;

    if (!['available', 'offline'].includes(availability)) {
      return res.status(400).json({
        success: false,
        message: 'Availability must be available or offline.'
      });
    }

    const driverProfile = await DriverProfile.findOne({
      user: req.user._id
    });

    if (!driverProfile) {
      return res.status(404).json({
        success: false,
        message: 'Driver profile not found.'
      });
    }

    if (driverProfile.availability === 'busy') {
      return res.status(409).json({
        success: false,
        message: 'Availability cannot be changed while handling an assignment.'
      });
    }

    if (
      availability === 'available' &&
      driverProfile.verificationStatus !== 'approved'
    ) {
      return res.status(403).json({
        success: false,
        message: 'Your account must be approved before becoming available.'
      });
    }

    driverProfile.availability = availability;

    await driverProfile.save();

    return res.status(200).json({
      success: true,
      message: 'Driver availability updated successfully.',
      availability: driverProfile.availability
    });

  } catch (error) {
    next(error);
  }
}
// ==========================================
// UPDATE DRIVER GPS LOCATION
// ==========================================

async function updateDriverLocation(req, res, next) {
  try {
    const { latitude, longitude } = req.body;

    // Validate GPS coordinates
    if (
      latitude === undefined ||
      longitude === undefined ||
      latitude === null ||
      longitude === null
    ) {
      return res.status(400).json({
        success: false,
        message: 'Latitude and longitude are required.'
      });
    }

    const lat = Number(latitude);
    const lng = Number(longitude);

    if (
      !Number.isFinite(lat) ||
      !Number.isFinite(lng) ||
      lat < -90 ||
      lat > 90 ||
      lng < -180 ||
      lng > 180
    ) {
      return res.status(400).json({
        success: false,
        message: 'Invalid GPS coordinates.'
      });
    }

    // Find the authenticated driver's profile
    const driverProfile = await DriverProfile.findOne({
      user: req.user._id
    });

    if (!driverProfile) {
      return res.status(404).json({
        success: false,
        message: 'Driver profile not found.'
      });
    }

    // Only approved drivers can share their location
    if (driverProfile.verificationStatus !== 'approved') {
      return res.status(403).json({
        success: false,
        message: 'Your account must be approved before sharing GPS location.'
      });
    }

    // Driver must be available
    if (driverProfile.availability !== 'available') {
      return res.status(403).json({
        success: false,
        message: 'You must be available to share your GPS location.'
      });
    }

    // Save GeoJSON coordinates.
    // GeoJSON order is [longitude, latitude].
    driverProfile.currentLocation = {
      type: 'Point',
      coordinates: [lng, lat]
    };

    driverProfile.locationUpdatedAt = new Date();

    await driverProfile.save();

    return res.status(200).json({
      success: true,
      message: 'GPS location updated successfully.',
      location: {
        latitude: lat,
        longitude: lng,
        updatedAt: driverProfile.locationUpdatedAt
      }
    });

  } catch (error) {
    next(error);
  }
}
// ==========================================
// UPDATE DRIVER PROFILE
// ==========================================

async function updateDriverProfile(req, res, next) {
  try {
    const {
      name,
      phone
    } = req.body;

    const driverProfile = await DriverProfile.findOne({
      user: req.user._id
    });

    if (!driverProfile) {
      return res.status(404).json({
        success: false,
        message: 'Driver profile not found.'
      });
    }

    // Prevent editing during an active assignment.
    if (driverProfile.availability === 'busy') {
      return res.status(409).json({
        success: false,
        message: 'You cannot edit your profile while handling an assignment.'
      });
    }

    const profileUpdates = {};

    // Validate personal information.
    if (name !== undefined) {
      if (typeof name !== 'string' || !name.trim()) {
        return res.status(400).json({
          success: false,
          message: 'Please provide a valid name.'
        });
      }

      req.user.name = name.trim();
    }

    if (phone !== undefined) {
      if (typeof phone !== 'string' || !phone.trim()) {
        return res.status(400).json({
          success: false,
          message: 'Please provide a valid phone number.'
        });
      }

      req.user.phone = phone.trim();
    }

    // Reject fields that drivers are not allowed to change.
    const allowedFields = [
      'name',
      'phone',
      ...EDITABLE_PROFILE_FIELDS
    ];

    const invalidFields = Object.keys(req.body).filter(
      field => !allowedFields.includes(field)
    );

    if (invalidFields.length > 0) {
      return res.status(400).json({
        success: false,
        message: 'You cannot update these fields.',
        fields: invalidFields
      });
    }

    // Check whether important verified information changes.
    let requiresReverification = false;

    const verificationSensitiveFields = [
      'licenseNumber',
      'vehicleRegistrationNumber',
      'ambulanceType',
      'ambulanceModel',
      'manufacturingYear',
      'patientCapacity',
      'equipment',
      'insuranceExpiry',
      'fitnessCertificateExpiry',
      'permitExpiry'
    ];

    // Validate and collect ambulance profile updates.
    for (const field of EDITABLE_PROFILE_FIELDS) {
      if (!Object.prototype.hasOwnProperty.call(req.body, field)) {
        continue;
      }

      const value = req.body[field];

      if (
        ['licenseNumber', 'vehicleRegistrationNumber', 'ambulanceType']
          .includes(field)
      ) {
        if (typeof value !== 'string' || !value.trim()) {
          return res.status(400).json({
            success: false,
            message: `${field} cannot be empty.`
          });
        }

        profileUpdates[field] = value.trim();
      }

      else if (field === 'ambulanceModel') {
        if (typeof value !== 'string') {
          return res.status(400).json({
            success: false,
            message: 'Invalid ambulance model.'
          });
        }

        profileUpdates[field] = value.trim();
      }

      else if (field === 'manufacturingYear') {
        if (value === '' || value === null) {
          profileUpdates[field] = undefined;
        } else {
          const year = Number(value);

          if (
            !Number.isInteger(year) ||
            year < 1980 ||
            year > new Date().getFullYear()
          ) {
            return res.status(400).json({
              success: false,
              message: 'Invalid ambulance manufacturing year.'
            });
          }

          profileUpdates[field] = year;
        }
      }

      else if (field === 'patientCapacity') {
        if (value === '' || value === null) {
          profileUpdates[field] = undefined;
        } else {
          const capacity = Number(value);

          if (
            !Number.isInteger(capacity) ||
            capacity < 1 ||
            capacity > 10
          ) {
            return res.status(400).json({
              success: false,
              message: 'Patient capacity must be between 1 and 10.'
            });
          }

          profileUpdates[field] = capacity;
        }
      }

      else if (field === 'equipment') {
        if (
          !Array.isArray(value) ||
          !value.every(item => ALLOWED_EQUIPMENT.includes(item))
        ) {
          return res.status(400).json({
            success: false,
            message: 'Invalid ambulance equipment selection.'
          });
        }

        profileUpdates[field] = [...new Set(value)];
      }

      else if (DOCUMENT_FIELDS.includes(field)) {
        if (value === '' || value === null) {
          profileUpdates[field] = null;
        } else {
          const date = new Date(value);

          if (Number.isNaN(date.getTime())) {
            return res.status(400).json({
              success: false,
              message: `Invalid ${field} date.`
            });
          }

          profileUpdates[field] = date;
        }
      }
    }

    // Detect changes to important ambulance information.
    for (const field of verificationSensitiveFields) {
      if (
        Object.prototype.hasOwnProperty.call(profileUpdates, field)
      ) {
        const oldValue = driverProfile[field];
        const newValue = profileUpdates[field];

        const oldComparable = Array.isArray(oldValue)
          ? JSON.stringify(oldValue)
          : oldValue instanceof Date
            ? oldValue.getTime()
            : oldValue ?? null;

        const newComparable = Array.isArray(newValue)
          ? JSON.stringify(newValue)
          : newValue instanceof Date
            ? newValue.getTime()
            : newValue ?? null;

        if (oldComparable !== newComparable) {
          requiresReverification = true;
        }
      }
    }

    // Save personal information.
    if (name !== undefined || phone !== undefined) {
      await req.user.save();
    }

    // Apply ambulance profile updates.
    for (const [field, value] of Object.entries(profileUpdates)) {
      driverProfile.set(field, value);
    }

    // Require admin verification after important changes.
    if (
      requiresReverification &&
      driverProfile.verificationStatus === 'approved'
    ) {
      driverProfile.verificationStatus = 'pending';
      driverProfile.availability = 'offline';
    }

    await driverProfile.save();

    return res.status(200).json({
      success: true,
      message: 'Driver profile updated successfully.',
      verificationStatus: driverProfile.verificationStatus,
      availability: driverProfile.availability
    });

  } catch (error) {
    next(error);
  }
}

// ==========================================
// EXPORT CONTROLLERS
// ==========================================

module.exports = {
  getDriverDashboard,
  updateAvailability,
  updateDriverProfile,
  updateDriverLocation
};