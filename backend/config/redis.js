/**
 * Redis configuration
 */

const { createClient } = require('redis');

// Redis client for presence management and caching
let redisClient = null;

// Connect to Redis
const connectRedis = async () => {
  try {
    if (!process.env.REDIS_URI) {
      console.log('Redis URI not provided, skipping Redis connection');
      return null;
    }
    
    redisClient = createClient({
      url: process.env.REDIS_URI
    });

    redisClient.on('error', (err) => {
      console.error('Redis Client Error:', err);
    });

    await redisClient.connect();
    console.log('Redis Connected');
    return redisClient;
  } catch (error) {
    console.error(`Error connecting to Redis: ${error.message}`);
    console.log('Continuing without Redis...');
    return null;
  }
};

// Get Redis client
const getRedisClient = () => {
  return redisClient;
};

module.exports = {
  connectRedis,
  getRedisClient
};