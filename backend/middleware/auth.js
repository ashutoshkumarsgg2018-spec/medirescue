const jwt = require('jsonwebtoken');
const User = require('../models/User');

async function protect(req, res, next) {
  try {
    const cookieName = process.env.COOKIE_NAME || 'medirescue_token';
    const token = req.cookies?.[cookieName] ||
      (req.headers.authorization?.startsWith('Bearer ')
        ? req.headers.authorization.slice(7)
        : null);

    if (!token) return res.status(401).json({ success: false, message: 'Authentication required.' });

    const payload = jwt.verify(token, process.env.JWT_SECRET, {
      issuer: 'medirescue-api',
      audience: 'medirescue-client',
      algorithms: ['HS256']
    });

    const user = await User.findById(payload.sub).select('+tokenVersion');
    if (!user || !user.isActive || user.tokenVersion !== payload.ver) {
      return res.status(401).json({ success: false, message: 'Session is invalid. Please log in again.' });
    }

    req.user = user;
    next();
  } catch (error) {
    return res.status(401).json({ success: false, message: 'Invalid or expired session. Please log in again.' });
  }
}

function authorize(...allowedRoles) {
  return (req, res, next) => {
    if (!req.user) return res.status(401).json({ success: false, message: 'Authentication required.' });
    if (!allowedRoles.includes(req.user.role)) {
      return res.status(403).json({ success: false, message: 'You do not have permission to access this resource.' });
    }
    next();
  };
}

module.exports = { protect, authorize };
