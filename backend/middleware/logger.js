/**
 * Custom logger middleware for API requests and responses
 * Provides detailed logging for development and production environments
 */
const morgan = require('morgan');
const fs = require('fs');
const path = require('path');

// Environment variables
const { NODE_ENV } = process.env;

/**
 * Configure request logging based on environment
 * @returns {Function} Configured morgan middleware
 */
const configureRequestLogger = () => {
  // In production, log to file
  if (NODE_ENV === 'production') {
    // Create logs directory if it doesn't exist
    const logsDir = path.join(__dirname, '..', 'logs');
    if (!fs.existsSync(logsDir)) {
      fs.mkdirSync(logsDir, { recursive: true });
    }
    
    // Create write stream for access logs
    const accessLogStream = fs.createWriteStream(
      path.join(logsDir, 'access.log'),
      { flags: 'a' }
    );
    
    // Use combined format and write to file
    return morgan('combined', { stream: accessLogStream });
  }
  
  // In development, use colorful dev format to console
  return morgan('dev');
};

/**
 * Detailed request/response logger for debugging
 * Logs request body, query params, and response data
 * Only use in development or when debugging specific issues
 */
const detailedLogger = (req, res, next) => {
  // Skip in production unless debug mode is enabled
  if (NODE_ENV === 'production' && process.env.DEBUG_MODE !== 'true') {
    return next();
  }
  
  // Log request details
  const requestStart = Date.now();
  console.log('------------------------------');
  console.log(`${req.method} ${req.originalUrl}`);
  console.log('Query Parameters:', req.query);
  console.log('Request Body:', req.body);
  console.log('Request Headers:', {
    'user-agent': req.headers['user-agent'],
    'content-type': req.headers['content-type'],
    'authorization': req.headers['authorization'] ? '[PRESENT]' : '[ABSENT]'
  });
  
  // Capture original methods to intercept response
  const originalJson = res.json;
  const originalSend = res.send;
  const originalEnd = res.end;
  
  // Store response body
  let responseBody;
  
  // Override json method
  res.json = function(body) {
    responseBody = body;
    return originalJson.call(this, body);
  };
  
  // Override send method
  res.send = function(body) {
    responseBody = body;
    return originalSend.call(this, body);
  };
  
  // Override end method to log response
  res.end = function(chunk, encoding) {
    const responseTime = Date.now() - requestStart;
    
    console.log(`Response Status: ${res.statusCode}`);
    console.log(`Response Time: ${responseTime}ms`);
    
    // Log response body if it exists and is not too large
    if (responseBody) {
      // For JSON responses
      if (typeof responseBody === 'object') {
        // Create a sanitized copy without sensitive data
        const sanitized = { ...responseBody };
        
        // Remove sensitive fields if present
        if (sanitized.token) sanitized.token = '[REDACTED]';
        if (sanitized.password) sanitized.password = '[REDACTED]';
        
        console.log('Response Body:', sanitized);
      } else if (typeof responseBody === 'string' && responseBody.length < 1000) {
        // For string responses (truncate if too long)
        console.log('Response Body:', responseBody);
      } else {
        console.log('Response Body: [Too large to display]');
      }
    }
    
    console.log('------------------------------');
    return originalEnd.call(this, chunk, encoding);
  };
  
  next();
};

/**
 * Error logger middleware
 * Logs detailed error information
 */
const errorLogger = (err, req, res, next) => {
  // Log error details
  console.error('------------------------------');
  console.error(`ERROR: ${err.name}: ${err.message}`);
  console.error(`Status: ${err.statusCode || 500}`);
  console.error(`Request: ${req.method} ${req.originalUrl}`);
  console.error('Stack:', err.stack);
  console.error('------------------------------');
  
  // Pass to next error handler
  next(err);
};

module.exports = {
  configureRequestLogger,
  detailedLogger,
  errorLogger
};