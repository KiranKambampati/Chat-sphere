const Community = require('../models/Community');
const Channel = require('../models/Channel');
const User = require('../models/User');
const Chat = require('../models/Chat');
const { validationResult } = require('express-validator');

// @desc    Create a new community
// @route   POST /api/communities
// @access  Private
exports.createCommunity = async (req, res) => {
  try {
    // Check for validation errors
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const { name, description, type, avatar, banner } = req.body;

    // Create new community
    const community = new Community({
      name,
      description: description || '',
      type: type || 'public',
      avatar: avatar || '',
      banner: banner || '',
      owner: req.user.id,
      admins: [req.user.id],
      members: [{
        user: req.user.id,
        role: 'owner',
        joinedAt: Date.now(),
        permissions: {
          canInvite: true,
          canPost: true,
          canCreateThreads: true
        }
      }]
    });

    await community.save();

    // Create default general channel
    const generalChannel = new Channel({
      name: 'general',
      description: 'General discussion channel',
      community: community._id,
      type: 'text',
      isPrivate: false,
      allowedRoles: ['member', 'moderator', 'admin', 'owner'],
      position: 0
    });

    await generalChannel.save();

    // Add channel to community
    community.channels.push(generalChannel._id);
    await community.save();

    // Add community to user's communities
    await User.findByIdAndUpdate(req.user.id, {
      $push: { communities: community._id }
    });

    // Generate invite code
    await community.generateInviteCode();

    res.status(201).json({
      success: true,
      community
    });
  } catch (error) {
    console.error('Create community error:', error);
    res.status(500).json({ message: 'Server error while creating community' });
  }
};

// @desc    Get all communities (public or user is member)
// @route   GET /api/communities
// @access  Private
exports.getCommunities = async (req, res) => {
  try {
    const { page = 1, limit = 10, filter = 'all' } = req.query;

    let query = {};

    // Filter options
    switch (filter) {
      case 'my':
        // Communities where user is a member
        query = { 'members.user': req.user.id };
        break;
      case 'public':
        // Public communities
        query = { type: 'public' };
        break;
      case 'owned':
        // Communities owned by user
        query = { owner: req.user.id };
        break;
      default:
        // All communities (public or user is member)
        query = {
          $or: [
            { type: 'public' },
            { 'members.user': req.user.id }
          ]
        };
    }

    // Get total count
    const total = await Community.countDocuments(query);

    // Get communities with pagination
    const communities = await Community.find(query)
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(parseInt(limit))
      .populate('owner', 'username avatar')
      .populate('admins', 'username avatar')
      .populate('moderators', 'username avatar');

    res.status(200).json({
      success: true,
      count: communities.length,
      total,
      page: parseInt(page),
      pages: Math.ceil(total / limit),
      communities
    });
  } catch (error) {
    console.error('Get communities error:', error);
    res.status(500).json({ message: 'Server error while fetching communities' });
  }
};

// @desc    Get community by ID
// @route   GET /api/communities/:id
// @access  Private
exports.getCommunityById = async (req, res) => {
  try {
    const community = await Community.findById(req.params.id)
      .populate('owner', 'username avatar')
      .populate('admins', 'username avatar')
      .populate('moderators', 'username avatar')
      .populate('channels');

    if (!community) {
      return res.status(404).json({ message: 'Community not found' });
    }

    // Check if user can access private community
    if (community.type === 'private' && !community.isMember(req.user.id)) {
      return res.status(403).json({ message: 'This is a private community' });
    }

    // Get member count
    const memberCount = community.members.length;

    // Check if user is a member
    const isMember = community.isMember(req.user.id);

    // Get user role in community
    const userRole = community.getUserRole(req.user.id);

    res.status(200).json({
      success: true,
      community,
      memberCount,
      isMember,
      userRole
    });
  } catch (error) {
    console.error('Get community error:', error);
    res.status(500).json({ message: 'Server error while fetching community' });
  }
};

