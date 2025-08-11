/**
 * Socket.io middleware and event handlers
 * Manages real-time communication and notifications
 */
const jwt = require('jsonwebtoken');
const { jwtSecret } = require('../config/jwt');

// Store for active user connections
let io;
const connectedUsers = new Map();

/**
 * Initialize Socket.io with the HTTP server
 * @param {Object} server - HTTP server instance
 * @param {Object} redisClient - Redis client for pub/sub (optional)
 */
const initializeSocketIO = (server, redisClient = null) => {
  // Create Socket.io server
  io = require('socket.io')(server, {
    cors: {
      origin: process.env.FRONTEND_URL || 'http://localhost:3000',
      methods: ['GET', 'POST'],
      credentials: true
    }
  });

  // Set up Redis adapter if available (for horizontal scaling)
  if (redisClient && process.env.NODE_ENV === 'production') {
    const { createAdapter } = require('@socket.io/redis-adapter');
    const pubClient = redisClient.duplicate();
    const subClient = redisClient.duplicate();
    
    io.adapter(createAdapter(pubClient, subClient));
    console.log('Socket.io Redis adapter enabled');
  }

  // Authentication middleware
  io.use(socketAuthMiddleware);

  // Connection handler
  io.on('connection', socket => {
    const userId = socket.user._id.toString();
    
    // Store user connection
    if (!connectedUsers.has(userId)) {
      connectedUsers.set(userId, new Set());
    }
    connectedUsers.get(userId).add(socket.id);
    
    // Update user status to online
    updateUserStatus(userId, 'online');
    
    // Join user's personal room for direct messages
    socket.join(`user:${userId}`);
    
    // Join rooms for all user's chats
    if (socket.user.chats && Array.isArray(socket.user.chats)) {
      socket.user.chats.forEach(chat => {
        socket.join(`chat:${chat.toString()}`);
      });
    }
    
    // Join rooms for all user's communities
    if (socket.user.communities && Array.isArray(socket.user.communities)) {
      socket.user.communities.forEach(community => {
        socket.join(`community:${community.toString()}`);
      });
    }
    
    console.log(`User ${userId} connected. Socket ID: ${socket.id}`);
    
    // Register event handlers
    registerSocketEvents(socket);
    
    // Handle disconnection
    socket.on('disconnect', () => handleDisconnect(socket));
  });

  return io;
};

/**
 * Socket authentication middleware
 * Verifies JWT token from handshake query or headers
 */
const socketAuthMiddleware = async (socket, next) => {
  try {
    // Get token from handshake query, headers, or cookies
    const token = 
      socket.handshake.query.token ||
      socket.handshake.headers['x-auth-token'] ||
      socket.handshake.headers.authorization?.split(' ')[1] ||
      socket.handshake.auth?.token;
    
    if (!token) {
      return next(new Error('Authentication error: Token not provided'));
    }
    
    // Verify token
    const decoded = jwt.verify(token, jwtSecret);
    
    // Get user from database
    const User = require('../models/User');
    const user = await User.findById(decoded.id).select('-password');
    
    if (!user) {
      return next(new Error('Authentication error: User not found'));
    }
    
    // Attach user to socket
    socket.user = user;
    next();
  } catch (err) {
    console.error('Socket authentication error:', err.message);
    next(new Error('Authentication error: Invalid token'));
  }
};

/**
 * Register event handlers for socket
 * @param {Object} socket - Socket.io socket instance
 */
const registerSocketEvents = (socket) => {
  const userId = socket.user._id.toString();
  
  // Message events
  socket.on('sendMessage', (data) => handleSendMessage(socket, data));
  socket.on('typing', (data) => handleTyping(socket, data));
  socket.on('stopTyping', (data) => handleStopTyping(socket, data));
  socket.on('readMessages', (data) => handleReadMessages(socket, data));
  
  // Presence events
  socket.on('setStatus', (status) => handleSetStatus(socket, status));
  
  // Chat events
  socket.on('joinChat', (chatId) => handleJoinChat(socket, chatId));
  socket.on('leaveChat', (chatId) => handleLeaveChat(socket, chatId));
  
  // Community events
  socket.on('joinCommunity', (communityId) => handleJoinCommunity(socket, communityId));
  socket.on('leaveCommunity', (communityId) => handleLeaveCommunity(socket, communityId));
  
  // Call events
  socket.on('initiateCall', (data) => handleInitiateCall(socket, data));
  socket.on('acceptCall', (data) => handleAcceptCall(socket, data));
  socket.on('rejectCall', (data) => handleRejectCall(socket, data));
  socket.on('endCall', (data) => handleEndCall(socket, data));
};

