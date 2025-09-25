const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
require('dotenv').config();

// Import models and services
const { User, userService } = require('../models/User');
const { Room, roomService } = require('../models/Room');
const { Message, messageService } = require('../models/Message');

// Connect to MongoDB
const connectDB = async () => {
  try {
    const mongoURI = process.env.MONGODB_URI || 'mongodb://localhost:27017/chat-app';
    await mongoose.connect(mongoURI);
    console.log('🍃 Connected to MongoDB');
  } catch (error) {
    console.error('Error connecting to MongoDB:', error);
    process.exit(1);
  }
};

// Seed data
const seedData = async () => {
  try {
    // Clear existing data
    await User.deleteMany({});
    await Room.deleteMany({});
    await Message.deleteMany({});
    console.log('🗑️  Cleared existing data');

    // Create demo users
    const demoUsers = [
      {
        name: 'Demo User',
        username: 'demo',
        email: 'demo@example.com',
        password: 'password',
        avatar: '',
        profilePicture: '',
        status: 'online'
      },
      {
        name: 'Alice Johnson',
        username: 'alice',
        email: 'alice@example.com',
        password: 'password',
        avatar: '',
        profilePicture: '',
        status: 'offline'
      },
      {
        name: 'Bob Smith',
        username: 'bob',
        email: 'bob@example.com',
        password: 'password',
        avatar: '',
        profilePicture: '',
        status: 'away'
      },
      {
        name: 'Charlie Brown',
        username: 'charlie',
        email: 'charlie@example.com',
        password: 'password',
        avatar: '',
        profilePicture: '',
        status: 'busy'
      }
    ];

    // Create users using service
    const users = [];
    for (const userData of demoUsers) {
      const user = await userService.createUser(userData);
      users.push(user);
    }
    console.log(`👥 Created ${users.length} users`);

    // Create demo rooms
    const demoRooms = [
      {
        name: 'General',
        description: 'General discussion room for everyone',
        type: 'public',
        participants: users.map(user => user._id),
        createdBy: users[0]._id
      },
      {
        name: 'Tech Talk',
        description: 'Technology discussions and updates',
        type: 'public',
        participants: [users[0]._id, users[2]._id, users[3]._id],
        createdBy: users[2]._id
      },
      {
        name: 'Random',
        description: 'Random conversations and fun stuff',
        type: 'public',
        participants: [users[0]._id, users[1]._id],
        createdBy: users[1]._id
      }
    ];

    // Create rooms using service
    const rooms = [];
    for (const roomData of demoRooms) {
      const room = await roomService.createRoom(roomData);
      rooms.push(room);
    }
    console.log(`🏠 Created ${rooms.length} rooms`);

    // Create demo messages
    const demoMessages = [
      {
        content: 'Welcome to the General chat room! 👋',
        type: 'text',
        sender: users[0]._id,
        room: rooms[0]._id
      },
      {
        content: 'Hello everyone! How is everyone doing today?',
        type: 'text',
        sender: users[1]._id,
        room: rooms[0]._id
      },
      {
        content: 'Great! Just working on some exciting projects. How about you?',
        type: 'text',
        sender: users[2]._id,
        room: rooms[0]._id
      },
      {
        content: 'Anyone interested in discussing the latest React updates?',
        type: 'text',
        sender: users[2]._id,
        room: rooms[1]._id
      },
      {
        content: 'Yes! I\'ve been following the new features. The concurrent rendering is amazing!',
        type: 'text',
        sender: users[3]._id,
        room: rooms[1]._id
      },
      {
        content: 'Did you see that funny meme about programming? 😂',
        type: 'text',
        sender: users[1]._id,
        room: rooms[2]._id
      }
    ];

    // Create messages using service
    const messages = [];
    for (const messageData of demoMessages) {
      const message = await messageService.createMessage(messageData);
      messages.push(message);
    }
    console.log(`💬 Created ${messages.length} messages`);

    // Update rooms with last messages using service
    for (let i = 0; i < rooms.length; i++) {
      const roomMessages = messages.filter(msg => msg.room.equals(rooms[i]._id));
      if (roomMessages.length > 0) {
        const lastMessage = roomMessages[roomMessages.length - 1];
        await roomService.updateLastMessage(rooms[i]._id, lastMessage._id);
      }
    }

    console.log('✅ Database seeded successfully!');
    console.log('\n📋 Demo Accounts:');
    console.log('Email: demo@example.com, Password: password');
    console.log('Email: alice@example.com, Password: password');
    console.log('Email: bob@example.com, Password: password');
    console.log('Email: charlie@example.com, Password: password');

  } catch (error) {
    console.error('Error seeding data:', error);
  } finally {
    await mongoose.connection.close();
    console.log('🔌 Database connection closed');
    process.exit(0);
  }
};

// Run seed
const runSeed = async () => {
  await connectDB();
  await seedData();
};

runSeed();
