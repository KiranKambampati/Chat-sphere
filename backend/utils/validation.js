/**
 * Validation utilities
 */

const { validationResult } = require('express-validator');
const { AppError } = require('./errorHandler');

// Process validation errors from express-validator
const processValidationErrors = (req, res, next) => {
  const errors = validationResult(req);
  
  if (!errors.isEmpty()) {
    // Get the first error message
    const errorMessage = errors.array()[0].msg;
    
    // Return a 400 Bad Request with the error message
    return next(new AppError(errorMessage, 400));
  }
  
  next();
};

// Validate MongoDB ObjectId
const isValidObjectId = (id) => {
  const objectIdPattern = /^[0-9a-fA-F]{24}$/;
  return objectIdPattern.test(id);
};

// Validate email format
const isValidEmail = (email) => {
  const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return emailPattern.test(email);
};

// Validate password strength
const isStrongPassword = (password) => {
  // At least 8 characters, 1 uppercase, 1 lowercase, 1 number
  const passwordPattern = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)[a-zA-Z\d@$!%*?&]{8,}$/;
  return passwordPattern.test(password);
};

// Validate URL format
const isValidUrl = (url) => {
  try {
    new URL(url);
    return true;
  } catch (error) {
    return false;
  }
};

// Validate file type
const isAllowedFileType = (mimetype, allowedTypes) => {
  return allowedTypes.includes(mimetype);
};

// Validate file size
const isAllowedFileSize = (size, maxSize) => {
  return size <= maxSize;
};

module.exports = {
  processValidationErrors,
  isValidObjectId,
  isValidEmail,
  isStrongPassword,
  isValidUrl,
  isAllowedFileType,
  isAllowedFileSize
};