// @desc    Update community
// @route   PUT /api/communities/:id
// @access  Private (Owner/Admin)
exports.updateCommunity = async (req, res) => {
  try {
    const { name, description, type, avatar, banner, settings } = req.body;

    // Find community
    const community = await Community.findById(req.params.id);

    if (!community) {
      return res.status(404).json({ message: 'Community not found' });
    }

    // Check if user is owner or admin
    const userRole = community.getUserRole(req.user.id);
    if (!userRole || (userRole !== 'owner' && userRole !== 'admin')) {
      return res.status(403).json({ message: 'Only owners and admins can update the community' });
    }

    // Update fields
    if (name) community.name = name;
    if (description !== undefined) community.description = description;
    if (type && userRole === 'owner') community.type = type; // Only owner can change type
    if (avatar) community.avatar = avatar;
    if (banner) community.banner = banner;
    if (settings && userRole === 'owner') community.settings = { ...community.settings, ...settings };

    await community.save();

    res.status(200).json({
      success: true,
      community
    });
  } catch (error) {
    console.error('Update community error:', error);
    res.status(500).json({ message: 'Server error while updating community' });
  }
};

// @desc    Delete community
// @route   DELETE /api/communities/:id
// @access  Private (Owner only)
exports.deleteCommunity = async (req, res) => {
  try {
    // Find community
    const community = await Community.findById(req.params.id);

    if (!community) {
      return res.status(404).json({ message: 'Community not found' });
    }

    // Check if user is owner
    if (community.owner.toString() !== req.user.id) {
      return res.status(403).json({ message: 'Only the owner can delete the community' });
    }

    // Delete all channels in the community
    await Channel.deleteMany({ community: community._id });

    // Delete all chats associated with the community's channels
    await Chat.deleteMany({ community: community._id });

    // Remove community from all users' communities array
    await User.updateMany(
      { communities: community._id },
      { $pull: { communities: community._id } }
    );

    // Delete the community
    await community.remove();

    res.status(200).json({
      success: true,
      message: 'Community deleted successfully'
    });
  } catch (error) {
    console.error('Delete community error:', error);
    res.status(500).json({ message: 'Server error while deleting community' });
  }
};

// @desc    Join community
// @route   POST /api/communities/:id/join
// @access  Private
exports.joinCommunity = async (req, res) => {
  try {
    const { inviteCode } = req.body;

    // Find community
    const community = await Community.findById(req.params.id);

    if (!community) {
      return res.status(404).json({ message: 'Community not found' });
    }

    // Check if user is already a member
    if (community.isMember(req.user.id)) {
      return res.status(400).json({ message: 'You are already a member of this community' });
    }

    // Check if community is private and requires invite code
    if (community.type === 'private') {
      if (!inviteCode) {
        return res.status(400).json({ message: 'Invite code is required for private communities' });
      }

      // Validate invite code
      if (!community.inviteCode || 
          community.inviteCode.code !== inviteCode || 
          (community.inviteCode.expiresAt && new Date() > community.inviteCode.expiresAt) ||
          (community.inviteCode.maxUses > 0 && community.inviteCode.uses >= community.inviteCode.maxUses)) {
        return res.status(400).json({ message: 'Invalid or expired invite code' });
      }

      // Increment invite code uses
      community.inviteCode.uses += 1;
    }

    // Add user to community members
    await community.addMember(req.user.id, 'member');

    // Add community to user's communities
    await User.findByIdAndUpdate(req.user.id, {
      $push: { communities: community._id }
    });

    res.status(200).json({
      success: true,
      message: 'Successfully joined the community'
    });
  } catch (error) {
    console.error('Join community error:', error);
    res.status(500).json({ message: 'Server error while joining community' });
  }
};

