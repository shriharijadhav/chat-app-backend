const mongoose = require('mongoose');

// Friend Request schema definition
const friendRequestSchema = new mongoose.Schema({
  // Sender of the friend request
  sender: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: [true, 'Sender is required'],
    index: true
  },
  
  // Recipient of the friend request
  recipient: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: [true, 'Recipient is required'],
    index: true
  },
  
  // Status of the friend request
  status: {
    type: String,
    enum: ['pending', 'accepted', 'declined', 'cancelled'],
    default: 'pending',
    index: true
  },
  
  // Optional message from sender
  message: {
    type: String,
    maxlength: [500, 'Message cannot exceed 500 characters'],
    default: ''
  },
  
  // When the request was responded to (for accepted/declined)
  respondedAt: {
    type: Date,
    default: null
  },
  
  // When the request was cancelled (if applicable)
  cancelledAt: {
    type: Date,
    default: null
  },
  
  // When the friendship was created (for accepted requests)
  friendshipCreatedAt: {
    type: Date,
    default: null
  }
}, {
  timestamps: true,
  toJSON: {
    transform: (doc, ret) => {
      ret.id = ret._id;
      delete ret._id;
      delete ret.__v;
      return ret;
    }
  }
});

// Compound indexes for efficient queries
friendRequestSchema.index({ sender: 1, recipient: 1 }, { unique: true });
friendRequestSchema.index({ recipient: 1, status: 1 });
friendRequestSchema.index({ sender: 1, status: 1 });
friendRequestSchema.index({ status: 1, createdAt: -1 });

// Prevent duplicate friend requests between same users
friendRequestSchema.pre('save', async function(next) {
  if (this.isNew) {
    const existingRequest = await this.constructor.findOne({
      $or: [
        { sender: this.sender, recipient: this.recipient },
        { sender: this.recipient, recipient: this.sender }
      ],
      status: { $in: ['pending', 'accepted'] }
    });
    
    if (existingRequest) {
      const error = new Error('Friend request already exists between these users');
      error.code = 'DUPLICATE_REQUEST';
      return next(error);
    }
    
    // Prevent self-friend requests
    if (this.sender.toString() === this.recipient.toString()) {
      const error = new Error('Cannot send friend request to yourself');
      error.code = 'SELF_REQUEST';
      return next(error);
    }
  }
  next();
});

