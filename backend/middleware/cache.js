/**
 * Redis caching middleware for API responses
 * Implements caching strategies for improved performance
 */
const { createClient } = require('../config/redis');
const { NODE_ENV } = process.env;

// Default cache duration in seconds
const DEFAULT_CACHE_DURATION = 60 * 60; // 1 hour

/**
 * Cache middleware factory
 * @param {Number} duration - Cache duration in seconds
 * @param {Function} keyGenerator - Optional function to generate custom cache keys
 * @returns {Function} Express middleware
 */
const cache = (duration = DEFAULT_CACHE_DURATION, keyGenerator = null) => {
  return async (req, res, next) => {
    // Skip caching in test environment
    if (NODE_ENV === 'test') return next();
    
    // Get Redis client
    const redisClient = createClient();
    if (!redisClient || !redisClient.isReady) return next();
    
    // Generate cache key
    const cacheKey = keyGenerator 
      ? keyGenerator(req)
      : `${req.originalUrl || req.url}`;
    
    try {
      // Try to get cached response
      const cachedResponse = await redisClient.get(cacheKey);
      
      if (cachedResponse) {
        // Return cached response
        const parsedResponse = JSON.parse(cachedResponse);
        return res.status(200).json(parsedResponse);
      }
      
      // If no cached response, capture the response
      const originalSend = res.json;
      
      res.json = function(body) {
        // Only cache successful responses
        if (res.statusCode >= 200 && res.statusCode < 300) {
          try {
            // Store response in cache
            redisClient.setEx(cacheKey, duration, JSON.stringify(body));
          } catch (err) {
            console.error('Redis cache error:', err);
          }
        }
        
        // Call original json method
        return originalSend.call(this, body);
      };
      
      next();
    } catch (err) {
      console.error('Redis cache middleware error:', err);
      next();
    }
  };
};

/**
 * Clear cache for specific key pattern
 * @param {String} pattern - Key pattern to clear (e.g., 'users:*')
 * @returns {Function} Express middleware
 */
const clearCache = (pattern) => {
  return async (req, res, next) => {
    // Skip in test environment
    if (NODE_ENV === 'test') return next();
    
    // Get Redis client
    const redisClient = createClient();
    if (!redisClient || !redisClient.isReady) return next();
    
    try {
      // Find keys matching pattern
      const keys = await redisClient.keys(pattern);
      
      // Delete all matching keys
      if (keys.length > 0) {
        await redisClient.del(keys);
      }
      
      next();
    } catch (err) {
      console.error('Redis clear cache error:', err);
      next();
    }
  };
};

/**
 * Common key generators for different resources
 */
const keyGenerators = {
  // Generate key for user profile
  userProfile: (req) => `user:${req.params.id || req.user?._id}:profile`,
  
  // Generate key for chat messages
  chatMessages: (req) => `chat:${req.params.chatId}:messages:page:${req.query.page || 1}`,
  
  // Generate key for user search
  userSearch: (req) => `search:users:${req.query.q}:page:${req.query.page || 1}`,
  
  // Generate key for community channels
  communityChannels: (req) => `community:${req.params.communityId}:channels`
};

module.exports = {
  cache,
  clearCache,
  keyGenerators
};