// @desc    Leave community
// @route   POST /api/communities/:id/leave
// @access  Private
exports.leaveCommunity = async (req, res) => {
  try {
    // Find community
    const community = await Community.findById(req.params.id);

    if (!community) {
      return res.status(404).json({ message: 'Community not found' });
    }

    // Check if user is a member
    if (!community.isMember(req.user.id)) {
      return res.status(400).json({ message: 'You are not a member of this community' });
    }

    // Check if user is the owner
    if (community.owner.toString() === req.user.id) {
      return res.status(400).json({ 
        message: 'The owner cannot leave the community. Transfer ownership first or delete the community.' 
      });
    }

    // Remove user from community members
    await community.removeMember(req.user.id);

    // Remove from admins/moderators if applicable
    community.admins = community.admins.filter(admin => admin.toString() !== req.user.id);
    community.moderators = community.moderators.filter(mod => mod.toString() !== req.user.id);
    await community.save();

    // Remove community from user's communities
    await User.findByIdAndUpdate(req.user.id, {
      $pull: { communities: community._id }
    });

    res.status(200).json({
      success: true,
      message: 'Successfully left the community'
    });
  } catch (error) {
    console.error('Leave community error:', error);
    res.status(500).json({ message: 'Server error while leaving community' });
  }
};

// @desc    Generate new invite code
// @route   POST /api/communities/:id/invite-code
// @access  Private (Owner/Admin)
exports.generateInviteCode = async (req, res) => {
  try {
    const { expiresIn, maxUses } = req.body;

    // Find community
    const community = await Community.findById(req.params.id);

    if (!community) {
      return res.status(404).json({ message: 'Community not found' });
    }

    // Check if user is owner or admin
    const userRole = community.getUserRole(req.user.id);
    if (!userRole || (userRole !== 'owner' && userRole !== 'admin')) {
      return res.status(403).json({ message: 'Only owners and admins can generate invite codes' });
    }

    // Generate new invite code
    const inviteCode = await community.generateInviteCode(
      expiresIn ? parseInt(expiresIn) : 86400000, // Default 24 hours
      maxUses ? parseInt(maxUses) : 0 // Default unlimited
    );

    res.status(200).json({
      success: true,
      inviteCode: community.inviteCode
    });
  } catch (error) {
    console.error('Generate invite code error:', error);
    res.status(500).json({ message: 'Server error while generating invite code' });
  }
};

// @desc    Get community members
// @route   GET /api/communities/:id/members
// @access  Private
exports.getCommunityMembers = async (req, res) => {
  try {
    const { page = 1, limit = 20, role } = req.query;

    // Find community
    const community = await Community.findById(req.params.id);

    if (!community) {
      return res.status(404).json({ message: 'Community not found' });
    }

    // Check if user can access private community
    if (community.type === 'private' && !community.isMember(req.user.id)) {
      return res.status(403).json({ message: 'This is a private community' });
    }

    // Filter by role if specified
    let members = community.members;
    if (role && ['member', 'moderator', 'admin', 'owner'].includes(role)) {
      members = members.filter(member => member.role === role);
    }

    // Apply pagination
    const startIndex = (page - 1) * limit;
    const endIndex = page * limit;
    const paginatedMembers = members.slice(startIndex, endIndex);

    // Get user details for members
    const memberIds = paginatedMembers.map(member => member.user);
    const users = await User.find({ _id: { $in: memberIds } })
      .select('username avatar status lastSeen bio');

    // Combine member data with user data
    const membersWithDetails = paginatedMembers.map(member => {
      const user = users.find(u => u._id.toString() === member.user.toString());
      return {
        ...member.toObject(),
        user: user || member.user
      };
    });

    res.status(200).json({
      success: true,
      count: membersWithDetails.length,
      total: members.length,
      page: parseInt(page),
      pages: Math.ceil(members.length / limit),
      members: membersWithDetails
    });
  } catch (error) {
    console.error('Get community members error:', error);
    res.status(500).json({ message: 'Server error while fetching community members' });
  }
};

