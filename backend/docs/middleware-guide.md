# ChatSphere Middleware Implementation Guide

## Overview

This guide provides detailed information on how to use, configure, and extend the middleware components in the ChatSphere application. The middleware layer handles cross-cutting concerns such as authentication, logging, caching, and more.

## Core Middleware Components

### Authentication (`auth.js`)

The authentication middleware provides JWT-based authentication for API routes.

#### Key Functions

- `protect`: Verifies JWT tokens and attaches the user to the request object
- `restrictTo`: Limits access to specific user roles
- `isResourceOwner`: Verifies that the authenticated user owns the requested resource

#### Configuration

The authentication middleware uses the following environment variables:

- `JWT_SECRET`: Secret key for JWT signing
- `JWT_EXPIRES_IN`: Token expiration time (e.g., "30d")
- `JWT_COOKIE_EXPIRES_IN`: Cookie expiration time in days

#### Example Usage

```javascript
const { protect, restrictTo } = require('../middleware/auth');

// Protect a route (require authentication)
router.get('/profile', protect, userController.getProfile);

// Restrict to specific roles
router.delete('/users/:id', protect, restrictTo('admin'), userController.deleteUser);

// Check resource ownership
router.put('/posts/:id', protect, isResourceOwner(Post, 'id', 'author'), postController.updatePost);
```

### Response Handling (`responseHandler.js`)

Provides consistent API response formatting across the application.

#### Key Functions

- `success`: Returns a 200 OK response with data
- `created`: Returns a 201 Created response with data
- `noContent`: Returns a 204 No Content response
- `error`: Returns a 400 Bad Request response with error details
- `unauthorized`: Returns a 401 Unauthorized response
- `forbidden`: Returns a 403 Forbidden response
- `notFound`: Returns a 404 Not Found response
- `notFoundHandler`: Middleware for handling undefined routes

#### Example Usage

```javascript
// In a controller
const createUser = async (req, res) => {
  const user = await User.create(req.body);
  return res.created(user, 'User created successfully');
};

const updateUser = async (req, res) => {
  const user = await User.findByIdAndUpdate(req.params.id, req.body, { new: true });
  
  if (!user) {
    return res.notFound('User not found');
  }
  
  return res.success(user, 'User updated successfully');
};
```

### Caching (`cache.js`)

Implements Redis-based caching for API responses to improve performance.

#### Key Functions

- `cache`: Caches successful responses for a specified duration
- `clearCache`: Invalidates cache entries based on a pattern

#### Configuration

The caching middleware uses the following environment variables:

- `REDIS_URL`: Redis connection string
- `CACHE_ENABLED`: Boolean flag to enable/disable caching
- `DEFAULT_CACHE_DURATION`: Default cache duration in seconds

#### Example Usage

```javascript
const { cache, clearCache, keyGenerators } = require('../middleware/cache');

// Cache a GET endpoint for 5 minutes
router.get('/users', cache(300), userController.getAllUsers);

// Cache with a custom key generator
router.get('/users/:id/profile', cache(600, keyGenerators.userProfile), userController.getUserProfile);

// Clear cache when data changes
router.post('/users', clearCache('users:*'), userController.createUser);
```

### Pagination (`pagination.js`)

Handles pagination for API responses with metadata about page counts and navigation.

#### Key Functions

- `paginate`: Extracts pagination parameters from the request and attaches pagination metadata to the response
- `paginateQuery`: Helper for applying pagination to Mongoose queries

#### Example Usage

```javascript
const { paginate, paginateQuery } = require('../middleware/pagination');

// Apply pagination middleware with defaults (page size 10, max 100)
router.get('/users', paginate(), userController.getAllUsers);

// Apply pagination with custom limits
router.get('/posts', paginate(20, 200), postController.getAllPosts);

// In the controller
const getAllUsers = async (req, res) => {
  const query = User.find();
  const { results, pagination } = await paginateQuery(query, req.pagination);
  
  return res.success({ users: results, pagination });
};
```

### File Upload (`upload.js`)

Configures Multer for handling file uploads with validation and storage options.

#### Key Functions

