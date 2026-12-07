const mongoose = require('mongoose');
const EmergencyRequest = require('../models/EmergencyRequest');

async function createEmergency(req, res, next) {
  try {
    const { latitude, longitude, accuracyMeters, notes } = req.body || {};
    if (!Number.isFinite(latitude) || latitude < -90 || latitude > 90 ||
        !Number.isFinite(longitude) || longitude < -180 || longitude > 180) {
      return res.status(400).json({ success: false, message: 'A valid GPS latitude and longitude are required.' });
    }
    if (accuracyMeters != null && (!Number.isFinite(accuracyMeters) || accuracyMeters < 0)) {
      return res.status(400).json({ success: false, message: 'Location accuracy must be a non-negative number.' });
    }
    const active = await EmergencyRequest.findOne({ patient: req.user._id, status: { $in: ['pending', 'acknowledged'] } });
    if (active) return res.status(409).json({ success: false, message: 'You already have an active emergency request.', emergency: active });

    const emergency = await EmergencyRequest.create({
      patient: req.user._id,
      patientName: req.user.name,
      patientPhone: req.user.phone || '',
      location: { latitude, longitude, accuracyMeters: accuracyMeters ?? null },
      notes: typeof notes === 'string' ? notes.trim().slice(0, 500) : ''
    });
    return res.status(201).json({ success: true, message: 'Emergency request submitted to the MediRescue admin panel.', emergency });
  } catch (error) { next(error); }
}

async function getMyEmergencies(req, res, next) {
  try {
    const emergencies = await EmergencyRequest.find({ patient: req.user._id }).sort({ createdAt: -1 }).limit(20);
    res.json({ success: true, emergencies });
  } catch (error) { next(error); }
}

async function getAllEmergencies(req, res, next) {
  try {
    const emergencies = await EmergencyRequest.find().populate('patient', 'name email phone').populate('acknowledgedBy', 'name').sort({ createdAt: -1 }).limit(100);
    res.json({ success: true, emergencies });
  } catch (error) { next(error); }
}

async function updateEmergencyStatus(req, res, next) {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) return res.status(400).json({ success: false, message: 'Invalid emergency request ID.' });
    const { status } = req.body || {};
    if (!['acknowledged', 'resolved', 'cancelled'].includes(status)) return res.status(400).json({ success: false, message: 'Invalid status transition.' });
    const emergency = await EmergencyRequest.findById(req.params.id);
    if (!emergency) return res.status(404).json({ success: false, message: 'Emergency request not found.' });
    if (['resolved', 'cancelled'].includes(emergency.status)) return res.status(409).json({ success: false, message: 'This emergency request is already closed.' });
    if (status === 'acknowledged') emergency.acknowledgedBy = req.user._id;
    if (status === 'resolved' || status === 'cancelled') emergency.resolvedAt = new Date();
    emergency.status = status;
    await emergency.save();
    res.json({ success: true, message: `Emergency request marked ${status}.`, emergency });
  } catch (error) { next(error); }
}

module.exports = { createEmergency, getMyEmergencies, getAllEmergencies, updateEmergencyStatus };
