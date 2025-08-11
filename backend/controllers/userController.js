const User = require('../models/User');
const { validationResult } = require('express-validator');

// @desc    Get user by ID
// @route   GET /api/users/:id
// @access  Private
exports.getUserById = async (req, res) => {
  try {
    const user = await User.findById(req.params.id)
      .select('-password -settings -friendRequests')
      .populate('friends', 'username avatar status lastSeen');

    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    res.status(200).json({
      success: true,
      user
    });
  } catch (error) {
    console.error('Get user error:', error);
    res.status(500).json({ message: 'Server error while fetching user' });
  }
};

// @desc    Search users by username or email
// @route   GET /api/users/search
// @access  Private
exports.searchUsers = async (req, res) => {
  try {
    const { query } = req.query;

    if (!query) {
      return res.status(400).json({ message: 'Search query is required' });
    }

    const users = await User.find({
      $or: [
        { username: { $regex: query, $options: 'i' } },
        { email: { $regex: query, $options: 'i' } }
      ],
      _id: { $ne: req.user.id } // Exclude current user
    }).select('username email avatar status bio');

    res.status(200).json({
      success: true,
      count: users.length,
      users
    });
  } catch (error) {
    console.error('Search users error:', error);
    res.status(500).json({ message: 'Server error while searching users' });
  }
};

// @desc    Send friend request
// @route   POST /api/users/friend-request/:id
// @access  Private
exports.sendFriendRequest = async (req, res) => {
  try {
    // Check if target user exists
    const targetUser = await User.findById(req.params.id);
    if (!targetUser) {
      return res.status(404).json({ message: 'User not found' });
    }

    // Check if user is trying to add themselves
    if (req.params.id === req.user.id) {
      return res.status(400).json({ message: 'You cannot send a friend request to yourself' });
    }

    // Check if users are already friends
    const currentUser = await User.findById(req.user.id);
    if (currentUser.friends.includes(req.params.id)) {
      return res.status(400).json({ message: 'You are already friends with this user' });
    }

    // Check if friend request already exists
    const existingRequest = targetUser.friendRequests.find(
      request => request.from.toString() === req.user.id
    );

    if (existingRequest) {
      return res.status(400).json({ message: 'Friend request already sent' });
    }

    // Add friend request to target user
    targetUser.friendRequests.push({
      from: req.user.id,
      status: 'pending',
      createdAt: Date.now()
    });

    await targetUser.save();

    res.status(200).json({
      success: true,
      message: 'Friend request sent successfully'
    });
  } catch (error) {
    console.error('Send friend request error:', error);
    res.status(500).json({ message: 'Server error while sending friend request' });
  }
};

// @desc    Respond to friend request
// @route   PUT /api/users/friend-request/:id
// @access  Private
exports.respondToFriendRequest = async (req, res) => {
  try {
    const { status } = req.body;

    if (!status || !['accepted', 'rejected'].includes(status)) {
      return res.status(400).json({ message: 'Valid status (accepted/rejected) is required' });
    }

    // Get current user
    const currentUser = await User.findById(req.user.id);
    if (!currentUser) {
      return res.status(404).json({ message: 'User not found' });
    }

    // Find the friend request
    const requestIndex = currentUser.friendRequests.findIndex(
      request => request.from.toString() === req.params.id && request.status === 'pending'
    );

    if (requestIndex === -1) {
      return res.status(404).json({ message: 'Friend request not found' });
    }

    // Update request status
    currentUser.friendRequests[requestIndex].status = status;

    // If accepted, add to friends list for both users
    if (status === 'accepted') {
      // Add to current user's friends
      if (!currentUser.friends.includes(req.params.id)) {
        currentUser.friends.push(req.params.id);
      }

      // Add current user to requester's friends
      const requester = await User.findById(req.params.id);
      if (requester && !requester.friends.includes(req.user.id)) {
        requester.friends.push(req.user.id);
        await requester.save();
      }
    }

    await currentUser.save();

    res.status(200).json({
      success: true,
      message: `Friend request ${status}`
    });
  } catch (error) {
    console.error('Respond to friend request error:', error);
    res.status(500).json({ message: 'Server error while responding to friend request' });
  }
};

// @desc    Get friend requests
// @route   GET /api/users/friend-requests
// @access  Private
exports.getFriendRequests = async (req, res) => {
  try {
    const user = await User.findById(req.user.id)
      .select('friendRequests')
      .populate('friendRequests.from', 'username avatar');

    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    // Filter to only pending requests
    const pendingRequests = user.friendRequests.filter(
      request => request.status === 'pending'
    );

    res.status(200).json({
      success: true,
      count: pendingRequests.length,
      requests: pendingRequests
    });
  } catch (error) {
    console.error('Get friend requests error:', error);
    res.status(500).json({ message: 'Server error while fetching friend requests' });
  }
};

// @desc    Get friends list
// @route   GET /api/users/friends
// @access  Private
exports.getFriends = async (req, res) => {
  try {
    const user = await User.findById(req.user.id)
      .select('friends')
      .populate('friends', 'username avatar status lastSeen bio');

    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    res.status(200).json({
      success: true,
      count: user.friends.length,
      friends: user.friends
    });
  } catch (error) {
    console.error('Get friends error:', error);
    res.status(500).json({ message: 'Server error while fetching friends' });
  }
};

// @desc    Remove friend
// @route   DELETE /api/users/friends/:id
// @access  Private
exports.removeFriend = async (req, res) => {
  try {
    // Get current user
    const currentUser = await User.findById(req.user.id);
    if (!currentUser) {
      return res.status(404).json({ message: 'User not found' });
    }

    // Check if they are actually friends
    if (!currentUser.friends.includes(req.params.id)) {
      return res.status(400).json({ message: 'You are not friends with this user' });
    }

    // Remove from current user's friends
    currentUser.friends = currentUser.friends.filter(
      friend => friend.toString() !== req.params.id
    );
    await currentUser.save();

    // Remove current user from other user's friends
    const otherUser = await User.findById(req.params.id);
    if (otherUser) {
      otherUser.friends = otherUser.friends.filter(
        friend => friend.toString() !== req.user.id
      );
      await otherUser.save();
    }

    res.status(200).json({
      success: true,
      message: 'Friend removed successfully'
    });
  } catch (error) {
    console.error('Remove friend error:', error);
    res.status(500).json({ message: 'Server error while removing friend' });
  }
};

// @desc    Update user status
// @route   PUT /api/users/status
// @access  Private
exports.updateStatus = async (req, res) => {
  try {
    const { status } = req.body;

    if (!status || !['online', 'offline', 'away', 'do_not_disturb'].includes(status)) {
      return res.status(400).json({ 
        message: 'Valid status (online/offline/away/do_not_disturb) is required' 
      });
    }

    const user = await User.findByIdAndUpdate(
      req.user.id,
      { 
        status,
        lastSeen: Date.now() 
      },
      { new: true }
    ).select('status lastSeen');

    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    res.status(200).json({
      success: true,
      status: user.status,
      lastSeen: user.lastSeen
    });
  } catch (error) {
    console.error('Update status error:', error);
    res.status(500).json({ message: 'Server error while updating status' });
  }
};