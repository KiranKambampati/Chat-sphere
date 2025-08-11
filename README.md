# ChatSphere

A real-time chat application enabling users to connect with friends and build communities through one-on-one and group messaging. It focuses on low latency, modern UI/UX, and cross-platform accessibility.

## Features

### High Priority
- **Real-time messaging**: One-on-one & group chats using WebSockets for <300ms latency
- **Community creation & management**: Create public/private groups, manage members, set admin/mod roles
- **Threaded replies**: Organize conversations within group chats for clarity
- **Friend management**: Add friends via search, show online/offline status
- **Media sharing**: Images, videos, files, and voice notes with compression & previews
- **Modern UI/UX**: Responsive design, customizable themes (light/dark), animations
- **Typing indicators & read receipts**: Real-time feedback on conversation activity
- **Reactions**: Emoji reactions to messages
- **Authentication**: Email/password, 2FA, password recovery
- **End-to-end encryption**: Optional for private chats
- **Notifications**: Push notifications for messages, friend requests, group activities

### Medium Priority
- **Search functionality**: Search across messages, friends, and communities
- **Privacy controls**: Block/report users, mute chats, control who can add to groups
- **Offline support**: Cache recent chats for offline viewing
- **Analytics**: Track active users, message counts, and community growth

### Low Priority
- **Feedback system**: In-app bug reports and feature suggestions
- **Data retention settings**: Auto-delete old messages unless archived

## Tech Stack

### Frontend
- React.js (Next.js for SSR)
- Tailwind CSS + Framer Motion for animations

### Backend
- Node.js with Express.js
- Socket.io for real-time communication
- Authentication with JWT

### Database
- MongoDB (document-based for chats)
- Redis (for presence & session management)

### Storage
- AWS S3 for media

## Getting Started

### Prerequisites
- Node.js (v14 or higher)
- npm or yarn
- MongoDB
- Redis

### Installation

1. Clone the repository
   ```bash
   git clone https://github.com/yourusername/chatsphere.git
   cd chatsphere
   ```

2. Install dependencies for both backend and frontend
   ```bash
   # Install backend dependencies
   cd backend
   npm install

   # Create .env file from example
   cp .env.example .env
   # Edit .env with your configuration

   # Install frontend dependencies
   cd ../frontend
   npm install
   ```

3. Start the development servers
   ```bash
   # Start backend server (from backend directory)
   npm run dev

   # In a new terminal, start frontend server (from frontend directory)
   npm run dev
   ```

4. Open your browser and navigate to http://localhost:3000

## Project Structure

```
/
├── backend/           # Express.js server
│   ├── config/        # Configuration files
│   ├── controllers/   # Request handlers
│   ├── models/        # Database models
│   ├── routes/        # API routes
│   ├── services/      # Business logic
│   ├── utils/         # Utility functions
│   └── app.js         # Express app setup
│
├── frontend/          # Next.js client
│   ├── components/    # React components
│   ├── contexts/      # React contexts
│   ├── hooks/         # Custom React hooks
│   ├── pages/         # Next.js pages
│   ├── public/        # Static assets
│   ├── styles/        # CSS styles
│   └── utils/         # Utility functions
│
└── README.md          # Project documentation
```

## API Documentation

See the [Backend README](./backend/README.md) for detailed API documentation.

## Contributing

1. Fork the repository
2. Create your feature branch (`git checkout -b feature/amazing-feature`)
3. Commit your changes (`git commit -m 'Add some amazing feature'`)
4. Push to the branch (`git push origin feature/amazing-feature`)
5. Open a Pull Request

## License

MIT