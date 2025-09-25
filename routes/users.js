const express = require('express');
const jwt = require('jsonwebtoken');
const { userService } = require('../models/User');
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

// Get all users (for contacts list)
router.get('/', authenticateToken, async (req, res) => {
  try {
    const users = await userService.getAllUsers();

    res.json({
      users,
      total: users.length
    });
  } catch (error) {
    console.error('Get users error:', error);
    res.status(500).json({
      error: 'Internal server error'
    });
  }
});

// Get user by ID
router.get('/:id', authenticateToken, async (req, res) => {
  try {
    const userId = req.params.id;
    const user = await userService.findById(userId);

    if (!user) {
      return res.status(404).json({
        error: 'User not found'
      });
    }

    res.json(userService.getUserProfile(user));
  } catch (error) {
    console.error('Get user error:', error);
    res.status(500).json({
      error: 'Internal server error'
    });
  }
});

// Update user status
router.patch('/:id/status', authenticateToken, async (req, res) => {
  try {
    const userId = req.params.id;
    const { status } = req.body;

    // Check if user is trying to update their own status
    if (req.user.userId !== userId) {
      return res.status(403).json({
        error: 'You can only update your own status'
      });
    }

    const user = await userService.findById(userId);
    if (!user) {
      return res.status(404).json({
        error: 'User not found'
      });
    }

    // Validate status
    const validStatuses = ['online', 'away', 'busy', 'offline'];
    if (!validStatuses.includes(status)) {
      return res.status(400).json({
        error: 'Invalid status. Must be one of: online, away, busy, offline'
      });
    }

    // Update user status using service
    const updatedUser = await userService.updateStatus(userId, status);

    res.json({
      message: 'Status updated successfully',
      user: userService.getUserProfile(updatedUser)
    });
  } catch (error) {
    console.error('Update status error:', error);
    res.status(500).json({
      error: 'Internal server error'
    });
  }
});

// Search users
router.get('/search/:query', authenticateToken, async (req, res) => {
  try {
    const query = req.params.query.toLowerCase();
    
    if (query.length < 2) {
      return res.status(400).json({
        error: 'Search query must be at least 2 characters long'
      });
    }

    const matchingUsers = await userService.searchUsers(query);

    res.json({
      users: matchingUsers,
      total: matchingUsers.length,
      query
    });
  } catch (error) {
    console.error('Search users error:', error);
    res.status(500).json({
      error: 'Internal server error'
    });
  }
});

module.exports = router;
