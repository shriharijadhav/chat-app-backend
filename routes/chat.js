const express = require('express');
const jwt = require('jsonwebtoken');
const { userService } = require('../models/User');
const { roomService } = require('../models/Room');
const { messageService } = require('../models/Message');
const { friendRequestService } = require('../models/FriendRequest');
const router = express.Router();

// JWT Secret
const JWT_SECRET = process.env.JWT_SECRET || 'your-super-secret-jwt-key';

// Middleware to verify JWT token
const authenticateToken = (req, res, next) => {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1];

  if (!token) {
    return res.status(401).json({ error: 'Access token required' });
  }

  jwt.verify(token, JWT_SECRET, (err, user) => {
    if (err) {
      return res.status(403).json({ error: 'Invalid or expired token' });
    }
    req.user = user;
    next();
  });
};

// Get all chat rooms
router.get('/rooms', authenticateToken, async (req, res) => {
  try {
    const rooms = await roomService.findUserRooms(req.user.userId);
    
    res.json({
      rooms: rooms.map(room => roomService.getRoomInfo(room, req.user.userId)),
      total: rooms.length
    });
  } catch (error) {
    console.error('Get rooms error:', error);
    res.status(500).json({
      error: 'Internal server error'
    });
  }
});

// Get messages for a specific room
router.get('/rooms/:roomId/messages', authenticateToken, async (req, res) => {
  try {
    const { roomId } = req.params;
    const { page = 1, limit = 50 } = req.query;

    // Check if room exists and user is participant
    const room = await roomService.findById(roomId);
    if (!room) {
      return res.status(404).json({
        error: 'Room not found'
      });
    }

    if (!roomService.checkParticipant(room, req.user.userId)) {
      return res.status(403).json({
        error: 'You are not a participant in this room'
      });
    }

    // Get messages for the room
    const messages = await messageService.getRoomMessages(roomId, parseInt(page), parseInt(limit));
    const totalMessages = await messageService.getUnreadCount(roomId, req.user.userId);

    res.json({
      messages: messages.reverse(), // Reverse to show oldest first
      room: roomService.getRoomInfo(room, req.user.userId),
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total: totalMessages,
        pages: Math.ceil(totalMessages / parseInt(limit))
      }
    });
  } catch (error) {
    console.error('Get messages error:', error);
    res.status(500).json({
      error: 'Internal server error'
    });
  }
});

// Send a message to a room
router.post('/rooms/:roomId/messages', authenticateToken, async (req, res) => {
  try {
    const { roomId } = req.params;
    const { content, type = 'text', replyTo } = req.body;

    // Validation
    if (!content || content.trim().length === 0) {
      return res.status(400).json({
        error: 'Message content is required'
      });
    }

    if (content.length > 1000) {
      return res.status(400).json({
        error: 'Message content cannot exceed 1000 characters'
      });
    }

    // Check if room exists and user is participant
    const room = await roomService.findById(roomId);
    if (!room) {
      return res.status(404).json({
        error: 'Room not found'
      });
    }

    if (!roomService.checkParticipant(room, req.user.userId)) {
      return res.status(403).json({
        error: 'You are not a participant in this room'
      });
    }

    // Create new message using service
    const newMessage = await messageService.createMessage({
      content: content.trim(),
      type,
      sender: req.user.userId,
      room: roomId,
      replyTo: replyTo || null
    });

    res.status(201).json({
      message: 'Message sent successfully',
      data: newMessage
    });
  } catch (error) {
    console.error('Send message error:', error);
    res.status(500).json({
      error: 'Internal server error'
    });
  }
});

