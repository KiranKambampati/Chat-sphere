const express = require('express');
const router = express.Router();
const { check } = require('express-validator');
const communityController = require('../controllers/communityController');
const channelController = require('../controllers/channelController');
const auth = require('../middleware/auth');

// Community Routes

// @route   POST /api/communities
// @desc    Create a new community
// @access  Private
router.post(
  '/',
  auth,
  [
    check('name', 'Community name is required').not().isEmpty(),
    check('type', 'Community type must be public or private').optional().isIn(['public', 'private'])
  ],
  communityController.createCommunity
);

// @route   GET /api/communities
// @desc    Get all communities (public or user is member)
// @access  Private
router.get('/', auth, communityController.getCommunities);

// @route   GET /api/communities/:id
// @desc    Get community by ID
// @access  Private
router.get('/:id', auth, communityController.getCommunityById);

// @route   PUT /api/communities/:id
// @desc    Update community
// @access  Private (Owner/Admin)
router.put(
  '/:id',
  auth,
  [
    check('name', 'Community name is required').optional(),
    check('type', 'Community type must be public or private').optional().isIn(['public', 'private'])
  ],
  communityController.updateCommunity
);

// @route   DELETE /api/communities/:id
// @desc    Delete community
// @access  Private (Owner only)
router.delete('/:id', auth, communityController.deleteCommunity);

// @route   POST /api/communities/:id/join
// @desc    Join community
// @access  Private
router.post('/:id/join', auth, communityController.joinCommunity);

// @route   POST /api/communities/:id/leave
// @desc    Leave community
// @access  Private
router.post('/:id/leave', auth, communityController.leaveCommunity);

// @route   POST /api/communities/:id/invite-code
// @desc    Generate new invite code
// @access  Private (Owner/Admin)
router.post('/:id/invite-code', auth, communityController.generateInviteCode);

// @route   GET /api/communities/:id/members
// @desc    Get community members
// @access  Private
router.get('/:id/members', auth, communityController.getCommunityMembers);

// @route   PUT /api/communities/:id/members/:userId
// @desc    Update member role
// @access  Private (Owner/Admin)
router.put(
  '/:id/members/:userId',
  auth,
  [
    check('role', 'Role is required').isIn(['member', 'moderator', 'admin'])
  ],
  communityController.updateMemberRole
);

// @route   DELETE /api/communities/:id/members/:userId
// @desc    Remove member from community
// @access  Private (Owner/Admin)
router.delete('/:id/members/:userId', auth, communityController.removeMember);

// Channel Routes

// @route   POST /api/communities/:communityId/channels
// @desc    Create a new channel in a community
// @access  Private (Admin/Owner)
router.post(
  '/:communityId/channels',
  auth,
  [
    check('name', 'Channel name is required').not().isEmpty(),
    check('type', 'Channel type must be text, voice, or announcement').optional().isIn(['text', 'voice', 'announcement'])
  ],
  channelController.createChannel
);

// @route   GET /api/communities/:communityId/channels
// @desc    Get all channels in a community
// @access  Private
router.get('/:communityId/channels', auth, channelController.getChannels);

// @route   PUT /api/communities/:communityId/channels/reorder
// @desc    Reorder channels
// @access  Private (Admin/Owner)
router.put(
  '/:communityId/channels/reorder',
  auth,
  [
    check('channelOrder', 'Channel order array is required').isArray()
  ],
  channelController.reorderChannels
);

module.exports = router;