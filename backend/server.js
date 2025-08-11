/**
 * Main server entry point for ChatSphere application
 */

// Import the app from app.js
const { app, server } = require('./app');

// Handle uncaught exceptions
process.on('uncaughtException', (err) => {
  console.log('UNCAUGHT EXCEPTION! Shutting down...');
  console.error(err.name, err.message);
  process.exit(1);
});

// The server is already started in app.js, so this file just serves as the entry point
console.log('Server started from server.js entry point');

// Handle unhandled rejections (this is also in app.js, but keeping it here for completeness)
process.on('unhandledRejection', (err) => {
  console.log('UNHANDLED REJECTION! Shutting down...');
  console.error(err.name, err.message);
  server.close(() => {
    process.exit(1);
  });
});

// Handle SIGTERM
process.on('SIGTERM', () => {
  console.log('SIGTERM received. Shutting down gracefully');
  server.close(() => {
    console.log('Process terminated');
  });
});