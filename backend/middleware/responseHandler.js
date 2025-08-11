/**
 * Response handler middleware
 * Provides consistent API response formatting
 */

/**
 * Adds response formatting methods to the response object
 */
const responseHandler = (req, res, next) => {
  /**
   * Send success response
   * @param {Object|Array} data - Response data
   * @param {String} message - Success message
   * @param {Number} statusCode - HTTP status code (default: 200)
   */
  res.success = function(data, message = 'Success', statusCode = 200) {
    return res.status(statusCode).json({
      status: 'success',
      message,
      data: data || null
    });
  };

  /**
   * Send created response (201)
   * @param {Object} data - Created resource data
   * @param {String} message - Success message
   */
  res.created = function(data, message = 'Resource created successfully') {
    return res.status(201).json({
      status: 'success',
      message,
      data
    });
  };

  /**
   * Send no content response (204)
   */
  res.noContent = function() {
    return res.status(204).send();
  };

  /**
   * Send error response
   * @param {String} message - Error message
   * @param {Number} statusCode - HTTP status code (default: 400)
   * @param {Object} errors - Validation errors
   */
  res.error = function(message = 'An error occurred', statusCode = 400, errors = null) {
    const response = {
      status: 'error',
      message
    };

    if (errors) {
      response.errors = errors;
    }

    return res.status(statusCode).json(response);
  };

  /**
   * Send unauthorized response (401)
   * @param {String} message - Error message
   */
  res.unauthorized = function(message = 'Unauthorized access') {
    return res.status(401).json({
      status: 'error',
      message
    });
  };

  /**
   * Send forbidden response (403)
   * @param {String} message - Error message
   */
  res.forbidden = function(message = 'Access forbidden') {
    return res.status(403).json({
      status: 'error',
      message
    });
  };

  /**
   * Send not found response (404)
   * @param {String} message - Error message
   */
  res.notFound = function(message = 'Resource not found') {
    return res.status(404).json({
      status: 'error',
      message
    });
  };

  next();
};

/**
 * Handle 404 errors for undefined routes
 */
const notFoundHandler = (req, res) => {
  return res.status(404).json({
    status: 'error',
    message: `Cannot ${req.method} ${req.originalUrl}`
  });
};

module.exports = {
  responseHandler,
  notFoundHandler
};