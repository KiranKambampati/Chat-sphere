/**
 * Metrics middleware for monitoring application performance
 * Collects and reports various metrics about API usage and performance
 */
const { createClient } = require('../config/redis');
const os = require('os');

// Metrics storage
let metrics = {
  requests: {
    total: 0,
    byMethod: {},
    byEndpoint: {},
    byStatusCode: {}
  },
  responseTime: {
    sum: 0,
    count: 0,
    max: 0,
    min: Number.MAX_SAFE_INTEGER
  },
  errors: {
    count: 0,
    byType: {}
  },
  system: {
    lastCpuUsage: null,
    lastMemoryUsage: null,
    lastChecked: Date.now()
  },
  users: {
    activeCount: 0,
    registrations: 0
  },
  messages: {
    sent: 0,
    byType: {}
  },
  uploads: {
    count: 0,
    totalSize: 0
  }
};

// Interval for reporting metrics (in ms)
const REPORTING_INTERVAL = 60 * 1000; // 1 minute

/**
 * Initialize metrics collection and reporting
 * @param {Object} app - Express app instance
 * @param {Object} io - Socket.io instance (optional)
 */
const initializeMetrics = (app, io = null) => {
  // Start periodic reporting
  startPeriodicReporting();
  
  // Track active users if Socket.io is available
  if (io) {
    trackSocketUsers(io);
  }
  
  return app;
};

/**
 * Middleware to collect request metrics
 */
const requestMetrics = (req, res, next) => {
  // Skip metrics in test environment
  if (process.env.NODE_ENV === 'test') return next();
  
  // Record request start time
  const startTime = Date.now();
  
  // Track request count
  metrics.requests.total++;
  
  // Track by HTTP method
  const method = req.method;
  metrics.requests.byMethod[method] = (metrics.requests.byMethod[method] || 0) + 1;
  
  // Track by endpoint (simplified path without IDs)
  const endpoint = getSimplifiedPath(req.path);
  metrics.requests.byEndpoint[endpoint] = (metrics.requests.byEndpoint[endpoint] || 0) + 1;
  
  // Track response metrics on finish
  res.on('finish', () => {
    // Calculate response time
    const responseTime = Date.now() - startTime;
    
    // Update response time metrics
    metrics.responseTime.sum += responseTime;
    metrics.responseTime.count++;
    metrics.responseTime.max = Math.max(metrics.responseTime.max, responseTime);
    metrics.responseTime.min = Math.min(metrics.responseTime.min, responseTime);
    
    // Track by status code
    const statusCode = res.statusCode;
    metrics.requests.byStatusCode[statusCode] = (metrics.requests.byStatusCode[statusCode] || 0) + 1;
    
    // Track errors
    if (statusCode >= 400) {
      metrics.errors.count++;
      const errorType = getErrorType(statusCode);
      metrics.errors.byType[errorType] = (metrics.errors.byType[errorType] || 0) + 1;
    }
  });
  
  next();
};

/**
 * Track message metrics
 * @param {String} type - Message type
 */
const trackMessage = (type = 'text') => {
  metrics.messages.sent++;
  metrics.messages.byType[type] = (metrics.messages.byType[type] || 0) + 1;
};

/**
 * Track file upload metrics
 * @param {Number} size - File size in bytes
 */
const trackUpload = (size) => {
  metrics.uploads.count++;
  metrics.uploads.totalSize += size;
};

/**
 * Track user registration
 */
const trackRegistration = () => {
  metrics.users.registrations++;
};

/**
 * Track Socket.io users
 * @param {Object} io - Socket.io instance
 */
const trackSocketUsers = (io) => {
  // Update active users count on connection/disconnection
  io.on('connection', () => {
    metrics.users.activeCount++;
  });
  
  io.on('disconnect', () => {
    metrics.users.activeCount = Math.max(0, metrics.users.activeCount - 1);
  });
};

/**
 * Start periodic reporting of metrics
 */
const startPeriodicReporting = () => {
  // Skip in test environment
  if (process.env.NODE_ENV === 'test') return;
  
  setInterval(() => {
    // Update system metrics
    updateSystemMetrics();
    
    // Report metrics
    reportMetrics();
  }, REPORTING_INTERVAL);
};

/**
 * Update system metrics (CPU, memory)
 */
const updateSystemMetrics = () => {
  const now = Date.now();
  
  // CPU usage
  const cpuUsage = os.loadavg()[0]; // 1-minute load average
  metrics.system.lastCpuUsage = cpuUsage;
  
  // Memory usage
  const totalMem = os.totalmem();
  const freeMem = os.freemem();
  const usedMem = totalMem - freeMem;
  const memoryUsagePercent = (usedMem / totalMem) * 100;
  
  metrics.system.lastMemoryUsage = memoryUsagePercent;
  metrics.system.lastChecked = now;
};

/**
 * Report metrics to storage/monitoring system
 */
