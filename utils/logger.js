/**
 * Logging Utility
 * Provides structured logging with different levels and formats
 */

const winston = require('winston');
const path = require('path');

// Define log levels
const levels = {
  error: 0,
  warn: 1,
  info: 2,
  http: 3,
  debug: 4
};

// Define colors for each level
const colors = {
  error: 'red',
  warn: 'yellow',
  info: 'green',
  http: 'magenta',
  debug: 'white'
};

// Tell winston that you want to link the colors
winston.addColors(colors);

// Define which level to log based on environment
const level = () => {
  const env = process.env.NODE_ENV || 'development';
  const isDevelopment = env === 'development';
  return isDevelopment ? 'debug' : 'warn';
};

// Define log format
const format = winston.format.combine(
  // Add timestamp
  winston.format.timestamp({ format: 'YYYY-MM-DD HH:mm:ss:ms' }),
  // Add colors
  winston.format.colorize({ all: true }),
  // Define log format
  winston.format.printf(
    (info) => `${info.timestamp} ${info.level}: ${info.message}`
  )
);

// Define transports
const transports = [
  // Console transport
  new winston.transports.Console({
    format: winston.format.combine(
      winston.format.colorize(),
      winston.format.simple()
    )
  }),
  
  // File transport for errors
  new winston.transports.File({
    filename: path.join(process.cwd(), 'logs', 'error.log'),
    level: 'error',
    format: winston.format.combine(
      winston.format.timestamp(),
      winston.format.json()
    )
  }),
  
  // File transport for all logs
  new winston.transports.File({
    filename: path.join(process.cwd(), 'logs', 'combined.log'),
    format: winston.format.combine(
      winston.format.timestamp(),
      winston.format.json()
    )
  })
];

// Create logger instance
const logger = winston.createLogger({
  level: level(),
  levels,
  format,
  transports,
  exitOnError: false
});

// Create logs directory if it doesn't exist
const fs = require('fs');
const logsDir = path.join(process.cwd(), 'logs');
if (!fs.existsSync(logsDir)) {
  fs.mkdirSync(logsDir, { recursive: true });
}

/**
 * Get stack trace information (like Python traceback)
 */
const getStackTrace = (error) => {
  if (!error.stack) return null;
  
  const stackLines = error.stack.split('\n');
  const traceInfo = [];
  
  // Skip the first line (error message) and process stack frames
  for (let i = 1; i < stackLines.length; i++) {
    const line = stackLines[i].trim();
    if (line.startsWith('at ')) {
      // Extract file path and line number
      const match = line.match(/at\s+(.+?)\s+\((.+?):(\d+):(\d+)\)/);
      if (match) {
        const [, functionName, filePath, lineNumber, columnNumber] = match;
        traceInfo.push({
          function: functionName || 'anonymous',
          file: filePath,
          line: parseInt(lineNumber, 10),
          column: parseInt(columnNumber, 10)
        });
      } else {
        // Handle cases without function name
        const simpleMatch = line.match(/at\s+(.+?):(\d+):(\d+)/);
        if (simpleMatch) {
          const [, filePath, lineNumber, columnNumber] = simpleMatch;
          traceInfo.push({
            function: 'anonymous',
            file: filePath,
            line: parseInt(lineNumber, 10),
            column: parseInt(columnNumber, 10)
          });
        }
      }
    }
  }
  
  return traceInfo;
};

/**
 * Enhanced error logging with stack trace
 */
const logError = (message, error, context = {}) => {
  const stackTrace = getStackTrace(error);
  const errorData = {
    message,
    error: {
      name: error.name,
      message: error.message,
      code: error.code,
      statusCode: error.statusCode
    },
    stackTrace,
    context,
    timestamp: new Date().toISOString()
  };
  
  logger.error('Application Error', errorData);
};

/**
 * Log HTTP requests
 */
const logHttpRequest = (req, res, next) => {
  const start = Date.now();
  
  res.on('finish', () => {
    const duration = Date.now() - start;
    const logData = {
      method: req.method,
      url: req.originalUrl,
      status: res.statusCode,
      duration: `${duration}ms`,
      ip: req.ip,
      userAgent: req.get('User-Agent'),
      timestamp: new Date().toISOString()
    };
    
    if (res.statusCode >= 400) {
      logger.error('HTTP Request Error', logData);
    } else {
      logger.http('HTTP Request', logData);
    }
  });
  
  next();
};

/**
 * Log database operations
 */
const logDatabaseOperation = (operation, collection, duration, success = true) => {
  const logData = {
    operation,
    collection,
    duration: `${duration}ms`,
    success
  };
  
  if (success) {
    logger.debug('Database Operation', logData);
  } else {
    logger.error('Database Operation Failed', logData);
  }
};

/**
 * Log authentication events
 */
const logAuthEvent = (event, userId, success = true, details = {}) => {
  const logData = {
    event,
    userId,
    success,
    ...details
  };
  
  if (success) {
    logger.info('Authentication Event', logData);
  } else {
    logger.warn('Authentication Event Failed', logData);
  }
};

/**
 * Log chat events
 */
const logChatEvent = (event, userId, roomId, details = {}) => {
  const logData = {
    event,
    userId,
    roomId,
    ...details
  };
  
  logger.info('Chat Event', logData);
};

/**
 * Log system events
 */
const logSystemEvent = (event, details = {}) => {
  const logData = {
    event,
    ...details
  };
  
  logger.info('System Event', logData);
};

/**
 * Log performance metrics
 */
const logPerformance = (operation, duration, details = {}) => {
  const logData = {
    operation,
    duration: `${duration}ms`,
    ...details
  };
  
  if (duration > 1000) {
    logger.warn('Slow Operation', logData);
  } else {
    logger.debug('Performance Metric', logData);
  }
};

/**
 * Log security events
 */
const logSecurityEvent = (event, severity = 'info', details = {}) => {
  const logData = {
    event,
    severity,
    ...details
  };
  
  switch (severity) {
    case 'critical':
      logger.error('Security Event - Critical', logData);
      break;
    case 'high':
      logger.warn('Security Event - High', logData);
      break;
    case 'medium':
      logger.warn('Security Event - Medium', logData);
      break;
    default:
      logger.info('Security Event', logData);
  }
};

/**
 * Create child logger with context
 */
const createChildLogger = (context) => {
  return logger.child(context);
};

/**
 * Log uncaught exceptions
 */
const logUncaughtException = (error) => {
  logger.error('Uncaught Exception', {
    message: error.message,
    stack: error.stack,
    timestamp: new Date().toISOString()
  });
};

/**
 * Log unhandled promise rejections
 */
const logUnhandledRejection = (reason, promise) => {
  logger.error('Unhandled Promise Rejection', {
    reason: reason.toString(),
    promise: promise.toString(),
    timestamp: new Date().toISOString()
  });
};

module.exports = {
  logger,
  getStackTrace,
  logError,
  logHttpRequest,
  logDatabaseOperation,
  logAuthEvent,
  logChatEvent,
  logSystemEvent,
  logPerformance,
  logSecurityEvent,
  createChildLogger,
  logUncaughtException,
  logUnhandledRejection
};
