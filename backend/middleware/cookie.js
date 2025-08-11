const cookieParser = require('cookie-parser');

/**
 * Configure cookie parser middleware
 * @returns {Function} Configured cookie parser middleware
 */
const configureCookieParser = () => {
  // Use signed cookies in production for enhanced security
  if (process.env.NODE_ENV === 'production') {
    // Use the JWT_SECRET as cookie secret if COOKIE_SECRET is not defined
    const secret = process.env.COOKIE_SECRET || process.env.JWT_SECRET;
    return cookieParser(secret);
  }
  
  // In development, use unsigned cookies for easier debugging
  return cookieParser();
};

/**
 * Set a secure cookie with JWT token
 * @param {Object} res - Express response object
 * @param {String} token - JWT token to store in cookie
 */
const setTokenCookie = (res, token) => {
  const cookieOptions = {
    expires: new Date(
      Date.now() + (process.env.JWT_COOKIE_EXPIRES_IN || 7) * 24 * 60 * 60 * 1000
    ),
    httpOnly: true,
    sameSite: 'lax'
  };
  
  // Add secure flag in production
  if (process.env.NODE_ENV === 'production') {
    cookieOptions.secure = true;
    cookieOptions.sameSite = 'strict';
  }
  
  res.cookie('jwt', token, cookieOptions);
};

/**
 * Clear the JWT cookie
 * @param {Object} res - Express response object
 */
const clearTokenCookie = (res) => {
  res.cookie('jwt', 'logged-out', {
    expires: new Date(Date.now() + 10 * 1000), // 10 seconds
    httpOnly: true
  });
};

module.exports = {
  configureCookieParser,
  setTokenCookie,
  clearTokenCookie
};