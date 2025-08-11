const express = require('express');
const router = express.Router();
const { check } = require('express-validator');
const chatController = require('../controllers/chatController');
const auth = require('../middleware/auth');

// @route   POST /api/chats/direct
// @desc    Create a direct chat
// @access  Private
router.post(
  '/direct',
  auth,
  [
    check('userId', 'User ID is required').not().isEmpty()
  ],
  chatController.createDirectChat
);

// @route   POST /api/chats/group
// @desc    Create a group chat
// @access  Private
router.post(
  '/group',
  auth,
  [
    check('name', 'Group name is required').not().isEmpty(),
    check('participants', 'Participants array is required').isArray()
  ],
  chatController.createGroupChat
);

// @route   GET /api/chats
// @desc    Get all user chats
// @access  Private
router.get('/', auth, chatController.getUserChats);

// @route   GET /api/chats/:id
// @desc    Get chat by ID
// @access  Private
router.get('/:id', auth, chatController.getChatById);

// @route   PUT /api/chats/:id
// @desc    Update group chat
// @access  Private (Admin only)
router.put(
  '/:id',
  auth,
  [
    check('name', 'Group name is required').optional()
  ],
  chatController.updateGroupChat
);

// @route   POST /api/chats/:id/participants
// @desc    Add participants to group chat
// @access  Private (Admin only)
router.post(
  '/:id/participants',
  auth,
  [
    check('participants', 'Participants array is required').isArray()
  ],
  chatController.addParticipants
);

// @route   DELETE /api/chats/:id/participants/:userId
// @desc    Remove participant from group chat
// @access  Private (Admin or self-removal)
router.delete(
  '/:id/participants/:userId',
  auth,
  chatController.removeParticipant
);

// @route   PUT /api/chats/:id/read
// @desc    Mark chat as read
// @access  Private
router.put('/:id/read', auth, chatController.markChatAsRead);

// @route   DELETE /api/chats/:id
// @desc    Delete chat
// @access  Private
router.delete('/:id', auth, chatController.deleteChat);

// @route   PUT /api/chats/:id/encryption
// @desc    Enable/disable encryption for a chat
// @access  Private
router.put(
  '/:id/encryption',
  auth,
  [
    check('enabled', 'Enabled status is required').isBoolean()
  ],
  chatController.toggleEncryption
);

module.exports = router;