# Chat App Backend Server

A production-ready, real-time chat application backend built with Express.js, Socket.IO, and MongoDB. Features comprehensive error handling, security middleware, logging, testing, and deployment configurations.

## Features

### Core Functionality
- **Real-time messaging** with Socket.IO
- **User authentication** with JWT tokens
- **MongoDB database** with Mongoose ODM
- **RESTful API** with comprehensive validation
- **Room-based chat** system with advanced features
- **User status tracking** (online, away, busy, offline)
- **Typing indicators** and real-time presence
- **Message reactions** and read receipts
- **Room management** (create, join, leave, search)

### Production Features
- **Comprehensive error handling** with custom error classes
- **Request validation** using Joi schemas
- **Rate limiting** to prevent abuse
- **Security middleware** (Helmet, CORS, input sanitization)
- **Structured logging** with Winston
- **Health checks** and monitoring endpoints
- **Graceful shutdown** handling
- **Functional programming** patterns (no `this` keyword)
- **Service layer architecture** for clean separation of concerns

### Development Features
- **Unit and integration tests** with Jest
- **Code linting** with ESLint (Airbnb style)
- **Code formatting** with Prettier
- **Comprehensive documentation** with examples
- **Database seeding** for development
- **Hot reloading** with Nodemon

## Prerequisites

- Node.js (v14 or higher)
- npm or yarn
- MongoDB (v4.4 or higher)

## Quick Setup

### Option 1: Automated Setup
```bash
# Run the setup script
./setup.sh
```

### Option 2: Manual Setup

1. **Install dependencies:**
```bash
npm install
```

2. **Create environment file:**
```bash
# Copy the example environment file
cp env.example .env

# Edit the .env file with your configuration
nano .env  # or use your preferred editor
```

3. **Start MongoDB:**
```bash
# Using MongoDB service
sudo systemctl start mongod

# Or using Docker
docker run -d -p 27017:27017 --name mongodb mongo:latest

# Or using Docker Compose (if you have docker-compose.yml)
docker-compose up -d mongodb
```

4. **Seed the database:**
```bash
npm run seed
```

## Environment Variables

### Required Variables

| Variable | Description | Example |
|----------|-------------|---------|
| `PORT` | Server port | `8000` |
| `NODE_ENV` | Environment mode | `development` |
| `MONGODB_URI` | MongoDB connection string | `mongodb://localhost:27017/chat-app` |
| `JWT_SECRET` | JWT signing secret | `your-super-secret-jwt-key` |
| `JWT_EXPIRES_IN` | JWT expiration time | `7d` |
| `FRONTEND_URL` | Frontend URL for CORS | `http://localhost:5173` |
| `SOCKET_CORS_ORIGIN` | Socket.IO CORS origin | `http://localhost:5173` |

### Optional Variables

| Variable | Description | Default |
|----------|-------------|---------|
| `MAX_FILE_SIZE` | Max file upload size | `10485760` (10MB) |
| `ALLOWED_FILE_TYPES` | Allowed file types | `image/jpeg,image/png,image/gif` |
| `UPLOAD_DIR` | Upload directory | `uploads` |
| `LOG_LEVEL` | Logging level | `info` |
| `BCRYPT_SALT_ROUNDS` | Password hashing rounds | `12` |

### Environment File Template

The `env.example` file contains all available environment variables with detailed comments. Copy it to `.env` and update the values:

```bash
cp env.example .env
```

### Security Notes

- **Never commit `.env` files** to version control
- **Use strong, unique secrets** in production
- **Generate JWT secrets** using: `node -e "console.log(require('crypto').randomBytes(64).toString('hex'))"`
- **Update CORS origins** for production deployment

## Running the Server

### Development Mode
```bash
npm run dev
```

### Production Mode
```bash
npm start
```

The server will start on `http://localhost:8000` (or the port specified in your `.env` file).

## API Endpoints

### Authentication (`/api/auth`)

- `POST /api/auth/register` - Register a new user
- `POST /api/auth/login` - Login user
- `GET /api/auth/verify` - Verify JWT token

### Users (`/api/users`)

- `GET /api/users` - Get all users (requires authentication)
- `GET /api/users/:id` - Get user by ID (requires authentication)
- `PATCH /api/users/:id/status` - Update user status (requires authentication)
- `GET /api/users/search/:query` - Search users (requires authentication)

### Chat (`/api/chat`)

- `GET /api/chat/rooms` - Get all chat rooms (requires authentication)
- `GET /api/chat/rooms/:roomId/messages` - Get messages for a room (requires authentication)
- `POST /api/chat/rooms/:roomId/messages` - Send message to room (requires authentication)
- `POST /api/chat/rooms` - Create new room (requires authentication)
- `POST /api/chat/rooms/:roomId/join` - Join a room (requires authentication)
- `POST /api/chat/rooms/:roomId/leave` - Leave a room (requires authentication)

