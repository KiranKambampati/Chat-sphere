const Channel = require('../models/Channel');
const Community = require('../models/Community');
const Chat = require('../models/Chat');
const Message = require('../models/Message');
const { validationResult } = require('express-validator');

// @desc    Create a new channel in a community
// @route   POST /api/communities/:communityId/channels
// @access  Private (Admin/Owner)
exports.createChannel = async (req, res) => {
  try {
    // Check for validation errors
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const { name, description, type, isPrivate, allowedRoles, allowedMembers, settings } = req.body;
    const { communityId } = req.params;

    // Find community
    const community = await Community.findById(communityId);

    if (!community) {
      return res.status(404).json({ message: 'Community not found' });
    }

    // Check if user has permission to create channels
    const userRole = community.getUserRole(req.user.id);
    if (!userRole || (userRole !== 'owner' && userRole !== 'admin')) {
      return res.status(403).json({ message: 'Only owners and admins can create channels' });
    }

    // Get the position for the new channel (at the end)
    const lastChannel = await Channel.findOne({ community: communityId })
      .sort({ position: -1 })
      .select('position');
    
    const position = lastChannel ? lastChannel.position + 1 : 0;

    // Create new channel
    const channel = new Channel({
      name,
      description: description || '',
      community: communityId,
      type: type || 'text',
      isPrivate: isPrivate || false,
      allowedRoles: allowedRoles || ['member', 'moderator', 'admin', 'owner'],
      allowedMembers: allowedMembers || [],
      position,
      settings: settings || {}
    });

    await channel.save();

    // Add channel to community
    community.channels.push(channel._id);
    await community.save();

    res.status(201).json({
      success: true,
      channel
    });
  } catch (error) {
    console.error('Create channel error:', error);
    res.status(500).json({ message: 'Server error while creating channel' });
  }
};

// @desc    Get all channels in a community
// @route   GET /api/communities/:communityId/channels
// @access  Private
exports.getChannels = async (req, res) => {
  try {
    const { communityId } = req.params;

    // Find community
    const community = await Community.findById(communityId);

    if (!community) {
      return res.status(404).json({ message: 'Community not found' });
    }

    // Check if user can access private community
    if (community.type === 'private' && !community.isMember(req.user.id)) {
      return res.status(403).json({ message: 'This is a private community' });
    }

    // Get user role in community
    const userRole = community.getUserRole(req.user.id);
    const isMember = !!userRole;

    // Get channels
    let channels;
    
    if (isMember) {
      // If user is a member, get all channels they have access to
      channels = await Channel.find({ community: communityId })
        .sort({ position: 1 })
        .populate({
          path: 'chat',
          select: 'lastMessage lastActivity',
          populate: {
            path: 'lastMessage',
            select: 'content sender createdAt'
          }
        });

      // Filter out private channels the user doesn't have access to
      channels = channels.filter(channel => {
        if (!channel.isPrivate) return true;
        
        // Check if user has access to private channel
        return channel.canAccess(req.user.id, userRole);
      });
    } else {
      // If user is not a member, only get public channels
      channels = await Channel.find({
        community: communityId,
        isPrivate: false
      }).sort({ position: 1 });
    }

    res.status(200).json({
      success: true,
      channels
    });
  } catch (error) {
    console.error('Get channels error:', error);
    res.status(500).json({ message: 'Server error while fetching channels' });
  }
};

// @desc    Get channel by ID
// @route   GET /api/channels/:id
// @access  Private
exports.getChannelById = async (req, res) => {
  try {
    const channel = await Channel.findById(req.params.id)
      .populate('community', 'name type')
      .populate({
        path: 'chat',
        select: 'lastMessage lastActivity',
        populate: {
          path: 'lastMessage',
          select: 'content sender createdAt'
        }
      });

    if (!channel) {
      return res.status(404).json({ message: 'Channel not found' });
    }

    // Find community
    const community = await Community.findById(channel.community._id);

    if (!community) {
      return res.status(404).json({ message: 'Community not found' });
    }

    // Check if user can access private community
    if (community.type === 'private' && !community.isMember(req.user.id)) {
      return res.status(403).json({ message: 'This is a private community' });
    }

    // Get user role in community
    const userRole = community.getUserRole(req.user.id);
    
    // Check if user can access private channel
    if (channel.isPrivate && !channel.canAccess(req.user.id, userRole)) {
      return res.status(403).json({ message: 'You do not have access to this channel' });
    }

    res.status(200).json({
      success: true,
      channel
    });
  } catch (error) {
    console.error('Get channel error:', error);
    res.status(500).json({ message: 'Server error while fetching channel' });
  }
};

