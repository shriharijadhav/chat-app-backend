# Development Guide

## Overview

This guide provides comprehensive information for developers working on the Chat App backend. It covers setup, development practices, testing, and deployment.

## Prerequisites

### Required Software
- **Node.js** (v16 or higher)
- **npm** (v8 or higher)
- **MongoDB** (v4.4 or higher)
- **Git**

### Recommended Tools
- **VS Code** with extensions:
  - ESLint
  - Prettier
  - MongoDB for VS Code
  - REST Client
- **Postman** or **Insomnia** for API testing
- **MongoDB Compass** for database management

## Project Structure

```
chat-app-backend/
├── config/                 # Configuration files
│   └── database.js        # Database connection
├── docs/                  # Documentation
│   ├── api/              # API documentation
│   ├── database/         # Database documentation
│   ├── deployment/       # Deployment guides
│   └── development/      # Development guides
├── middleware/            # Custom middleware
│   ├── auth.js          # Authentication middleware
│   ├── errorHandler.js  # Error handling middleware
│   └── validation.js    # Request validation middleware
├── models/               # Database models
│   ├── User.js          # User model and service
│   ├── Room.js          # Room model and service
│   └── Message.js       # Message model and service
├── routes/               # API routes
│   ├── auth.js          # Authentication routes
│   ├── users.js         # User management routes
│   └── chat.js          # Chat functionality routes
├── scripts/              # Utility scripts
│   └── seed.js          # Database seeding script
├── tests/                # Test files
│   ├── unit/            # Unit tests
│   ├── integration/     # Integration tests
│   └── fixtures/        # Test data
├── utils/                # Utility functions
│   ├── logger.js        # Logging utilities
│   ├── validators.js    # Validation utilities
│   └── helpers.js       # Helper functions
├── .env.example         # Environment variables template
├── .gitignore           # Git ignore rules
├── index.js             # Main application file
├── package.json         # Dependencies and scripts
└── README.md            # Project documentation
```

## Development Setup

### 1. Clone and Install
```bash
git clone <repository-url>
cd chat-app-backend
npm install
```

### 2. Environment Configuration
```bash
cp .env.example .env
# Edit .env with your configuration
```

### 3. Database Setup
```bash
# Start MongoDB
sudo systemctl start mongod
# Or using Docker
docker run -d -p 27017:27017 --name mongodb mongo:latest

# Seed the database
npm run seed
```

### 4. Start Development Server
```bash
npm run dev
```

## Development Practices

### Code Style

#### ESLint Configuration
The project uses ESLint with the following rules:
- **Airbnb JavaScript Style Guide**
- **Node.js specific rules**
- **Async/await preferred over callbacks**
- **No console.log in production code**

#### Prettier Configuration
```json
{
  "semi": true,
  "trailingComma": "es5",
  "singleQuote": true,
  "printWidth": 80,
  "tabWidth": 2
}
```

### Naming Conventions

#### Files and Directories
- **Files:** camelCase (e.g., `userService.js`)
- **Directories:** lowercase (e.g., `middleware/`)
- **Models:** PascalCase (e.g., `User.js`)

#### Variables and Functions
- **Variables:** camelCase (e.g., `userName`)
- **Functions:** camelCase (e.g., `getUserById`)
- **Constants:** UPPER_SNAKE_CASE (e.g., `JWT_SECRET`)
- **Private functions:** underscore prefix (e.g., `_validateUser`)

### Error Handling

#### Functional Error Creation
The application uses functional programming principles for error handling, avoiding the `this` keyword:

```javascript
// Functional approach (no this keyword)
const createAppError = (message, statusCode, code = null) => {
  const error = new Error(message);
  
  // Add properties to error object
  error.statusCode = statusCode;
  error.status = `${statusCode}`.startsWith('4') ? 'fail' : 'error';
  error.isOperational = true;
  error.code = code;
  
  // Capture stack trace
  Error.captureStackTrace(error, createAppError);
  
  return error;
};

// Usage
const validationError = createAppError('Invalid input data', 400, 'VALIDATION_ERROR');
```

#### Enhanced Error Logging with Stack Traces
The application provides Python-style stack traces for better debugging:

