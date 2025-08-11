const Message = require('../models/Message');
const Chat = require('../models/Chat');
const User = require('../models/User');
const { validationResult } = require('express-validator');

// @desc    Send a new message
// @route   POST /api/messages
// @access  Private
exports.sendMessage = async (req, res) => {
  try {
    // Check for validation errors
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const { content, chatId, parentMessageId, media, isEncrypted } = req.body;

    // Validate chat exists
    const chat = await Chat.findById(chatId);
    if (!chat) {
      return res.status(404).json({ message: 'Chat not found' });
    }

    // Check if user is a participant in the chat
    if (!chat.participants.includes(req.user.id)) {
      return res.status(403).json({ message: 'You are not a participant in this chat' });
    }

    // Check if parent message exists (if provided)
    if (parentMessageId) {
      const parentMessage = await Message.findById(parentMessageId);
      if (!parentMessage || parentMessage.chat.toString() !== chatId) {
        return res.status(404).json({ message: 'Parent message not found in this chat' });
      }
    }

    // Create new message
    const newMessage = new Message({
      sender: req.user.id,
      content,
      chat: chatId,
      parentMessage: parentMessageId || null,
      media: media || [],
      isEncrypted: isEncrypted || false,
      readBy: [{ user: req.user.id }] // Mark as read by sender
    });

    await newMessage.save();

    // Update chat's last message and activity
    await chat.updateLastActivity(newMessage._id);

    // Populate sender info for response
    await newMessage.populate('sender', 'username avatar');

    res.status(201).json({
      success: true,
      message: newMessage
    });
  } catch (error) {
    console.error('Send message error:', error);
    res.status(500).json({ message: 'Server error while sending message' });
  }
};

// @desc    Get messages for a chat
// @route   GET /api/messages/chat/:chatId
// @access  Private
exports.getChatMessages = async (req, res) => {
  try {
    const { chatId } = req.params;
    const { page = 1, limit = 50, parentMessage = null } = req.query;

    // Validate chat exists
    const chat = await Chat.findById(chatId);
    if (!chat) {
      return res.status(404).json({ message: 'Chat not found' });
    }

    // Check if user is a participant in the chat
    if (!chat.participants.includes(req.user.id)) {
      return res.status(403).json({ message: 'You are not a participant in this chat' });
    }

    // Build query
    const query = { 
      chat: chatId,
      parentMessage: parentMessage || null // If null, get root messages
    };

    // Get total count
    const total = await Message.countDocuments(query);

    // Get messages with pagination
    const messages = await Message.find(query)
      .sort({ createdAt: -1 }) // Newest first
      .skip((page - 1) * limit)
      .limit(parseInt(limit))
      .populate('sender', 'username avatar')
      .populate('readBy.user', 'username avatar')
      .populate('reactions.user', 'username avatar');

    // Mark messages as read by current user
    const messageIds = messages.map(message => message._id);
    await Message.updateMany(
      { 
        _id: { $in: messageIds },
        'readBy.user': { $ne: req.user.id }
      },
      { 
        $push: { 
          readBy: { 
            user: req.user.id, 
            readAt: new Date() 
          } 
        } 
      }
    );

    res.status(200).json({
      success: true,
      count: messages.length,
      total,
      page: parseInt(page),
      pages: Math.ceil(total / limit),
      messages
    });
  } catch (error) {
    console.error('Get chat messages error:', error);
    res.status(500).json({ message: 'Server error while fetching messages' });
  }
};

// @desc    Get replies to a message
// @route   GET /api/messages/:messageId/replies
// @access  Private
exports.getMessageReplies = async (req, res) => {
  try {
    const { messageId } = req.params;
    const { page = 1, limit = 20 } = req.query;

    // Validate message exists
    const parentMessage = await Message.findById(messageId);
    if (!parentMessage) {
      return res.status(404).json({ message: 'Message not found' });
    }

    // Check if user is a participant in the chat
    const chat = await Chat.findById(parentMessage.chat);
    if (!chat || !chat.participants.includes(req.user.id)) {
      return res.status(403).json({ message: 'You are not a participant in this chat' });
    }

    // Get replies with pagination
    const replies = await Message.find({ parentMessage: messageId })
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(parseInt(limit))
      .populate('sender', 'username avatar')
      .populate('readBy.user', 'username avatar')
      .populate('reactions.user', 'username avatar');

    // Get total count
    const total = await Message.countDocuments({ parentMessage: messageId });

    // Mark replies as read by current user
    const replyIds = replies.map(reply => reply._id);
    await Message.updateMany(
      { 
        _id: { $in: replyIds },
        'readBy.user': { $ne: req.user.id }
      },
      { 
        $push: { 
          readBy: { 
            user: req.user.id, 
            readAt: new Date() 
          } 
        } 
      }
    );

    res.status(200).json({
      success: true,
      count: replies.length,
      total,
      page: parseInt(page),
      pages: Math.ceil(total / limit),
      replies
    });
  } catch (error) {
    console.error('Get message replies error:', error);
    res.status(500).json({ message: 'Server error while fetching replies' });
  }
};

