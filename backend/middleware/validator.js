const { validationResult } = require('express-validator');
const { processValidationErrors } = require('../utils/validation');

/**
 * Middleware to validate request data using express-validator
 * Checks for validation errors and returns a formatted response
 */
const validate = (validations) => {
  return async (req, res, next) => {
    // Execute all validations
    await Promise.all(validations.map(validation => validation.run(req)));

    // Check for validation errors
    const errors = validationResult(req);
    
    if (!errors.isEmpty()) {
      // Process and format validation errors
      const formattedErrors = processValidationErrors(errors);
      
      return res.status(400).json({
        message: 'Validation failed',
        errors: formattedErrors
      });
    }
    
    next();
  };
};

module.exports = {
  validate
};