/**
 * Handle user disconnection
 * @param {Object} socket - Socket.io socket instance
 */
const handleDisconnect = (socket) => {
  const userId = socket.user._id.toString();
  
  // Remove socket from user's connections
  if (connectedUsers.has(userId)) {
    connectedUsers.get(userId).delete(socket.id);
    
    // If no more connections, set user as offline
    if (connectedUsers.get(userId).size === 0) {
      connectedUsers.delete(userId);
      updateUserStatus(userId, 'offline');
    }
  }
  
  console.log(`User ${userId} disconnected. Socket ID: ${socket.id}`);
};

/**
 * Update user's online status
 * @param {String} userId - User ID
 * @param {String} status - Status ('online', 'offline', 'away', 'busy')
 */
const updateUserStatus = async (userId, status) => {
  try {
    // Update user status in database
    const User = require('../models/User');
    await User.findByIdAndUpdate(userId, { 
      status,
      lastActive: new Date()
    });
    
    // Notify user's friends about status change
    io.emit('userStatusChanged', { userId, status });
  } catch (err) {
    console.error('Error updating user status:', err.message);
  }
};

/**
 * Handle sending a message
 * @param {Object} socket - Socket.io socket instance
 * @param {Object} data - Message data
 */
const handleSendMessage = async (socket, data) => {
  try {
    const { chatId, content, attachments, replyTo } = data;
    const userId = socket.user._id;
    
    // Create message in database
    const Message = require('../models/Message');
    const Chat = require('../models/Chat');
    
    // Validate chat exists and user is a member
    const chat = await Chat.findById(chatId);
    if (!chat) {
      return socket.emit('error', { message: 'Chat not found' });
    }
    
    if (!chat.participants.includes(userId)) {
      return socket.emit('error', { message: 'You are not a member of this chat' });
    }
    
    // Create new message
    const newMessage = await Message.create({
      sender: userId,
      chat: chatId,
      content,
      attachments: attachments || [],
      replyTo: replyTo || null
    });
    
    // Populate sender information
    const populatedMessage = await Message.findById(newMessage._id)
      .populate('sender', 'username avatar')
      .populate('replyTo');
    
    // Update chat's last message
    await Chat.findByIdAndUpdate(chatId, {
      lastMessage: newMessage._id,
      lastActivity: new Date()
    });
    
    // Emit message to all users in the chat
    io.to(`chat:${chatId}`).emit('newMessage', populatedMessage);
    
    // Send push notifications to offline users
    sendPushNotifications(chat, socket.user, 'new_message', populatedMessage);
  } catch (err) {
    console.error('Error sending message:', err.message);
    socket.emit('error', { message: 'Failed to send message' });
  }
};

/**
 * Handle typing indicator
 * @param {Object} socket - Socket.io socket instance
 * @param {Object} data - Typing data
 */
const handleTyping = (socket, data) => {
  const { chatId } = data;
  const user = {
    _id: socket.user._id,
    username: socket.user.username
  };
  
  // Emit typing event to chat room (except sender)
  socket.to(`chat:${chatId}`).emit('userTyping', { user, chatId });
};

/**
 * Handle stop typing indicator
 * @param {Object} socket - Socket.io socket instance
 * @param {Object} data - Typing data
 */
const handleStopTyping = (socket, data) => {
  const { chatId } = data;
  const user = {
    _id: socket.user._id,
    username: socket.user.username
  };
  
  // Emit stop typing event to chat room (except sender)
  socket.to(`chat:${chatId}`).emit('userStoppedTyping', { user, chatId });
};

