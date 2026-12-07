const mongoose = require('mongoose');
const EmergencyRequest = require('../models/EmergencyRequest');
const AmbulanceBooking = require('../models/AmbulanceBooking');
const DriverProfile = require('../models/DriverProfile');

// Allowed emergency statuses
const ACTIVE_STATUSES = ['pending', 'acknowledged'];
const VALID_STATUSES = ['acknowledged', 'resolved', 'cancelled'];

// 1. Create emergency request
async function createEmergency(req, res, next) {
  try {
    const { latitude, longitude, accuracyMeters, notes } = req.body || {};

    // Validate GPS coordinates
    if (
      typeof latitude !== 'number' ||
      !Number.isFinite(latitude) ||
      latitude < -90 ||
      latitude > 90 ||
      typeof longitude !== 'number' ||
      !Number.isFinite(longitude) ||
      longitude < -180 ||
      longitude > 180
    ) {
      return res.status(400).json({
        success: false,
        message: 'Valid GPS latitude and longitude are required.'
      });
    }

    // Validate location accuracy
    if (
      accuracyMeters !== undefined &&
      accuracyMeters !== null &&
      (
        typeof accuracyMeters !== 'number' ||
        !Number.isFinite(accuracyMeters) ||
        accuracyMeters < 0
      )
    ) {
      return res.status(400).json({
        success: false,
        message: 'Location accuracy must be a non-negative number.'
      });
    }

    // Validate notes
    if (notes !== undefined && typeof notes !== 'string') {
      return res.status(400).json({
        success: false,
        message: 'Emergency notes must be text.'
      });
    }

    // Check existing active emergency
    const activeEmergency = await EmergencyRequest.findOne({
      patient: req.user._id,
      status: { $in: ACTIVE_STATUSES }
    });

    if (activeEmergency) {
      return res.status(409).json({
        success: false,
        message: 'You already have an active emergency request.',
        emergency: activeEmergency
      });
    }

    // Create emergency
    const emergency = await EmergencyRequest.create({
      patient: req.user._id,
      patientName: req.user.name,
      patientPhone: req.user.phone || '',
      location: {
        latitude,
        longitude,
        accuracyMeters: accuracyMeters ?? null
      },
      notes: (notes || '').trim().slice(0, 500),
      status: 'pending'
    });

    return res.status(201).json({
      success: true,
      message: 'Emergency request successfully submitted.',
      emergency
    });

  } catch (error) {
    next(error);
  }
}

// 2. Get patient's emergency history
async function getMyEmergencies(req, res, next) {
  try {
    const emergencies = await EmergencyRequest.find({
      patient: req.user._id
    })
      .sort({ createdAt: -1 })
      .limit(20)
      .lean();

    return res.status(200).json({
      success: true,
      count: emergencies.length,
      emergencies
    });

  } catch (error) {
    next(error);
  }
}