```javascript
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
    stackTrace,  // Python-style traceback
    context,     // Additional context
    timestamp: new Date().toISOString()
  };
  
  logger.error('Application Error', errorData);
};
```

#### Stack Trace Information
Each error log includes detailed stack trace information:

```json
{
  "stackTrace": [
    {
      "function": "functionC",
      "file": "/path/to/file.js",
      "line": 24,
      "column": 17
    },
    {
      "function": "functionB", 
      "file": "/path/to/file.js",
      "line": 20,
      "column": 3
    }
  ]
}
```

#### Error Response Format
```javascript
// Standard error response
{
  "error": "Error message",
  "details": ["Additional error details"],
  "code": "ERROR_CODE",
  "timestamp": "2024-01-15T10:30:00.000Z"
}
```

#### Error Handling Middleware
```javascript
const errorHandler = (err, req, res, next) => {
  err.statusCode = err.statusCode || 500;
  err.status = err.status || 'error';

  // Enhanced error logging with stack trace
  const context = {
    url: req.originalUrl,
    method: req.method,
    ip: req.ip,
    userAgent: req.get('User-Agent'),
    userId: req.user?.userId || null
  };
  
  logError('Application Error Occurred', err, context);

  if (process.env.NODE_ENV === 'development') {
    sendErrorDev(err, res);
  } else {
    // Handle specific error types and send production response
    sendErrorProd(err, res);
  }
};
```

### Logging

#### Winston Logger Configuration
The application uses Winston for structured logging with multiple transports:

```javascript
const winston = require('winston');

const logger = winston.createLogger({
  level: process.env.NODE_ENV === 'development' ? 'debug' : 'warn',
  levels: {
    error: 0,
    warn: 1,
    info: 2,
    http: 3,
    debug: 4
  },
  format: winston.format.combine(
    winston.format.timestamp({ format: 'YYYY-MM-DD HH:mm:ss:ms' }),
    winston.format.colorize({ all: true }),
    winston.format.printf(
      (info) => `${info.timestamp} ${info.level}: ${info.message}`
    )
  ),
  transports: [
    new winston.transports.Console(),
    new winston.transports.File({ filename: 'logs/error.log', level: 'error' }),
    new winston.transports.File({ filename: 'logs/combined.log' })
  ]
});
```

#### Log Levels
- **error:** System errors, exceptions with stack traces
- **warn:** Warning conditions, security events
- **info:** General information, system events
- **http:** HTTP request/response logging
- **debug:** Debug information (development only)

#### Enhanced Error Logging
```javascript
// Enhanced error logging with stack traces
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
    stackTrace,  // Python-style traceback
    context,     // Additional context
    timestamp: new Date().toISOString()
  };
  
  logger.error('Application Error', errorData);
};

// Usage
logError('Database operation failed', dbError, {
  operation: 'user.create',
  userId: 'user123',
  database: 'chat-app'
});
```

#### Logging Best Practices
```javascript
// Good logging with context
logger.info('User registered successfully', { 
  userId: user._id, 
  email: user.email,
  timestamp: new Date().toISOString()
});

logger.error('Database connection failed', { 
  error: err.message,
  stack: err.stack,
  operation: 'connect'
});

// Bad logging
console.log('User registered'); // Don't use console.log
logger.info('Something happened'); // Too vague
```

#### Specialized Logging Functions
```javascript
// HTTP request logging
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

// Database operation logging
const logDatabaseOperation = (operation, collection, duration, success = true) => {
  const logData = {
    operation,
    collection,
    duration: `${duration}ms`,
    success,
    timestamp: new Date().toISOString()
  };
  
  if (success) {
    logger.debug('Database Operation', logData);
  } else {
    logger.error('Database Operation Failed', logData);
  }
};
```

### Functional Programming Principles

#### No `this` Keyword Usage
The application follows functional programming principles and avoids the `this` keyword:

```javascript
// Avoid class-based approach with this
class UserService {
  constructor() {
    this.users = [];
  }
  
  createUser(userData) {
    this.users.push(userData); // Using this keyword
    return userData;
  }
}

// Use functional approach
const userService = {
  createUser: async (userData) => {
    const user = new User(userData);
    return await user.save();
  },
  
  findByEmail: async (email) => {
    return await User.findOne({ email });
  },
  
  getUserProfile: (user) => {
    return {
      id: user._id,
      name: user.name,
      email: user.email,
      // Exclude sensitive data
    };
  }
};
```

