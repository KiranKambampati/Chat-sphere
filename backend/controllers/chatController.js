const Chat = require('../models/Chat');
const Message = require('../models/Message');
const User = require('../models/User');
const { validationResult } = require('express-validator');

// @desc    Create a new direct chat
// @route   POST /api/chats/direct
// @access  Private
exports.createDirectChat = async (req, res) => {
  try {
    const { userId } = req.body;

    if (!userId) {
      return res.status(400).json({ message: 'User ID is required' });
    }

    // Check if user exists
    const user = await User.findById(userId);
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    // Check if chat already exists
    const existingChat = await Chat.findOne({
      type: 'direct',
      participants: { $all: [req.user.id, userId] },
      $expr: { $eq: [{ $size: '$participants' }, 2] } // Ensure exactly 2 participants
    });

    if (existingChat) {
      return res.status(200).json({
        success: true,
        chat: existingChat
      });
    }

    // Create new direct chat
    const newChat = new Chat({
      type: 'direct',
      participants: [req.user.id, userId],
      lastActivity: Date.now()
    });

    await newChat.save();

    res.status(201).json({
      success: true,
      chat: newChat
    });
  } catch (error) {
    console.error('Create direct chat error:', error);
    res.status(500).json({ message: 'Server error while creating direct chat' });
  }
};

// @desc    Create a new group chat
// @route   POST /api/chats/group
// @access  Private
exports.createGroupChat = async (req, res) => {
  try {
    const { name, participants, avatar } = req.body;

    if (!name) {
      return res.status(400).json({ message: 'Group name is required' });
    }

    if (!participants || !Array.isArray(participants) || participants.length < 1) {
      return res.status(400).json({ message: 'At least one participant is required' });
    }

    // Validate all participants exist
    const users = await User.find({ _id: { $in: participants } });
    if (users.length !== participants.length) {
      return res.status(400).json({ message: 'One or more participants do not exist' });
    }

    // Include the creator in participants if not already included
    const allParticipants = participants.includes(req.user.id)
      ? participants
      : [...participants, req.user.id];

    // Create new group chat
    const newChat = new Chat({
      type: 'group',
      name,
      participants: allParticipants,
      admin: req.user.id,
      avatar: avatar || '',
      lastActivity: Date.now()
    });

    await newChat.save();

    res.status(201).json({
      success: true,
      chat: newChat
    });
  } catch (error) {
    console.error('Create group chat error:', error);
    res.status(500).json({ message: 'Server error while creating group chat' });
  }
};

// @desc    Get all user chats
// @route   GET /api/chats
// @access  Private
exports.getUserChats = async (req, res) => {
  try {
    // Find all chats where user is a participant
    const chats = await Chat.find({
      participants: req.user.id
    })
      .sort({ lastActivity: -1 })
      .populate('participants', 'username avatar status lastSeen')
      .populate('admin', 'username avatar')
      .populate('lastMessage');

    // Process chats to add additional info
    const processedChats = chats.map(chat => {
      const chatObj = chat.toObject();

      // For direct chats, add the other participant as 'recipient'
      if (chat.type === 'direct') {
        chatObj.recipient = chat.participants.find(
          p => p._id.toString() !== req.user.id
        );
      }

      // Add unread count
      if (chat.lastMessage) {
        const userReadReceipt = chat.lastMessage.readBy.find(
          receipt => receipt.user.toString() === req.user.id
        );
        chatObj.unreadCount = userReadReceipt ? 0 : 1; // Simplified, should be calculated properly
      } else {
        chatObj.unreadCount = 0;
      }

      return chatObj;
    });

    res.status(200).json({
      success: true,
      chats: processedChats
    });
  } catch (error) {
    console.error('Get user chats error:', error);
    res.status(500).json({ message: 'Server error while fetching chats' });
  }
};

// @desc    Get chat by ID
// @route   GET /api/chats/:id
// @access  Private
exports.getChatById = async (req, res) => {
  try {
    const chat = await Chat.findById(req.params.id)
      .populate('participants', 'username avatar status lastSeen')
      .populate('admin', 'username avatar')
      .populate('lastMessage');

    if (!chat) {
      return res.status(404).json({ message: 'Chat not found' });
    }

    // Check if user is a participant
    if (!chat.participants.some(p => p._id.toString() === req.user.id)) {
      return res.status(403).json({ message: 'You are not a participant in this chat' });
    }

    // Process chat to add additional info
    const chatObj = chat.toObject();

    // For direct chats, add the other participant as 'recipient'
    if (chat.type === 'direct') {
      chatObj.recipient = chat.participants.find(
        p => p._id.toString() !== req.user.id
      );
    }

    // Get unread count
    const unreadCount = await Message.countDocuments({
      chat: chat._id,
      'readBy.user': { $ne: req.user.id },
      sender: { $ne: req.user.id }
    });

    chatObj.unreadCount = unreadCount;

    res.status(200).json({
      success: true,
      chat: chatObj
    });
  } catch (error) {
    console.error('Get chat error:', error);
    res.status(500).json({ message: 'Server error while fetching chat' });
  }
};