// @desc    Update channel
// @route   PUT /api/channels/:id
// @access  Private (Admin/Owner)
exports.updateChannel = async (req, res) => {
  try {
    const { name, description, type, isPrivate, allowedRoles, allowedMembers, position, settings } = req.body;

    // Find channel
    const channel = await Channel.findById(req.params.id);

    if (!channel) {
      return res.status(404).json({ message: 'Channel not found' });
    }

    // Find community
    const community = await Community.findById(channel.community);

    if (!community) {
      return res.status(404).json({ message: 'Community not found' });
    }

    // Check if user has permission to update channel
    const userRole = community.getUserRole(req.user.id);
    if (!userRole || (userRole !== 'owner' && userRole !== 'admin')) {
      return res.status(403).json({ message: 'Only owners and admins can update channels' });
    }

    // Update fields
    if (name) channel.name = name;
    if (description !== undefined) channel.description = description;
    if (type) channel.type = type;
    if (isPrivate !== undefined) channel.isPrivate = isPrivate;
    if (allowedRoles) channel.allowedRoles = allowedRoles;
    if (allowedMembers) channel.allowedMembers = allowedMembers;
    if (position !== undefined) channel.position = position;
    if (settings) channel.settings = { ...channel.settings, ...settings };

    await channel.save();

    res.status(200).json({
      success: true,
      channel
    });
  } catch (error) {
    console.error('Update channel error:', error);
    res.status(500).json({ message: 'Server error while updating channel' });
  }
};

// @desc    Delete channel
// @route   DELETE /api/channels/:id
// @access  Private (Admin/Owner)
exports.deleteChannel = async (req, res) => {
  try {
    // Find channel
    const channel = await Channel.findById(req.params.id);

    if (!channel) {
      return res.status(404).json({ message: 'Channel not found' });
    }

    // Find community
    const community = await Community.findById(channel.community);

    if (!community) {
      return res.status(404).json({ message: 'Community not found' });
    }

    // Check if user has permission to delete channel
    const userRole = community.getUserRole(req.user.id);
    if (!userRole || (userRole !== 'owner' && userRole !== 'admin')) {
      return res.status(403).json({ message: 'Only owners and admins can delete channels' });
    }

    // Check if it's the last channel
    const channelCount = await Channel.countDocuments({ community: community._id });
    if (channelCount <= 1) {
      return res.status(400).json({ message: 'Cannot delete the last channel in a community' });
    }

    // Delete associated chat and messages
    if (channel.chat) {
      await Message.deleteMany({ chat: channel.chat });
      await Chat.findByIdAndDelete(channel.chat);
    }

    // Remove channel from community
    community.channels = community.channels.filter(
      ch => ch.toString() !== channel._id.toString()
    );
    await community.save();

    // Delete the channel
    await channel.remove();

    res.status(200).json({
      success: true,
      message: 'Channel deleted successfully'
    });
  } catch (error) {
    console.error('Delete channel error:', error);
    res.status(500).json({ message: 'Server error while deleting channel' });
  }
};

// @desc    Reorder channels
// @route   PUT /api/communities/:communityId/channels/reorder
// @access  Private (Admin/Owner)
exports.reorderChannels = async (req, res) => {
  try {
    const { channelOrder } = req.body;
    const { communityId } = req.params;

    if (!channelOrder || !Array.isArray(channelOrder)) {
      return res.status(400).json({ message: 'Channel order array is required' });
    }

    // Find community
    const community = await Community.findById(communityId);

    if (!community) {
      return res.status(404).json({ message: 'Community not found' });
    }

    // Check if user has permission to reorder channels
    const userRole = community.getUserRole(req.user.id);
    if (!userRole || (userRole !== 'owner' && userRole !== 'admin')) {
      return res.status(403).json({ message: 'Only owners and admins can reorder channels' });
    }

    // Verify all channels exist and belong to this community
    const channels = await Channel.find({
      _id: { $in: channelOrder },
      community: communityId
    });

    if (channels.length !== channelOrder.length) {
      return res.status(400).json({ 
        message: 'Some channel IDs are invalid or do not belong to this community' 
      });
    }

    // Update positions
    const updateOperations = channelOrder.map((channelId, index) => ({
      updateOne: {
        filter: { _id: channelId },
        update: { $set: { position: index } }
      }
    }));

    await Channel.bulkWrite(updateOperations);

    res.status(200).json({
      success: true,
      message: 'Channels reordered successfully'
    });
  } catch (error) {
    console.error('Reorder channels error:', error);
    res.status(500).json({ message: 'Server error while reordering channels' });
  }
};

