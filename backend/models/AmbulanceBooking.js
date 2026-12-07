const mongoose = require('mongoose');

const ambulanceBookingSchema = new mongoose.Schema(
  {
    patient: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true
    },

    driver: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true
    },

    ambulance: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'DriverProfile',
      required: true
    },

    emergencyRequest: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'EmergencyRequest',
      default: null
    },

    bookingType: {
      type: String,
      enum: ['normal', 'emergency'],
      required: true,
      default: 'normal'
    },

    pickupLocation: {
      latitude: {
        type: Number,
        required: true,
        min: -90,
        max: 90
      },
      longitude: {
        type: Number,
        required: true,
        min: -180,
        max: 180
      },
      address: {
        type: String,
        trim: true,
        default: ''
      }
    },

    destination: {
      type: String,
      trim: true,
      default: ''
    },

    patientNotes: {
      type: String,
      trim: true,
      maxlength: 500,
      default: ''
    },

    status: {
      type: String,
      enum: [
        'pending',
        'accepted',
        'rejected',
        'driver_arriving',
        'arrived',
        'in_progress',
        'completed',
        'cancelled'
      ],
      default: 'pending',
      required: true
    },

    requestedAt: {
      type: Date,
      default: Date.now
    },

    acceptedAt: {
      type: Date,
      default: null
    },

    completedAt: {
      type: Date,
      default: null
    },

    rejectedAt: {
      type: Date,
      default: null
    },

    cancelledAt: {
      type: Date,
      default: null
    }
  },
  {
    timestamps: true
  }
);

// Patient booking history
ambulanceBookingSchema.index({
  patient: 1,
  createdAt: -1
});

// Driver incoming requests
ambulanceBookingSchema.index({
  driver: 1,
  status: 1,
  createdAt: -1
});

// Prevent duplicate emergency bookings for one SOS request.
ambulanceBookingSchema.index(
  { emergencyRequest: 1 },
  {
    unique: true,
    partialFilterExpression: {
      emergencyRequest: { $type: 'objectId' }
    }
  }
);

module.exports = mongoose.model(
  'AmbulanceBooking',
  ambulanceBookingSchema
);