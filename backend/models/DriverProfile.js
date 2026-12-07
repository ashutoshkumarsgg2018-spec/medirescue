const mongoose = require('mongoose');

const locationSchema = new mongoose.Schema({
  type: {
    type: String,
    enum: ['Point'],
    required: true
  },
  coordinates: {
    type: [Number],
    required: true,
    validate: {
      validator: function (coordinates) {
        return (
          coordinates.length === 2 &&
          coordinates.every(Number.isFinite) &&
          coordinates[0] >= -180 &&
          coordinates[0] <= 180 &&
          coordinates[1] >= -90 &&
          coordinates[1] <= 90
        );
      },
      message: 'Coordinates must be [longitude, latitude].'
    }
  }
}, { _id: false });

const driverProfileSchema = new mongoose.Schema({
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
    unique: true
  },

  // Driver information
  licenseNumber: {
    type: String,
    required: true,
    trim: true,
    uppercase: true
  },

  // Ambulance identification
  vehicleRegistrationNumber: {
    type: String,
    required: true,
    trim: true,
    uppercase: true
  },

  ambulanceType: {
    type: String,
    enum: [
      'Basic Life Support',
      'Advanced Life Support',
      'Patient Transport'
    ],
    required: true
  },

  ambulanceModel: {
    type: String,
    trim: true,
    maxlength: 100
  },
  vehicleImage: {
  type: String,
  trim: true,
  default: ''
},

  manufacturingYear: {
    type: Number,
    min: 1980,
    max: new Date().getFullYear()
  },

  patientCapacity: {
    type: Number,
    min: 1,
    max: 10
  },

  // Medical equipment available
  equipment: {
    type: [{
      type: String,
      enum: [
        'Oxygen Cylinder',
        'Ventilator',
        'Defibrillator',
        'First-Aid Kit',
        'Stretcher',
        'Suction Machine',
        'Basic Emergency Medicines'
      ]
    }],
    default: []
  },

  // Document expiry information
  insuranceExpiry: {
    type: Date
  },

  fitnessCertificateExpiry: {
    type: Date
  },

  permitExpiry: {
    type: Date
  },

  // Admin verification
  verificationStatus: {
    type: String,
    enum: ['pending', 'approved', 'rejected'],
    default: 'pending'
  },

  // Ambulance availability
  availability: {
    type: String,
    enum: ['offline', 'available', 'busy'],
    default: 'offline'
  },

  // GPS location
  currentLocation: {
    type: locationSchema,
    default: undefined
  },

  locationUpdatedAt: {
    type: Date,
    default: null
  }

}, { timestamps: true });

driverProfileSchema.index({ currentLocation: '2dsphere' });

module.exports = mongoose.model('DriverProfile', driverProfileSchema);