- `uploadFile`: General file upload middleware
- `uploadImage`: Image-specific upload middleware
- `uploadVideo`: Video-specific upload middleware
- `uploadAudio`: Audio-specific upload middleware
- `uploadDocument`: Document-specific upload middleware
- `uploadFields`: Middleware for handling multiple file fields
- `deleteFile`: Utility for removing files

#### Configuration

The upload middleware uses the following environment variables:

- `MAX_FILE_SIZE`: Maximum file size in bytes
- `UPLOAD_PATH`: Path for storing uploaded files

#### Example Usage

```javascript
const { uploadImage, uploadFields } = require('../middleware/upload');

// Upload a single image
router.post('/users/avatar', uploadImage('avatar'), userController.uploadAvatar);

// Upload multiple files
router.post('/messages', 
  uploadFields([
    { name: 'images', maxCount: 5 },
    { name: 'documents', maxCount: 2 }
  ]),
  messageController.createMessage
);

// In the controller
const uploadAvatar = async (req, res) => {
  if (!req.file) {
    return res.error('No file uploaded');
  }
  
  const user = await User.findByIdAndUpdate(
    req.user.id,
    { avatar: req.file.path },
    { new: true }
  );
  
  return res.success(user, 'Avatar uploaded successfully');
};
```

### Logging (`logger.js`)

Configures request logging with different formats for development and production.

#### Key Functions

- `configureRequestLogger`: Sets up Morgan for HTTP request logging
- `detailedLogger`: Provides detailed request/response logging
- `errorLogger`: Logs detailed error information

#### Configuration

The logging middleware uses the following environment variables:

- `NODE_ENV`: Environment (development/production)
- `LOG_LEVEL`: Minimum log level to record
- `LOG_FORMAT`: Log format for Morgan (dev/combined)

#### Example Usage

```javascript
const { configureRequestLogger, errorLogger } = require('../middleware/logger');

// In app.js
app.use(configureRequestLogger());

// For error handling
app.use((err, req, res, next) => {
  errorLogger(err, req);
  // Handle error response
});
```

### Security (`security.js`)

Configures Helmet middleware with appropriate security headers for different environments.

#### Key Functions

- `configureHelmet`: Sets up Helmet with appropriate security headers

#### Configuration

The security middleware uses the following environment variables:

- `NODE_ENV`: Environment (development/production)
- `ENABLE_CSP`: Boolean flag to enable/disable Content Security Policy

#### Example Usage

```javascript
const { configureHelmet } = require('../middleware/security');

// In app.js
app.use(configureHelmet());
```

### Socket.IO (`socketHandler.js`)

Manages Socket.io connections for real-time messaging and notifications.

#### Key Functions

- `initializeSocketIO`: Initializes Socket.io with the HTTP server
- `socketAuthMiddleware`: Authenticates Socket.io connections using JWT

#### Configuration

The Socket.io middleware uses the following environment variables:

- `JWT_SECRET`: Secret key for JWT verification
- `SOCKET_CORS_ORIGIN`: Allowed origins for Socket.io connections
- `USE_REDIS_ADAPTER`: Boolean flag to enable/disable Redis adapter for Socket.io

#### Example Usage

```javascript
const { initializeSocketIO } = require('../middleware/socketHandler');

// In app.js
const server = http.createServer(app);
initializeSocketIO(server, redisClient);
```

### Internationalization (`i18n.js`)

Provides internationalization support for multiple languages.

#### Key Functions

- `configureI18n`: Sets up i18next for internationalization
- `translate`: Utility for translating text
- `getAvailableLanguages`: Returns a list of available languages
- `changeLanguage`: Changes the current language

#### Configuration

The i18n middleware uses the following environment variables:

- `DEFAULT_LANGUAGE`: Default language (e.g., "en")
- `SUPPORTED_LANGUAGES`: Comma-separated list of supported language codes

#### Example Usage

```javascript
const { configureI18n, translate } = require('../middleware/i18n');

// In app.js
configureI18n(app);

// In a controller
const welcomeUser = (req, res) => {
  const welcomeMessage = translate(req, 'common:welcome', { name: req.user.name });
  return res.success({ message: welcomeMessage });
};
```

### API Documentation (`swagger.js`)

Configures Swagger/OpenAPI documentation for the API.

