const helmet = require('helmet');

/**
 * Configure security middleware using helmet
 * @returns {Object} Configured helmet middleware
 */
const configureHelmet = () => {
  // Default helmet configuration
  const helmetConfig = {
    // Content Security Policy
    contentSecurityPolicy: {
      directives: {
        defaultSrc: ["'self'"],
        scriptSrc: ["'self'", "'unsafe-inline'"],
        styleSrc: ["'self'", "'unsafe-inline'", 'https://fonts.googleapis.com'],
        fontSrc: ["'self'", 'https://fonts.gstatic.com'],
        imgSrc: ["'self'", 'data:', 'https:'],
        connectSrc: ["'self'", process.env.FRONTEND_URL || 'http://localhost:3000']
      }
    },
    // Cross-Origin Resource Policy
    crossOriginResourcePolicy: { policy: 'same-site' },
    // Cross-Origin Opener Policy
    crossOriginOpenerPolicy: { policy: 'same-origin' },
    // Origin Agent Cluster
    originAgentCluster: true,
    // Referrer Policy
    referrerPolicy: { policy: 'strict-origin-when-cross-origin' },
    // Strict Transport Security
    hsts: {
      maxAge: 15552000, // 180 days
      includeSubDomains: true,
      preload: true
    },
    // X-Content-Type-Options
    xContentTypeOptions: true,
    // X-DNS-Prefetch-Control
    dnsPrefetchControl: { allow: false },
    // X-Download-Options
    xDownloadOptions: true,
    // X-Frame-Options
    frameguard: { action: 'sameorigin' },
    // X-Permitted-Cross-Domain-Policies
    permittedCrossDomainPolicies: { permittedPolicies: 'none' },
    // X-XSS-Protection
    xssFilter: true
  };

  // In development, disable CSP for easier debugging
  if (process.env.NODE_ENV === 'development') {
    helmetConfig.contentSecurityPolicy = false;
  }

  return helmet(helmetConfig);
};

module.exports = {
  configureHelmet
};