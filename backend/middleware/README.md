# ChatSphere Middleware Components

This directory contains middleware components for the ChatSphere backend application. These middleware functions handle various aspects of request processing, authentication, security, and more.

## Core Middleware

### Authentication & Authorization

- **auth.js**: JWT authentication middleware with functions for route protection, role-based access control, and resource ownership verification.
- **cookie.js**: Cookie management middleware for parsing cookies and setting/clearing JWT tokens in cookies.

### Request & Response Handling

- **asyncHandler.js**: Utility for handling asynchronous route handlers without explicit try/catch blocks.
- **responseHandler.js**: Standardizes API responses with consistent formatting for success and error responses.
- **validator.js**: Integrates express-validator for request validation with standardized error handling.
- **pagination.js**: Handles pagination for API responses with metadata about page counts and navigation.

### Security

- **security.js**: Configures Helmet middleware with appropriate security headers for different environments.
- **cors.js**: Manages Cross-Origin Resource Sharing (CORS) settings for the API.
- **rateLimiter.js**: Implements rate limiting for various API endpoints to prevent abuse.

### Performance & Optimization

- **cache.js**: Redis-based caching middleware for improving API response times.
- **compression.js**: Compresses HTTP responses to reduce bandwidth usage.

### File Handling

- **upload.js**: Configures Multer for handling file uploads with validation and storage options.

### Logging & Monitoring

- **logger.js**: Configures request logging with different formats for development and production.
- **metrics.js**: Collects and reports application performance metrics.

### Real-time Communication

- **socketHandler.js**: Manages Socket.io connections for real-time messaging and notifications.

### Documentation & Internationalization

- **swagger.js**: Configures Swagger/OpenAPI documentation for the API.
- **i18n.js**: Provides internationalization support for multiple languages.

## Usage

Most middleware components are configured and applied in the main `app.js` file. Some middleware, like authentication and validation, are applied at the route level in the route files.

### Example: Applying Authentication Middleware

```javascript
const { protect, restrictTo } = require('../middleware/auth');

router.get('/profile', protect, userController.getProfile);
router.delete('/users/:id', protect, restrictTo('admin'), userController.deleteUser);
```

### Example: Using Response Formatting

```javascript
const getUser = async (req, res) => {
  const user = await User.findById(req.params.id);
  
  if (!user) {
    return res.notFound('User not found');
  }
  
  return res.success(user, 'User retrieved successfully');
};
```

### Example: Pagination

```javascript
const { paginate } = require('../middleware/pagination');

router.get('/users', paginate(10, 50), userController.getAllUsers);

// In the controller
const getAllUsers = async (req, res) => {
  const users = await User.find()
    .skip(req.pagination.skip)
    .limit(req.pagination.limit);
  
  const total = await User.countDocuments();
  
  return res.paginate(users, total);
};
```

## Adding New Middleware

When creating new middleware:

1. Create a new file in the middleware directory
2. Export middleware functions using `module.exports`
3. Import and apply the middleware in `app.js` or in specific route files
4. Update this README with documentation for the new middleware

## Best Practices

- Keep middleware functions focused on a single responsibility
- Use the `next()` function to pass control to the next middleware in the chain
- Handle errors appropriately and pass them to the error handling middleware
- Use environment variables for configuration when appropriate
- Write tests for middleware functions to ensure they work as expected