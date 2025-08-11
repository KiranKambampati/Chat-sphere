# ChatSphere Backend

This is the backend server for ChatSphere, a real-time messaging application that enables users to connect with friends and build communities through one-on-one and group messaging.

## Features

- Real-time messaging using WebSockets
- User authentication and authorization
- Friend management system
- Community and channel creation and management
- Direct and group chat functionality
- Message reactions and threaded replies
- Media sharing (images, videos, files)
- End-to-end encryption for private chats
- Presence indicators (online/offline status)
- Typing indicators and read receipts

## Tech Stack

- **Node.js** with **Express.js** for the API server
- **Socket.io** for real-time communication
- **MongoDB** for database storage
- **Redis** for presence management and caching
- **JWT** for authentication
- **AWS S3** for media storage
- **Multer** for file uploads

## Prerequisites

- Node.js (v14 or higher)
- MongoDB (local or Atlas)
- Redis (optional, for enhanced presence features)
- AWS S3 bucket (for production media storage)

## Installation

1. Clone the repository
2. Navigate to the backend directory
3. Install dependencies:

```bash
npm install
```

4. Create a `.env` file based on the `.env.example` template
5. Start the development server:

```bash
npm run dev
```

## API Endpoints

### Authentication
- `POST /api/auth/register` - Register a new user
- `POST /api/auth/login` - Login a user
- `GET /api/auth/me` - Get current user profile
- `PUT /api/auth/profile` - Update user profile
- `PUT /api/auth/settings` - Update user settings
- `PUT /api/auth/password` - Change password
- `POST /api/auth/logout` - Logout user
- `POST /api/auth/forgot-password` - Request password reset
- `POST /api/auth/reset-password` - Reset password with token
- `POST /api/auth/verify-email` - Verify email address
- `POST /api/auth/resend-verification` - Resend verification email

### Users
- `GET /api/users/:id` - Get user by ID
- `GET /api/users/search` - Search users
- `POST /api/users/friend-request` - Send friend request
- `PUT /api/users/friend-request/:id` - Respond to friend request
- `GET /api/users/friend-requests` - Get friend requests
- `GET /api/users/friends` - Get friends list
- `DELETE /api/users/friends/:id` - Remove friend
- `PUT /api/users/status` - Update user status

### Messages
- `POST /api/messages` - Send a message
- `GET /api/messages/chat/:chatId` - Get chat messages
- `GET /api/messages/:id/replies` - Get message replies
- `POST /api/messages/:id/reply` - Reply to a message
- `PUT /api/messages/:id` - Edit a message
- `DELETE /api/messages/:id` - Delete a message
- `POST /api/messages/:id/reaction` - Add reaction to a message
- `DELETE /api/messages/:id/reaction/:type` - Remove reaction from a message
- `PUT /api/messages/read/:chatId` - Mark messages as read

### Chats
- `POST /api/chats/direct` - Create a direct chat
- `POST /api/chats/group` - Create a group chat
- `GET /api/chats` - Get user's chats
- `GET /api/chats/:id` - Get a specific chat
- `PUT /api/chats/:id` - Update a group chat
- `POST /api/chats/:id/participants` - Add participants to a group chat
- `DELETE /api/chats/:id/participants/:userId` - Remove participant from a group chat
- `PUT /api/chats/:id/read` - Mark chat as read
- `DELETE /api/chats/:id` - Delete a chat
- `PUT /api/chats/:id/encryption` - Toggle encryption for a chat

### Communities
- `POST /api/communities` - Create a community
- `GET /api/communities` - Get communities
- `GET /api/communities/:id` - Get a specific community
- `PUT /api/communities/:id` - Update a community
- `DELETE /api/communities/:id` - Delete a community
- `POST /api/communities/:id/join` - Join a community
- `POST /api/communities/:id/leave` - Leave a community
- `POST /api/communities/:id/invite` - Generate invite code
- `GET /api/communities/:id/members` - Get community members
- `PUT /api/communities/:id/members/:userId/role` - Update member role
- `DELETE /api/communities/:id/members/:userId` - Remove member from community

### Channels
- `POST /api/communities/:communityId/channels` - Create a channel
- `GET /api/communities/:communityId/channels` - Get community channels
- `GET /api/channels/:id` - Get a specific channel
- `PUT /api/channels/:id` - Update a channel
- `DELETE /api/channels/:id` - Delete a channel
- `PUT /api/communities/:communityId/channels/reorder` - Reorder channels
- `POST /api/channels/:id/members` - Add member to a channel
- `DELETE /api/channels/:id/members/:userId` - Remove member from a channel
- `GET /api/channels/:id/members` - Get channel members

## Socket.io Events

### Client to Server
- `join_chat` - Join a chat room
- `leave_chat` - Leave a chat room
- `send_message` - Send a new message
- `typing` - Emit typing indicator
- `mark_read` - Mark messages as read
- `update_presence` - Update user presence status

### Server to Client
- `new_message` - Receive a new message
- `user_typing` - User is typing indicator
- `messages_read` - Messages marked as read
- `friend_status_change` - Friend's online status changed

## Error Handling

The API uses standard HTTP status codes and returns error responses in the following format:

```json
{
  "message": "Error message here",
  "error": {} // Additional error details (only in development)
}
```

## Rate Limiting

The API implements rate limiting to prevent abuse:

- General API: 100 requests per 15 minutes
- Authentication: 10 requests per hour
- Messages: 30 messages per minute
- Uploads: 50 uploads per hour
- Search: 20 searches per minute
- Friend requests: 50 requests per day

## License

MIT