const User = require('../models/User');
const { signAuthToken, setAuthCookie, clearAuthCookie } = require('../utils/token');

function publicUser(user) {
  return user.toSafeJSON();
}

async function register(req, res, next) {
  try {
    const { name, email, phone, password } = req.body;
    if (!name || !email || !password) {
      return res.status(400).json({ success: false, message: 'Name, email and password are required.' });
    }
    if (typeof password !== 'string' || password.length < 8) {
      return res.status(400).json({ success: false, message: 'Password must contain at least 8 characters.' });
    }
    if (password.length > 72) {
      return res.status(400).json({ success: false, message: 'Password must not exceed 72 characters.' });
    }

    const normalizedEmail = String(email).trim().toLowerCase();
    const existing = await User.findOne({ email: normalizedEmail });
    if (existing) return res.status(409).json({ success: false, message: 'An account with this email already exists.' });

    // Public registration always creates a patient. Privileged roles are provisioned by an admin.
    const user = await User.create({ name, email: normalizedEmail, phone, password, role: 'patient' });
    const token = signAuthToken(user);
    setAuthCookie(res, token);
    return res.status(201).json({ success: true, message: 'Registration successful.', user: publicUser(user) });
  } catch (error) {
    if (error.code === 11000) return res.status(409).json({ success: false, message: 'An account with this email already exists.' });
    next(error);
  }
}

async function login(req, res, next) {
  try {
    const { email, password } = req.body;
    if (!email || !password) return res.status(400).json({ success: false, message: 'Email and password are required.' });

    const user = await User.findOne({ email: String(email).trim().toLowerCase() })
      .select('+password +tokenVersion');
    if (!user || !(await user.comparePassword(password))) {
      return res.status(401).json({ success: false, message: 'Invalid email or password.' });
    }
    if (!user.isActive) return res.status(403).json({ success: false, message: 'This account has been disabled. Contact support.' });

    const token = signAuthToken(user);
    setAuthCookie(res, token);
    return res.status(200).json({ success: true, message: 'Login successful.', user: publicUser(user) });
  } catch (error) {
    next(error);
  }
}

async function logout(req, res) {
  clearAuthCookie(res);
  // Invalidate this user's existing tokens on all devices.
  if (req.user) {
    req.user.tokenVersion += 1;
    await req.user.save();
  }
  return res.status(200).json({ success: true, message: 'Logged out successfully.' });
}

async function getMe(req, res) {
  return res.status(200).json({ success: true, user: publicUser(req.user) });
}

module.exports = { register, login, logout, getMe };
