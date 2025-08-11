const cors = require('cors');

/**
 * Configure CORS options based on environment
 * @returns {Object} CORS middleware configuration
 */
const configureCors = () => {
  // Default CORS options
  const corsOptions = {
    // Allow requests from frontend
    origin: process.env.FRONTEND_URL || 'http://localhost:3000',
    // Allow credentials (cookies, authorization headers)
    credentials: true,
    // Allowed HTTP methods
    methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH', 'OPTIONS'],
    // Allowed headers
    allowedHeaders: [
      'Content-Type',
      'Authorization',
      'x-auth-token',
      'Origin',
      'Accept',
      'X-Requested-With'
    ],
    // Expose these headers to the browser
    exposedHeaders: ['Content-Range', 'X-Content-Range'],
    // Max age for CORS preflight requests (in seconds)
    maxAge: 86400 // 24 hours
  };

  // In development, allow multiple origins for testing
  if (process.env.NODE_ENV === 'development') {
    const allowedOrigins = [
      'http://localhost:3000',  // React default
      'http://127.0.0.1:3000',
      'http://localhost:5173',  // Vite default
      'http://127.0.0.1:5173',
      'http://localhost:8080',  // Alternative port
      'http://127.0.0.1:8080'
    ];

    // Add FRONTEND_URL to allowed origins if defined
    if (process.env.FRONTEND_URL && !allowedOrigins.includes(process.env.FRONTEND_URL)) {
      allowedOrigins.push(process.env.FRONTEND_URL);
    }

    // Dynamic origin validation
    corsOptions.origin = (origin, callback) => {
      // Allow requests with no origin (like mobile apps, curl, postman)
      if (!origin) return callback(null, true);
      
      if (allowedOrigins.indexOf(origin) !== -1) {
        callback(null, true);
      } else {
        callback(new Error('Not allowed by CORS'));
      }
    };
  }

  return cors(corsOptions);
};

module.exports = configureCors;