// Friend Request service functions
const friendRequestService = {
  // Create a new friend request
  createFriendRequest: async (senderId, recipientEmail, message = '') => {
    try {
      const { User } = require('./User');
      
      // Find recipient by email
      const recipient = await User.findOne({ 
        email: recipientEmail.toLowerCase().trim(),
        isActive: true 
      });
      
      if (!recipient) {
        throw new Error('User not found with the provided email');
      }
      
      if (senderId.toString() === recipient._id.toString()) {
        throw new Error('Cannot send friend request to yourself');
      }
      
      // Check if friend request already exists
      const existingRequest = await FriendRequest.findOne({
        $or: [
          { sender: senderId, recipient: recipient._id },
          { sender: recipient._id, recipient: senderId }
        ],
        status: { $in: ['pending', 'accepted'] }
      });
      
      if (existingRequest) {
        if (existingRequest.status === 'pending') {
          throw new Error('Friend request already exists between these users');
        }
        if (existingRequest.status === 'accepted') {
          throw new Error('Users are already friends');
        }
      }
      
      const friendRequest = new FriendRequest({
        sender: senderId,
        recipient: recipient._id,
        message: message.trim()
      });
      
      const savedRequest = await friendRequest.save();
      return await savedRequest.populate([
        { path: 'sender', select: 'firstName lastName email avatar profilePicture status' },
        { path: 'recipient', select: 'firstName lastName email avatar profilePicture status' }
      ]);
    } catch (error) {
      throw error;
    }
  },
  
  // Get friend requests for a user (incoming)
  getFriendRequests: async (userId, status = 'pending') => {
    try {
      const requests = await FriendRequest.find({
        recipient: userId,
        status: status
      })
      .populate({
        path: 'sender',
        select: 'firstName lastName email avatar profilePicture status lastSeen'
      })
      .sort({ createdAt: -1 });
      
      return requests.map(request => ({
        id: request._id,
        senderId: request.sender._id,
        senderName: request.sender.lastName 
          ? `${request.sender.firstName} ${request.sender.lastName}`
          : request.sender.firstName,
        senderEmail: request.sender.email,
        senderAvatar: request.sender.avatar || request.sender.profilePicture,
        message: request.message,
        status: request.status,
        createdAt: request.createdAt,
        respondedAt: request.respondedAt
      }));
    } catch (error) {
      throw new Error(`Error fetching friend requests: ${error.message}`);
    }
  },
  
  // Respond to a friend request
  respondToFriendRequest: async (requestId, userId, action) => {
    try {
      if (!['accept', 'decline'].includes(action)) {
        throw new Error('Invalid action. Must be "accept" or "decline"');
      }
      
      const friendRequest = await FriendRequest.findOne({
        _id: requestId,
        recipient: userId,
        status: 'pending'
      }).populate([
        { path: 'sender', select: 'firstName lastName email' },
        { path: 'recipient', select: 'firstName lastName email' }
      ]);
      
      if (!friendRequest) {
        throw new Error('Friend request not found or already processed');
      }
      
      const newStatus = action === 'accept' ? 'accepted' : 'declined';
      friendRequest.status = newStatus;
      friendRequest.respondedAt = new Date();
      
      if (action === 'accept') {
        friendRequest.friendshipCreatedAt = new Date();
      }
      
      await friendRequest.save();
      
      return {
        id: friendRequest._id,
        status: friendRequest.status,
        message: `Friend request ${action}ed successfully`,
        friendshipCreated: action === 'accept'
      };
    } catch (error) {
      throw error;
    }
  },
  
  // Cancel a friend request (by sender)
  cancelFriendRequest: async (requestId, userId) => {
    try {
      const friendRequest = await FriendRequest.findOne({
        _id: requestId,
        sender: userId,
        status: 'pending'
      });
      
      if (!friendRequest) {
        throw new Error('Friend request not found or already processed');
      }
      
      friendRequest.status = 'cancelled';
      friendRequest.cancelledAt = new Date();
      
      await friendRequest.save();
      
      return {
        id: friendRequest._id,
        status: friendRequest.status,
        message: 'Friend request cancelled successfully'
      };
    } catch (error) {
      throw error;
    }
  },
  
  // Get sent friend requests
  getSentFriendRequests: async (userId, status = 'pending') => {
    try {
      const requests = await FriendRequest.find({
        sender: userId,
        status: status
      })
      .populate({
        path: 'recipient',
        select: 'firstName lastName email avatar profilePicture status lastSeen'
      })
      .sort({ createdAt: -1 });
      
      return requests.map(request => ({
        id: request._id,
        recipientId: request.recipient._id,
        recipientName: request.recipient.lastName 
          ? `${request.recipient.firstName} ${request.recipient.lastName}`
          : request.recipient.firstName,
        recipientEmail: request.recipient.email,
        recipientAvatar: request.recipient.avatar || request.recipient.profilePicture,
        message: request.message,
        status: request.status,
        createdAt: request.createdAt,
        respondedAt: request.respondedAt
      }));
    } catch (error) {
      throw new Error(`Error fetching sent friend requests: ${error.message}`);
    }
  },
  
  // Get friends list (accepted requests)
  getFriends: async (userId) => {
    try {
      const acceptedRequests = await FriendRequest.find({
        $or: [
          { sender: userId, status: 'accepted' },
          { recipient: userId, status: 'accepted' }
        ]
      })
      .populate({
        path: 'sender',
        select: 'firstName lastName email avatar profilePicture status lastSeen'
      })
      .populate({
        path: 'recipient',
        select: 'firstName lastName email avatar profilePicture status lastSeen'
      })
      .sort({ friendshipCreatedAt: -1 });
      
      const friends = acceptedRequests.map(request => {
        // Determine which user is the friend (not the current user)
        const friend = request.sender._id.toString() === userId.toString() 
          ? request.recipient 
          : request.sender;
        
        return {
          id: friend._id,
          name: friend.lastName 
            ? `${friend.firstName} ${friend.lastName}`
            : friend.firstName,
          email: friend.email,
          avatar: friend.avatar || friend.profilePicture,
          status: friend.status,
          lastSeen: friend.lastSeen,
          acceptedAt: request.friendshipCreatedAt
        };
      });
      
      // Remove duplicates (in case of data inconsistency)
      const uniqueFriends = friends.filter((friend, index, self) => 
        index === self.findIndex(f => f.id === friend.id)
      );
      
      return uniqueFriends;
    } catch (error) {
      throw new Error(`Error fetching friends: ${error.message}`);
    }
  },
  
  // Check if two users are friends
  areFriends: async (userId1, userId2) => {
    try {
      const friendship = await FriendRequest.findOne({
        $or: [
          { sender: userId1, recipient: userId2 },
          { sender: userId2, recipient: userId1 }
        ],
        status: 'accepted'
      });
      
      return !!friendship;
    } catch (error) {
      throw new Error(`Error checking friendship: ${error.message}`);
    }
  },
  
  // Get friend request by ID
  getFriendRequestById: async (requestId, userId) => {
    try {
      const friendRequest = await FriendRequest.findOne({
        _id: requestId,
        $or: [
          { sender: userId },
          { recipient: userId }
        ]
      }).populate([
        { path: 'sender', select: 'firstName lastName email avatar profilePicture' },
        { path: 'recipient', select: 'firstName lastName email avatar profilePicture' }
      ]);
      
      if (!friendRequest) {
        throw new Error('Friend request not found');
      }
      
      return friendRequest;
    } catch (error) {
      throw error;
    }
  },
  
  // Get friend request statistics
  getFriendRequestStats: async (userId) => {
    try {
      const [pendingIncoming, pendingSent, totalFriends] = await Promise.all([
        FriendRequest.countDocuments({ recipient: userId, status: 'pending' }),
        FriendRequest.countDocuments({ sender: userId, status: 'pending' }),
        FriendRequest.countDocuments({
          $or: [
            { sender: userId, status: 'accepted' },
            { recipient: userId, status: 'accepted' }
          ]
        })
      ]);
      
      return {
        pendingIncoming,
        pendingSent,
        totalFriends
      };
    } catch (error) {
      throw new Error(`Error fetching friend request stats: ${error.message}`);
    }
  }
};

const FriendRequest = mongoose.model('FriendRequest', friendRequestSchema);

module.exports = {
  FriendRequest,
  friendRequestService
};
