const jwt = require('jsonwebtoken');

function signAuthToken(user) {
  return jwt.sign(
    {
      sub: user._id.toString(),
      role: user.role,
      ver: user.tokenVersion || 0
    },
    process.env.JWT_SECRET,
    {
      expiresIn: process.env.JWT_EXPIRES_IN || '1d',
      issuer: 'medirescue-api',
      audience: 'medirescue-client'
    }
  );
}

// Authentication cookie configuration
function authCookieOptions() {
  const isProduction = process.env.NODE_ENV === 'production';

  return {
    httpOnly: true,
    secure: isProduction,

    // Cross-site cookie support for Vercel frontend and Render backend
    sameSite: isProduction ? 'none' : 'lax',

    path: '/',
    maxAge: 24 * 60 * 60 * 1000
  };
}

// Set authentication cookie
function setAuthCookie(res, token) {
  res.cookie(
    process.env.COOKIE_NAME || 'medirescue_token',
    token,
    authCookieOptions()
  );
}

// Clear authentication cookie
function clearAuthCookie(res) {
  const options = authCookieOptions();

  delete options.maxAge;

  res.clearCookie(
    process.env.COOKIE_NAME || 'medirescue_token',
    options
  );
}

module.exports = {
  signAuthToken,
  setAuthCookie,
  clearAuthCookie
};