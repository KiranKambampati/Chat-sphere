const Community = require('../models/Community');

/**
 * Middleware to check if a user has the required role in a community
 * @param {Array} roles - Array of allowed roles (e.g., ['owner', 'admin', 'moderator'])
 * @returns {Function} - Express middleware function
 */
module.exports = function(roles) {
  return async function(req, res, next) {
    try {
      const communityId = req.params.communityId || req.params.id || req.body.communityId;

      if (!communityId) {
        return res.status(400).json({ message: 'Community ID is required' });
      }

      // Find community
      const community = await Community.findById(communityId);

      if (!community) {
        return res.status(404).json({ message: 'Community not found' });
      }

      // Get user role in community
      const userRole = community.getUserRole(req.user.id);

      // Check if user has required role
      if (!userRole || !roles.includes(userRole)) {
        return res.status(403).json({ 
          message: `Access denied. Required role: ${roles.join(' or ')}` 
        });
      }

      // Add community and user role to request object
      req.community = community;
      req.userCommunityRole = userRole;

      next();
    } catch (err) {
      console.error('Community role middleware error:', err.message);
      res.status(500).json({ message: 'Server error' });
    }
  };
};