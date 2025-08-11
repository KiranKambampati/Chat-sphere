const express = require('express');
const router = express.Router();
const { check } = require('express-validator');
const channelController = require('../controllers/channelController');
const auth = require('../middleware/auth');

// @route   GET /api/channels/:id
// @desc    Get channel by ID
// @access  Private
router.get('/:id', auth, channelController.getChannelById);

// @route   PUT /api/channels/:id
// @desc    Update channel
// @access  Private (Admin/Owner)
router.put(
  '/:id',
  auth,
  [
    check('name', 'Channel name is required').optional(),
    check('type', 'Channel type must be text, voice, or announcement').optional().isIn(['text', 'voice', 'announcement'])
  ],
  channelController.updateChannel
);

// @route   DELETE /api/channels/:id
// @desc    Delete channel
// @access  Private (Admin/Owner)
router.delete('/:id', auth, channelController.deleteChannel);

// @route   POST /api/channels/:id/members
// @desc    Add user to private channel
// @access  Private (Admin/Owner)
router.post(
  '/:id/members',
  auth,
  [
    check('userId', 'User ID is required').not().isEmpty()
  ],
  channelController.addChannelMember
);

// @route   DELETE /api/channels/:id/members/:userId
// @desc    Remove user from private channel
// @access  Private (Admin/Owner)
router.delete('/:id/members/:userId', auth, channelController.removeChannelMember);

// @route   GET /api/channels/:id/members
// @desc    Get channel members
// @access  Private
router.get('/:id/members', auth, channelController.getChannelMembers);

module.exports = router;