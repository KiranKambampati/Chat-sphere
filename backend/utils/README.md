# Database Seeding Utility

This utility helps you populate your MongoDB database with sample data for the ChatSphere application. This is useful for development, testing, and demonstration purposes.

## What This Script Does

The `seedDatabase.js` script will:

1. Clear all existing data in the database (Users, Communities, Channels, Chats, Messages)
2. Create 5 sample users with different roles
3. Create 3 sample communities with various channels
4. Add users to communities with different roles (owner, admin, moderator, member)
5. Create sample messages in each channel
6. Create direct message chats between users with sample messages

## Prerequisites

Before running this script, make sure:

1. MongoDB is installed and running
2. Your `.env` file is properly configured with the correct `MONGODB_URI`
3. All dependencies are installed (`npm install` in the backend directory)

## How to Run

### Option 1: Using the Automated Scripts

#### For Windows Users

The easiest way to seed the database on Windows is to use the provided batch file:

1. Double-click the `seed-database.bat` file in the `backend/utils` directory
2. The script will:
   - Check if MongoDB is running and accessible
   - Seed the database with sample data if MongoDB is available
   - Show appropriate error messages if there are any issues

#### For Unix/Linux/Mac Users

For Unix-based systems, use the shell script:

1. Make the script executable (first time only):
   ```
   chmod +x backend/utils/seed-database.sh
   ```

2. Run the script:
   ```
   ./backend/utils/seed-database.sh
   ```

### Option 2: Manual Method

If you prefer to run the scripts manually:

1. Navigate to the backend directory:
   ```
   cd backend
   ```

2. First, check if MongoDB is running:
   ```
   node utils/checkMongoDB.js
   ```

3. If the MongoDB check is successful, run the seed script:
   ```
   node utils/seedDatabase.js
   ```

4. You should see console output indicating the progress and completion of the seeding process.

## Sample Data

### Users
- admin (Administrator)
- john_doe (Software developer)
- jane_smith (UX designer)
- alex_wilson (Full-stack developer)
- sarah_johnson (Project manager)

### Communities
- Tech Enthusiasts (with channels: general, programming, hardware)
- Gaming Hub (with channels: general, pc-gaming, console-gaming, mobile-gaming)
- Book Club (with channels: general, fiction, non-fiction, recommendations)

## Notes

- All users have the password `password123` for easy testing
- The admin user is the owner of all communities
- Each community has members with various roles (owner, admin, moderator, member)
- Sample messages are created in all channels and direct message chats

## Customization

You can modify the `seedDatabase.js` file to customize the sample data according to your needs. Add more users, communities, or change the structure of the data as required.