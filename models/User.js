const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

// User schema definition
const userSchema = new mongoose.Schema({
  firstName: {
    type: String,
    required: [true, 'First name is required'],
    trim: true,
    minlength: [1, 'First name must be at least 1 character long'],
    maxlength: [30, 'First name cannot exceed 30 characters']
  },
  lastName: {
    type: String,
    required: false,
    trim: true,
    maxlength: [30, 'Last name cannot exceed 30 characters'],
    default: ''
  },
  username: {
    type: String,
    required: [true, 'Username is required'],
    unique: true,
    trim: true,
    lowercase: true,
    minlength: [3, 'Username must be at least 3 characters long'],
    maxlength: [30, 'Username cannot exceed 30 characters'],
    match: [/^[a-zA-Z0-9._]+$/, 'Username can only contain letters, numbers, dots, and underscores']
  },
  email: {
    type: String,
    required: [true, 'Email is required'],
    unique: true,
    trim: true,
    lowercase: true,
    match: [/^\w+([.-]?\w+)*@\w+([.-]?\w+)*(\.\w{2,3})+$/, 'Please enter a valid email']
  },
  password: {
    type: String,
    required: [true, 'Password is required'],
    minlength: [6, 'Password must be at least 6 characters long']
  },
  avatar: {
    type: String,
    default: '' // Empty string - frontend will generate initials or use default
  },
  profilePicture: {
    type: String,
    default: '' // Empty string - future feature for uploaded profile pictures
  },
  avatarSettings: {
    backgroundColor: {
      type: String,
      default: null // Future: Custom background color for avatar
    },
    textColor: {
      type: String,
      default: null // Future: Custom text color for avatar
    }
  },
  status: {
    type: String,
    enum: ['online', 'away', 'busy', 'offline'],
    default: 'offline'
  },
  lastSeen: {
    type: Date,
    default: Date.now
  },
  isActive: {
    type: Boolean,
    default: true
  },
  socketId: {
    type: String,
    default: null
  }
}, {
  timestamps: true,
  toJSON: {
    transform: (doc, ret) => {
      delete ret.password;
      delete ret.__v;
      return ret;
    }
  }
});

// Database indexes for performance
// Note: email and username indexes are automatically created by unique: true
userSchema.index({ status: 1 });

// Password hashing middleware
userSchema.pre('save', async function(next) {
  if (!this.isModified('password')) return next();
  
  try {
    const salt = await bcrypt.genSalt(12);
    this.password = await bcrypt.hash(this.password, salt);
    next();
  } catch (error) {
    next(error);
  }
});

// Create the model
const User = mongoose.model('User', userSchema);

// Functional utility functions for user operations
const hashPassword = async (password) => {
  const salt = await bcrypt.genSalt(12);
  return await bcrypt.hash(password, salt);
};

const comparePassword = async (candidatePassword, hashedPassword) => {
  return await bcrypt.compare(candidatePassword, hashedPassword);
};

const generateUsername = (firstName, lastName = '') => {
  const fullName = lastName ? `${firstName} ${lastName}` : firstName;
  return fullName.toLowerCase().replace(/\s+/g, '.');
};

const sanitizeUserData = (user) => {
  const userObj = user.toObject ? user.toObject() : user;
  delete userObj.password;
  delete userObj.__v;
  return userObj;
};

