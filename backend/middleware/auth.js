
const jwt = require('jsonwebtoken');
const User = require('../models/User');

async function protect(req, res, next) {
  try {
    const cookieName = process.env.COOKIE_NAME || 'medirescue_token';

    const token =
      req.cookies?.[cookieName] ||
      (req.headers.authorization?.startsWith('Bearer ')
        ? req.headers.authorization.slice(7)
        : null);

    if (!token) {
      return res.status(401).json({
        success: false,
        message: 'Authentication required. Please log in.'
      });
    }

    const payload = jwt.verify(token, process.env.JWT_SECRET, {
      issuer: 'medirescue-api',
      audience: 'medirescue-client',
      algorithms: ['HS256']
    });

    if (!payload.sub || typeof payload.ver !== 'number') {
      return res.status(401).json({
        success: false,
        message: 'Invalid authentication token.'
      });
    }

    const user = await User.findById(payload.sub).select('+tokenVersion');

    if (!user || !user.isActive || user.tokenVersion !== payload.ver) {
      return res.status(401).json({
        success: false,
        message: 'Session is invalid. Please log in again.'
      });
    }

    req.user = user;
    next();

  } catch (error) {
    if (
      error.name === 'TokenExpiredError' ||
      error.name === 'JsonWebTokenError' ||
      error.name === 'NotBeforeError'
    ) {
      return res.status(401).json({
        success: false,
        message: 'Invalid or expired session. Please log in again.'
      });
    }

    next(error);
  }
}

function authorize(...allowedRoles) {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({
        success: false,
        message: 'Authentication required.'
      });
    }

    if (!allowedRoles.includes(req.user.role)) {
      return res.status(403).json({
        success: false,
        message: 'You do not have permission to access this resource.'
      });
    }

    next();
  };
}

module.exports = {
  protect,
  authorize
};