// @desc    Update group chat
// @route   PUT /api/chats/:id
// @access  Private (Admin only)
exports.updateGroupChat = async (req, res) => {
  try {
    const { name, avatar, settings } = req.body;

    // Find chat
    const chat = await Chat.findById(req.params.id);

    if (!chat) {
      return res.status(404).json({ message: 'Chat not found' });
    }

    // Check if it's a group chat
    if (chat.type !== 'group') {
      return res.status(400).json({ message: 'This operation is only valid for group chats' });
    }

    // Check if user is admin
    if (chat.admin.toString() !== req.user.id) {
      return res.status(403).json({ message: 'Only the group admin can update the chat' });
    }

    // Update fields
    if (name) chat.name = name;
    if (avatar) chat.avatar = avatar;
    if (settings) chat.settings = { ...chat.settings, ...settings };

    await chat.save();

    res.status(200).json({
      success: true,
      chat
    });
  } catch (error) {
    console.error('Update group chat error:', error);
    res.status(500).json({ message: 'Server error while updating group chat' });
  }
};

// @desc    Add participants to group chat
// @route   POST /api/chats/:id/participants
// @access  Private (Admin only)
exports.addParticipants = async (req, res) => {
  try {
    const { participants } = req.body;

    if (!participants || !Array.isArray(participants) || participants.length < 1) {
      return res.status(400).json({ message: 'At least one participant is required' });
    }

    // Find chat
    const chat = await Chat.findById(req.params.id);

    if (!chat) {
      return res.status(404).json({ message: 'Chat not found' });
    }

    // Check if it's a group chat
    if (chat.type !== 'group') {
      return res.status(400).json({ message: 'This operation is only valid for group chats' });
    }

    // Check if user is admin
    if (chat.admin.toString() !== req.user.id) {
      return res.status(403).json({ message: 'Only the group admin can add participants' });
    }

    // Validate all participants exist
    const users = await User.find({ _id: { $in: participants } });
    if (users.length !== participants.length) {
      return res.status(400).json({ message: 'One or more participants do not exist' });
    }

    // Filter out participants that are already in the chat
    const newParticipants = participants.filter(
      p => !chat.participants.includes(p)
    );

    if (newParticipants.length === 0) {
      return res.status(400).json({ message: 'All users are already participants' });
    }

    // Add new participants
    chat.participants.push(...newParticipants);
    await chat.save();

    // Create system message about new participants
    const newParticipantNames = users
      .filter(user => newParticipants.includes(user._id.toString()))
      .map(user => user.username)
      .join(', ');

    const systemMessage = new Message({
      chat: chat._id,
      content: `${newParticipantNames} joined the group`,
      isSystemMessage: true
    });

    await systemMessage.save();

    // Update chat's last message and activity
    chat.lastMessage = systemMessage._id;
    chat.lastActivity = Date.now();
    await chat.save();

    res.status(200).json({
      success: true,
      message: 'Participants added successfully',
      addedParticipants: newParticipants
    });
  } catch (error) {
    console.error('Add participants error:', error);
    res.status(500).json({ message: 'Server error while adding participants' });
  }
};

// @desc    Remove participant from group chat
// @route   DELETE /api/chats/:id/participants/:userId
// @access  Private (Admin or self-removal)
exports.removeParticipant = async (req, res) => {
  try {
    // Find chat
    const chat = await Chat.findById(req.params.id);

    if (!chat) {
      return res.status(404).json({ message: 'Chat not found' });
    }

    // Check if it's a group chat
    if (chat.type !== 'group') {
      return res.status(400).json({ message: 'This operation is only valid for group chats' });
    }

    // Check if target user is a participant
    if (!chat.participants.includes(req.params.userId)) {
      return res.status(400).json({ message: 'User is not a participant in this chat' });
    }

    // Check if user has permission (admin or self-removal)
    const isAdmin = chat.admin.toString() === req.user.id;
    const isSelfRemoval = req.params.userId === req.user.id;

    if (!isAdmin && !isSelfRemoval) {
      return res.status(403).json({ 
        message: 'Only the group admin can remove other participants' 
      });
    }

    // If admin is leaving, assign a new admin if there are other participants
    if (isSelfRemoval && isAdmin && chat.participants.length > 1) {
      // Find a new admin (first participant that's not the current admin)
      const newAdmin = chat.participants.find(
        p => p.toString() !== req.user.id
      );
      chat.admin = newAdmin;
    }

    // Remove participant
    chat.participants = chat.participants.filter(
      p => p.toString() !== req.params.userId
    );

    // If no participants left, delete the chat
    if (chat.participants.length === 0) {
      await Message.deleteMany({ chat: chat._id });
      await chat.remove();

      return res.status(200).json({
        success: true,
        message: 'Chat deleted as no participants remain'
      });
    }

    await chat.save();

    // Create system message about participant leaving
    const user = await User.findById(req.params.userId).select('username');
    const systemMessage = new Message({
      chat: chat._id,
      content: `${user.username} left the group`,
      isSystemMessage: true
    });

    await systemMessage.save();

    // Update chat's last message and activity
    chat.lastMessage = systemMessage._id;
    chat.lastActivity = Date.now();
    await chat.save();

    res.status(200).json({
      success: true,
      message: 'Participant removed successfully'
    });
  } catch (error) {
    console.error('Remove participant error:', error);
    res.status(500).json({ message: 'Server error while removing participant' });
  }
};

