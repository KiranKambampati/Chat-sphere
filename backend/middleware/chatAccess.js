const Chat = require('../models/Chat');

/**
 * Middleware to check if a user has access to a chat
 * @returns {Function} - Express middleware function
 */
module.exports = async function(req, res, next) {
  try {
    const chatId = req.params.chatId || req.params.id || req.body.chatId;

    if (!chatId) {
      return res.status(400).json({ message: 'Chat ID is required' });
    }

    // Find chat
    const chat = await Chat.findById(chatId);

    if (!chat) {
      return res.status(404).json({ message: 'Chat not found' });
    }

    // Check if user is a participant
    if (!chat.participants.includes(req.user.id)) {
      return res.status(403).json({ message: 'You are not a participant in this chat' });
    }

    // Check if user is admin for group chats (for certain operations)
    const isAdmin = chat.type === 'group' && chat.admin.toString() === req.user.id;

    // Add chat and admin status to request object
    req.chat = chat;
    req.isChatAdmin = isAdmin;

    next();
  } catch (err) {
    console.error('Chat access middleware error:', err.message);
    res.status(500).json({ message: 'Server error' });
  }
};