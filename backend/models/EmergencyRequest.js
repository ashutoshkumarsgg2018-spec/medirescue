
const mongoose = require('mongoose');

const emergencyRequestSchema = new mongoose.Schema(
  {
    patient: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true
    },

    patientName: {
      type: String,
      required: true,
      trim: true,
      maxlength: 100
    },

    patientPhone: {
      type: String,
      trim: true,
      default: '',
      maxlength: 20
    },

    location: {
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

      accuracyMeters: {
        type: Number,
        min: 0,
        default: null
      }
    },

    notes: {
      type: String,
      trim: true,
      maxlength: 500,
      default: ''
    },

    status: {
      type: String,
      enum: [
        'pending',
        'acknowledged',
        'resolved',
        'cancelled'
      ],
      default: 'pending',
      required: true
    },

    acknowledgedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null
    },

    resolvedAt: {
      type: Date,
      default: null
    }
  },
 {
  timestamps: true
}
);

// Indexes for patient history and admin emergency listing
emergencyRequestSchema.index({
  patient: 1,
  createdAt: -1
});

emergencyRequestSchema.index({
  status: 1,
  createdAt: -1
});

emergencyRequestSchema.index({
  patient: 1,
  status: 1
});

module.exports = mongoose.model(
  'EmergencyRequest',
  emergencyRequestSchema
);