/**
 * Handle read receipts for messages
 * @param {Object} socket - Socket.io socket instance
 * @param {Object} data - Read receipt data
 */
const handleReadMessages = async (socket, data) => {
  try {
    const { chatId, messageIds } = data;
    const userId = socket.user._id;
    
    if (!messageIds || !Array.isArray(messageIds) || messageIds.length === 0) {
      return;
    }
    
    // Update read status in database
    const Message = require('../models/Message');
    await Message.updateMany(
      { 
        _id: { $in: messageIds },
        sender: { $ne: userId },
        'readBy.user': { $ne: userId }
      },
      { 
        $push: { 
          readBy: { 
            user: userId, 
            readAt: new Date() 
          } 
        } 
      }
    );
    
    // Notify other users in the chat
    socket.to(`chat:${chatId}`).emit('messagesRead', {
      chatId,
      messageIds,
      userId
    });
  } catch (err) {
    console.error('Error marking messages as read:', err.message);
  }
};

/**
 * Handle user status change
 * @param {Object} socket - Socket.io socket instance
 * @param {String} status - New status
 */
const handleSetStatus = async (socket, status) => {
  if (!['online', 'offline', 'away', 'busy'].includes(status)) {
    return socket.emit('error', { message: 'Invalid status' });
  }
  
  const userId = socket.user._id.toString();
  await updateUserStatus(userId, status);
};

/**
 * Handle joining a chat
 * @param {Object} socket - Socket.io socket instance
 * @param {String} chatId - Chat ID
 */
const handleJoinChat = async (socket, chatId) => {
  try {
    const userId = socket.user._id;
    
    // Validate chat exists and user is a member
    const Chat = require('../models/Chat');
    const chat = await Chat.findById(chatId);
    
    if (!chat) {
      return socket.emit('error', { message: 'Chat not found' });
    }
    
    if (!chat.participants.includes(userId)) {
      return socket.emit('error', { message: 'You are not a member of this chat' });
    }
    
    // Join socket room
    socket.join(`chat:${chatId}`);
    socket.emit('joinedChat', { chatId });
  } catch (err) {
    console.error('Error joining chat:', err.message);
    socket.emit('error', { message: 'Failed to join chat' });
  }
};

/**
 * Handle leaving a chat
 * @param {Object} socket - Socket.io socket instance
 * @param {String} chatId - Chat ID
 */
const handleLeaveChat = (socket, chatId) => {
  socket.leave(`chat:${chatId}`);
  socket.emit('leftChat', { chatId });
};

/**
 * Handle joining a community
 * @param {Object} socket - Socket.io socket instance
 * @param {String} communityId - Community ID
 */
const handleJoinCommunity = async (socket, communityId) => {
  try {
    const userId = socket.user._id;
    
    // Validate community exists and user is a member
    const Community = require('../models/Community');
    const community = await Community.findById(communityId);
    
    if (!community) {
      return socket.emit('error', { message: 'Community not found' });
    }
    
    if (!community.members.some(member => member.user.toString() === userId.toString())) {
      return socket.emit('error', { message: 'You are not a member of this community' });
    }
    
    // Join socket room
    socket.join(`community:${communityId}`);
    socket.emit('joinedCommunity', { communityId });
    
    // Join all channels in the community
    const Channel = require('../models/Channel');
    const channels = await Channel.find({ community: communityId });
    
    channels.forEach(channel => {
      socket.join(`channel:${channel._id}`);
    });
  } catch (err) {
    console.error('Error joining community:', err.message);
    socket.emit('error', { message: 'Failed to join community' });
  }
};

/**
 * Handle leaving a community
 * @param {Object} socket - Socket.io socket instance
 * @param {String} communityId - Community ID
 */
const handleLeaveCommunity = async (socket, communityId) => {
  try {
    // Leave community room
    socket.leave(`community:${communityId}`);
    socket.emit('leftCommunity', { communityId });
    
    // Leave all channel rooms in the community
    const Channel = require('../models/Channel');
    const channels = await Channel.find({ community: communityId });
    
    channels.forEach(channel => {
      socket.leave(`channel:${channel._id}`);
    });
  } catch (err) {
    console.error('Error leaving community:', err.message);
  }
};

