/**
 * User Model Unit Tests
 */

const { User, userService } = require('../../../models/User');

describe('User Model', () => {
  describe('Schema Validation', () => {
    it('should create a user with valid data', async () => {
      const userData = global.testUtils.createTestUser();
      const user = new User(userData);
      
      expect(user.name).toBe(userData.name);
      expect(user.email).toBe(userData.email);
      expect(user.password).toBe(userData.password);
    });

    it('should require name field', async () => {
      const userData = global.testUtils.createTestUser({ name: undefined });
      const user = new User(userData);
      
      await expect(user.validate()).rejects.toThrow();
    });

    it('should require email field', async () => {
      const userData = global.testUtils.createTestUser({ email: undefined });
      const user = new User(userData);
      
      await expect(user.validate()).rejects.toThrow();
    });

    it('should require password field', async () => {
      const userData = global.testUtils.createTestUser({ password: undefined });
      const user = new User(userData);
      
      await expect(user.validate()).rejects.toThrow();
    });

    it('should validate email format', async () => {
      const userData = global.testUtils.createTestUser({ email: 'invalid-email' });
      const user = new User(userData);
      
      await expect(user.validate()).rejects.toThrow();
    });

    it('should enforce unique email', async () => {
      const userData = global.testUtils.createTestUser();
      const user1 = new User(userData);
      const user2 = new User(userData);
      
      await user1.save();
      await expect(user2.save()).rejects.toThrow();
    });
  });

  describe('Password Hashing', () => {
    it('should hash password before saving', async () => {
      const userData = global.testUtils.createTestUser();
      const user = new User(userData);
      await user.save();
      
      expect(user.password).not.toBe(userData.password);
      expect(user.password).toMatch(/^\$2[aby]\$\d+\$/); // bcrypt hash pattern
    });
  });

  describe('User Service Functions', () => {
    describe('createUser', () => {
      it('should create a new user', async () => {
        const userData = global.testUtils.createTestUser();
        const user = await userService.createUser(userData);
        
        expect(user).toBeDefined();
        expect(user.name).toBe(userData.name);
        expect(user.email).toBe(userData.email);
        expect(user.password).not.toBe(userData.password); // Should be hashed
      });

      it('should generate username from name', async () => {
        const userData = global.testUtils.createTestUser({ name: 'John Doe' });
        const user = await userService.createUser(userData);
        
        expect(user.username).toBe('john.doe');
      });
    });

    describe('findByEmail', () => {
      it('should find user by email', async () => {
        const userData = global.testUtils.createTestUser();
        const createdUser = await userService.createUser(userData);
        
        const foundUser = await userService.findByEmail(userData.email);
        
        expect(foundUser).toBeDefined();
        expect(foundUser._id.toString()).toBe(createdUser._id.toString());
      });

      it('should return null for non-existent email', async () => {
        const foundUser = await userService.findByEmail('nonexistent@example.com');
        
        expect(foundUser).toBeNull();
      });
    });

    describe('verifyPassword', () => {
      it('should verify correct password', async () => {
        const userData = global.testUtils.createTestUser();
        const user = await userService.createUser(userData);
        
        const isValid = await userService.verifyPassword(userData.password, user.password);
        
        expect(isValid).toBe(true);
      });

      it('should reject incorrect password', async () => {
        const userData = global.testUtils.createTestUser();
        const user = await userService.createUser(userData);
        
        const isValid = await userService.verifyPassword('wrongpassword', user.password);
        
        expect(isValid).toBe(false);
      });
    });

    describe('getUserProfile', () => {
      it('should return sanitized user data', async () => {
        const userData = global.testUtils.createTestUser();
        const user = await userService.createUser(userData);
        
        const profile = userService.getUserProfile(user);
        
        expect(profile).toBeDefined();
        expect(profile.password).toBeUndefined();
        expect(profile.__v).toBeUndefined();
        expect(profile._id).toBeDefined();
        expect(profile.name).toBe(userData.name);
        expect(profile.email).toBe(userData.email);
      });
    });
  });
});
