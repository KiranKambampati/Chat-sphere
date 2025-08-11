require('dotenv').config();
const express = require('express');
const http = require('http');
const socketIo = require('socket.io');
const path = require('path');
const compression = require('compression');
const fs = require('fs');

// Import configuration
const connectDB = require('./config/database');
const { connectRedis, getRedisClient } = require('./config/redis');
const { verifyToken } = require('./config/jwt');

// Import error handler
const { globalErrorHandler } = require('./utils/errorHandler');

// Import routes
const authRoutes = require('./routes/auth');
const userRoutes = require('./routes/user');
const messageRoutes = require('./routes/message');
const communityRoutes = require('./routes/community');
const channelRoutes = require('./routes/channel');
const chatRoutes = require('./routes/chat');
const i18nRoutes = require('./routes/i18nRoutes');

// Import middleware
const { protect } = require('./middleware/auth');
const { configureCookieParser } = require('./middleware/cookie');
const asyncHandler = require('./middleware/asyncHandler');
const { configureHelmet } = require('./middleware/security');
const configureCors = require('./middleware/cors');
const { configureRequestLogger, detailedLogger, errorLogger } = require('./middleware/logger');
const { responseHandler, notFoundHandler } = require('./middleware/responseHandler');
const { paginate } = require('./middleware/pagination');
const { cache } = require('./middleware/cache');
const { initializeMetrics, requestMetrics } = require('./middleware/metrics');
const { initializeSocketIO } = require('./middleware/socketHandler');
const { configureSwagger } = require('./middleware/swagger');
const { configureI18n } = require('./middleware/i18n');

// Initialize Express app
const app = express();
const server = http.createServer(app);

// Initialize metrics collection
initializeMetrics(app);

// Security middleware
app.use(configureHelmet());

// CORS configuration
app.use(configureCors());

// Compression middleware
app.use(compression());

// Request logging
app.use(configureRequestLogger());

// Body parser
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// Cookie parser
app.use(configureCookieParser());

// Response formatting middleware
app.use(responseHandler);

// Request metrics middleware
app.use(requestMetrics);

// Detailed request logging in development
if (process.env.NODE_ENV === 'development' || process.env.DEBUG_MODE === 'true') {
  app.use(detailedLogger);
}

// API documentation with Swagger
configureSwagger(app);

// Internationalization
configureI18n(app);

// Import rate limiters
const { 
  apiLimiter, 
  authLimiter, 
  messageLimiter, 
  uploadLimiter, 
  searchLimiter, 
  friendRequestLimiter 
} = require('./middleware/rateLimiter');

// API routes
app.use('/api/v1/auth', authLimiter, authRoutes);
app.use('/api/v1/users', userRoutes);
app.use('/api/v1/messages', messageLimiter, messageRoutes);
app.use('/api/v1/communities', communityRoutes);
app.use('/api/v1/channels', channelRoutes);
app.use('/api/v1/chats', chatRoutes);
app.use('/api/v1/i18n', i18nRoutes);

// Create uploads directory if it doesn't exist
if (!fs.existsSync(path.join(__dirname, 'uploads'))) {
  fs.mkdirSync(path.join(__dirname, 'uploads'));
}

// Serve uploaded files in development
if (process.env.NODE_ENV !== 'production') {
  app.use('/uploads', express.static(path.join(__dirname, 'uploads')));
}

// Health check route
app.get('/health', (req, res) => {
  res.status(200).json({ status: 'ok', message: 'Server is running' });
});

// Initialize Socket.io with the HTTP server
const io = initializeSocketIO(server, getRedisClient());

// 404 handler for undefined routes
app.use(notFoundHandler);

// Error logger middleware
app.use(errorLogger);

// Global error handler
app.use(globalErrorHandler);


// Logging is now handled by the logger middleware

// Start the server
const PORT = process.env.PORT || 5000;
const startServer = async () => {
  try {
    // Connect to MongoDB
    await connectDB();
    
    // Connect to Redis (optional)
    await connectRedis();
    
    // Start the server
    server.listen(PORT, () => {
      console.log(`Server running on port ${PORT}`);
    });
  } catch (error) {
    console.error('Failed to start server:', error);
    process.exit(1);
  }
};

// Only start the server if this file is run directly
if (require.main === module) {
  startServer();
}

// Handle unhandled promise rejections
process.on('unhandledRejection', (err) => {
  console.log('UNHANDLED REJECTION! Shutting down...');
  console.error(err);
  server.close(() => {
    process.exit(1);
  });
});

// Handle uncaught exceptions
process.on('uncaughtException', (err) => {
  console.log('UNCAUGHT EXCEPTION! Shutting down...');
  console.error(err);
  process.exit(1);
});

module.exports = { app, server };