## Socket.IO Events

### Client to Server Events

- `join` - Join the chat with user data
- `sendMessage` - Send a message
- `typing` - Send typing indicator

### Server to Client Events

- `userJoined` - User joined the chat
- `userLeft` - User left the chat
- `newMessage` - New message received
- `userTyping` - User typing indicator
- `usersList` - List of connected users

## Example Usage

### Register a new user
```bash
curl -X POST http://localhost:8000/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{
    "name": "John Doe",
    "email": "john@example.com",
    "password": "password123"
  }'
```

### Login
```bash
curl -X POST http://localhost:8000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{
    "email": "john@example.com",
    "password": "password123"
  }'
```

### Get all users (with authentication)
```bash
curl -X GET http://localhost:8000/api/users \
  -H "Authorization: Bearer YOUR_JWT_TOKEN"
```

## Socket.IO Client Example

```javascript
import io from 'socket.io-client';

const socket = io('http://localhost:8000');

// Join chat
socket.emit('join', {
  id: 'user123',
  username: 'testuser'
});

// Send message
socket.emit('sendMessage', {
  content: 'Hello everyone!',
  type: 'text'
});

// Listen for messages
socket.on('newMessage', (message) => {
  console.log('New message:', message);
});

// Listen for typing indicators
socket.on('userTyping', (data) => {
  console.log(`${data.username} is typing...`);
});
```

## Demo Users

The server comes with some demo users for testing:

- **Username:** demo, **Email:** demo@example.com, **Password:** password
- **Username:** alice, **Email:** alice@example.com, **Password:** password
- **Username:** bob, **Email:** bob@example.com, **Password:** password

## Security Features

- JWT-based authentication
- Password hashing with bcrypt
- CORS protection
- Security headers with Helmet
- Input validation
- Rate limiting (can be added)

## Database Models

### User Model
- **Fields**: name, username, email, password, avatar, status, lastSeen, isActive, socketId
- **Features**: Password hashing, status tracking, unique constraints

### Room Model  
- **Fields**: name, description, type, participants, admins, createdBy, isActive, lastMessage, lastActivity
- **Features**: Participant management, activity tracking, room types (public/private/direct)

### Message Model
- **Fields**: content, type, sender, room, replyTo, attachments, isEdited, isDeleted, reactions, readBy
- **Features**: Message threading, reactions, read receipts, soft deletion, file attachments

## Documentation

Comprehensive documentation is available in the `docs/` directory:

- **[API Documentation](docs/api/API_DOCUMENTATION.md)** - Complete API reference with examples
- **[Database Schema](docs/database/DATABASE_SCHEMA.md)** - Detailed database structure and relationships
- **[Development Guide](docs/development/DEVELOPMENT_GUIDE.md)** - Development practices and guidelines
- **[Deployment Guide](docs/deployment/DEPLOYMENT_GUIDE.md)** - Production deployment instructions

## Testing

```bash
# Run all tests
npm test

# Run tests in watch mode
npm run test:watch

# Run tests with coverage
npm run test:coverage
```

## Code Quality

```bash
# Lint code
npm run lint

# Fix linting issues
npm run lint:fix

# Format code
npm run format

# Check formatting
npm run format:check
```

## Architecture

### Service Layer Pattern
The application uses a service layer pattern with functional programming principles:

- **Models**: Mongoose schemas with validation
- **Services**: Business logic functions (no `this` keyword)
- **Routes**: HTTP request handling
- **Middleware**: Request processing and validation
- **Utils**: Helper functions and utilities

### Key Design Principles
- **Functional Programming**: Pure functions, no side effects, no `this` keyword
- **Separation of Concerns**: Clear boundaries between layers
- **Error Handling**: Comprehensive error management with Python-style stack traces
- **Security First**: Input validation, rate limiting, security headers
- **Production Ready**: Enhanced logging, monitoring, graceful shutdown

## Production Features

- **Functional Programming**: No `this` keyword, pure functions, service layer pattern
- **Enhanced Error Handling**: Python-style stack traces with exact line numbers
- **Comprehensive Logging**: Winston logger with structured JSON logs and multiple transports
- **Request Validation**: Joi schemas for input validation with detailed error messages
- **Rate Limiting**: Protection against abuse and DDoS attacks
- **Security Middleware**: Helmet, CORS, input sanitization, security headers
- **Health Checks**: Monitoring endpoints for uptime and system status
- **Graceful Shutdown**: Proper cleanup on termination signals
- **Database Optimization**: Indexes, connection pooling, query optimization
- **Error Codes**: Standardized error codes for better error handling

## License

ISC
