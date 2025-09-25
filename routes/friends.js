const express = require('express');
const jwt = require('jsonwebtoken');
const { friendRequestService } = require('../models/FriendRequest');
const { userService } = require('../models/User');
const router = express.Router();

// JWT Secret
const JWT_SECRET = process.env.JWT_SECRET || 'your-super-secret-jwt-key';

// Middleware to authenticate JWT token
const authenticateToken = (req, res, next) => {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1]; // Bearer TOKEN

  if (!token) {
    return res.status(401).json({ 
      error: 'Access token required',
      code: 'MISSING_TOKEN'
    });
  }

  jwt.verify(token, JWT_SECRET, (err, user) => {
    if (err) {
      return res.status(403).json({ 
        error: 'Invalid or expired token',
        code: 'INVALID_TOKEN'
      });
    }
    req.user = user;
    next();
  });
};

// Apply authentication middleware to all routes
router.use(authenticateToken);

/**
 * @route   POST /api/friends/request
 * @desc    Send a friend request to another user
 * @access  Private
 * @body    { email: string, message?: string }
 */
router.post('/request', async (req, res) => {
  try {
    const { email, message = '' } = req.body;
    const senderId = req.user.userId;

    // Input validation
    if (!email || !email.trim()) {
      return res.status(400).json({
        error: 'Email is required',
        code: 'MISSING_EMAIL'
      });
    }

    // Email format validation
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email.trim())) {
      return res.status(400).json({
        error: 'Please provide a valid email address',
        code: 'INVALID_EMAIL_FORMAT'
      });
    }

    // Message length validation
    if (message && message.length > 500) {
      return res.status(400).json({
        error: 'Message cannot exceed 500 characters',
        code: 'MESSAGE_TOO_LONG'
      });
    }

    // Create friend request
    const friendRequest = await friendRequestService.createFriendRequest(
      senderId, 
      email.trim(), 
      message
    );

    res.status(201).json({
      success: true,
      message: 'Friend request sent successfully',
      requestId: friendRequest._id,
      data: {
        id: friendRequest._id,
        recipientEmail: friendRequest.recipient.email,
        message: friendRequest.message,
        status: friendRequest.status,
        createdAt: friendRequest.createdAt
      }
    });

  } catch (error) {
    console.error('Error sending friend request:', error);
    
    // Handle specific error cases
    if (error.message === 'User not found with the provided email') {
      return res.status(404).json({
        error: 'No user found with the provided email address',
        code: 'USER_NOT_FOUND'
      });
    }
    
    if (error.message === 'Cannot send friend request to yourself') {
      return res.status(400).json({
        error: 'Cannot send friend request to yourself',
        code: 'SELF_REQUEST'
      });
    }
    
    if (error.message === 'Friend request already exists between these users') {
      return res.status(409).json({
        error: 'Friend request already exists between these users',
        code: 'DUPLICATE_REQUEST'
      });
    }
    
    if (error.message === 'Users are already friends') {
      return res.status(409).json({
        error: 'You are already friends with this user',
        code: 'ALREADY_FRIENDS'
      });
    }

    res.status(500).json({
      error: 'Failed to send friend request',
      code: 'INTERNAL_ERROR'
    });
  }
});

/**
 * @route   GET /api/friends/requests
 * @desc    Get all pending friend requests for the current user
 * @access  Private
 * @query   status?: 'pending' | 'accepted' | 'declined' | 'cancelled'
 */
router.get('/requests', async (req, res) => {
  try {
    const userId = req.user.userId;
    const { status = 'pending' } = req.query;

    // Validate status parameter
    const validStatuses = ['pending', 'accepted', 'declined', 'cancelled'];
    if (!validStatuses.includes(status)) {
      return res.status(400).json({
        error: 'Invalid status parameter',
        code: 'INVALID_STATUS',
        validStatuses
      });
    }

    const friendRequests = await friendRequestService.getFriendRequests(userId, status);

    res.status(200).json({
      success: true,
      count: friendRequests.length,
      data: friendRequests
    });

  } catch (error) {
    console.error('Error fetching friend requests:', error);
    res.status(500).json({
      error: 'Failed to fetch friend requests',
      code: 'INTERNAL_ERROR'
    });
  }
});