// @desc    Update member role
// @route   PUT /api/communities/:id/members/:userId
// @access  Private (Owner/Admin)
exports.updateMemberRole = async (req, res) => {
  try {
    const { role } = req.body;

    if (!role || !['member', 'moderator', 'admin'].includes(role)) {
      return res.status(400).json({ message: 'Valid role (member/moderator/admin) is required' });
    }

    // Find community
    const community = await Community.findById(req.params.id);

    if (!community) {
      return res.status(404).json({ message: 'Community not found' });
    }

    // Check if target user is a member
    if (!community.isMember(req.params.userId)) {
      return res.status(404).json({ message: 'User is not a member of this community' });
    }

    // Check if current user has permission
    const currentUserRole = community.getUserRole(req.user.id);
    if (!currentUserRole || (currentUserRole !== 'owner' && currentUserRole !== 'admin')) {
      return res.status(403).json({ message: 'Only owners and admins can update member roles' });
    }

    // Check if target user is the owner
    if (community.owner.toString() === req.params.userId) {
      return res.status(400).json({ message: 'Cannot change the role of the community owner' });
    }

    // Check if admin is trying to change another admin's role
    const targetUserRole = community.getUserRole(req.params.userId);
    if (currentUserRole === 'admin' && targetUserRole === 'admin') {
      return res.status(403).json({ message: 'Admins cannot change the role of other admins' });
    }

    // Update member role
    await community.updateMemberRole(req.params.userId, role);

    // Update admins and moderators arrays
    if (role === 'admin') {
      if (!community.admins.includes(req.params.userId)) {
        community.admins.push(req.params.userId);
      }
      community.moderators = community.moderators.filter(
        mod => mod.toString() !== req.params.userId
      );
    } else if (role === 'moderator') {
      if (!community.moderators.includes(req.params.userId)) {
        community.moderators.push(req.params.userId);
      }
      community.admins = community.admins.filter(
        admin => admin.toString() !== req.params.userId
      );
    } else {
      // Remove from both arrays if role is 'member'
      community.admins = community.admins.filter(
        admin => admin.toString() !== req.params.userId
      );
      community.moderators = community.moderators.filter(
        mod => mod.toString() !== req.params.userId
      );
    }

    await community.save();

    res.status(200).json({
      success: true,
      message: `User role updated to ${role}`
    });
  } catch (error) {
    console.error('Update member role error:', error);
    res.status(500).json({ message: 'Server error while updating member role' });
  }
};

// @desc    Remove member from community
// @route   DELETE /api/communities/:id/members/:userId
// @access  Private (Owner/Admin)
exports.removeMember = async (req, res) => {
  try {
    // Find community
    const community = await Community.findById(req.params.id);

    if (!community) {
      return res.status(404).json({ message: 'Community not found' });
    }

    // Check if target user is a member
    if (!community.isMember(req.params.userId)) {
      return res.status(404).json({ message: 'User is not a member of this community' });
    }

    // Check if current user has permission
    const currentUserRole = community.getUserRole(req.user.id);
    if (!currentUserRole || (currentUserRole !== 'owner' && currentUserRole !== 'admin')) {
      return res.status(403).json({ message: 'Only owners and admins can remove members' });
    }

    // Check if target user is the owner
    if (community.owner.toString() === req.params.userId) {
      return res.status(400).json({ message: 'Cannot remove the community owner' });
    }

    // Check if admin is trying to remove another admin
    const targetUserRole = community.getUserRole(req.params.userId);
    if (currentUserRole === 'admin' && targetUserRole === 'admin') {
      return res.status(403).json({ message: 'Admins cannot remove other admins' });
    }

    // Remove member
    await community.removeMember(req.params.userId);

    // Remove from admins and moderators arrays
    community.admins = community.admins.filter(
      admin => admin.toString() !== req.params.userId
    );
    community.moderators = community.moderators.filter(
      mod => mod.toString() !== req.params.userId
    );

    await community.save();

    // Remove community from user's communities
    await User.findByIdAndUpdate(req.params.userId, {
      $pull: { communities: community._id }
    });

    res.status(200).json({
      success: true,
      message: 'Member removed successfully'
    });
  } catch (error) {
    console.error('Remove member error:', error);
    res.status(500).json({ message: 'Server error while removing member' });
  }
};