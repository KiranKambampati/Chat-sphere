const mongoose = require('mongoose');

const ChannelSchema = new mongoose.Schema({
  name: {
    type: String,
    required: [true, 'Channel name is required'],
    trim: true,
    minlength: [2, 'Channel name must be at least 2 characters long'],
    maxlength: [50, 'Channel name cannot exceed 50 characters']
  },
  description: {
    type: String,
    trim: true,
    maxlength: [200, 'Description cannot exceed 200 characters'],
    default: ''
  },
  community: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Community',
    required: true
  },
  type: {
    type: String,
    enum: ['text', 'voice', 'announcement'],
    default: 'text'
  },
  isPrivate: {
    type: Boolean,
    default: false
  },
  allowedRoles: [{
    type: String,
    enum: ['member', 'moderator', 'admin', 'owner']
  }],
  allowedMembers: [{
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  }],
  chat: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Chat'
  },
  position: {
    type: Number,
    default: 0 // For ordering channels in the UI
  },
  settings: {
    slowMode: { type: Number, default: 0 }, // Seconds between messages, 0 = disabled
    mediaOnly: { type: Boolean, default: false },
    readOnly: { type: Boolean, default: false }, // Only admins/mods can post
    threadOnly: { type: Boolean, default: false } // Only threads, no direct messages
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
ChannelSchema.index({ community: 1, position: 1 });
ChannelSchema.index({ name: 'text', description: 'text' });

// Method to check if a user can access this channel
ChannelSchema.methods.canUserAccess = async function(userId, userRole) {
  // If channel is not private, anyone in the community can access
  if (!this.isPrivate) return true;
  
  // If user is specifically allowed
  if (this.allowedMembers.some(member => member.toString() === userId.toString())) {
    return true;
  }
  
  // If user's role is allowed
  if (this.allowedRoles.includes(userRole)) {
    return true;
  }
  
  return false;
};

// Method to add a user to allowed members
ChannelSchema.methods.addAllowedMember = async function(userId) {
  if (this.allowedMembers.some(member => member.toString() === userId.toString())) {
    return this; // User already has access
  }
  
  this.allowedMembers.push(userId);
  await this.save();
  return this;
};

// Method to remove a user from allowed members
ChannelSchema.methods.removeAllowedMember = async function(userId) {
  this.allowedMembers = this.allowedMembers.filter(
    member => member.toString() !== userId.toString()
  );
  await this.save();
  return this;
};

// Pre-save hook to ensure chat reference exists
ChannelSchema.pre('save', async function(next) {
  if (!this.chat && this.isNew) {
    try {
      // Create a new chat for this channel
      const Chat = mongoose.model('Chat');
      const chat = await Chat.create({
        type: 'channel',
        name: this.name,
        community: this.community
      });
      
      this.chat = chat._id;
      next();
    } catch (error) {
      next(error);
    }
  } else {
    next();
  }
});

module.exports = mongoose.model('Channel', ChannelSchema);