const DriverProfile = require('../models/DriverProfile');
const User = require('../models/User');

const {
  signAuthToken,
  setAuthCookie,
  clearAuthCookie
} = require('../utils/token');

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

function publicUser(user) {
  return user.toSafeJSON();
}

// ==========================================
// PATIENT REGISTRATION
// ==========================================

async function register(req, res, next) {
  try {
    const { name, email, phone, password } = req.body;

    if (!name || !email || !password) {
      return res.status(400).json({
        success: false,
        message: 'Name, email and password are required.'
      });
    }

    if (typeof password !== 'string' || password.length < 8) {
      return res.status(400).json({
        success: false,
        message: 'Password must contain at least 8 characters.'
      });
    }

    if (password.length > 72) {
      return res.status(400).json({
        success: false,
        message: 'Password must not exceed 72 characters.'
      });
    }

    const normalizedEmail = String(email).trim().toLowerCase();

    const existing = await User.findOne({
      email: normalizedEmail
    });

    if (existing) {
      return res.status(409).json({
        success: false,
        message: 'An account with this email already exists.'
      });
    }

    // Public registration always creates a patient.
    const user = await User.create({
      name: String(name).trim(),
      email: normalizedEmail,
      phone,
      password,
      role: 'patient'
    });

    const token = signAuthToken(user);

    setAuthCookie(res, token);

    return res.status(201).json({
      success: true,
      message: 'Registration successful.',
      user: publicUser(user)
    });

  } catch (error) {
    if (error.code === 11000) {
      return res.status(409).json({
        success: false,
        message: 'An account with this email already exists.'
      });
    }

    next(error);
  }
}

// ==========================================
// DRIVER / AMBULANCE REGISTRATION
// ==========================================

async function registerDriver(req, res, next) {
  try {
    const {
      name,
      email,
      phone,
      password,
      licenseNumber,
      vehicleRegistrationNumber,
      ambulanceType,
      ambulanceModel,
      manufacturingYear,
      patientCapacity,
      equipment,
      insuranceExpiry,
      fitnessCertificateExpiry,
      permitExpiry
    } = req.body;

    // Required field validation
    if (
      !name ||
      !email ||
      !password ||
      !licenseNumber ||
      !vehicleRegistrationNumber ||
      !ambulanceType
    ) {
      return res.status(400).json({
        success: false,
        message: 'Name, email, password, license number, vehicle registration number and ambulance type are required.'
      });
    }

    // Password validation
    if (
      typeof password !== 'string' ||
      password.length < 8 ||
      password.length > 72
    ) {
      return res.status(400).json({
        success: false,
        message: 'Password must contain between 8 and 72 characters.'
      });
    }

    // Ambulance type validation
    if (!ALLOWED_AMBULANCE_TYPES.includes(ambulanceType)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid ambulance type.'
      });
    }

    // Manufacturing year validation
    if (
      manufacturingYear !== undefined &&
      manufacturingYear !== ''
    ) {
      const year = Number(manufacturingYear);

      if (
        !Number.isInteger(year) ||
        year < 1980 ||
        year > new Date().getFullYear()
      ) {
        return res.status(400).json({
          success: false,
          message: 'Please provide a valid ambulance manufacturing year.'
        });
      }
    }

    // Patient capacity validation
    if (
      patientCapacity !== undefined &&
      patientCapacity !== ''
    ) {
      const capacity = Number(patientCapacity);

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
    }

    // Equipment validation
    if (equipment !== undefined) {
      if (
        !Array.isArray(equipment) ||
        !equipment.every(item => ALLOWED_EQUIPMENT.includes(item))
      ) {
        return res.status(400).json({
          success: false,
          message: 'Invalid ambulance equipment selection.'
        });
      }
    }

    // Document expiry date validation
    const documentDates = {
      insuranceExpiry,
      fitnessCertificateExpiry,
      permitExpiry
    };

    for (const [field, value] of Object.entries(documentDates)) {
      if (value !== undefined && value !== '') {
        const parsedDate = new Date(value);

        if (Number.isNaN(parsedDate.getTime())) {
          return res.status(400).json({
            success: false,
            message: `Please provide a valid ${field} date.`
          });
        }
      }
    }

    const normalizedEmail = String(email).trim().toLowerCase();

    // Check whether the email is already registered
    const existing = await User.findOne({
      email: normalizedEmail
    });

    if (existing) {
      return res.status(409).json({
        success: false,
        message: 'An account with this email already exists.'
      });
    }

    // Create driver user account
    const user = await User.create({
      name: String(name).trim(),
      email: normalizedEmail,
      phone,
      password,
      role: 'driver'
    });

    // Create ambulance / driver profile
    await DriverProfile.create({
      user: user._id,

      licenseNumber,
      vehicleRegistrationNumber,
      ambulanceType,

      ambulanceModel,
      manufacturingYear:
        manufacturingYear === '' || manufacturingYear === undefined
          ? undefined
          : Number(manufacturingYear),

      patientCapacity:
        patientCapacity === '' || patientCapacity === undefined
          ? undefined
          : Number(patientCapacity),

      equipment: equipment || [],

      insuranceExpiry: insuranceExpiry || undefined,
      fitnessCertificateExpiry: fitnessCertificateExpiry || undefined,
      permitExpiry: permitExpiry || undefined,

      verificationStatus: 'pending',
      availability: 'offline'
    });

    // Generate authentication token
    const token = signAuthToken(user);

    setAuthCookie(res, token);

    return res.status(201).json({
      success: true,
      message: 'Driver registration successful. Your account is awaiting admin verification.',
      user: publicUser(user),
      verificationStatus: 'pending'
    });

  } catch (error) {
    if (error.code === 11000) {
      return res.status(409).json({
        success: false,
        message: 'An account with this email already exists.'
      });
    }

    next(error);
  }
}

// ==========================================
// LOGIN
// ==========================================

async function login(req, res, next) {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({
        success: false,
        message: 'Email and password are required.'
      });
    }

    const user = await User.findOne({
      email: String(email).trim().toLowerCase()
    }).select('+password +tokenVersion');

    if (!user || !(await user.comparePassword(password))) {
      return res.status(401).json({
        success: false,
        message: 'Invalid email or password.'
      });
    }

    if (!user.isActive) {
      return res.status(403).json({
        success: false,
        message: 'This account has been disabled. Contact support.'
      });
    }

    const token = signAuthToken(user);

    setAuthCookie(res, token);

    return res.status(200).json({
      success: true,
      message: 'Login successful.',
      user: publicUser(user)
    });

  } catch (error) {
    next(error);
  }
}

// ==========================================
// LOGOUT
// ==========================================

async function logout(req, res) {
  clearAuthCookie(res);

  // Invalidate this user's existing tokens on all devices.
  if (req.user) {
    req.user.tokenVersion += 1;
    await req.user.save();
  }

  return res.status(200).json({
    success: true,
    message: 'Logged out successfully.'
  });
}

// ==========================================
// GET CURRENT LOGGED-IN USER
// ==========================================

async function getMe(req, res) {
  return res.status(200).json({
    success: true,
    user: publicUser(req.user)
  });
}

// ==========================================
// EXPORT CONTROLLERS
// ==========================================

module.exports = {
  register,
  registerDriver,
  login,
  logout,
  getMe
};