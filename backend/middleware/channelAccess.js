const Channel = require('../models/Channel');
const Community = require('../models/Community');

/**
 * Middleware to check if a user has access to a channel
 * @returns {Function} - Express middleware function
 */
module.exports = async function(req, res, next) {
  try {
    const channelId = req.params.channelId || req.params.id || req.body.channelId;

    if (!channelId) {
      return res.status(400).json({ message: 'Channel ID is required' });
    }

    // Find channel
    const channel = await Channel.findById(channelId);

    if (!channel) {
      return res.status(404).json({ message: 'Channel not found' });
    }

    // Find community
    const community = await Community.findById(channel.community);

    if (!community) {
      return res.status(404).json({ message: 'Community not found' });
    }

    // Check if user is a member of the community
    if (!community.isMember(req.user.id)) {
      return res.status(403).json({ message: 'You are not a member of this community' });
    }

    // Get user role in community
    const userRole = community.getUserRole(req.user.id);
    
    // Check if user can access the channel
    if (channel.isPrivate && !channel.canAccess(req.user.id, userRole)) {
      return res.status(403).json({ message: 'You do not have access to this channel' });
    }

    // Add channel, community and user role to request object
    req.channel = channel;
    req.community = community;
    req.userCommunityRole = userRole;

    next();
  } catch (err) {
    console.error('Channel access middleware error:', err.message);
    res.status(500).json({ message: 'Server error' });
  }
};