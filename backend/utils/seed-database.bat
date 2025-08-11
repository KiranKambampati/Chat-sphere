@echo off
echo ChatSphere Database Seeder
echo ========================
echo.

cd ..

echo Step 1: Checking MongoDB connection...
node utils/checkMongoDB.js

IF %ERRORLEVEL% NEQ 0 (
    echo.
    echo MongoDB connection failed. Please fix the issues before seeding the database.
    echo.
    pause
    exit /b 1
)

echo.
echo Step 2: Seeding the database with sample data...
node utils/seedDatabase.js

IF %ERRORLEVEL% NEQ 0 (
    echo.
    echo Database seeding failed. Please check the error messages above.
    echo.
    pause
    exit /b 1
)

echo.
echo Database seeding completed successfully!
echo You can now start the application and log in with any of the sample users.
echo All sample users have the password: password123
echo.
pause