// User service functions
const userService = {
  // Create a new user
  createUser: async (userData) => {
    try {
      const { firstName, lastName, email, password } = userData;
      
      // Validate required fields
      if (!firstName || !email || !password) {
        throw new Error('Missing required fields: firstName, email, and password are required');
      }

      // Generate unique username
      let username = generateUsername(firstName, lastName);
      let counter = 1;
      let originalUsername = username;
      let maxAttempts = 100; // Prevent infinite loops
      
      while (await User.findOne({ username })) {
        if (counter > maxAttempts) {
          throw new Error('Unable to generate unique username after multiple attempts');
        }
        username = `${originalUsername}${counter}`;
        counter++;
      }

      const newUser = new User({
        firstName: firstName?.trim(),
        lastName: lastName?.trim() || '',
        username,
        email: email.toLowerCase().trim(),
        password
      });

      return await newUser.save();
    } catch (error) {
      // Re-throw with more context
      if (error.code === 11000) {
        const field = Object.keys(error.keyPattern)[0];
        throw new Error(`${field} already exists`);
      }
      throw error;
    }
  },

  // Find user by email
  findByEmail: async (email) => {
    try {
      if (!email) {
        throw new Error('Email is required');
      }
      return await User.findOne({ email: email.toLowerCase().trim() });
    } catch (error) {
      throw new Error(`Error finding user by email: ${error.message}`);
    }
  },

  // Find user by ID
  findById: async (userId) => {
    try {
      if (!userId) {
        throw new Error('User ID is required');
      }
      const user = await User.findById(userId);
      if (!user) {
        throw new Error('User not found');
      }
      return user;
    } catch (error) {
      throw new Error(`Error finding user by ID: ${error.message}`);
    }
  },

  // Find user by email or username
  findByEmailOrUsername: async (identifier) => {
    try {
      if (!identifier) {
        throw new Error('Identifier is required');
      }
      return await User.findOne({
        $or: [
          { email: identifier.toLowerCase().trim() },
          { username: identifier.toLowerCase().trim() }
        ]
      });
    } catch (error) {
      throw new Error(`Error finding user by identifier: ${error.message}`);
    }
  },

  // Get all active users
  getAllUsers: async () => {
    try {
      return await User.find({ isActive: true })
        .select('firstName lastName name username avatar profilePicture status lastSeen createdAt')
        .sort({ status: 1, lastSeen: -1 });
    } catch (error) {
      throw new Error(`Error fetching all users: ${error.message}`);
    }
  },

  // Get online users
  getOnlineUsers: async () => {
    try {
      return await User.find({ status: 'online' })
        .select('firstName lastName name username avatar profilePicture status lastSeen');
    } catch (error) {
      throw new Error(`Error fetching online users: ${error.message}`);
    }
  },

  // Search users
  searchUsers: async (query) => {
    try {
      if (!query || query.trim().length < 2) {
        throw new Error('Search query must be at least 2 characters long');
      }
      
      const searchRegex = new RegExp(query.trim(), 'i');
      return await User.find({
        $and: [
          { isActive: true },
          {
            $or: [
              { firstName: searchRegex },
              { lastName: searchRegex },
              { username: searchRegex },
              { email: searchRegex }
            ]
          }
        ]
      })
      .select('firstName lastName name username avatar profilePicture status lastSeen')
      .sort({ status: 1, lastSeen: -1 });
    } catch (error) {
      throw new Error(`Error searching users: ${error.message}`);
    }
  },

  // Update user status
  updateStatus: async (userId, status) => {
    try {
      if (!userId) {
        throw new Error('User ID is required');
      }
      if (!['online', 'away', 'busy', 'offline'].includes(status)) {
        throw new Error('Invalid status. Must be one of: online, away, busy, offline');
      }
      
      const user = await User.findByIdAndUpdate(
        userId,
        { 
          status,
          lastSeen: new Date()
        },
        { new: true }
      );
      
      if (!user) {
        throw new Error('User not found');
      }
      
      return user;
    } catch (error) {
      throw new Error(`Error updating user status: ${error.message}`);
    }
  },

  // Update last seen
  updateLastSeen: async (userId) => {
    return await User.findByIdAndUpdate(
      userId,
      { lastSeen: new Date() },
      { new: true }
    );
  },

  // Update socket ID
  updateSocketId: async (userId, socketId) => {
    return await User.findByIdAndUpdate(
      userId,
      { socketId },
      { new: true }
    );
  },

  // Verify password
  verifyPassword: async (candidatePassword, hashedPassword) => {
    return await comparePassword(candidatePassword, hashedPassword);
  },

  // Get user profile (sanitized)
  getUserProfile: (user) => {
    const fullName = user.lastName ? `${user.firstName} ${user.lastName}` : user.firstName;
    
    return {
      id: user._id,
      firstName: user.firstName,
      lastName: user.lastName,
      name: fullName, // For backward compatibility
      username: user.username,
      email: user.email,
      avatar: user.avatar, // Empty string by default
      profilePicture: user.profilePicture, // Empty string by default, future: URL to uploaded image
      avatarSettings: user.avatarSettings, // Future: Custom avatar settings
      status: user.status,
      lastSeen: user.lastSeen,
      createdAt: user.createdAt
    };
  },

  // Generate avatar initials (utility function)
  generateAvatarInitials: (firstName, lastName = '') => {
    if (!firstName) return '??';
    
    const firstInitial = firstName.charAt(0).toUpperCase();
    
    if (!lastName) {
      return firstInitial;
    }
    
    const lastInitial = lastName.charAt(0).toUpperCase();
    return firstInitial + lastInitial;
  },

  // Generate random background color for avatar
  generateAvatarColor: (firstName, lastName = '') => {
    const fullName = lastName ? `${firstName} ${lastName}` : firstName;
    if (!fullName) return '#6B7280'; // Default gray
    
    // Generate consistent color based on name
    const colors = [
      '#EF4444', // Red
      '#F97316', // Orange
      '#EAB308', // Yellow
      '#22C55E', // Green
      '#06B6D4', // Cyan
      '#3B82F6', // Blue
      '#8B5CF6', // Violet
      '#EC4899', // Pink
      '#84CC16', // Lime
      '#F59E0B', // Amber
      '#10B981', // Emerald
      '#6366F1', // Indigo
      '#A855F7', // Purple
      '#F43F5E', // Rose
    ];
    
    let hash = 0;
    for (let i = 0; i < fullName.length; i++) {
      hash = fullName.charCodeAt(i) + ((hash << 5) - hash);
    }
    
    return colors[Math.abs(hash) % colors.length];
  }
};

module.exports = {
  User,
  userService
};
