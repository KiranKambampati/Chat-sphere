const express = require('express');
const router = express.Router();
const { check } = require('express-validator');
const userController = require('../controllers/userController');
const auth = require('../middleware/auth');

// @route   GET /api/users/:id
// @desc    Get user by ID
// @access  Private
router.get('/:id', auth, userController.getUserById);

// @route   GET /api/users/search
// @desc    Search users by username or email
// @access  Private
router.get('/search', auth, userController.searchUsers);

// @route   POST /api/users/friend-request
// @desc    Send friend request
// @access  Private
router.post(
  '/friend-request',
  auth,
  [
    check('userId', 'User ID is required').not().isEmpty()
  ],
  userController.sendFriendRequest
);

// @route   PUT /api/users/friend-request/:id
// @desc    Accept or reject friend request
// @access  Private
router.put(
  '/friend-request/:id',
  auth,
  [
    check('status', 'Status is required').isIn(['accepted', 'rejected'])
  ],
  userController.respondToFriendRequest
);

// @route   GET /api/users/friend-requests
// @desc    Get all friend requests
// @access  Private
router.get('/friend-requests', auth, userController.getFriendRequests);

// @route   GET /api/users/friends
// @desc    Get all friends
// @access  Private
router.get('/friends', auth, userController.getFriends);

// @route   DELETE /api/users/friends/:id
// @desc    Remove friend
// @access  Private
router.delete('/friends/:id', auth, userController.removeFriend);

// @route   PUT /api/users/status
// @desc    Update user status
// @access  Private
router.put(
  '/status',
  auth,
  [
    check('status', 'Status is required').isIn(['online', 'away', 'busy', 'offline'])
  ],
  userController.updateStatus
);

// @route   GET /api/users/presence/:id
// @desc    Get user presence
// @access  Private
router.get('/presence/:id', auth, userController.getUserPresence);

// @route   POST /api/users/block/:id
// @desc    Block a user
// @access  Private
router.post('/block/:id', auth, userController.blockUser);

// @route   DELETE /api/users/block/:id
// @desc    Unblock a user
// @access  Private
router.delete('/block/:id', auth, userController.unblockUser);

// @route   GET /api/users/blocked
// @desc    Get all blocked users
// @access  Private
router.get('/blocked', auth, userController.getBlockedUsers);

module.exports = router;