// @desc    Add user to private channel
// @route   POST /api/channels/:id/members
// @access  Private (Admin/Owner)
exports.addChannelMember = async (req, res) => {
  try {
    const { userId } = req.body;

    if (!userId) {
      return res.status(400).json({ message: 'User ID is required' });
    }

    // Find channel
    const channel = await Channel.findById(req.params.id);

    if (!channel) {
      return res.status(404).json({ message: 'Channel not found' });
    }

    // Check if channel is private
    if (!channel.isPrivate) {
      return res.status(400).json({ message: 'This channel is not private' });
    }

    // Find community
    const community = await Community.findById(channel.community);

    if (!community) {
      return res.status(404).json({ message: 'Community not found' });
    }

    // Check if user has permission to add members
    const userRole = community.getUserRole(req.user.id);
    if (!userRole || (userRole !== 'owner' && userRole !== 'admin')) {
      return res.status(403).json({ message: 'Only owners and admins can add members to private channels' });
    }

    // Check if target user is a community member
    if (!community.isMember(userId)) {
      return res.status(400).json({ message: 'User is not a member of this community' });
    }

    // Add user to allowed members
    await channel.addAllowedMember(userId);

    res.status(200).json({
      success: true,
      message: 'User added to channel successfully'
    });
  } catch (error) {
    console.error('Add channel member error:', error);
    res.status(500).json({ message: 'Server error while adding channel member' });
  }
};

// @desc    Remove user from private channel
// @route   DELETE /api/channels/:id/members/:userId
// @access  Private (Admin/Owner)
exports.removeChannelMember = async (req, res) => {
  try {
    // Find channel
    const channel = await Channel.findById(req.params.id);

    if (!channel) {
      return res.status(404).json({ message: 'Channel not found' });
    }

    // Check if channel is private
    if (!channel.isPrivate) {
      return res.status(400).json({ message: 'This channel is not private' });
    }

    // Find community
    const community = await Community.findById(channel.community);

    if (!community) {
      return res.status(404).json({ message: 'Community not found' });
    }

    // Check if user has permission to remove members
    const userRole = community.getUserRole(req.user.id);
    if (!userRole || (userRole !== 'owner' && userRole !== 'admin')) {
      return res.status(403).json({ message: 'Only owners and admins can remove members from private channels' });
    }

    // Remove user from allowed members
    await channel.removeAllowedMember(req.params.userId);

    res.status(200).json({
      success: true,
      message: 'User removed from channel successfully'
    });
  } catch (error) {
    console.error('Remove channel member error:', error);
    res.status(500).json({ message: 'Server error while removing channel member' });
  }
};

// @desc    Get channel members
// @route   GET /api/channels/:id/members
// @access  Private
exports.getChannelMembers = async (req, res) => {
  try {
    // Find channel
    const channel = await Channel.findById(req.params.id);

    if (!channel) {
      return res.status(404).json({ message: 'Channel not found' });
    }

    // Find community
    const community = await Community.findById(channel.community);

    if (!community) {
      return res.status(404).json({ message: 'Community not found' });
    }

    // Check if user can access private community
    if (community.type === 'private' && !community.isMember(req.user.id)) {
      return res.status(403).json({ message: 'This is a private community' });
    }

    // Get user role in community
    const userRole = community.getUserRole(req.user.id);
    
    // Check if user can access private channel
    if (channel.isPrivate && !channel.canAccess(req.user.id, userRole)) {
      return res.status(403).json({ message: 'You do not have access to this channel' });
    }

    // Get members based on channel type
    let members = [];
    
    if (channel.isPrivate) {
      // For private channels, get allowed members
      const memberIds = channel.allowedMembers;
      members = await User.find({ _id: { $in: memberIds } })
        .select('username avatar status lastSeen');
    } else {
      // For public channels, get all community members with appropriate roles
      const allowedRoles = channel.allowedRoles;
      const communityMembers = community.members.filter(
        member => allowedRoles.includes(member.role)
      );
      
      const memberIds = communityMembers.map(member => member.user);
      members = await User.find({ _id: { $in: memberIds } })
        .select('username avatar status lastSeen');
    }

    res.status(200).json({
      success: true,
      members
    });
  } catch (error) {
    console.error('Get channel members error:', error);
    res.status(500).json({ message: 'Server error while fetching channel members' });
  }
};