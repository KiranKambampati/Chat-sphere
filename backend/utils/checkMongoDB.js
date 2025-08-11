/**
 * MongoDB Connection Check Script
 * 
 * This script checks if MongoDB is running and accessible before attempting to seed the database.
 * Run this script using: node utils/checkMongoDB.js
 */

require('dotenv').config();
const mongoose = require('mongoose');

// Get MongoDB URI from environment variables or use default
const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://localhost:27017/chatsphere';

// Function to check MongoDB connection
const checkMongoDBConnection = async () => {
  try {
    console.log('Checking MongoDB connection...');
    console.log(`Attempting to connect to: ${MONGODB_URI}`);
    
    // Set connection options
    const options = {
      useNewUrlParser: true,
      useUnifiedTopology: true,
      serverSelectionTimeoutMS: 5000, // Timeout after 5 seconds
    };
    
    // Attempt to connect
    await mongoose.connect(MONGODB_URI, options);
    
    console.log('✅ MongoDB connection successful!');
    console.log('Database is ready to be seeded.');
    
    // Close the connection
    await mongoose.connection.close();
    process.exit(0);
  } catch (error) {
    console.error('❌ MongoDB connection failed!');
    console.error('Error details:', error.message);
    
    // Provide helpful troubleshooting tips
    console.log('\nTroubleshooting tips:');
    console.log('1. Make sure MongoDB service is running');
    console.log('2. Check if the MongoDB URI in your .env file is correct');
    console.log('3. Verify that MongoDB is listening on the expected port');
    console.log('4. Ensure there are no firewall rules blocking the connection');
    console.log('5. If using Atlas, check your IP whitelist and network connection');
    
    process.exit(1);
  }
};

// Run the check
checkMongoDBConnection();