#### Pure Functions
All service functions are pure functions with no side effects:

```javascript
// Pure function - no side effects
const sanitizeUserData = (user) => {
  return {
    id: user._id,
    name: user.name,
    email: user.email,
    avatar: user.avatar,
    status: user.status,
    lastSeen: user.lastSeen,
    createdAt: user.createdAt
  };
};

// Pure function - predictable output
const generateUsername = (name) => {
  return name.toLowerCase()
    .replace(/[^a-z0-9\s]/g, '')
    .replace(/\s+/g, '.')
    .substring(0, 30);
};
```

#### Functional Error Handling
Error creation uses functional approach:

```javascript
// Functional error creation
const createAppError = (message, statusCode, code = null) => {
  const error = new Error(message);
  error.statusCode = statusCode;
  error.status = `${statusCode}`.startsWith('4') ? 'fail' : 'error';
  error.isOperational = true;
  error.code = code;
  Error.captureStackTrace(error, createAppError);
  return error;
};

// Usage in routes
const handleValidationError = (err) => {
  const errors = Object.values(err.errors).map(el => el.message);
  const message = `Invalid input data: ${errors.join('. ')}`;
  return createAppError(message, 400, 'VALIDATION_ERROR');
};
```

### Database Operations

#### Service Layer Pattern
All database operations should go through service functions:

```javascript
// Good - Using service
const user = await userService.findById(userId);

// Bad - Direct model access
const user = await User.findById(userId);
```

#### Transaction Handling
```javascript
const session = await mongoose.startSession();
try {
  await session.withTransaction(async () => {
    await userService.createUser(userData, { session });
    await roomService.createRoom(roomData, { session });
  });
} finally {
  await session.endSession();
}
```

### API Design

#### RESTful Endpoints
- **GET** `/api/users` - List resources
- **GET** `/api/users/:id` - Get specific resource
- **POST** `/api/users` - Create resource
- **PUT** `/api/users/:id` - Update entire resource
- **PATCH** `/api/users/:id` - Partial update
- **DELETE** `/api/users/:id` - Delete resource

#### Response Format
```javascript
// Success response
{
  "message": "Operation successful",
  "data": { ... },
  "pagination": { ... } // For paginated endpoints
}

// Error response
{
  "error": "Error message",
  "details": [ ... ]
}
```

### Security Best Practices

#### Input Validation
```javascript
const validateUser = (userData) => {
  const errors = [];
  
  if (!userData.name || userData.name.length < 2) {
    errors.push('Name must be at least 2 characters long');
  }
  
  if (!userData.email || !isValidEmail(userData.email)) {
    errors.push('Valid email is required');
  }
  
  return errors;
};
```

#### Password Security
```javascript
// Password hashing
const saltRounds = parseInt(process.env.BCRYPT_SALT_ROUNDS) || 12;
const hashedPassword = await bcrypt.hash(password, saltRounds);

// Password validation
const isValidPassword = await bcrypt.compare(candidatePassword, hashedPassword);
```

#### JWT Security
```javascript
// Token generation
const token = jwt.sign(
  { userId: user._id, username: user.username },
  process.env.JWT_SECRET,
  { expiresIn: process.env.JWT_EXPIRES_IN }
);

// Token verification
const decoded = jwt.verify(token, process.env.JWT_SECRET);
```

## Testing

### Test Structure
```
tests/
├── unit/                 # Unit tests
│   ├── models/          # Model tests
│   ├── services/        # Service tests
│   └── utils/           # Utility tests
├── integration/         # Integration tests
│   ├── auth.test.js     # Authentication tests
│   ├── users.test.js    # User API tests
│   └── chat.test.js     # Chat API tests
└── fixtures/            # Test data
    ├── users.json       # User test data
    └── rooms.json       # Room test data
```

### Running Tests
```bash
# Run all tests
npm test

# Run specific test file
npm test -- tests/unit/models/User.test.js

# Run tests with coverage
npm run test:coverage

# Run tests in watch mode
npm run test:watch
```

### Test Examples

