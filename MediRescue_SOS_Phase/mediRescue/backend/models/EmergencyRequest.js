const mongoose = require('mongoose');

const emergencyRequestSchema = new mongoose.Schema({
  patient: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  patientName: { type: String, required: true, trim: true },
  patientPhone: { type: String, trim: true, default: '' },
  location: {
    latitude: { type: Number, min: -90, max: 90, required: true },
    longitude: { type: Number, min: -180, max: 180, required: true },
    accuracyMeters: { type: Number, min: 0, default: null }
  },
  notes: { type: String, trim: true, maxlength: 500, default: '' },
  status: { type: String, enum: ['pending', 'acknowledged', 'resolved', 'cancelled'], default: 'pending', index: true },
  acknowledgedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
  resolvedAt: { type: Date, default: null }
}, { timestamps: true });

emergencyRequestSchema.index({ patient: 1, status: 1, createdAt: -1 });
module.exports = mongoose.model('EmergencyRequest', emergencyRequestSchema);
