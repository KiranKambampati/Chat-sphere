const mongoose = require('mongoose');

const ChatSchema = new mongoose.Schema({
  type: {
    type: String,
    enum: ['direct', 'group', 'channel'],
    required: true
  },
  name: {
    type: String,
    trim: true,
    maxlength: [100, 'Chat name cannot exceed 100 characters'],
    default: '' // Only relevant for group chats
  },
  participants: [{
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  }],
  admin: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
    // Only relevant for group chats
  },
  community: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Community'
    // Only relevant for channel chats
  },
  avatar: {
    type: String,
    default: ''
    // Only relevant for group chats
  },
  lastMessage: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Message'
  },
  lastActivity: {
    type: Date,
    default: Date.now
  },
  isEncrypted: {
    type: Boolean,
    default: false
  },
  settings: {
    notifications: { type: Boolean, default: true },
    mediaSharing: { type: Boolean, default: true },
    threadCreation: { type: Boolean, default: true }
  },
  createdAt: {
    type: Date,
    default: Date.now
  },
  updatedAt: {
    type: Date,
    default: Date.now
  }
}, {
  timestamps: true
});

// Index for faster queries
ChatSchema.index({ participants: 1 });
ChatSchema.index({ type: 1 });
ChatSchema.index({ community: 1 });

// Method to add a participant
ChatSchema.methods.addParticipant = async function(userId) {
  // Check if user is already a participant
  if (this.participants.includes(userId)) return this;
  
  this.participants.push(userId);
  await this.save();
  return this;
};

// Method to remove a participant
ChatSchema.methods.removeParticipant = async function(userId) {
  this.participants = this.participants.filter(participant => 
    participant.toString() !== userId.toString()
  );
  await this.save();
  return this;
};

// Method to update last message and activity
ChatSchema.methods.updateLastActivity = async function(messageId) {
  this.lastMessage = messageId;
  this.lastActivity = new Date();
  await this.save();
  return this;
};

// Static method to find or create a direct chat between two users
ChatSchema.statics.findOrCreateDirectChat = async function(userId1, userId2) {
  // Try to find an existing direct chat between these users
  const existingChat = await this.findOne({
    type: 'direct',
    participants: { $all: [userId1, userId2], $size: 2 }
  });
  
  if (existingChat) return existingChat;
  
  // Create a new direct chat
  const newChat = await this.create({
    type: 'direct',
    participants: [userId1, userId2]
  });
  
  return newChat;
};

module.exports = mongoose.model('Chat', ChatSchema);