// @desc    Mark chat as read
// @route   PUT /api/chats/:id/read
// @access  Private
exports.markChatAsRead = async (req, res) => {
  try {
    // Find chat
    const chat = await Chat.findById(req.params.id);

    if (!chat) {
      return res.status(404).json({ message: 'Chat not found' });
    }

    // Check if user is a participant
    if (!chat.participants.some(p => p.toString() === req.user.id)) {
      return res.status(403).json({ message: 'You are not a participant in this chat' });
    }

    // Mark all unread messages as read
    await Message.updateMany(
      {
        chat: chat._id,
        'readBy.user': { $ne: req.user.id },
        sender: { $ne: req.user.id }
      },
      {
        $push: {
          readBy: {
            user: req.user.id,
            readAt: Date.now()
          }
        }
      }
    );

    res.status(200).json({
      success: true,
      message: 'Chat marked as read'
    });
  } catch (error) {
    console.error('Mark chat as read error:', error);
    res.status(500).json({ message: 'Server error while marking chat as read' });
  }
};

// @desc    Delete chat (direct chats only)
// @route   DELETE /api/chats/:id
// @access  Private
exports.deleteChat = async (req, res) => {
  try {
    // Find chat
    const chat = await Chat.findById(req.params.id);

    if (!chat) {
      return res.status(404).json({ message: 'Chat not found' });
    }

    // Check if user is a participant
    if (!chat.participants.some(p => p.toString() === req.user.id)) {
      return res.status(403).json({ message: 'You are not a participant in this chat' });
    }

    // For direct chats, allow any participant to delete
    // For group chats, only admin can delete
    if (chat.type === 'group' && chat.admin.toString() !== req.user.id) {
      return res.status(403).json({ 
        message: 'Only the group admin can delete the chat' 
      });
    }

    // Delete all messages in the chat
    await Message.deleteMany({ chat: chat._id });

    // Delete the chat
    await chat.remove();

    res.status(200).json({
      success: true,
      message: 'Chat deleted successfully'
    });
  } catch (error) {
    console.error('Delete chat error:', error);
    res.status(500).json({ message: 'Server error while deleting chat' });
  }
};

// @desc    Enable/disable encryption for a chat
// @route   PUT /api/chats/:id/encryption
// @access  Private (All participants must agree for direct chats, admin for group chats)
exports.toggleEncryption = async (req, res) => {
  try {
    const { enabled } = req.body;

    if (enabled === undefined) {
      return res.status(400).json({ message: 'Enabled status is required' });
    }

    // Find chat
    const chat = await Chat.findById(req.params.id);

    if (!chat) {
      return res.status(404).json({ message: 'Chat not found' });
    }

    // Check if user is a participant
    if (!chat.participants.some(p => p.toString() === req.user.id)) {
      return res.status(403).json({ message: 'You are not a participant in this chat' });
    }

    // For direct chats, both users need to agree (simplified implementation)
    if (chat.type === 'direct') {
      // In a real implementation, we would track each user's preference
      // and only enable when both agree
      chat.isEncrypted = enabled;
    } 
    // For group chats, only admin can toggle
    else if (chat.type === 'group') {
      if (chat.admin.toString() !== req.user.id) {
        return res.status(403).json({ 
          message: 'Only the group admin can toggle encryption' 
        });
      }
      chat.isEncrypted = enabled;
    }

    await chat.save();

    // Create system message about encryption change
    const systemMessage = new Message({
      chat: chat._id,
      content: `Chat encryption has been ${enabled ? 'enabled' : 'disabled'}`,
      isSystemMessage: true
    });

    await systemMessage.save();

    // Update chat's last message and activity
    chat.lastMessage = systemMessage._id;
    chat.lastActivity = Date.now();
    await chat.save();

    res.status(200).json({
      success: true,
      message: `Encryption ${enabled ? 'enabled' : 'disabled'} successfully`,
      isEncrypted: chat.isEncrypted
    });
  } catch (error) {
    console.error('Toggle encryption error:', error);
    res.status(500).json({ message: 'Server error while toggling encryption' });
  }
};