const reportMetrics = async () => {
  // Calculate average response time
  const avgResponseTime = metrics.responseTime.count > 0
    ? metrics.responseTime.sum / metrics.responseTime.count
    : 0;
  
  // Prepare metrics report
  const report = {
    timestamp: new Date().toISOString(),
    environment: process.env.NODE_ENV,
    requests: {
      total: metrics.requests.total,
      byMethod: metrics.requests.byMethod,
      byEndpoint: Object.entries(metrics.requests.byEndpoint)
        .sort((a, b) => b[1] - a[1])
        .slice(0, 10) // Top 10 endpoints
        .reduce((obj, [key, value]) => {
          obj[key] = value;
          return obj;
        }, {}),
      byStatusCode: metrics.requests.byStatusCode
    },
    performance: {
      avgResponseTime,
      maxResponseTime: metrics.responseTime.max,
      minResponseTime: metrics.responseTime.min !== Number.MAX_SAFE_INTEGER ? metrics.responseTime.min : 0
    },
    errors: {
      count: metrics.errors.count,
      byType: metrics.errors.byType
    },
    system: {
      cpuUsage: metrics.system.lastCpuUsage,
      memoryUsage: metrics.system.lastMemoryUsage,
      uptime: process.uptime()
    },
    users: {
      activeCount: metrics.users.activeCount,
      registrations: metrics.users.registrations
    },
    messages: {
      sent: metrics.messages.sent,
      byType: metrics.messages.byType
    },
    uploads: {
      count: metrics.uploads.count,
      totalSize: metrics.uploads.totalSize,
      avgSize: metrics.uploads.count > 0 ? metrics.uploads.totalSize / metrics.uploads.count : 0
    }
  };
  
  // Log metrics in development
  if (process.env.NODE_ENV === 'development') {
    console.log('=== METRICS REPORT ===');
    console.log(JSON.stringify(report, null, 2));
    console.log('=====================');
  }
  
  // Store metrics in Redis in production
  if (process.env.NODE_ENV === 'production') {
    try {
      const redisClient = createClient();
      if (redisClient && redisClient.isReady) {
        // Store latest metrics
        await redisClient.set('metrics:latest', JSON.stringify(report));
        
        // Store in time series (keep last 24 hours)
        const key = `metrics:history:${new Date().toISOString().split('T')[0]}`;
        await redisClient.rPush(key, JSON.stringify(report));
        await redisClient.expire(key, 60 * 60 * 24); // Expire after 24 hours
      }
    } catch (err) {
      console.error('Error storing metrics in Redis:', err.message);
    }
  }
  
  // Reset certain metrics after reporting
  resetMetrics();
};

/**
 * Reset metrics after reporting
 */
const resetMetrics = () => {
  // Reset response time metrics
  metrics.responseTime.sum = 0;
  metrics.responseTime.count = 0;
  metrics.responseTime.max = 0;
  metrics.responseTime.min = Number.MAX_SAFE_INTEGER;
  
  // Reset error count
  metrics.errors.count = 0;
  metrics.errors.byType = {};
  
  // Reset user registrations
  metrics.users.registrations = 0;
  
  // Reset message counts
  metrics.messages.sent = 0;
  metrics.messages.byType = {};
  
  // Reset upload metrics
  metrics.uploads.count = 0;
  metrics.uploads.totalSize = 0;
};

/**
 * Get simplified path for metrics (remove IDs)
 * @param {String} path - Request path
 * @returns {String} Simplified path
 */
const getSimplifiedPath = (path) => {
  // Replace numeric IDs with :id
  return path
    .replace(/\/[0-9a-f]{24}(\/|$)/g, '/:id$1') // MongoDB ObjectId
    .replace(/\/[0-9]+(\/|$)/g, '/:id$1'); // Numeric IDs
};

/**
 * Get error type from status code
 * @param {Number} statusCode - HTTP status code
 * @returns {String} Error type
 */
const getErrorType = (statusCode) => {
  if (statusCode >= 400 && statusCode < 500) {
    if (statusCode === 401) return 'unauthorized';
    if (statusCode === 403) return 'forbidden';
    if (statusCode === 404) return 'not_found';
    if (statusCode === 429) return 'rate_limit';
    return 'client_error';
  }
  return 'server_error';
};

/**
 * Get current metrics
 * @returns {Object} Current metrics
 */
const getCurrentMetrics = () => {
  // Update system metrics before returning
  updateSystemMetrics();
  
  // Calculate average response time
  const avgResponseTime = metrics.responseTime.count > 0
    ? metrics.responseTime.sum / metrics.responseTime.count
    : 0;
  
  return {
    requests: metrics.requests,
    performance: {
      avgResponseTime,
      maxResponseTime: metrics.responseTime.max,
      minResponseTime: metrics.responseTime.min !== Number.MAX_SAFE_INTEGER ? metrics.responseTime.min : 0
    },
    errors: metrics.errors,
    system: {
      cpuUsage: metrics.system.lastCpuUsage,
      memoryUsage: metrics.system.lastMemoryUsage,
      uptime: process.uptime()
    },
    users: metrics.users,
    messages: metrics.messages,
    uploads: metrics.uploads
  };
};

module.exports = {
  initializeMetrics,
  requestMetrics,
  trackMessage,
  trackUpload,
  trackRegistration,
  getCurrentMetrics
};