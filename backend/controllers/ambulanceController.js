const DriverProfile = require('../models/DriverProfile');

// ==========================================
// FIND NEARBY AVAILABLE AMBULANCES
// ==========================================

async function getNearbyAmbulances(req, res, next) {
  try {
    const { latitude, longitude, radius = 10 } = req.query;

    // Validate patient coordinates
    if (
      latitude === undefined ||
      longitude === undefined
    ) {
      return res.status(400).json({
        success: false,
        message: 'Patient latitude and longitude are required.'
      });
    }

    const lat = Number(latitude);
    const lng = Number(longitude);
    const searchRadius = Number(radius);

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
        message: 'Invalid patient GPS coordinates.'
      });
    }

    if (
      !Number.isFinite(searchRadius) ||
      searchRadius <= 0 ||
      searchRadius > 50
    ) {
      return res.status(400).json({
        success: false,
        message: 'Search radius must be between 1 and 50 kilometres.'
      });
    }

    // Ignore GPS locations older than 5 minutes.
    const fiveMinutesAgo = new Date(Date.now() - 5 * 60 * 1000);

    // Find nearby approved and available ambulances.
    const ambulances = await DriverProfile.aggregate([
      {
        $geoNear: {
          near: {
            type: 'Point',
            coordinates: [lng, lat]
          },
          key: 'currentLocation',
          distanceField: 'distanceInMeters',
          maxDistance: searchRadius * 1000,
          spherical: true,
          query: {
            verificationStatus: 'approved',
            availability: 'available',
            locationUpdatedAt: {
              $gte: fiveMinutesAgo
            }
          }
        }
      },
      {
        $sort: {
          distanceInMeters: 1
        }
      },
      {
        $project: {
          user: 1,
          ambulanceType: 1,
          ambulanceModel: 1,
          vehicleRegistrationNumber: 1,
          patientCapacity: 1,
          equipment: 1,
          currentLocation: 1,
          locationUpdatedAt: 1,
          distanceInMeters: 1
        }
      }
    ]);

    // Retrieve driver names without exposing private account information.
    await DriverProfile.populate(ambulances, {
      path: 'user',
      select: 'name'
    });

    const results = ambulances.map((ambulance) => ({
      ambulanceId: ambulance._id,

      driverName: ambulance.user?.name || 'Ambulance Driver',

      ambulanceType: ambulance.ambulanceType,
      ambulanceModel: ambulance.ambulanceModel,

      vehicleRegistrationNumber:
        ambulance.vehicleRegistrationNumber,

      patientCapacity: ambulance.patientCapacity,

      equipment: ambulance.equipment || [],

      location: {
        latitude: ambulance.currentLocation.coordinates[1],
        longitude: ambulance.currentLocation.coordinates[0]
      },

      distanceInKm: Number(
        (ambulance.distanceInMeters / 1000).toFixed(2)
      ),

      locationUpdatedAt: ambulance.locationUpdatedAt
    }));

    return res.status(200).json({
      success: true,
      message: 'Nearby ambulances retrieved successfully.',
      count: results.length,
      searchRadiusKm: searchRadius,
      ambulances: results
    });

  } catch (error) {
    next(error);
  }
}

module.exports = {
  getNearbyAmbulances
};