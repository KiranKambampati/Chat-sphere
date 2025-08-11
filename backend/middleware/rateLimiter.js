const rateLimit = require('express-rate-limit');
const RedisStore = require('rate-limit-redis');
const Redis = require('ioredis');

// Create Redis client if in production
let redisClient;
if (process.env.NODE_ENV === 'production' && process.env.REDIS_URI) {
  redisClient = new Redis(process.env.REDIS_URI);
}

// Configure store based on environment
const store = process.env.NODE_ENV === 'production' && redisClient
  ? new RedisStore({
      // @ts-expect-error - Known issue: the @types/rate-limit-redis are outdated
      sendCommand: (...args) => redisClient.call(...args),
      prefix: 'rl:'
    })
  : undefined; // Default memory store

// General API rate limiter
const apiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 100, // Limit each IP to 100 requests per window
  standardHeaders: true, // Return rate limit info in the `RateLimit-*` headers
  legacyHeaders: false, // Disable the `X-RateLimit-*` headers
  store: store,
  message: { message: 'Too many requests, please try again later.' }
});

// Auth endpoints rate limiter (more strict)
const authLimiter = rateLimit({
  windowMs: 60 * 60 * 1000, // 1 hour
  max: 10, // 10 requests per hour
  standardHeaders: true,
  legacyHeaders: false,
  store: store,
  message: { message: 'Too many login attempts, please try again later.' }
});

// Message sending rate limiter
const messageLimiter = rateLimit({
  windowMs: 60 * 1000, // 1 minute
  max: 30, // 30 messages per minute
  standardHeaders: true,
  legacyHeaders: false,
  store: store,
  message: { message: 'You are sending messages too quickly, please slow down.' }
});

// Media upload rate limiter
const uploadLimiter = rateLimit({
  windowMs: 60 * 60 * 1000, // 1 hour
  max: 50, // 50 uploads per hour
  standardHeaders: true,
  legacyHeaders: false,
  store: store,
  message: { message: 'Too many uploads, please try again later.' }
});

// User search rate limiter
const searchLimiter = rateLimit({
  windowMs: 60 * 1000, // 1 minute
  max: 20, // 20 searches per minute
  standardHeaders: true,
  legacyHeaders: false,
  store: store,
  message: { message: 'Too many search requests, please try again later.' }
});

// Friend request rate limiter
const friendRequestLimiter = rateLimit({
  windowMs: 24 * 60 * 60 * 1000, // 24 hours
  max: 50, // 50 friend requests per day
  standardHeaders: true,
  legacyHeaders: false,
  store: store,
  message: { message: 'You have sent too many friend requests today, please try again tomorrow.' }
});

module.exports = {
  apiLimiter,
  authLimiter,
  messageLimiter,
  uploadLimiter,
  searchLimiter,
  friendRequestLimiter
};