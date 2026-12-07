const mongoose = require('mongoose');

const AmbulanceBooking = require('../models/AmbulanceBooking');
const DriverProfile = require('../models/DriverProfile');
const EmergencyRequest = require('../models/EmergencyRequest');

const ACTIVE_BOOKING_STATUSES = [
  'pending',
  'accepted',
  'driver_arriving',
  'arrived',
  'in_progress'
];

const GPS_MAX_AGE_MINUTES = 5;

// --------------------------------------------------
// 1. CREATE NORMAL OR EMERGENCY BOOKING
// --------------------------------------------------

exports.createBooking = async (req, res) => {
  let reservedDriverProfile = null;

  try {
    const patientId = req.user._id;

    const {
      ambulanceId,
      bookingType = 'normal',
      emergencyRequestId,
      pickupLocation,
      destination,
      patientNotes
    } = req.body;

    // Validate booking type
    if (!['normal', 'emergency'].includes(bookingType)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid booking type.'
      });
    }

    // Validate ambulance ID
    if (!mongoose.Types.ObjectId.isValid(ambulanceId)) {
      return res.status(400).json({
        success: false,
        message: 'Valid ambulance ID is required.'
      });
    }

    // Validate pickup location
    const latitude = Number(pickupLocation?.latitude);
    const longitude = Number(pickupLocation?.longitude);

    if (
      !Number.isFinite(latitude) ||
      !Number.isFinite(longitude) ||
      latitude < -90 ||
      latitude > 90 ||
      longitude < -180 ||
      longitude > 180
    ) {
      return res.status(400).json({
        success: false,
        message: 'Valid pickup latitude and longitude are required.'
      });
    }

    // Emergency bookings must reference an existing SOS request
    if (bookingType === 'emergency') {
      if (!mongoose.Types.ObjectId.isValid(emergencyRequestId)) {
        return res.status(400).json({
          success: false,
          message: 'A valid emergency request ID is required.'
        });
      }

      const emergencyRequest = await EmergencyRequest.findOne({
        _id: emergencyRequestId,
        patient: patientId,
        status: { $in: ['pending', 'acknowledged'] }
      });

      if (!emergencyRequest) {
        return res.status(404).json({
          success: false,
          message: 'Active SOS request not found.'
        });
      }
    } else if (emergencyRequestId) {
      return res.status(400).json({
        success: false,
        message: 'Normal bookings cannot contain an SOS request ID.'
      });
    }

    // Prevent patients from creating multiple active bookings
    const existingPatientBooking = await AmbulanceBooking.findOne({
      patient: patientId,
      status: { $in: ACTIVE_BOOKING_STATUSES }
    });

    if (existingPatientBooking) {
      return res.status(409).json({
        success: false,
        message: 'You already have an active ambulance booking.',
        bookingId: existingPatientBooking._id
      });
    }

    // Prevent duplicate booking for the same SOS request
    if (bookingType === 'emergency') {
      const existingEmergencyBooking = await AmbulanceBooking.findOne({
        emergencyRequest: emergencyRequestId
      });

      if (existingEmergencyBooking) {
        return res.status(409).json({
          success: false,
          message: 'An ambulance booking already exists for this SOS request.',
          bookingId: existingEmergencyBooking._id
        });
      }
    }

    // Atomically reserve the ambulance
    const gpsCutoff = new Date(
      Date.now() - GPS_MAX_AGE_MINUTES * 60 * 1000
    );

    reservedDriverProfile = await DriverProfile.findOneAndUpdate(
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

    if (!reservedDriverProfile) {
      return res.status(409).json({
        success: false,
        message: 'This ambulance is unavailable or its GPS location is outdated.'
      });
    }

    // Create booking
    const booking = await AmbulanceBooking.create({
      patient: patientId,
      driver: reservedDriverProfile.user,
      ambulance: reservedDriverProfile._id,
      emergencyRequest:
        bookingType === 'emergency' ? emergencyRequestId : null,
      bookingType,
      pickupLocation: {
        latitude,
        longitude,
        address: pickupLocation.address || ''
      },
      destination: destination || '',
      patientNotes: patientNotes || '',
      status: 'pending'
    });

    const populatedBooking = await AmbulanceBooking.findById(booking._id)
      .populate('patient', 'name phone')
      .populate('driver', 'name phone')
      .populate('ambulance');

    return res.status(201).json({
      success: true,
      message:
        bookingType === 'emergency'
          ? 'Emergency ambulance booking request sent successfully.'
          : 'Ambulance booking request sent successfully.',
      booking: populatedBooking
    });

  } catch (error) {
    // Release ambulance if booking creation fails
    if (reservedDriverProfile) {
      await DriverProfile.updateOne(
        {
          _id: reservedDriverProfile._id,
          availability: 'busy'
        },
        {
          $set: { availability: 'available' }
        }
      ).catch(() => {});
    }

    // Handle duplicate SOS booking index
    if (error.code === 11000) {
      return res.status(409).json({
        success: false,
        message: 'A booking already exists for this emergency request.'
      });
    }

    console.error('Create booking error:', error);

    return res.status(500).json({
      success: false,
      message: 'Failed to create ambulance booking.'
    });
  }
};