/**
 * @route   PATCH /api/friends/requests/:id
 * @desc    Respond to a friend request (accept or decline)
 * @access  Private
 * @params  id: string (friend request ID)
 * @body    { action: 'accept' | 'decline' }
 */
router.patch('/requests/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const { action } = req.body;
    const userId = req.user.userId;

    // Input validation
    if (!id || !id.trim()) {
      return res.status(400).json({
        error: 'Friend request ID is required',
        code: 'MISSING_REQUEST_ID'
      });
    }

    if (!action || !['accept', 'decline'].includes(action)) {
      return res.status(400).json({
        error: 'Invalid action. Must be "accept" or "decline"',
        code: 'INVALID_ACTION'
      });
    }

    // Respond to friend request
    const result = await friendRequestService.respondToFriendRequest(id, userId, action);

    res.status(200).json({
      success: true,
      message: result.message,
      data: {
        id: result.id,
        status: result.status,
        friendshipCreated: result.friendshipCreated
      }
    });

  } catch (error) {
    console.error('Error responding to friend request:', error);
    
    if (error.message === 'Friend request not found or already processed') {
      return res.status(404).json({
        error: 'Friend request not found or already processed',
        code: 'REQUEST_NOT_FOUND'
      });
    }

    res.status(500).json({
      error: 'Failed to respond to friend request',
      code: 'INTERNAL_ERROR'
    });
  }
});

/**
 * @route   GET /api/friends
 * @desc    Get all friends (accepted friend requests)
 * @access  Private
 */
router.get('/', async (req, res) => {
  try {
    const userId = req.user.userId;
    const friends = await friendRequestService.getFriends(userId);

    res.status(200).json({
      success: true,
      count: friends.length,
      data: friends
    });

  } catch (error) {
    console.error('Error fetching friends:', error);
    res.status(500).json({
      error: 'Failed to fetch friends',
      code: 'INTERNAL_ERROR'
    });
  }
});

/**
 * @route   GET /api/friends/sent
 * @desc    Get all sent friend requests
 * @access  Private
 * @query   status?: 'pending' | 'accepted' | 'declined' | 'cancelled'
 */
router.get('/sent', async (req, res) => {
  try {
    const userId = req.user.userId;
    const { status = 'pending' } = req.query;

    // Validate status parameter
    const validStatuses = ['pending', 'accepted', 'declined', 'cancelled'];
    if (!validStatuses.includes(status)) {
      return res.status(400).json({
        error: 'Invalid status parameter',
        code: 'INVALID_STATUS',
        validStatuses
      });
    }

    const sentRequests = await friendRequestService.getSentFriendRequests(userId, status);

    res.status(200).json({
      success: true,
      count: sentRequests.length,
      data: sentRequests
    });

  } catch (error) {
    console.error('Error fetching sent friend requests:', error);
    res.status(500).json({
      error: 'Failed to fetch sent friend requests',
      code: 'INTERNAL_ERROR'
    });
  }
});

/**
 * @route   DELETE /api/friends/requests/:id/cancel
 * @desc    Cancel a sent friend request
 * @access  Private
 * @params  id: string (friend request ID)
 */
