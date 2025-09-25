/**
 * Logger Utility Tests
 */

const { getStackTrace, logError } = require('../../../utils/logger');

describe('Logger Utils', () => {
  describe('getStackTrace', () => {
    it('should extract stack trace information', () => {
      const testError = new Error('Test error');
      const stackTrace = getStackTrace(testError);
      
      expect(stackTrace).toBeDefined();
      expect(Array.isArray(stackTrace)).toBe(true);
      
      if (stackTrace.length > 0) {
        expect(stackTrace[0]).toHaveProperty('function');
        expect(stackTrace[0]).toHaveProperty('file');
        expect(stackTrace[0]).toHaveProperty('line');
        expect(stackTrace[0]).toHaveProperty('column');
      }
    });

    it('should handle errors without stack trace', () => {
      const errorWithoutStack = { message: 'No stack' };
      const stackTrace = getStackTrace(errorWithoutStack);
      
      expect(stackTrace).toBeNull();
    });

    it('should parse different stack trace formats', () => {
      const error = new Error('Test');
      error.stack = `Error: Test
        at testFunction (/path/to/file.js:10:5)
        at /path/to/another.js:20:10
        at Object.<anonymous> (/path/to/test.js:30:15)`;
      
      const stackTrace = getStackTrace(error);
      
      expect(stackTrace).toHaveLength(3);
      expect(stackTrace[0]).toEqual({
        function: 'testFunction',
        file: '/path/to/file.js',
        line: 10,
        column: 5
      });
      expect(stackTrace[1]).toEqual({
        function: 'anonymous',
        file: '/path/to/another.js',
        line: 20,
        column: 10
      });
    });
  });

  describe('logError', () => {
    it('should log error with stack trace and context', () => {
      const testError = new Error('Test error');
      testError.code = 'TEST_ERROR';
      testError.statusCode = 400;
      
      const context = {
        userId: '123',
        action: 'test'
      };
      
      // Mock logger to capture the call
      const mockLogger = {
        error: jest.fn()
      };
      
      // Temporarily replace the logger
      const originalLogger = require('../../../utils/logger').logger;
      require('../../../utils/logger').logger = mockLogger;
      
      logError('Test error occurred', testError, context);
      
      expect(mockLogger.error).toHaveBeenCalledWith('Application Error', {
        message: 'Test error occurred',
        error: {
          name: 'Error',
          message: 'Test error',
          code: 'TEST_ERROR',
          statusCode: 400
        },
        stackTrace: expect.any(Array),
        context: {
          userId: '123',
          action: 'test'
        },
        timestamp: expect.any(String)
      });
      
      // Restore original logger
      require('../../../utils/logger').logger = originalLogger;
    });
  });
});
