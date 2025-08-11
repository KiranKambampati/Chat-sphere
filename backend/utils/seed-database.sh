#!/bin/bash

echo "ChatSphere Database Seeder"
echo "========================"
echo ""

# Change to the backend directory if script is run from utils
if [[ $(basename "$PWD") == "utils" ]]; then
  cd ..
fi

echo "Step 1: Checking MongoDB connection..."
node utils/checkMongoDB.js

if [ $? -ne 0 ]; then
  echo ""
  echo "MongoDB connection failed. Please fix the issues before seeding the database."
  echo ""
  read -p "Press Enter to exit..."
  exit 1
fi

echo ""
echo "Step 2: Seeding the database with sample data..."
node utils/seedDatabase.js

if [ $? -ne 0 ]; then
  echo ""
  echo "Database seeding failed. Please check the error messages above."
  echo ""
  read -p "Press Enter to exit..."
  exit 1
fi

echo ""
echo "Database seeding completed successfully!"
echo "You can now start the application and log in with any of the sample users."
echo "All sample users have the password: password123"
echo ""
read -p "Press Enter to exit..."