#### Unit Test
```javascript
describe('User Service', () => {
  describe('createUser', () => {
    it('should create a new user with valid data', async () => {
      const userData = {
        name: 'John Doe',
        email: 'john@example.com',
        password: 'password123'
      };
      
      const user = await userService.createUser(userData);
      
      expect(user).toBeDefined();
      expect(user.name).toBe(userData.name);
      expect(user.email).toBe(userData.email);
      expect(user.password).not.toBe(userData.password); // Should be hashed
    });
  });
});
```

#### Integration Test
```javascript
describe('POST /api/auth/register', () => {
  it('should register a new user', async () => {
    const userData = {
      name: 'John Doe',
      email: 'john@example.com',
      password: 'password123'
    };
    
    const response = await request(app)
      .post('/api/auth/register')
      .send(userData)
      .expect(201);
    
    expect(response.body.user).toBeDefined();
    expect(response.body.token).toBeDefined();
  });
});
```

## Debugging

### Development Tools

#### VS Code Debug Configuration
```json
{
  "version": "0.2.0",
  "configurations": [
    {
      "name": "Debug Backend",
      "type": "node",
      "request": "launch",
      "program": "${workspaceFolder}/index.js",
      "env": {
        "NODE_ENV": "development"
      },
      "console": "integratedTerminal"
    }
  ]
}
```

#### Debugging Tips
```javascript
// Use debugger statements
const user = await userService.findById(userId);
debugger; // Execution will pause here

// Use logger for debugging
logger.debug('User data:', { user: user.toObject() });

// Use console.log only in development
if (process.env.NODE_ENV === 'development') {
  console.log('Debug info:', data);
}
```

### Common Issues

#### Database Connection Issues
```javascript
// Check MongoDB connection
mongoose.connection.on('connected', () => {
  logger.info('MongoDB connected successfully');
});

mongoose.connection.on('error', (err) => {
  logger.error('MongoDB connection error:', err);
});
```

#### Memory Leaks
```javascript
// Proper cleanup
process.on('SIGINT', async () => {
  logger.info('Shutting down gracefully...');
  await mongoose.connection.close();
  process.exit(0);
});
```

## Performance Optimization

### Database Optimization
- **Use indexes** for frequently queried fields
- **Implement pagination** for large datasets
- **Use projection** to limit returned fields
- **Optimize queries** with aggregation pipelines

### Caching
```javascript
// Redis caching example
const cacheKey = `user:${userId}`;
let user = await redis.get(cacheKey);

if (!user) {
  user = await userService.findById(userId);
  await redis.setex(cacheKey, 3600, JSON.stringify(user)); // Cache for 1 hour
}
```

### Monitoring
```javascript
// Performance monitoring
const startTime = Date.now();
await someOperation();
const duration = Date.now() - startTime;
logger.info('Operation completed', { duration: `${duration}ms` });
```

## Deployment

### Environment-Specific Configuration
```javascript
const config = {
  development: {
    port: 8000,
    mongoUri: 'mongodb://localhost:27017/chat-app-dev',
    logLevel: 'debug'
  },
  production: {
    port: process.env.PORT || 8000,
    mongoUri: process.env.MONGODB_URI,
    logLevel: 'info'
  }
};
```

### Health Checks
```javascript
app.get('/health', (req, res) => {
  res.json({
    status: 'healthy',
    timestamp: new Date().toISOString(),
    uptime: process.uptime(),
    memory: process.memoryUsage()
  });
});
```

## Contributing

### Git Workflow
1. **Create feature branch:** `git checkout -b feature/new-feature`
2. **Make changes** following coding standards
3. **Write tests** for new functionality
4. **Run tests:** `npm test`
5. **Commit changes:** `git commit -m "feat: add new feature"`
6. **Push branch:** `git push origin feature/new-feature`
7. **Create pull request**

### Commit Message Format
```
type(scope): description

feat(auth): add JWT token refresh
fix(chat): resolve message ordering issue
docs(api): update authentication endpoints
test(users): add user service unit tests
```

### Code Review Checklist
- [ ] Code follows style guidelines
- [ ] Tests are included and passing
- [ ] Documentation is updated
- [ ] No console.log statements
- [ ] Error handling is proper
- [ ] Security considerations addressed
- [ ] Performance impact considered