router.delete('/requests/:id/cancel', async (req, res) => {
  try {
    const { id } = req.params;
    const userId = req.user.userId;

    // Input validation
    if (!id || !id.trim()) {
      return res.status(400).json({
        error: 'Friend request ID is required',
        code: 'MISSING_REQUEST_ID'
      });
    }

    // Cancel friend request
    const result = await friendRequestService.cancelFriendRequest(id, userId);

    res.status(200).json({
      success: true,
      message: result.message,
      data: {
        id: result.id,
        status: result.status
      }
    });

  } catch (error) {
    console.error('Error cancelling friend request:', error);
    
    if (error.message === 'Friend request not found or already processed') {
      return res.status(404).json({
        error: 'Friend request not found or already processed',
        code: 'REQUEST_NOT_FOUND'
      });
    }

    res.status(500).json({
      error: 'Failed to cancel friend request',
      code: 'INTERNAL_ERROR'
    });
  }
});

/**
 * @route   GET /api/friends/stats
 * @desc    Get friend request statistics for the current user
 * @access  Private
 */
router.get('/stats', async (req, res) => {
  try {
    const userId = req.user.userId;
    const stats = await friendRequestService.getFriendRequestStats(userId);

    res.status(200).json({
      success: true,
      data: stats
    });

  } catch (error) {
    console.error('Error fetching friend request stats:', error);
    res.status(500).json({
      error: 'Failed to fetch friend request statistics',
      code: 'INTERNAL_ERROR'
    });
  }
});

/**
 * @route   GET /api/friends/check/:userId
 * @desc    Check if current user is friends with another user
 * @access  Private
 * @params  userId: string (other user's ID)
 */
router.get('/check/:userId', async (req, res) => {
  try {
    const currentUserId = req.user.userId;
    const { userId } = req.params;

    // Input validation
    if (!userId || !userId.trim()) {
      return res.status(400).json({
        error: 'User ID is required',
        code: 'MISSING_USER_ID'
      });
    }

    // Check if users are friends
    const areFriends = await friendRequestService.areFriends(currentUserId, userId);

    res.status(200).json({
      success: true,
      data: {
        areFriends,
        userId
      }
    });

  } catch (error) {
    console.error('Error checking friendship status:', error);
    res.status(500).json({
      error: 'Failed to check friendship status',
      code: 'INTERNAL_ERROR'
    });
  }
});

/**
 * @route   GET /api/friends/requests/:id
 * @desc    Get a specific friend request by ID
 * @access  Private
 * @params  id: string (friend request ID)
 */
router.get('/requests/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const userId = req.user.userId;

    // Input validation
    if (!id || !id.trim()) {
      return res.status(400).json({
        error: 'Friend request ID is required',
        code: 'MISSING_REQUEST_ID'
      });
    }

    // Get friend request
    const friendRequest = await friendRequestService.getFriendRequestById(id, userId);

    res.status(200).json({
      success: true,
      data: {
        id: friendRequest._id,
        sender: {
          id: friendRequest.sender._id,
          name: friendRequest.sender.lastName 
            ? `${friendRequest.sender.firstName} ${friendRequest.sender.lastName}`
            : friendRequest.sender.firstName,
          email: friendRequest.sender.email,
          avatar: friendRequest.sender.avatar || friendRequest.sender.profilePicture
        },
        recipient: {
          id: friendRequest.recipient._id,
          name: friendRequest.recipient.lastName 
            ? `${friendRequest.recipient.firstName} ${friendRequest.recipient.lastName}`
            : friendRequest.recipient.firstName,
          email: friendRequest.recipient.email,
          avatar: friendRequest.recipient.avatar || friendRequest.recipient.profilePicture
        },
        message: friendRequest.message,
        status: friendRequest.status,
        createdAt: friendRequest.createdAt,
        respondedAt: friendRequest.respondedAt,
        friendshipCreatedAt: friendRequest.friendshipCreatedAt
      }
    });

  } catch (error) {
    console.error('Error fetching friend request:', error);
    
    if (error.message === 'Friend request not found') {
      return res.status(404).json({
        error: 'Friend request not found',
        code: 'REQUEST_NOT_FOUND'
      });
    }

    res.status(500).json({
      error: 'Failed to fetch friend request',
      code: 'INTERNAL_ERROR'
    });
  }
});

module.exports = router;
