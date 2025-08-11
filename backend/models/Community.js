const mongoose = require('mongoose');

const CommunitySchema = new mongoose.Schema({
  name: {
    type: String,
    required: [true, 'Community name is required'],
    trim: true,
    minlength: [3, 'Community name must be at least 3 characters long'],
    maxlength: [50, 'Community name cannot exceed 50 characters']
  },
  description: {
    type: String,
    trim: true,
    maxlength: [500, 'Description cannot exceed 500 characters'],
    default: ''
  },
  type: {
    type: String,
    enum: ['public', 'private'],
    default: 'public'
  },
  avatar: {
    type: String,
    default: '' // Default community avatar URL
  },
  banner: {
    type: String,
    default: '' // Default community banner URL
  },
  owner: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  admins: [{
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  }],
  moderators: [{
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  }],
  members: [{
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User'
    },
    role: {
      type: String,
      enum: ['member', 'moderator', 'admin', 'owner'],
      default: 'member'
    },
    joinedAt: {
      type: Date,
      default: Date.now
    },
    permissions: {
      canInvite: { type: Boolean, default: true },
      canPost: { type: Boolean, default: true },
      canCreateThreads: { type: Boolean, default: true }
    }
  }],
  channels: [{
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Channel'
  }],
  inviteCode: {
    code: {
      type: String,
      unique: true
    },
    expiresAt: {
      type: Date
    },
    maxUses: {
      type: Number,
      default: 0 // 0 means unlimited
    },
    uses: {
      type: Number,
      default: 0
    }
  },
  settings: {
    allowInvites: { type: Boolean, default: true },
    allowThreadCreation: { type: Boolean, default: true },
    allowMediaSharing: { type: Boolean, default: true },
    requireApproval: { type: Boolean, default: false },
    defaultNotifications: { type: Boolean, default: true }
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
CommunitySchema.index({ name: 'text', description: 'text' });
CommunitySchema.index({ type: 1 });

// Virtual for member count
CommunitySchema.virtual('memberCount').get(function() {
  return this.members.length;
});

// Method to check if user is a member
CommunitySchema.methods.isMember = function(userId) {
  return this.members.some(member => member.user.toString() === userId.toString());
};

// Method to check user role in community
CommunitySchema.methods.getUserRole = function(userId) {
  const member = this.members.find(member => member.user.toString() === userId.toString());
  return member ? member.role : null;
};

// Method to add a member
CommunitySchema.methods.addMember = async function(userId, role = 'member') {
  // Check if user is already a member
  if (this.isMember(userId)) return this;
  
  this.members.push({
    user: userId,
    role,
    joinedAt: new Date()
  });
  
  await this.save();
  return this;
};

// Method to remove a member
CommunitySchema.methods.removeMember = async function(userId) {
  this.members = this.members.filter(member => member.user.toString() !== userId.toString());
  await this.save();
  return this;
};

// Method to update member role
CommunitySchema.methods.updateMemberRole = async function(userId, newRole) {
  const member = this.members.find(member => member.user.toString() === userId.toString());
  
  if (member) {
    member.role = newRole;
    await this.save();
  }
  
  return this;
};

// Method to generate a new invite code
CommunitySchema.methods.generateInviteCode = async function(expiresIn = 86400000, maxUses = 0) { // Default: 24 hours, unlimited uses
  const uuid = require('uuid');
  
  this.inviteCode = {
    code: uuid.v4().substring(0, 8).toUpperCase(),
    expiresAt: new Date(Date.now() + expiresIn),
    maxUses,
    uses: 0
  };
  
  await this.save();
  return this.inviteCode.code;
};

module.exports = mongoose.model('Community', CommunitySchema);