// 3. Get all emergencies for admin/dispatcher
// Get all emergency requests with their associated ambulance bookings
async function getAllEmergencies(req, res, next) {
  try {
    const emergencies = await EmergencyRequest.find()
      .populate('patient', 'name email phone')
      .populate('acknowledgedBy', 'name')
      .sort({ createdAt: -1 })
      .limit(100)
      .lean();

    // Collect SOS IDs
    const emergencyIds = emergencies.map(item => item._id);

    // Fetch associated ambulance bookings
    const bookings = await AmbulanceBooking.find({
      emergencyRequest: { $in: emergencyIds }
    })
      .populate('driver', 'name phone')
      .populate(
        'ambulance',
        'vehicleRegistrationNumber ambulanceType ambulanceModel'
      )
      .lean();

    // Create lookup map: SOS ID -> booking
    const bookingMap = new Map(
      bookings.map(booking => [
        booking.emergencyRequest.toString(),
        booking
      ])
    );

    // Attach booking information to each SOS
    const emergenciesWithBookings = emergencies.map(emergency => ({
      ...emergency,
      booking: bookingMap.get(emergency._id.toString()) || null
    }));

    return res.status(200).json({
      success: true,
      count: emergenciesWithBookings.length,
      emergencies: emergenciesWithBookings
    });

  } catch (error) {
    next(error);
  }
}
// 4. Update emergency status
async function updateEmergencyStatus(req, res, next) {
  try {
    const { id } = req.params;
    const { status } = req.body || {};

    // Validate MongoDB ID
    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid emergency request ID.'
      });
    }

    // Validate requested status
    if (!VALID_STATUSES.includes(status)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid emergency status.'
      });
    }

    // Define allowed status transitions
    let allowedCurrentStatuses = [];

    if (status === 'acknowledged') {
      allowedCurrentStatuses = ['pending'];
    }

    if (status === 'resolved') {
      allowedCurrentStatuses = ['acknowledged'];
    }

    if (status === 'cancelled') {
      allowedCurrentStatuses = ['pending', 'acknowledged'];
    }

    const updateFields = { status };

    if (status === 'acknowledged') {
      updateFields.acknowledgedBy = req.user._id;
    }

    if (status === 'resolved' || status === 'cancelled') {
      updateFields.resolvedAt = new Date();
    }

    // Atomic update prevents simultaneous conflicting status changes
    const emergency = await EmergencyRequest.findOneAndUpdate(
      {
        _id: id,
        status: { $in: allowedCurrentStatuses }
      },
      {
        $set: updateFields
      },
      {
        new: true,
        runValidators: true
      }
    )
      .populate('patient', 'name email phone')
      .populate('acknowledgedBy', 'name');

    if (!emergency) {
      const existing = await EmergencyRequest.findById(id);

      if (!existing) {
        return res.status(404).json({
          success: false,
          message: 'Emergency request not found.'
        });
      }

      return res.status(409).json({
        success: false,
        message: `Cannot change emergency status from ${existing.status} to ${status}.`
      });
    }

    return res.status(200).json({
      success: true,
      message: `Emergency request marked as ${status}.`,
      emergency
    });

  } catch (error) {
    next(error);
  }
}
// 5. Admin/dispatcher dispatches an ambulance for an SOS request
async function dispatchEmergency(req, res, next) {
  let reservedAmbulance = null;
  let createdBooking = null;
  let reusedBooking = null;
  let previousBookingData = null;

  try {
    const { id } = req.params;
    const { ambulanceId } = req.body || {};

    // Validate IDs
    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid emergency request ID.'
      });
    }

    if (!mongoose.isValidObjectId(ambulanceId)) {
      return res.status(400).json({
        success: false,
        message: 'Valid ambulance ID is required.'
      });
    }

    // Find active SOS request
    const emergency = await EmergencyRequest.findOne({
      _id: id,
      status: { $in: ACTIVE_STATUSES }
    });

    if (!emergency) {
      return res.status(404).json({
        success: false,
        message: 'Active emergency request not found.'
      });
    }

    // Prevent another active booking for this patient
    const existingPatientBooking = await AmbulanceBooking.findOne({
      patient: emergency.patient,
      status: { $in: [
        'pending',
        'accepted',
        'driver_arriving',
        'arrived',
        'in_progress'
      ] }
    });

    if (existingPatientBooking) {
      return res.status(409).json({
        success: false,
        message: 'Patient already has an active ambulance booking.',
        bookingId: existingPatientBooking._id
      });
    }

    // Check whether this SOS already has a booking
    const existingEmergencyBooking = await AmbulanceBooking.findOne({
      emergencyRequest: emergency._id
    });

    // Only cancelled or rejected bookings can be reassigned
    if (
      existingEmergencyBooking &&
      !['cancelled', 'rejected'].includes(existingEmergencyBooking.status)
    ) {
      return res.status(409).json({
        success: false,
        message: 'An active or completed booking already exists for this SOS.',
        bookingId: existingEmergencyBooking._id,
        status: existingEmergencyBooking.status
      });
    }

    // Only use ambulances with recent GPS updates
    const gpsCutoff = new Date(Date.now() - 5 * 60 * 1000);

    // Atomically reserve selected ambulance
    reservedAmbulance = await DriverProfile.findOneAndUpdate(
      {
        _id: ambulanceId,
        verificationStatus: 'approved',
        availability: 'available',
        locationUpdatedAt: { $gte: gpsCutoff }
      },
      {
        $set: { availability: 'busy' }
      },
      {
        new: true
      }
    );

    if (!reservedAmbulance) {
      return res.status(409).json({
        success: false,
        message: 'Selected ambulance is unavailable or its GPS location is outdated.'
      });
    }

    const bookingData = {
      patient: emergency.patient,
      driver: reservedAmbulance.user,
      ambulance: reservedAmbulance._id,
      emergencyRequest: emergency._id,
      bookingType: 'emergency',
      pickupLocation: {
        latitude: emergency.location.latitude,
        longitude: emergency.location.longitude,
        address: 'Patient SOS GPS Location'
      },
      destination: 'Nearest Hospital',
      patientNotes: emergency.notes || 'Emergency assistance required.',
      status: 'pending',
      requestedAt: new Date(),
      acceptedAt: null,
      completedAt: null,
      rejectedAt: null,
      cancelledAt: null
    };

    if (existingEmergencyBooking) {
      // Save previous booking data for rollback
      previousBookingData = existingEmergencyBooking.toObject();

      // Reuse the cancelled/rejected booking
      reusedBooking = await AmbulanceBooking.findOneAndUpdate(
        {
          _id: existingEmergencyBooking._id,
          status: { $in: ['cancelled', 'rejected'] }
        },
        {
          $set: bookingData
        },
        {
          new: true,
          runValidators: true
        }
      );

      if (!reusedBooking) {
  // Release the ambulance because reassignment failed
  await DriverProfile.updateOne(
    {
      _id: reservedAmbulance._id,
      availability: 'busy'
    },
    {
      $set: { availability: 'available' }
    }
  );

  reservedAmbulance = null;

  return res.status(409).json({
    success: false,
    message: 'Booking was changed by another request. Refresh and try again.'
  });
}
    } else {
      // First dispatch: create a new booking
      createdBooking = await AmbulanceBooking.create(bookingData);
    }

    // Acknowledge SOS after successful booking creation/reassignment
    const updatedEmergency = await EmergencyRequest.findOneAndUpdate(
      {
        _id: emergency._id,
        status: { $in: ACTIVE_STATUSES }
      },
      {
        $set: {
          status: 'acknowledged',
          acknowledgedBy: req.user._id
        }
      },
      {
        new: true,
        runValidators: true
      }
    );

    if (!updatedEmergency) {
      throw new Error('SOS status changed before dispatch could be completed.');
    }

    const finalBooking = createdBooking || reusedBooking;

    // Return populated booking details
    const populatedBooking = await AmbulanceBooking.findById(finalBooking._id)
      .populate('patient', 'name phone')
      .populate('driver', 'name phone')
      .populate('ambulance');

    return res.status(200).json({
      success: true,
      message: existingEmergencyBooking
        ? 'Another ambulance has been successfully assigned to this SOS.'
        : 'Ambulance successfully dispatched for the emergency.',
      emergency: updatedEmergency,
      booking: populatedBooking
    });

  } catch (error) {

    // Roll back newly created booking
    if (createdBooking) {
      await AmbulanceBooking.deleteOne({
        _id: createdBooking._id
      }).catch(() => {});
    }

    // Restore previous booking if reassignment failed
    if (reusedBooking && previousBookingData) {
      await AmbulanceBooking.updateOne(
        {
          _id: reusedBooking._id,
          driver: reservedAmbulance?.user,
          status: 'pending'
        },
        {
          $set: {
            driver: previousBookingData.driver,
            ambulance: previousBookingData.ambulance,
            pickupLocation: previousBookingData.pickupLocation,
            destination: previousBookingData.destination,
            patientNotes: previousBookingData.patientNotes,
            status: previousBookingData.status,
            requestedAt: previousBookingData.requestedAt,
            acceptedAt: previousBookingData.acceptedAt,
            completedAt: previousBookingData.completedAt,
            rejectedAt: previousBookingData.rejectedAt,
            cancelledAt: previousBookingData.cancelledAt
          }
        }
      ).catch(() => {});
    }

    // Release newly reserved ambulance
    if (reservedAmbulance) {
      await DriverProfile.updateOne(
        {
          _id: reservedAmbulance._id,
          availability: 'busy'
        },
        {
          $set: { availability: 'available' }
        }
      ).catch(() => {});
    }

    if (error.code === 11000) {
      return res.status(409).json({
        success: false,
        message: 'An ambulance booking already exists for this SOS request.'
      });
    }

    console.error('Dispatch emergency error:', error);
    return next(error);
  }
}
module.exports = {
  createEmergency,
  getMyEmergencies,
  getAllEmergencies,
  updateEmergencyStatus,
  dispatchEmergency
};