#### Key Functions

- `configureSwagger`: Sets up Swagger UI for API documentation
- `generateModelSchema`: Converts Mongoose models to OpenAPI schemas

#### Configuration

The Swagger middleware uses the following environment variables:

- `NODE_ENV`: Environment (development/production)
- `ENABLE_DOCS`: Boolean flag to enable/disable API documentation in production

#### Example Usage

```javascript
const { configureSwagger } = require('../middleware/swagger');

// In app.js
configureSwagger(app);
```

## Creating Custom Middleware

### Basic Structure

```javascript
// middleware/custom.js

const customMiddleware = (options) => {
  return (req, res, next) => {
    // Middleware logic here
    
    // Modify request or response objects as needed
    req.customData = 'some data';
    
    // Call next() to pass control to the next middleware
    next();
  };
};

module.exports = { customMiddleware };
```

### Error Handling in Middleware

```javascript
const errorHandlingMiddleware = (options) => {
  return (req, res, next) => {
    try {
      // Middleware logic that might throw an error
      
      next();
    } catch (error) {
      // Handle the error or pass it to the global error handler
      next(error);
    }
  };
};
```

### Async Middleware

```javascript
const asyncMiddleware = (options) => {
  return async (req, res, next) => {
    try {
      // Async middleware logic
      const data = await someAsyncOperation();
      req.asyncData = data;
      
      next();
    } catch (error) {
      next(error);
    }
  };
};
```

## Best Practices

### Middleware Order

The order of middleware application is important. Generally, follow this order:

1. Request parsing middleware (body-parser, cookie-parser)
2. Security middleware (helmet, cors)
3. Logging middleware
4. Session/authentication middleware
5. Application-specific middleware
6. Route handlers
7. Error handling middleware

### Performance Considerations

- Keep middleware functions lightweight and focused
- Use caching for expensive operations
- Consider the impact of middleware on response time
- Use conditional middleware application when appropriate

### Testing Middleware

```javascript
const { expect } = require('chai');
const sinon = require('sinon');
const { customMiddleware } = require('../middleware/custom');

describe('Custom Middleware', () => {
  it('should add customData to the request object', () => {
    const req = {};
    const res = {};
    const next = sinon.spy();
    
    customMiddleware()(req, res, next);
    
    expect(req.customData).to.equal('some data');
    expect(next.calledOnce).to.be.true;
  });
});
```

## Troubleshooting

### Common Issues

1. **Middleware not being applied**: Check the order of middleware application in `app.js`
2. **Authentication failures**: Verify JWT secret and token expiration settings
3. **CORS errors**: Check CORS configuration and allowed origins
4. **File upload issues**: Verify upload directory permissions and file size limits
5. **Redis connection errors**: Check Redis connection string and server availability

### Debugging Middleware

Use the `detailedLogger` middleware to log request and response details:

```javascript
app.use(detailedLogger);
```

For specific middleware issues, add temporary debug logging:

```javascript
const debugMiddleware = (req, res, next) => {
  console.log('Request path:', req.path);
  console.log('Request headers:', req.headers);
  console.log('Request body:', req.body);
  
  next();
};

// Apply before the problematic middleware
app.use(debugMiddleware);
```

## Extending Existing Middleware

### Adding New Response Types

```javascript
// middleware/extendedResponse.js
const { responseHandler } = require('./responseHandler');

const extendResponseHandler = (req, res, next) => {
  // Add a new response method
  res.accepted = (data, message = 'Accepted') => {
    return res.status(202).json({
      success: true,
      message,
      data
    });
  };
  
  next();
};

module.exports = { extendResponseHandler };
```

### Enhancing Authentication

```javascript
// middleware/enhancedAuth.js
const { protect } = require('./auth');

const protectWithRateLimit = (maxAttempts, timeWindow) => {
  return [rateLimiter(maxAttempts, timeWindow), protect];
};

module.exports = { protectWithRateLimit };
```

## Conclusion

Middleware is a powerful concept in Express applications that allows for modular, reusable code that handles cross-cutting concerns. By following the patterns and practices outlined in this guide, you can effectively use, configure, and extend the middleware components in the ChatSphere application.