/**
 * Handle initiating a call
 * @param {Object} socket - Socket.io socket instance
 * @param {Object} data - Call data
 */
const handleInitiateCall = (socket, data) => {
  const { recipientId, callType, chatId } = data;
  const caller = {
    _id: socket.user._id,
    username: socket.user.username,
    avatar: socket.user.avatar
  };
  
  // Emit call request to recipient
  io.to(`user:${recipientId}`).emit('incomingCall', {
    caller,
    callType,
    chatId,
    callId: socket.id // Use socket ID as call ID
  });
};

/**
 * Handle accepting a call
 * @param {Object} socket - Socket.io socket instance
 * @param {Object} data - Call data
 */
const handleAcceptCall = (socket, data) => {
  const { callId, callerId } = data;
  
  // Notify caller that call was accepted
  io.to(`user:${callerId}`).emit('callAccepted', {
    acceptor: {
      _id: socket.user._id,
      username: socket.user.username,
      avatar: socket.user.avatar
    },
    callId
  });
};

/**
 * Handle rejecting a call
 * @param {Object} socket - Socket.io socket instance
 * @param {Object} data - Call data
 */
const handleRejectCall = (socket, data) => {
  const { callId, callerId } = data;
  
  // Notify caller that call was rejected
  io.to(`user:${callerId}`).emit('callRejected', {
    rejector: socket.user._id,
    callId
  });
};

/**
 * Handle ending a call
 * @param {Object} socket - Socket.io socket instance
 * @param {Object} data - Call data
 */
const handleEndCall = (socket, data) => {
  const { callId, participantId } = data;
  
  // Notify participant that call was ended
  io.to(`user:${participantId}`).emit('callEnded', {
    callId,
    endedBy: socket.user._id
  });
};

/**
 * Send push notifications to offline users
 * @param {Object} chat - Chat object
 * @param {Object} sender - Sender user object
 * @param {String} type - Notification type
 * @param {Object} data - Notification data
 */
const sendPushNotifications = async (chat, sender, type, data) => {
  try {
    // Get offline participants
    const offlineParticipants = chat.participants.filter(participantId => {
      const participantIdStr = participantId.toString();
      return (
        participantIdStr !== sender._id.toString() && 
        !connectedUsers.has(participantIdStr)
      );
    });
    
    if (offlineParticipants.length === 0) return;
    
    // Get user notification settings
    const User = require('../models/User');
    const users = await User.find({
      _id: { $in: offlineParticipants },
      'notificationSettings.pushEnabled': true
    }).select('pushTokens notificationSettings');
    
    if (users.length === 0) return;
    
    // Prepare notification content
    let title, body;
    
    switch (type) {
      case 'new_message':
        title = chat.isGroup ? `New message in ${chat.name}` : `New message from ${sender.username}`;
        body = data.content.length > 50 ? `${data.content.substring(0, 50)}...` : data.content;
        break;
      default:
        return;
    }
    
    // Send push notifications (implementation depends on push service)
    // This is a placeholder for actual push notification logic
    console.log('Would send push notifications to:', users.map(u => u._id));
    console.log('Notification content:', { title, body });
    
    // Example implementation with Firebase Cloud Messaging would go here
  } catch (err) {
    console.error('Error sending push notifications:', err.message);
  }
};

/**
 * Get Socket.io instance
 * @returns {Object} Socket.io instance
 */
const getIO = () => {
  if (!io) {
    throw new Error('Socket.io not initialized');
  }
  return io;
};

/**
 * Check if a user is online
 * @param {String} userId - User ID
 * @returns {Boolean} Whether user is online
 */
const isUserOnline = (userId) => {
  return connectedUsers.has(userId.toString());
};

/**
 * Get all online users
 * @returns {Array} Array of online user IDs
 */
const getOnlineUsers = () => {
  return Array.from(connectedUsers.keys());
};

module.exports = {
  initializeSocketIO,
  socketAuthMiddleware,
  getIO,
  isUserOnline,
  getOnlineUsers
};