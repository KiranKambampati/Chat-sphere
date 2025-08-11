/**
 * Database Seeder Script
 * 
 * This script populates the MongoDB database with sample data for testing and development.
 * Run this script using: node utils/seedDatabase.js
 */

require('dotenv').config();
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const User = require('../models/User');
const Community = require('../models/Community');
const Channel = require('../models/Channel');
const Chat = require('../models/Chat');
const Message = require('../models/Message');
const connectDB = require('../config/database');

// Sample data
const users = [
  {
    username: 'admin',
    email: 'admin@chatsphere.com',
    password: 'password123',
    bio: 'ChatSphere Administrator',
    avatar: 'https://ui-avatars.com/api/?name=Admin&background=random'
  },
  {
    username: 'john_doe',
    email: 'john@example.com',
    password: 'password123',
    bio: 'Software developer and tech enthusiast',
    avatar: 'https://ui-avatars.com/api/?name=John+Doe&background=random'
  },
  {
    username: 'jane_smith',
    email: 'jane@example.com',
    password: 'password123',
    bio: 'UX designer with a passion for user-friendly interfaces',
    avatar: 'https://ui-avatars.com/api/?name=Jane+Smith&background=random'
  },
  {
    username: 'alex_wilson',
    email: 'alex@example.com',
    password: 'password123',
    bio: 'Full-stack developer and open source contributor',
    avatar: 'https://ui-avatars.com/api/?name=Alex+Wilson&background=random'
  },
  {
    username: 'sarah_johnson',
    email: 'sarah@example.com',
    password: 'password123',
    bio: 'Project manager and agile enthusiast',
    avatar: 'https://ui-avatars.com/api/?name=Sarah+Johnson&background=random'
  }
];

const communities = [
  {
    name: 'Tech Enthusiasts',
    description: 'A community for discussing the latest in technology and gadgets',
    type: 'public',
    avatar: 'https://ui-avatars.com/api/?name=Tech+Enthusiasts&background=random',
    channels: ['general', 'programming', 'hardware']
  },
  {
    name: 'Gaming Hub',
    description: 'Connect with fellow gamers and discuss your favorite games',
    type: 'public',
    avatar: 'https://ui-avatars.com/api/?name=Gaming+Hub&background=random',
    channels: ['general', 'pc-gaming', 'console-gaming', 'mobile-gaming']
  },
  {
    name: 'Book Club',
    description: 'Share your favorite books and discuss literature',
    type: 'public',
    avatar: 'https://ui-avatars.com/api/?name=Book+Club&background=random',
    channels: ['general', 'fiction', 'non-fiction', 'recommendations']
  }
];

// Seed the database
const seedDatabase = async () => {
  try {
    // Connect to MongoDB
    await connectDB();
    console.log('Connected to MongoDB...');

    // Clear existing data
    await User.deleteMany({});
    await Community.deleteMany({});
    await Channel.deleteMany({});
    await Chat.deleteMany({});
    await Message.deleteMany({});
    console.log('Cleared existing data...');

    // Create users
    const createdUsers = [];
    for (const userData of users) {
      // Hash password
      const salt = await bcrypt.genSalt(10);
      const hashedPassword = await bcrypt.hash(userData.password, salt);

      const user = new User({
        ...userData,
        password: hashedPassword,
        settings: {
          theme: 'system',
          notifications: {
            messages: true,
            friendRequests: true,
            communityActivity: true
          },
          language: 'en'
        }
      });

      await user.save();
      createdUsers.push(user);
    }
    console.log(`Created ${createdUsers.length} users`);

    // Create communities and channels
    const createdCommunities = [];
    for (const communityData of communities) {
      const { channels: channelNames, ...communityFields } = communityData;
      
      // Create community with admin user as owner
      const community = new Community({
        ...communityFields,
        owner: createdUsers[0]._id, // Admin user is the owner
        admins: [createdUsers[0]._id],
        members: [{
          user: createdUsers[0]._id,
          role: 'owner'
        }]
      });

      // Add other users as members
      for (let i = 1; i < createdUsers.length; i++) {
        community.members.push({
          user: createdUsers[i]._id,
          role: i === 1 ? 'admin' : (i === 2 ? 'moderator' : 'member')
        });
      }

      // Create channels for the community
      const createdChannels = [];
      for (const channelName of channelNames) {
        const channel = new Channel({
          name: channelName,
          description: `The ${channelName} channel for ${community.name}`,
          community: community._id,
          createdBy: createdUsers[0]._id
        });

        await channel.save();
        createdChannels.push(channel);
      }

      // Add channels to community
      community.channels = createdChannels.map(channel => channel._id);
      await community.save();
      createdCommunities.push(community);

      // Create some messages in each channel
      for (const channel of createdChannels) {
        // First create a chat for the channel if it doesn't exist
        let channelChat = await Chat.findOne({ type: 'channel', community: community._id });
        
        if (!channelChat) {
          channelChat = new Chat({
            type: 'channel',
            community: community._id,
            participants: createdUsers.map(user => user._id)
          });
          await channelChat.save();
          
          // Update channel with chat reference
          channel.chat = channelChat._id;
          await channel.save();
        }
        
        // Create 5 messages per channel from random users
        for (let i = 0; i < 5; i++) {
          const randomUser = createdUsers[Math.floor(Math.random() * createdUsers.length)];
          const message = new Message({
            content: `This is message #${i + 1} in the ${channel.name} channel`,
            sender: randomUser._id,
            chat: channelChat._id,
            readBy: [{ user: randomUser._id, readAt: new Date() }]
          });

          await message.save();
        }
      }
    }
    console.log(`Created ${createdCommunities.length} communities with channels and messages`);

    // Create direct message chats between users
    const chats = [];
    for (let i = 0; i < createdUsers.length; i++) {
      for (let j = i + 1; j < createdUsers.length; j++) {
        const chat = new Chat({
          type: 'direct',
          participants: [createdUsers[i]._id, createdUsers[j]._id]
        });

        await chat.save();
        chats.push(chat);

        // Create some messages in each chat
        for (let k = 0; k < 3; k++) {
          const sender = k % 2 === 0 ? createdUsers[i] : createdUsers[j];
          const receiver = k % 2 === 0 ? createdUsers[j] : createdUsers[i];
          
          const message = new Message({
            content: `Hey ${receiver.username}, this is message #${k + 1} in our chat!`,
            sender: sender._id,
            chat: chat._id,
            readBy: [{ user: sender._id, readAt: new Date() }]
          });

          await message.save();

          // Update last message in chat
          if (k === 2) {
            chat.lastMessage = message._id;
            chat.lastActivity = new Date();
            await chat.save();
          }
        }
      }
    }
    console.log(`Created ${chats.length} direct message chats with messages`);

    console.log('Database seeded successfully!');
    process.exit(0);
  } catch (error) {
    console.error('Error seeding database:', error);
    process.exit(1);
  }
};

// Run the seeder
seedDatabase();