const request = require('supertest');
const mongoose = require('mongoose');
const jwt = require('jsonwebtoken');
const { app } = require('../../index');
const { User } = require('../../models/User');
const { FriendRequest } = require('../../models/FriendRequest');

// Test data
const testUsers = [
  {
    firstName: 'Alice',
    lastName: 'Johnson',
    email: 'alice@test.com',
    password: 'password123',
    username: 'alice.johnson'
  },
  {
    firstName: 'Bob',
    lastName: 'Smith',
    email: 'bob@test.com',
    password: 'password123',
    username: 'bob.smith'
  },
  {
    firstName: 'Carol',
    lastName: 'Davis',
    email: 'carol@test.com',
    password: 'password123',
    username: 'carol.davis'
  }
];

let authTokens = {};
let userIds = {};

describe('Friend Requests API', () => {
  beforeAll(async () => {
    // Connect to test database
    await mongoose.connect(process.env.MONGODB_TEST_URI || 'mongodb://localhost:27017/chat-app-test');
    
    // Clean up existing data
    await User.deleteMany({});
    await FriendRequest.deleteMany({});
    
    // Create test users and get auth tokens
    for (const userData of testUsers) {
      const user = await User.create(userData);
      const token = jwt.sign(
        { userId: user._id, email: user.email },
        process.env.JWT_SECRET || 'test-secret',
        { expiresIn: '1h' }
      );
      
      authTokens[userData.email] = token;
      userIds[userData.email] = user._id.toString();
    }
  });

  afterAll(async () => {
    // Clean up test data
    await User.deleteMany({});
    await FriendRequest.deleteMany({});
    await mongoose.connection.close();
  });

  beforeEach(async () => {
    // Clean friend requests before each test
    await FriendRequest.deleteMany({});
  });

  describe('POST /api/friends/request', () => {
    it('should send a friend request successfully', async () => {
      const response = await request(app)
        .post('/api/friends/request')
        .set('Authorization', `Bearer ${authTokens['alice@test.com']}`)
        .send({
          email: 'bob@test.com',
          message: 'Hey! Would you like to be friends?'
        });

      expect(response.status).toBe(201);
      expect(response.body.success).toBe(true);
      expect(response.body.message).toBe('Friend request sent successfully');
      expect(response.body.data.recipientEmail).toBe('bob@test.com');
      expect(response.body.data.status).toBe('pending');
    });

    it('should send a friend request without message', async () => {
      const response = await request(app)
        .post('/api/friends/request')
        .set('Authorization', `Bearer ${authTokens['alice@test.com']}`)
        .send({
          email: 'carol@test.com'
        });

      expect(response.status).toBe(201);
      expect(response.body.success).toBe(true);
      expect(response.body.data.recipientEmail).toBe('carol@test.com');
      expect(response.body.data.message).toBe('');
    });

    it('should fail with missing email', async () => {
      const response = await request(app)
        .post('/api/friends/request')
        .set('Authorization', `Bearer ${authTokens['alice@test.com']}`)
        .send({});

      expect(response.status).toBe(400);
      expect(response.body.error).toBe('Email is required');
      expect(response.body.code).toBe('MISSING_EMAIL');
    });

    it('should fail with invalid email format', async () => {
      const response = await request(app)
        .post('/api/friends/request')
        .set('Authorization', `Bearer ${authTokens['alice@test.com']}`)
        .send({
          email: 'invalid-email'
        });

      expect(response.status).toBe(400);
      expect(response.body.error).toBe('Please provide a valid email address');
      expect(response.body.code).toBe('INVALID_EMAIL_FORMAT');
    });

    it('should fail with non-existent user', async () => {
      const response = await request(app)
        .post('/api/friends/request')
        .set('Authorization', `Bearer ${authTokens['alice@test.com']}`)
        .send({
          email: 'nonexistent@test.com'
        });

      expect(response.status).toBe(404);
      expect(response.body.error).toBe('No user found with the provided email address');
      expect(response.body.code).toBe('USER_NOT_FOUND');
    });

    it('should fail when trying to send request to self', async () => {
      const response = await request(app)
        .post('/api/friends/request')
        .set('Authorization', `Bearer ${authTokens['alice@test.com']}`)
        .send({
          email: 'alice@test.com'
        });

      expect(response.status).toBe(400);
      expect(response.body.error).toBe('Cannot send friend request to yourself');
      expect(response.body.code).toBe('SELF_REQUEST');
    });

    it('should fail with duplicate friend request', async () => {
      // Send first request
      await request(app)
        .post('/api/friends/request')
        .set('Authorization', `Bearer ${authTokens['alice@test.com']}`)
        .send({
          email: 'bob@test.com'
        });

      // Try to send duplicate request
      const response = await request(app)
        .post('/api/friends/request')
        .set('Authorization', `Bearer ${authTokens['alice@test.com']}`)
        .send({
          email: 'bob@test.com'
        });

      expect(response.status).toBe(409);
      expect(response.body.error).toBe('Friend request already exists between these users');
      expect(response.body.code).toBe('DUPLICATE_REQUEST');
    });

    it('should fail with message too long', async () => {
      const longMessage = 'a'.repeat(501);
      const response = await request(app)
        .post('/api/friends/request')
        .set('Authorization', `Bearer ${authTokens['alice@test.com']}`)
        .send({
          email: 'bob@test.com',
          message: longMessage
        });

      expect(response.status).toBe(400);
      expect(response.body.error).toBe('Message cannot exceed 500 characters');
      expect(response.body.code).toBe('MESSAGE_TOO_LONG');
    });

    it('should fail without authentication token', async () => {
      const response = await request(app)
        .post('/api/friends/request')
        .send({
          email: 'bob@test.com'
        });

      expect(response.status).toBe(401);
      expect(response.body.error).toBe('Access token required');
      expect(response.body.code).toBe('MISSING_TOKEN');
    });
  });

  describe('GET /api/friends/requests', () => {
    beforeEach(async () => {
      // Create test friend requests
      await FriendRequest.create({
        sender: userIds['alice@test.com'],
        recipient: userIds['bob@test.com'],
        message: 'Hey Bob!',
        status: 'pending'
      });

      await FriendRequest.create({
        sender: userIds['carol@test.com'],
        recipient: userIds['bob@test.com'],
        message: 'Hi there!',
        status: 'pending'
      });

      await FriendRequest.create({
        sender: userIds['alice@test.com'],
        recipient: userIds['carol@test.com'],
        message: 'Hello Carol!',
        status: 'accepted'
      });
    });

    it('should get pending friend requests for recipient', async () => {
      const response = await request(app)
        .get('/api/friends/requests')
        .set('Authorization', `Bearer ${authTokens['bob@test.com']}`);

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
      expect(response.body.count).toBe(2);
      expect(response.body.data).toHaveLength(2);
      expect(response.body.data.every(req => req.status === 'pending')).toBe(true);
    });

    it('should get accepted friend requests', async () => {
      const response = await request(app)
        .get('/api/friends/requests?status=accepted')
        .set('Authorization', `Bearer ${authTokens['carol@test.com']}`);

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
      expect(response.body.count).toBe(1);
      expect(response.body.data[0].status).toBe('accepted');
    });

    it('should fail with invalid status parameter', async () => {
      const response = await request(app)
        .get('/api/friends/requests?status=invalid')
        .set('Authorization', `Bearer ${authTokens['bob@test.com']}`);

      expect(response.status).toBe(400);
      expect(response.body.error).toBe('Invalid status parameter');
      expect(response.body.code).toBe('INVALID_STATUS');
    });
  });

  describe('PATCH /api/friends/requests/:id', () => {
    let friendRequestId;

    beforeEach(async () => {
      const friendRequest = await FriendRequest.create({
        sender: userIds['alice@test.com'],
        recipient: userIds['bob@test.com'],
        message: 'Hey Bob!',
        status: 'pending'
      });
      friendRequestId = friendRequest._id.toString();
    });

    it('should accept a friend request', async () => {
      const response = await request(app)
        .patch(`/api/friends/requests/${friendRequestId}`)
        .set('Authorization', `Bearer ${authTokens['bob@test.com']}`)
        .send({
          action: 'accept'
        });

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
      expect(response.body.message).toBe('Friend request accepted successfully');
      expect(response.body.data.status).toBe('accepted');
      expect(response.body.data.friendshipCreated).toBe(true);
    });

    it('should decline a friend request', async () => {
      const response = await request(app)
        .patch(`/api/friends/requests/${friendRequestId}`)
        .set('Authorization', `Bearer ${authTokens['bob@test.com']}`)
        .send({
          action: 'decline'
        });

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
      expect(response.body.message).toBe('Friend request declined successfully');
      expect(response.body.data.status).toBe('declined');
      expect(response.body.data.friendshipCreated).toBe(false);
    });

    it('should fail with invalid action', async () => {
      const response = await request(app)
        .patch(`/api/friends/requests/${friendRequestId}`)
        .set('Authorization', `Bearer ${authTokens['bob@test.com']}`)
        .send({
          action: 'invalid'
        });

      expect(response.status).toBe(400);
      expect(response.body.error).toBe('Invalid action. Must be "accept" or "decline"');
      expect(response.body.code).toBe('INVALID_ACTION');
    });

    it('should fail with non-existent friend request', async () => {
      const fakeId = new mongoose.Types.ObjectId();
      const response = await request(app)
        .patch(`/api/friends/requests/${fakeId}`)
        .set('Authorization', `Bearer ${authTokens['bob@test.com']}`)
        .send({
          action: 'accept'
        });

      expect(response.status).toBe(404);
      expect(response.body.error).toBe('Friend request not found or already processed');
      expect(response.body.code).toBe('REQUEST_NOT_FOUND');
    });

    it('should fail when sender tries to respond to their own request', async () => {
      const response = await request(app)
        .patch(`/api/friends/requests/${friendRequestId}`)
        .set('Authorization', `Bearer ${authTokens['alice@test.com']}`)
        .send({
          action: 'accept'
        });

      expect(response.status).toBe(404);
      expect(response.body.error).toBe('Friend request not found or already processed');
      expect(response.body.code).toBe('REQUEST_NOT_FOUND');
    });
  });

  describe('GET /api/friends', () => {
    beforeEach(async () => {
      // Create accepted friend requests
      await FriendRequest.create({
        sender: userIds['alice@test.com'],
        recipient: userIds['bob@test.com'],
        status: 'accepted',
        friendshipCreatedAt: new Date()
      });

      await FriendRequest.create({
        sender: userIds['carol@test.com'],
        recipient: userIds['bob@test.com'],
        status: 'accepted',
        friendshipCreatedAt: new Date()
      });
    });

    it('should get friends list', async () => {
      const response = await request(app)
        .get('/api/friends')
        .set('Authorization', `Bearer ${authTokens['bob@test.com']}`);

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
      expect(response.body.count).toBe(2);
      expect(response.body.data).toHaveLength(2);
      
      const friendEmails = response.body.data.map(friend => friend.email);
      expect(friendEmails).toContain('alice@test.com');
      expect(friendEmails).toContain('carol@test.com');
    });

    it('should return empty list when no friends', async () => {
      const response = await request(app)
        .get('/api/friends')
        .set('Authorization', `Bearer ${authTokens['alice@test.com']}`);

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
      expect(response.body.count).toBe(0);
      expect(response.body.data).toHaveLength(0);
    });
  });

  describe('DELETE /api/friends/requests/:id/cancel', () => {
    let friendRequestId;

    beforeEach(async () => {
      const friendRequest = await FriendRequest.create({
        sender: userIds['alice@test.com'],
        recipient: userIds['bob@test.com'],
        message: 'Hey Bob!',
        status: 'pending'
      });
      friendRequestId = friendRequest._id.toString();
    });

    it('should cancel a sent friend request', async () => {
      const response = await request(app)
        .delete(`/api/friends/requests/${friendRequestId}/cancel`)
        .set('Authorization', `Bearer ${authTokens['alice@test.com']}`);

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
      expect(response.body.message).toBe('Friend request cancelled successfully');
      expect(response.body.data.status).toBe('cancelled');
    });

    it('should fail when recipient tries to cancel', async () => {
      const response = await request(app)
        .delete(`/api/friends/requests/${friendRequestId}/cancel`)
        .set('Authorization', `Bearer ${authTokens['bob@test.com']}`);

      expect(response.status).toBe(404);
      expect(response.body.error).toBe('Friend request not found or already processed');
      expect(response.body.code).toBe('REQUEST_NOT_FOUND');
    });

    it('should fail with non-existent friend request', async () => {
      const fakeId = new mongoose.Types.ObjectId();
      const response = await request(app)
        .delete(`/api/friends/requests/${fakeId}/cancel`)
        .set('Authorization', `Bearer ${authTokens['alice@test.com']}`);

      expect(response.status).toBe(404);
      expect(response.body.error).toBe('Friend request not found or already processed');
      expect(response.body.code).toBe('REQUEST_NOT_FOUND');
    });
  });

  describe('GET /api/friends/stats', () => {
    beforeEach(async () => {
      // Create various friend requests
      await FriendRequest.create({
        sender: userIds['alice@test.com'],
        recipient: userIds['bob@test.com'],
        status: 'pending'
      });

      await FriendRequest.create({
        sender: userIds['carol@test.com'],
        recipient: userIds['bob@test.com'],
        status: 'pending'
      });

      await FriendRequest.create({
        sender: userIds['bob@test.com'],
        recipient: userIds['alice@test.com'],
        status: 'pending'
      });

      await FriendRequest.create({
        sender: userIds['bob@test.com'],
        recipient: userIds['carol@test.com'],
        status: 'accepted',
        friendshipCreatedAt: new Date()
      });
    });

    it('should get friend request statistics', async () => {
      const response = await request(app)
        .get('/api/friends/stats')
        .set('Authorization', `Bearer ${authTokens['bob@test.com']}`);

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
      expect(response.body.data.pendingIncoming).toBe(2);
      expect(response.body.data.pendingSent).toBe(1);
      expect(response.body.data.totalFriends).toBe(1);
    });
  });

  describe('GET /api/friends/check/:userId', () => {
    beforeEach(async () => {
      // Create accepted friend request
      await FriendRequest.create({
        sender: userIds['alice@test.com'],
        recipient: userIds['bob@test.com'],
        status: 'accepted',
        friendshipCreatedAt: new Date()
      });
    });

    it('should return true for friends', async () => {
      const response = await request(app)
        .get(`/api/friends/check/${userIds['alice@test.com']}`)
        .set('Authorization', `Bearer ${authTokens['bob@test.com']}`);

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
      expect(response.body.data.areFriends).toBe(true);
    });

    it('should return false for non-friends', async () => {
      const response = await request(app)
        .get(`/api/friends/check/${userIds['carol@test.com']}`)
        .set('Authorization', `Bearer ${authTokens['bob@test.com']}`);

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
      expect(response.body.data.areFriends).toBe(false);
    });

    it('should fail with invalid user ID', async () => {
      const response = await request(app)
        .get('/api/friends/check/invalid-id')
        .set('Authorization', `Bearer ${authTokens['bob@test.com']}`);

      expect(response.status).toBe(400);
      expect(response.body.error).toBe('User ID is required');
      expect(response.body.code).toBe('MISSING_USER_ID');
    });
  });
});
