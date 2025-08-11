/**
 * System message utilities for chat events
 */

// Generate system message for user joining a chat
const userJoinedChat = (username) => {
  return {
    type: 'system',
    content: `${username} joined the chat`,
    event: 'user_joined'
  };
};

// Generate system message for user leaving a chat
const userLeftChat = (username) => {
  return {
    type: 'system',
    content: `${username} left the chat`,
    event: 'user_left'
  };
};

// Generate system message for user being added to a chat
const userAddedToChat = (addedUsername, adderUsername) => {
  return {
    type: 'system',
    content: `${addedUsername} was added by ${adderUsername}`,
    event: 'user_added'
  };
};

// Generate system message for user being removed from a chat
const userRemovedFromChat = (removedUsername, removerUsername) => {
  return {
    type: 'system',
    content: `${removedUsername} was removed by ${removerUsername}`,
    event: 'user_removed'
  };
};

// Generate system message for chat creation
const chatCreated = (creatorUsername) => {
  return {
    type: 'system',
    content: `Chat created by ${creatorUsername}`,
    event: 'chat_created'
  };
};

// Generate system message for chat name change
const chatNameChanged = (username, newName) => {
  return {
    type: 'system',
    content: `${username} changed the chat name to "${newName}"`,
    event: 'chat_renamed'
  };
};

// Generate system message for chat avatar change
const chatAvatarChanged = (username) => {
  return {
    type: 'system',
    content: `${username} changed the chat avatar`,
    event: 'chat_avatar_changed'
  };
};

// Generate system message for encryption being enabled
const encryptionEnabled = (username) => {
  return {
    type: 'system',
    content: `${username} enabled end-to-end encryption for this chat`,
    event: 'encryption_enabled'
  };
};

// Generate system message for encryption being disabled
const encryptionDisabled = (username) => {
  return {
    type: 'system',
    content: `${username} disabled end-to-end encryption for this chat`,
    event: 'encryption_disabled'
  };
};

// Generate system message for community creation
const communityCreated = (creatorUsername, communityName) => {
  return {
    type: 'system',
    content: `${creatorUsername} created the community "${communityName}"`,
    event: 'community_created'
  };
};

// Generate system message for channel creation
const channelCreated = (creatorUsername, channelName) => {
  return {
    type: 'system',
    content: `${creatorUsername} created the channel "${channelName}"`,
    event: 'channel_created'
  };
};

// Generate system message for user role change
const userRoleChanged = (username, changerUsername, newRole) => {
  return {
    type: 'system',
    content: `${changerUsername} changed ${username}'s role to ${newRole}`,
    event: 'role_changed'
  };
};

module.exports = {
  userJoinedChat,
  userLeftChat,
  userAddedToChat,
  userRemovedFromChat,
  chatCreated,
  chatNameChanged,
  chatAvatarChanged,
  encryptionEnabled,
  encryptionDisabled,
  communityCreated,
  channelCreated,
  userRoleChanged
};