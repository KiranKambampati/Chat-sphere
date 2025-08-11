const jwt = require('jsonwebtoken');
const User = require('../models/User');
const { AppError } = require('../utils/errorHandler');

/**
 * Middleware to protect routes that require authentication
 * Verifies JWT token and attaches user to request object
 */
const protect = async (req, res, next) => {
  try {
    // 1) Get token from various sources
    let token;
    
    if (req.headers.authorization && req.headers.authorization.startsWith('Bearer')) {
      // Token from Authorization header
      token = req.headers.authorization.split(' ')[1];
    } else if (req.header('x-auth-token')) {
      // Token from x-auth-token header (for backward compatibility)
      token = req.header('x-auth-token');
    } else if (req.cookies && req.cookies.jwt) {
      // Token from cookies
      token = req.cookies.jwt;
    }

    if (!token) {
      return res.status(401).json({ message: 'No token, authorization denied' });
    }

    // 2) Verify token
    const decoded = jwt.verify(token, process.env.JWT_SECRET);

    // 3) Check if token is expired
    if (decoded.exp < Date.now() / 1000) {
      return res.status(401).json({ message: 'Token has expired' });
    }

    // 4) Check if user still exists
    const user = await User.findById(decoded.user.id).select('-password');
    
    if (!user) {
      return res.status(401).json({ message: 'User no longer exists' });
    }

    // 5) Check if user changed password after the token was issued
    if (user.passwordChangedAt && 
        parseInt(user.passwordChangedAt.getTime() / 1000, 10) > decoded.iat) {
      return res.status(401).json({ message: 'Password was changed, please login again' });
    }

    // 6) Update user's last activity
    user.lastSeen = Date.now();
    await user.save({ validateBeforeSave: false });

    // 7) Grant access to protected route
    req.user = user;
    next();
  } catch (err) {
    console.error('Auth middleware error:', err.message);
    res.status(401).json({ message: 'Token is not valid' });
  }
};

/**
 * Middleware to restrict access to certain roles
 * @param {...String} roles - Roles allowed to access the route
 */
const restrictTo = (...roles) => {
  return (req, res, next) => {
    // Check if user has required role
    if (!roles.includes(req.user.role)) {
      return res.status(403).json({ 
        message: 'You do not have permission to perform this action' 
      });
    }
    next();
  };
};

/**
 * Middleware to check if user is the owner of a resource
 * @param {String} model - The model to check ownership against
 * @param {String} paramId - The parameter name in the request params that contains the resource ID
 */
const isOwner = (model, paramId = 'id') => async (req, res, next) => {
  try {
    // Get resource ID from request parameters
    const resourceId = req.params[paramId];
    
    // Find resource in database
    const Model = require(`../models/${model}`);
    const resource = await Model.findById(resourceId);
    
    if (!resource) {
      return res.status(404).json({ message: `${model} not found` });
    }
    
    // Check if user is the owner
    // This handles different field names for owner across models
    const ownerId = resource.user || resource.owner || resource.creator;
    
    if (ownerId && ownerId.toString() !== req.user.id) {
      return res.status(403).json({ 
        message: 'You do not have permission to perform this action' 
      });
    }
    
    // Attach resource to request for later use
    req.resource = resource;
    next();
  } catch (err) {
    console.error(`isOwner middleware error:`, err.message);
    res.status(500).json({ message: 'Server error' });
  }
};

/**
 * Middleware to check if user is a member of a community or chat
 * @param {String} model - The model to check membership against (Community or Chat)
 * @param {String} paramId - The parameter name in the request params that contains the resource ID
 */
const isMember = (model, paramId = 'id') => async (req, res, next) => {
  try {
    // Get resource ID from request parameters
    const resourceId = req.params[paramId];
    
    // Find resource in database
    const Model = require(`../models/${model}`);
    const resource = await Model.findById(resourceId);
    
    if (!resource) {
      return res.status(404).json({ message: `${model} not found` });
    }
    
    // Check if user is a member
    // This handles different field names for members across models
    const members = resource.members || resource.participants;
    
    if (!members || !members.some(member => {
      // Handle both ObjectId and member objects with user field
      if (typeof member === 'object' && member.user) {
        return member.user.toString() === req.user.id;
      }
      return member.toString() === req.user.id;
    })) {
      return res.status(403).json({ 
        message: 'You are not a member of this resource' 
      });
    }
    
    // Attach resource to request for later use
    req.resource = resource;
    next();
  } catch (err) {
    console.error(`isMember middleware error:`, err.message);
    res.status(500).json({ message: 'Server error' });
  }
};

module.exports = {
  protect,
  restrictTo,
  isOwner,
  isMember
};