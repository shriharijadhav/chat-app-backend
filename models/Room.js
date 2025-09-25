const mongoose = require('mongoose');

// Room schema definition
const roomSchema = new mongoose.Schema({
  name: {
    type: String,
    required: [true, 'Room name is required'],
    trim: true,
    minlength: [2, 'Room name must be at least 2 characters long'],
    maxlength: [50, 'Room name cannot exceed 50 characters']
  },
  description: {
    type: String,
    trim: true,
    maxlength: [200, 'Description cannot exceed 200 characters']
  },
  type: {
    type: String,
    enum: ['public', 'private', 'direct'],
    default: 'public'
  },
  participants: [{
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  }],
  admins: [{
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  }],
  createdBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  isActive: {
    type: Boolean,
    default: true
  },
  lastMessage: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Message',
    default: null
  },
  lastActivity: {
    type: Date,
    default: Date.now
  }
}, {
  timestamps: true,
  toJSON: { virtuals: true },
  toObject: { virtuals: true }
});

// Database indexes for performance
roomSchema.index({ name: 1 });
roomSchema.index({ participants: 1 });
roomSchema.index({ type: 1 });
roomSchema.index({ lastActivity: -1 });

// Virtual for participant count
roomSchema.virtual('participantCount').get(function() {
  return this.participants ? this.participants.length : 0;
});

// Update last activity middleware
roomSchema.pre('save', function(next) {
  if (this.isModified('participants') || this.isModified('lastMessage')) {
    this.lastActivity = new Date();
  }
  next();
});

// Create the model
const Room = mongoose.model('Room', roomSchema);

// Functional utility functions for room operations
const isUserParticipant = (room, userId) => {
  return room.participants.some(id => id.equals(userId));
};

const isUserAdmin = (room, userId) => {
  return room.admins.some(id => id.equals(userId));
};

const getParticipantCount = (room) => {
  return room.participants ? room.participants.length : 0;
};

const sanitizeRoomData = (room, currentUserId = null) => {
  const roomObj = room.toObject ? room.toObject() : room;
  
  // For direct message rooms, show only the other participant
  if (roomObj.type === 'direct' && currentUserId && roomObj.participants) {
    const otherParticipant = roomObj.participants.find(
      p => p._id.toString() !== currentUserId.toString()
    );
    
    if (otherParticipant) {
      return {
        id: roomObj._id,
        name: otherParticipant.lastName 
          ? `${otherParticipant.firstName} ${otherParticipant.lastName}`
          : otherParticipant.firstName,
        type: roomObj.type,
        participant: {
          id: otherParticipant._id,
          firstName: otherParticipant.firstName,
          lastName: otherParticipant.lastName,
          name: otherParticipant.lastName 
            ? `${otherParticipant.firstName} ${otherParticipant.lastName}`
            : otherParticipant.firstName,
          username: otherParticipant.username,
          avatar: otherParticipant.avatar,
          status: otherParticipant.status
        },
        lastActivity: roomObj.lastActivity,
        createdAt: roomObj.createdAt
      };
    }
  }
  
  // For group rooms, show all participants
  let participants = [];
  if (roomObj.participants && roomObj.participants.length > 0) {
    participants = roomObj.participants.map(participant => ({
      id: participant._id,
      firstName: participant.firstName,
      lastName: participant.lastName,
      name: participant.lastName ? `${participant.firstName} ${participant.lastName}` : participant.firstName,
      username: participant.username,
      avatar: participant.avatar,
      status: participant.status
    }));
  }
  
  return {
    id: roomObj._id,
    name: roomObj.name,
    description: roomObj.description,
    type: roomObj.type,
    participants: participants,
    participantCount: getParticipantCount(roomObj),
    lastActivity: roomObj.lastActivity,
    createdAt: roomObj.createdAt
  };
};

// Room service functions
const roomService = {
  // Create a new room
  createRoom: async (roomData) => {
    const { name, description, type, createdBy } = roomData;
    
    const newRoom = new Room({
      name: name.trim(),
      description: description ? description.trim() : '',
      type,
      participants: [createdBy],
      createdBy
    });

    const savedRoom = await newRoom.save();
    await savedRoom.populate('participants', 'firstName lastName username avatar status');
    return savedRoom;
  },

  // Find room by ID
  findById: async (roomId) => {
    return await Room.findById(roomId);
  },

  // Find rooms for a user
  findUserRooms: async (userId) => {
    return await Room.find({ 
      participants: userId,
      isActive: true 
    })
    .populate('participants', 'firstName lastName username avatar status')
    .populate('lastMessage')
    .sort({ lastActivity: -1 });
  },

  // Find or create direct message room
  findOrCreateDirectRoom: async (user1Id, user2Id) => {
    try {
      // Look for existing direct message room
      let room = await Room.findOne({
        type: 'direct',
        participants: { $all: [user1Id, user2Id] },
        isActive: true
      }).populate('participants', 'firstName lastName username avatar status');

      if (!room) {
        // Create new direct message room
        room = new Room({
          name: 'Direct Message',
          type: 'direct',
          participants: [user1Id, user2Id],
          createdBy: user1Id,
          isActive: true
        });
        await room.save();
        await room.populate('participants', 'firstName lastName username avatar status');
      }

      return room;
    } catch (error) {
      throw new Error(`Error creating/finding direct room: ${error.message}`);
    }
  },

  // Add participant to room
  addParticipant: async (roomId, userId) => {
    const room = await Room.findById(roomId);
    if (!room) {
      throw new Error('Room not found');
    }

    if (!isUserParticipant(room, userId)) {
      room.participants.push(userId);
      room.lastActivity = new Date();
      await room.save();
    }

    return room;
  },

  // Remove participant from room
  removeParticipant: async (roomId, userId) => {
    const room = await Room.findById(roomId);
    if (!room) {
      throw new Error('Room not found');
    }

    room.participants = room.participants.filter(id => !id.equals(userId));
    room.lastActivity = new Date();
    await room.save();

    return room;
  },

  // Check if user is participant
  checkParticipant: (room, userId) => {
    return isUserParticipant(room, userId);
  },

  // Check if user is admin
  checkAdmin: (room, userId) => {
    return isUserAdmin(room, userId);
  },

  // Update room's last message
  updateLastMessage: async (roomId, messageId) => {
    return await Room.findByIdAndUpdate(
      roomId,
      { 
        lastMessage: messageId,
        lastActivity: new Date()
      },
      { new: true }
    );
  },

  // Get room info (sanitized)
  getRoomInfo: (room, currentUserId = null) => {
    return sanitizeRoomData(room, currentUserId);
  },

  // Get all rooms
  getAllRooms: async () => {
    return await Room.find({ isActive: true })
      .populate('participants', 'firstName lastName username avatar status')
      .sort({ lastActivity: -1 });
  },

  // Search rooms
  searchRooms: async (query) => {
    return await Room.find({
      $and: [
        { isActive: true },
        {
          $or: [
            { name: { $regex: query, $options: 'i' } },
            { description: { $regex: query, $options: 'i' } }
          ]
        }
      ]
    })
    .populate('participants', 'firstName lastName username avatar status')
    .sort({ lastActivity: -1 });
  }
};

module.exports = {
  Room,
  roomService
};
