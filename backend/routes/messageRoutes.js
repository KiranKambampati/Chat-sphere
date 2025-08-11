const express = require('express');
const router = express.Router();
const { check } = require('express-validator');
const messageController = require('../controllers/messageController');
const auth = require('../middleware/auth');

// @route   POST /api/messages
// @desc    Send a message
// @access  Private
router.post(
  '/',
  auth,
  [
    check('chatId', 'Chat ID is required').not().isEmpty(),
    check('content', 'Content is required unless media is provided').custom((value, { req }) => {
      if (!value && !req.body.media) {
        throw new Error('Either content or media is required');
      }
      return true;
    })
  ],
  messageController.sendMessage
);

// @route   GET /api/messages/chat/:chatId
// @desc    Get messages for a chat
// @access  Private
router.get(
  '/chat/:chatId',
  auth,
  messageController.getChatMessages
);

// @route   POST /api/messages/reply
// @desc    Reply to a message
// @access  Private
router.post(
  '/reply',
  auth,
  [
    check('chatId', 'Chat ID is required').not().isEmpty(),
    check('parentId', 'Parent message ID is required').not().isEmpty(),
    check('content', 'Content is required unless media is provided').custom((value, { req }) => {
      if (!value && !req.body.media) {
        throw new Error('Either content or media is required');
      }
      return true;
    })
  ],
  messageController.replyToMessage
);

// @route   GET /api/messages/replies/:messageId
// @desc    Get replies to a message
// @access  Private
router.get(
  '/replies/:messageId',
  auth,
  messageController.getMessageReplies
);

// @route   PUT /api/messages/:id
// @desc    Edit a message
// @access  Private
router.put(
  '/:id',
  auth,
  [
    check('content', 'Content is required').not().isEmpty()
  ],
  messageController.editMessage
);

// @route   DELETE /api/messages/:id
// @desc    Delete a message
// @access  Private
router.delete(
  '/:id',
  auth,
  messageController.deleteMessage
);

// @route   POST /api/messages/:id/reaction
// @desc    Add a reaction to a message
// @access  Private
router.post(
  '/:id/reaction',
  auth,
  [
    check('reaction', 'Reaction is required').not().isEmpty()
  ],
  messageController.addReaction
);

// @route   DELETE /api/messages/:id/reaction/:reaction
// @desc    Remove a reaction from a message
// @access  Private
router.delete(
  '/:id/reaction/:reaction',
  auth,
  messageController.removeReaction
);

// @route   PUT /api/messages/:id/read
// @desc    Mark a message as read
// @access  Private
router.put(
  '/:id/read',
  auth,
  messageController.markAsRead
);

// @route   GET /api/messages/search
// @desc    Search messages
// @access  Private
router.get(
  '/search',
  auth,
  messageController.searchMessages
);

// @route   POST /api/messages/media
// @desc    Upload media for a message
// @access  Private
router.post(
  '/media',
  auth,
  messageController.uploadMedia
);

module.exports = router;