// --------------------------------------------------
// 2. GET PATIENT BOOKINGS
// --------------------------------------------------

exports.getPatientBookings = async (req, res) => {
  try {
    const bookings = await AmbulanceBooking.find({
      patient: req.user._id
    })
      .populate('driver', 'name phone')
      .populate('ambulance')
      .sort({ createdAt: -1 });

    return res.status(200).json({
      success: true,
      count: bookings.length,
      bookings
    });

  } catch (error) {
    console.error('Get patient bookings error:', error);

    return res.status(500).json({
      success: false,
      message: 'Failed to retrieve patient bookings.'
    });
  }
};


// --------------------------------------------------
// 3. GET DRIVER BOOKINGS
// --------------------------------------------------

exports.getDriverBookings = async (req, res) => {
  try {
    const bookings = await AmbulanceBooking.find({
      driver: req.user._id
    })
      .populate('patient', 'name phone')
      .populate('ambulance')
      .sort({ createdAt: -1 });

    return res.status(200).json({
      success: true,
      count: bookings.length,
      bookings
    });

  } catch (error) {
    console.error('Get driver bookings error:', error);

    return res.status(500).json({
      success: false,
      message: 'Failed to retrieve driver bookings.'
    });
  }
};


// --------------------------------------------------
// 4. DRIVER ACCEPTS OR REJECTS BOOKING
// --------------------------------------------------

exports.respondToBooking = async (req, res) => {
  try {
    const { bookingId } = req.params;
    const { action } = req.body;
    console.log('DEBUG RESPOND BOOKING:', {
  bookingId,
  action,
  driverId: req.user?._id
});

    // Validate booking ID
    if (!mongoose.Types.ObjectId.isValid(bookingId)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid booking ID.'
      });
    }

    // Validate action
    if (!['accept', 'reject'].includes(action)) {
      return res.status(400).json({
        success: false,
        message: 'Action must be accept or reject.'
      });
    }

    // Only the assigned driver can respond to a pending booking
    const booking = await AmbulanceBooking.findOne({
      _id: bookingId,
      driver: req.user._id,
      status: 'pending'
    });

    if (!booking) {
      return res.status(404).json({
        success: false,
        message: 'Pending booking not found.'
      });
    }

    const update = action === 'accept'
      ? {
          $set: {
            status: 'accepted',
            acceptedAt: new Date()
          }
        }
      : {
          $set: {
            status: 'rejected',
            rejectedAt: new Date()
          }
        };

    // Conditional update prevents duplicate responses
    const updatedBooking = await AmbulanceBooking.findOneAndUpdate(
      {
        _id: bookingId,
        driver: req.user._id,
        status: 'pending'
      },
      update,
      { new: true }
    )
      .populate('patient', 'name phone')
      .populate('ambulance');

    if (!updatedBooking) {
      return res.status(409).json({
        success: false,
        message: 'This booking has already been processed.'
      });
    }

    // Rejected ambulance becomes available again
    if (action === 'reject') {
      await DriverProfile.updateOne(
        {
          _id: booking.ambulance,
          availability: 'busy'
        },
        {
          $set: { availability: 'available' }
        }
      );
    }

    return res.status(200).json({
      success: true,
      message:
        action === 'accept'
          ? 'Ambulance booking accepted.'
          : 'Ambulance booking rejected.',
      booking: updatedBooking
    });

  } catch (error) {
    console.error('Respond to booking error:', error);

    return res.status(500).json({
      success: false,
      message: 'Failed to process booking response.'
    });
  }
};


// --------------------------------------------------
// 5. DRIVER UPDATES BOOKING PROGRESS
// --------------------------------------------------

exports.updateBookingStatus = async (req, res) => {
  try {
    const { bookingId } = req.params;
    const { status } = req.body;

    console.log('DEBUG UPDATE BOOKING STATUS:', {
      bookingId,
      status,
      driverId: req.user?._id
    });

    const allowedTransitions = {
      accepted: ['driver_arriving'],
      driver_arriving: ['arrived'],
      arrived: ['in_progress'],
      in_progress: ['completed']
    };

    // Validate booking ID
    if (!mongoose.Types.ObjectId.isValid(bookingId)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid booking ID.'
      });
    }

    // Validate requested status
    if (!Object.values(allowedTransitions).flat().includes(status)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid booking status update.'
      });
    }

    const booking = await AmbulanceBooking.findOne({
      _id: bookingId,
      driver: req.user._id
    });

    if (!booking) {
      return res.status(404).json({
        success: false,
        message: 'Booking not found.'
      });
    }

    if (!allowedTransitions[booking.status]?.includes(status)) {
      return res.status(409).json({
        success: false,
        message: `Cannot change booking status from ${booking.status} to ${status}.`
      });
    }

    const updateFields = { status };

    if (status === 'completed') {
      updateFields.completedAt = new Date();
    }

    const updatedBooking = await AmbulanceBooking.findOneAndUpdate(
      {
        _id: bookingId,
        driver: req.user._id,
        status: booking.status
      },
      {
        $set: updateFields
      },
      {
        new: true
      }
    )
      .populate('patient', 'name phone')
      .populate('ambulance');

    if (!updatedBooking) {
      return res.status(409).json({
        success: false,
        message: 'Booking status changed. Refresh and try again.'
      });
    }

    // Completed trip releases the ambulance