// Create a new room
router.post('/rooms', authenticateToken, async (req, res) => {
  try {
    const { name, description, type = 'public' } = req.body;

    // Validation
    if (!name || name.trim().length === 0) {
      return res.status(400).json({
        error: 'Room name is required'
      });
    }

    if (name.length < 2 || name.length > 50) {
      return res.status(400).json({
        error: 'Room name must be between 2 and 50 characters'
      });
    }

    // Check if room name already exists
    const existingRoom = await roomService.searchRooms(name.trim());
    if (existingRoom.length > 0) {
      return res.status(409).json({
        error: 'Room with this name already exists'
      });
    }

    // Create new room using service
    const newRoom = await roomService.createRoom({
      name: name.trim(),
      description: description ? description.trim() : '',
      type,
      createdBy: req.user.userId
    });

    res.status(201).json({
      message: 'Room created successfully',
      room: roomService.getRoomInfo(newRoom, req.user.userId)
    });
  } catch (error) {
    console.error('Create room error:', error);
    
    // Handle MongoDB validation errors
    if (error.name === 'ValidationError') {
      const errors = Object.values(error.errors).map(err => err.message);
      return res.status(400).json({
        error: 'Validation failed',
        details: errors
      });
    }
    
    res.status(500).json({
      error: 'Internal server error'
    });
  }
});

// Create a direct message room with a friend
router.post('/rooms/direct', authenticateToken, async (req, res) => {
  try {
    const { friendId } = req.body;

    // Validation
    if (!friendId) {
      return res.status(400).json({
        error: 'Friend ID is required',
        code: 'MISSING_FRIEND_ID'
      });
    }

    // Check if friend exists
    const friend = await userService.findById(friendId);
    if (!friend) {
      return res.status(404).json({
        error: 'Friend not found',
        code: 'FRIEND_NOT_FOUND'
      });
    }

    // Check if users are actually friends
    const areFriends = await friendRequestService.areFriends(req.user.userId, friendId);
    
    if (!areFriends) {
      return res.status(403).json({
        error: 'You can only start a chat with your friends',
        code: 'NOT_FRIENDS'
      });
    }

    // Prevent self-chat
    if (req.user.userId === friendId) {
      return res.status(400).json({
        error: 'Cannot start a chat with yourself',
        code: 'SELF_CHAT_NOT_ALLOWED'
      });
    }
    
    // Create or find existing direct message room
    const room = await roomService.findOrCreateDirectRoom(req.user.userId, friendId);
    
    res.status(201).json({
      success: true,
      message: 'Direct chat created successfully',
      data: roomService.getRoomInfo(room, req.user.userId)
    });
  } catch (error) {
    console.error('Create direct chat error:', error);
    
    // Handle MongoDB validation errors
    if (error.name === 'ValidationError') {
      const errors = Object.values(error.errors).map(err => err.message);
      return res.status(400).json({
        error: 'Validation failed',
        details: errors
      });
    }
    
    res.status(500).json({
      error: 'Internal server error'
    });
  }
});

// Join a room
router.post('/rooms/:roomId/join', authenticateToken, async (req, res) => {
  try {
    const { roomId } = req.params;

    // Check if room exists
    const room = await roomService.findById(roomId);
    if (!room) {
      return res.status(404).json({
        error: 'Room not found'
      });
    }

    // Check if user is already a participant
    if (roomService.checkParticipant(room, req.user.userId)) {
      return res.status(409).json({
        error: 'You are already a participant in this room'
      });
    }

    // Add user to room using service
    await roomService.addParticipant(roomId, req.user.userId);

    res.json({
      message: 'Successfully joined room',
      room: roomService.getRoomInfo(room, req.user.userId)
    });
  } catch (error) {
    console.error('Join room error:', error);
    res.status(500).json({
      error: 'Internal server error'
    });
  }
});

// Leave a room
router.post('/rooms/:roomId/leave', authenticateToken, async (req, res) => {
  try {
    const { roomId } = req.params;

    // Check if room exists
    const room = await roomService.findById(roomId);
    if (!room) {
      return res.status(404).json({
        error: 'Room not found'
      });
    }

    // Check if user is a participant
    if (!roomService.checkParticipant(room, req.user.userId)) {
      return res.status(409).json({
        error: 'You are not a participant in this room'
      });
    }

    // Remove user from room using service
    await roomService.removeParticipant(roomId, req.user.userId);

    res.json({
      message: 'Successfully left room',
      room: roomService.getRoomInfo(room, req.user.userId)
    });
  } catch (error) {
    console.error('Leave room error:', error);
    res.status(500).json({
      error: 'Internal server error'
    });
  }
});

module.exports = router;