// @desc    Edit a message
// @route   PUT /api/messages/:id
// @access  Private
exports.editMessage = async (req, res) => {
  try {
    const { content } = req.body;
    
    if (!content) {
      return res.status(400).json({ message: 'Content is required' });
    }

    // Find message
    const message = await Message.findById(req.params.id);
    
    if (!message) {
      return res.status(404).json({ message: 'Message not found' });
    }

    // Check if user is the sender
    if (message.sender.toString() !== req.user.id) {
      return res.status(403).json({ message: 'You can only edit your own messages' });
    }

    // Update message
    message.content = content;
    message.isEdited = true;
    message.updatedAt = Date.now();
    
    await message.save();

    res.status(200).json({
      success: true,
      message
    });
  } catch (error) {
    console.error('Edit message error:', error);
    res.status(500).json({ message: 'Server error while editing message' });
  }
};

// @desc    Delete a message
// @route   DELETE /api/messages/:id
// @access  Private
exports.deleteMessage = async (req, res) => {
  try {
    // Find message
    const message = await Message.findById(req.params.id);
    
    if (!message) {
      return res.status(404).json({ message: 'Message not found' });
    }

    // Check if user is the sender
    if (message.sender.toString() !== req.user.id) {
      // Check if user is admin in group chat
      const chat = await Chat.findById(message.chat);
      if (!chat || (chat.type === 'group' && chat.admin.toString() !== req.user.id)) {
        return res.status(403).json({ 
          message: 'You can only delete your own messages or as a group admin' 
        });
      }
    }

    // Soft delete (mark as deleted)
    message.isDeleted = true;
    message.content = 'This message has been deleted';
    message.media = [];
    
    await message.save();

    res.status(200).json({
      success: true,
      message: 'Message deleted successfully'
    });
  } catch (error) {
    console.error('Delete message error:', error);
    res.status(500).json({ message: 'Server error while deleting message' });
  }
};

// @desc    Add reaction to a message
// @route   POST /api/messages/:id/reactions
// @access  Private
exports.addReaction = async (req, res) => {
  try {
    const { emoji } = req.body;
    
    if (!emoji) {
      return res.status(400).json({ message: 'Emoji is required' });
    }

    // Find message
    const message = await Message.findById(req.params.id);
    
    if (!message) {
      return res.status(404).json({ message: 'Message not found' });
    }

    // Check if user is a participant in the chat
    const chat = await Chat.findById(message.chat);
    if (!chat || !chat.participants.includes(req.user.id)) {
      return res.status(403).json({ message: 'You are not a participant in this chat' });
    }

    // Check if user already reacted with this emoji
    const existingReaction = message.reactions.find(
      reaction => reaction.user.toString() === req.user.id && reaction.emoji === emoji
    );

    if (existingReaction) {
      // Remove the reaction (toggle)
      message.reactions = message.reactions.filter(
        reaction => !(reaction.user.toString() === req.user.id && reaction.emoji === emoji)
      );
    } else {
      // Add the reaction
      message.reactions.push({
        user: req.user.id,
        emoji,
        createdAt: Date.now()
      });
    }
    
    await message.save();

    // Populate user info for response
    await message.populate('reactions.user', 'username avatar');

    res.status(200).json({
      success: true,
      reactions: message.reactions
    });
  } catch (error) {
    console.error('Add reaction error:', error);
    res.status(500).json({ message: 'Server error while adding reaction' });
  }
};

// @desc    Mark message as read
// @route   PUT /api/messages/:id/read
// @access  Private
exports.markAsRead = async (req, res) => {
  try {
    // Find message
    const message = await Message.findById(req.params.id);
    
    if (!message) {
      return res.status(404).json({ message: 'Message not found' });
    }

    // Check if user is a participant in the chat
    const chat = await Chat.findById(message.chat);
    if (!chat || !chat.participants.includes(req.user.id)) {
      return res.status(403).json({ message: 'You are not a participant in this chat' });
    }

    // Check if already read by user
    const alreadyRead = message.readBy.some(
      read => read.user.toString() === req.user.id
    );

    if (!alreadyRead) {
      message.readBy.push({
        user: req.user.id,
        readAt: Date.now()
      });
      
      await message.save();
    }

    res.status(200).json({
      success: true,
      message: 'Message marked as read'
    });
  } catch (error) {
    console.error('Mark as read error:', error);
    res.status(500).json({ message: 'Server error while marking message as read' });
  }
};