if (status === 'completed') {
  const releasedAmbulance = await DriverProfile.findByIdAndUpdate(
    booking.ambulance,
    {
      $set: { availability: 'available' }
    },
    {
      new: true
    }
  );

  if (!releasedAmbulance) {
    console.error(
      'AMBULANCE RELEASE FAILED. DriverProfile not found:',
      booking.ambulance
    );
  } else {
    console.log('AMBULANCE RELEASED:', {
      ambulanceId: releasedAmbulance._id,
      availability: releasedAmbulance.availability
    });
  }
}

    return res.status(200).json({
      success: true,
      message: `Booking status updated to ${status}.`,
      booking: updatedBooking
    });

  } catch (error) {
    console.error('Update booking status error:', error);

    return res.status(500).json({
      success: false,
      message: 'Failed to update booking status.'
    });
  }
};


// --------------------------------------------------
// 6. PATIENT CANCELS BOOKING
// --------------------------------------------------

exports.cancelBooking = async (req, res) => {
  try {
    const { bookingId } = req.params;

    // Validate booking ID
    if (!mongoose.Types.ObjectId.isValid(bookingId)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid booking ID.'
      });
    }

    const booking = await AmbulanceBooking.findOne({
      _id: bookingId,
      patient: req.user._id,
      status: { $in: ['pending', 'accepted'] }
    });

    if (!booking) {
      return res.status(404).json({
        success: false,
        message: 'Cancellable booking not found.'
      });
    }

    const cancelledBooking = await AmbulanceBooking.findOneAndUpdate(
      {
        _id: bookingId,
        patient: req.user._id,
        status: { $in: ['pending', 'accepted'] }
      },
      {
        $set: {
          status: 'cancelled',
          cancelledAt: new Date()
        }
      },
      { new: true }
    );

    if (!cancelledBooking) {
      return res.status(409).json({
        success: false,
        message: 'Booking status changed. Refresh and try again.'
      });
    }

    // Release the reserved ambulance
    await DriverProfile.updateOne(
      {
        _id: booking.ambulance,
        availability: 'busy'
      },
      {
        $set: { availability: 'available' }
      }
    );

    return res.status(200).json({
      success: true,
      message: 'Ambulance booking cancelled successfully.',
      booking: cancelledBooking
    });

  } catch (error) {
    console.error('Cancel booking error:', error);

    return res.status(500).json({
      success: false,
      message: 'Failed to cancel booking.'
    });
  }
};
// --------------------------------------------------
// DRIVER CANCELS AN ASSIGNMENT
// --------------------------------------------------

exports.cancelDriverBooking = async (req, res) => {
  try {
    const { bookingId } = req.params;

    if (!mongoose.Types.ObjectId.isValid(bookingId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid booking ID."
      });
    }

    // Only the assigned driver can cancel their assignment.
    // Cancellation is allowed before the ambulance starts travelling.
    const booking = await AmbulanceBooking.findOne({
      _id: bookingId,
      driver: req.user._id,
      status: { $in: ["pending", "accepted"] }
    });

    if (!booking) {
      return res.status(404).json({
        success: false,
        message: "No cancellable assignment found."
      });
    }

    const cancelledBooking = await AmbulanceBooking.findOneAndUpdate(
      {
        _id: bookingId,
        driver: req.user._id,
        status: { $in: ["pending", "accepted"] }
      },
      {
        $set: {
          status: "cancelled",
          cancelledAt: new Date()
        }
      },
      { new: true }
    );

    if (!cancelledBooking) {
      return res.status(409).json({
        success: false,
        message: "Booking status changed. Refresh and try again."
      });
    }

    // Release the ambulance.
    await DriverProfile.updateOne(
      {
        _id: booking.ambulance,
        availability: "busy"
      },
      {
        $set: {
          availability: "available"
        }
      }
    );

    return res.status(200).json({
      success: true,
      message: "Assignment cancelled successfully.",
      booking: cancelledBooking
    });

  } catch (error) {
    console.error("Driver cancellation error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to cancel assignment."
    });
  }
};