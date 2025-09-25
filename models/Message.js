const mongoose = require('mongoose');

// Message schema definition
const messageSchema = new mongoose.Schema({
  content: {
    type: String,
    required: [true, 'Message content is required'],
    trim: true,
    maxlength: [1000, 'Message cannot exceed 1000 characters']
  },
  type: {
    type: String,
    enum: ['text', 'image', 'file', 'system'],
    default: 'text'
  },
  sender: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  room: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Room',
    required: true
  },
  replyTo: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Message',
    default: null
  },
  attachments: [{
    filename: String,
    originalName: String,
    mimeType: String,
    size: Number,
    url: String
  }],
  isEdited: {
    type: Boolean,
    default: false
  },
  editedAt: {
    type: Date,
    default: null
  },
  isDeleted: {
    type: Boolean,
    default: false
  },
  deletedAt: {
    type: Date,
    default: null
  },
  reactions: [{
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User'
    },
    emoji: {
      type: String,
      required: true
    },
    createdAt: {
      type: Date,
      default: Date.now
    }
  }],
  readBy: [{
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User'
    },
    readAt: {
      type: Date,
      default: Date.now
    }
  }]
}, {
  timestamps: true,
  toJSON: { virtuals: true },
  toObject: { virtuals: true }
});

// Database indexes for performance
messageSchema.index({ room: 1, createdAt: -1 });
messageSchema.index({ sender: 1 });
messageSchema.index({ type: 1 });
messageSchema.index({ isDeleted: 1 });

// Virtual for reaction count
messageSchema.virtual('reactionCount').get(function() {
  return this.reactions ? this.reactions.length : 0;
});

// Virtual for read count
messageSchema.virtual('readCount').get(function() {
  return this.readBy ? this.readBy.length : 0;
});

// Update room's last message middleware
messageSchema.post('save', async function() {
  if (!this.isDeleted) {
    await mongoose.model('Room').findByIdAndUpdate(
      this.room,
      { 
        lastMessage: this._id,
        lastActivity: new Date()
      }
    );
  }
});

// Create the model
const Message = mongoose.model('Message', messageSchema);

// Functional utility functions for message operations
const hasUserReacted = (message, userId) => {
  return message.reactions.some(reaction => reaction.user.equals(userId));
};

const hasUserRead = (message, userId) => {
  return message.readBy.some(read => read.user.equals(userId));
};

const getReactionCount = (message) => {
  return message.reactions ? message.reactions.length : 0;
};

const getReadCount = (message) => {
  return message.readBy ? message.readBy.length : 0;
};

const sanitizeMessageData = (message) => {
  const messageObj = message.toObject ? message.toObject() : message;
  return {
    id: messageObj._id,
    content: messageObj.content,
    type: messageObj.type,
    sender: messageObj.sender,
    room: messageObj.room,
    replyTo: messageObj.replyTo,
    attachments: messageObj.attachments,
    isEdited: messageObj.isEdited,
    editedAt: messageObj.editedAt,
    reactions: messageObj.reactions,
    readBy: messageObj.readBy,
    reactionCount: getReactionCount(messageObj),
    readCount: getReadCount(messageObj),
    createdAt: messageObj.createdAt,
    updatedAt: messageObj.updatedAt
  };
};

// Message service functions
const messageService = {
  // Create a new message
  createMessage: async (messageData) => {
    const { content, type, sender, room, replyTo } = messageData;
    
    const newMessage = new Message({
      content: content.trim(),
      type,
      sender,
      room,
      replyTo: replyTo || null
    });

    const savedMessage = await newMessage.save();
    await savedMessage.populate('sender', 'name username avatar');
    
    if (replyTo) {
      await savedMessage.populate('replyTo', 'content sender');
      await savedMessage.populate('replyTo.sender', 'name username');
    }

    return savedMessage;
  },

  // Get messages for a room with pagination
  getRoomMessages: async (roomId, page = 1, limit = 50) => {
    const skip = (page - 1) * limit;
    
    return await Message.find({
      room: roomId,
      isDeleted: false
    })
    .populate('sender', 'name username avatar')
    .populate('replyTo', 'content sender')
    .populate('replyTo.sender', 'name username')
    .sort({ createdAt: -1 })
    .skip(skip)
    .limit(limit);
  },

  // Get message by ID
  findById: async (messageId) => {
    return await Message.findById(messageId)
      .populate('sender', 'name username avatar')
      .populate('replyTo', 'content sender')
      .populate('replyTo.sender', 'name username');
  },

  // Add reaction to message
  addReaction: async (messageId, userId, emoji) => {
    const message = await Message.findById(messageId);
    if (!message) {
      throw new Error('Message not found');
    }

    // Remove existing reaction from this user
    message.reactions = message.reactions.filter(reaction => !reaction.user.equals(userId));
    
    // Add new reaction
    message.reactions.push({
      user: userId,
      emoji: emoji
    });
    
    return await message.save();
  },

  // Remove reaction from message
  removeReaction: async (messageId, userId) => {
    const message = await Message.findById(messageId);
    if (!message) {
      throw new Error('Message not found');
    }

    message.reactions = message.reactions.filter(reaction => !reaction.user.equals(userId));
    return await message.save();
  },

  // Mark message as read
  markAsRead: async (messageId, userId) => {
    const message = await Message.findById(messageId);
    if (!message) {
      throw new Error('Message not found');
    }

    // Check if already read by this user
    if (!hasUserRead(message, userId)) {
      message.readBy.push({
        user: userId,
        readAt: new Date()
      });
      return await message.save();
    }

    return message;
  },

  // Edit message
  editMessage: async (messageId, newContent, userId) => {
    const message = await Message.findById(messageId);
    if (!message) {
      throw new Error('Message not found');
    }

    // Check if user is the sender
    if (!message.sender.equals(userId)) {
      throw new Error('You can only edit your own messages');
    }

    message.content = newContent.trim();
    message.isEdited = true;
    message.editedAt = new Date();
    
    return await message.save();
  },

  // Delete message (soft delete)
  deleteMessage: async (messageId, userId) => {
    const message = await Message.findById(messageId);
    if (!message) {
      throw new Error('Message not found');
    }

    // Check if user is the sender
    if (!message.sender.equals(userId)) {
      throw new Error('You can only delete your own messages');
    }

    message.isDeleted = true;
    message.deletedAt = new Date();
    message.content = 'This message was deleted';
    
    return await message.save();
  },

  // Get unread message count for user in room
  getUnreadCount: async (roomId, userId) => {
    return await Message.countDocuments({
      room: roomId,
      sender: { $ne: userId },
      readBy: { $not: { $elemMatch: { user: userId } } },
      isDeleted: false
    });
  },

  // Mark all messages as read for user in room
  markAllAsRead: async (roomId, userId) => {
    return await Message.updateMany(
      {
        room: roomId,
        sender: { $ne: userId },
        readBy: { $not: { $elemMatch: { user: userId } } },
        isDeleted: false
      },
      {
        $push: {
          readBy: {
            user: userId,
            readAt: new Date()
          }
        }
      }
    );
  },

  // Get message info (sanitized)
  getMessageInfo: (message) => {
    return sanitizeMessageData(message);
  },

  // Search messages
  searchMessages: async (roomId, query) => {
    return await Message.find({
      room: roomId,
      content: { $regex: query, $options: 'i' },
      isDeleted: false
    })
    .populate('sender', 'name username avatar')
    .sort({ createdAt: -1 })
    .limit(50);
  }
};

module.exports = {
  Message,
  messageService
};
