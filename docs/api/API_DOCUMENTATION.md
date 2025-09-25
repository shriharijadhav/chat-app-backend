# API Documentation

## Overview

This document provides comprehensive API documentation for the Chat App backend. The API follows RESTful principles and uses JWT authentication.

## Base URL

```
Development: http://localhost:8000
Production: https://your-domain.com
```

## Authentication

All protected endpoints require a JWT token in the Authorization header:

```
Authorization: Bearer <jwt_token>
```

## Response Format

### Success Response
```json
{
  "message": "Success message",
  "data": { ... },
  "pagination": { ... } // For paginated endpoints
}
```

### Error Response
```json
{
  "error": "Error message",
  "code": "ERROR_CODE",
  "timestamp": "2024-01-15T10:30:00.000Z",
  "details": [ ... ] // For validation errors (development only)
}
```

### Enhanced Error Response (Development)
```json
{
  "error": "Error message",
  "code": "ERROR_CODE", 
  "timestamp": "2024-01-15T10:30:00.000Z",
  "details": [ ... ],
  "stack": "Error stack trace (development only)"
}
```

## Status Codes

| Code | Description |
|------|-------------|
| 200 | OK |
| 201 | Created |
| 400 | Bad Request |
| 401 | Unauthorized |
| 403 | Forbidden |
| 404 | Not Found |
| 409 | Conflict |
| 500 | Internal Server Error |

## Error Codes

The API uses standardized error codes for better error handling:

| Code | Description | HTTP Status |
|------|-------------|-------------|
| `VALIDATION_ERROR` | Input validation failed | 400 |
| `DUPLICATE_FIELD` | Duplicate field value | 400 |
| `INVALID_ID` | Invalid ID format | 400 |
| `INVALID_TOKEN` | Invalid JWT token | 401 |
| `TOKEN_EXPIRED` | JWT token expired | 401 |
| `NOT_FOUND` | Resource not found | 404 |
| `RATE_LIMIT_EXCEEDED` | Too many requests | 429 |
| `INTERNAL_ERROR` | Internal server error | 500 |

## Enhanced Error Logging

All errors are logged with detailed information including:

- **Stack traces** with exact line numbers and function names
- **Request context** (URL, method, IP, user agent)
- **User information** (if authenticated)
- **Error codes** and status codes
- **Timestamps** for precise error tracking

### Log Files
- `logs/error.log` - Error-level logs with stack traces
- `logs/combined.log` - All application logs
- Structured JSON format for easy parsing

---

## Authentication Endpoints

### POST /api/auth/register

Register a new user account.

**Request Body:**
```json
{
  "name": "John Doe",
  "email": "john@example.com",
  "password": "password123"
}
```

**Response (201):**
```json
{
  "message": "User registered successfully",
  "user": {
    "id": "507f1f77bcf86cd799439011",
    "name": "John Doe",
    "email": "john@example.com",
    "avatar": "",
    "profilePicture": ""
  },
  "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
}
```

**Validation Errors (400):**
```json
{
  "error": "Validation failed",
  "details": [
    "Name must be at least 2 characters long",
    "Password must be at least 6 characters long"
  ]
}
```

### POST /api/auth/login

Authenticate user and return JWT token.

**Request Body:**
```json
{
  "email": "john@example.com",
  "password": "password123"
}
```

**Response (200):**
```json
{
  "message": "Login successful",
  "user": {
    "id": "507f1f77bcf86cd799439011",
    "name": "John Doe",
    "email": "john@example.com",
    "avatar": "",
    "profilePicture": ""
  },
  "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
}
```

**Error (401):**
```json
{
  "error": "Invalid credentials"
}
```

### GET /api/auth/verify

Verify JWT token and return user information.

**Headers:**
```
Authorization: Bearer <jwt_token>
```

**Response (200):**
```json
{
  "valid": true,
  "user": {
    "id": "507f1f77bcf86cd799439011",
    "name": "John Doe",
    "email": "john@example.com",
    "avatar": "",
    "profilePicture": ""
  }
}
```

**Error (401):**
```json
{
  "error": "Invalid token"
}
```

---

## User Endpoints

### GET /api/users

Get all active users (for contacts list).

**Headers:**
```
Authorization: Bearer <jwt_token>
```

**Response (200):**
```json
{
  "users": [
    {
      "id": "507f1f77bcf86cd799439011",
      "name": "John Doe",
      "username": "john.doe",
      "avatar": "",
    "profilePicture": "",
      "status": "online",
      "lastSeen": "2024-01-15T10:30:00.000Z",
      "createdAt": "2024-01-01T00:00:00.000Z"
    }
  ],
  "total": 1
}
```

### GET /api/users/:id

Get user by ID.

**Headers:**
```
Authorization: Bearer <jwt_token>
```

**Response (200):**
```json
{
  "id": "507f1f77bcf86cd799439011",
  "name": "John Doe",
  "username": "john.doe",
  "avatar": "https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?w=150&h=150&fit=crop&crop=face",
  "status": "online",
  "lastSeen": "2024-01-15T10:30:00.000Z",
  "createdAt": "2024-01-01T00:00:00.000Z"
}
```

### PATCH /api/users/:id/status

Update user status.

**Headers:**
```
Authorization: Bearer <jwt_token>
```

**Request Body:**
```json
{
  "status": "away"
}
```

**Valid Status Values:**
- `online`
- `away`
- `busy`
- `offline`

**Response (200):**
```json
{
  "message": "Status updated successfully",
  "user": {
    "id": "507f1f77bcf86cd799439011",
    "name": "John Doe",
    "username": "john.doe",
    "avatar": "",
    "profilePicture": "",
    "status": "away",
    "lastSeen": "2024-01-15T10:30:00.000Z"
  }
}
```

### GET /api/users/search/:query

Search users by name, username, or email.

**Headers:**
```
Authorization: Bearer <jwt_token>
```

**Response (200):**
```json
{
  "users": [
    {
      "id": "507f1f77bcf86cd799439011",
      "name": "John Doe",
      "username": "john.doe",
      "avatar": "",
    "profilePicture": "",
      "status": "online",
      "lastSeen": "2024-01-15T10:30:00.000Z"
    }
  ],
  "total": 1,
  "query": "john"
}
```

---

## Chat Endpoints

### GET /api/chat/rooms

Get all rooms for the authenticated user.

**Headers:**
```
Authorization: Bearer <jwt_token>
```

**Response (200):**
```json
{
  "rooms": [
    {
      "id": "507f1f77bcf86cd799439012",
      "name": "General Chat",
      "description": "Main discussion room",
      "type": "public",
      "participantCount": 5,
      "lastActivity": "2024-01-15T10:30:00.000Z",
      "createdAt": "2024-01-01T00:00:00.000Z"
    }
  ],
  "total": 1
}
```

### GET /api/chat/rooms/:roomId/messages

Get messages for a specific room with pagination.

**Headers:**
```
Authorization: Bearer <jwt_token>
```

**Query Parameters:**
- `page` (optional): Page number (default: 1)
- `limit` (optional): Messages per page (default: 50)

**Response (200):**
```json
{
  "messages": [
    {
      "id": "507f1f77bcf86cd799439015",
      "content": "Hello everyone! 👋",
      "type": "text",
      "sender": {
        "id": "507f1f77bcf86cd799439011",
        "name": "John Doe",
        "username": "john.doe",
        "avatar": "",
    "profilePicture": ""
      },
      "room": "507f1f77bcf86cd799439012",
      "replyTo": null,
      "attachments": [],
      "isEdited": false,
      "editedAt": null,
      "reactions": [
        {
          "user": "507f1f77bcf86cd799439013",
          "emoji": "👍",
          "createdAt": "2024-01-15T10:31:00.000Z"
        }
      ],
      "readBy": [
        {
          "user": "507f1f77bcf86cd799439013",
          "readAt": "2024-01-15T10:31:30.000Z"
        }
      ],
      "createdAt": "2024-01-15T10:30:00.000Z",
      "updatedAt": "2024-01-15T10:30:00.000Z"
    }
  ],
  "room": {
    "id": "507f1f77bcf86cd799439012",
    "name": "General Chat",
    "description": "Main discussion room",
    "type": "public"
  },
  "pagination": {
    "page": 1,
    "limit": 50,
    "total": 1,
    "pages": 1
  }
}
```

### POST /api/chat/rooms/:roomId/messages

Send a message to a room.

**Headers:**
```
Authorization: Bearer <jwt_token>
```

**Request Body:**
```json
{
  "content": "Hello everyone!",
  "type": "text",
  "replyTo": "507f1f77bcf86cd799439014" // Optional
}
```

**Response (201):**
```json
{
  "message": "Message sent successfully",
  "data": {
    "id": "507f1f77bcf86cd799439015",
    "content": "Hello everyone!",
    "type": "text",
    "sender": {
      "id": "507f1f77bcf86cd799439011",
      "name": "John Doe",
      "username": "john.doe",
      "avatar": "",
    "profilePicture": ""
    },
    "room": "507f1f77bcf86cd799439012",
    "replyTo": null,
    "attachments": [],
    "isEdited": false,
    "editedAt": null,
    "reactions": [],
    "readBy": [],
    "createdAt": "2024-01-15T10:30:00.000Z",
    "updatedAt": "2024-01-15T10:30:00.000Z"
  }
}
```

### POST /api/chat/rooms

Create a new room.

**Headers:**
```
Authorization: Bearer <jwt_token>
```

**Request Body:**
```json
{
  "name": "New Room",
  "description": "Room description",
  "type": "public"
}
```

**Response (201):**
```json
{
  "message": "Room created successfully",
  "room": {
    "id": "507f1f77bcf86cd799439012",
    "name": "New Room",
    "description": "Room description",
    "type": "public",
    "participantCount": 1,
    "createdAt": "2024-01-15T10:30:00.000Z"
  }
}
```

### POST /api/chat/rooms/:roomId/join

Join a room.

**Headers:**
```
Authorization: Bearer <jwt_token>
```

**Response (200):**
```json
{
  "message": "Successfully joined room",
  "room": {
    "id": "507f1f77bcf86cd799439012",
    "name": "General Chat",
    "description": "Main discussion room",
    "type": "public",
    "participantCount": 6
  }
}
```

### POST /api/chat/rooms/:roomId/leave

Leave a room.

**Headers:**
```
Authorization: Bearer <jwt_token>
```

**Response (200):**
```json
{
  "message": "Successfully left room",
  "room": {
    "id": "507f1f77bcf86cd799439012",
    "name": "General Chat",
    "participantCount": 5
  }
}
```

---

## Socket.IO Events

### Client to Server Events

#### join
Join the chat with user data.

**Payload:**
```json
{
  "id": "507f1f77bcf86cd799439011",
  "username": "john.doe"
}
```

#### sendMessage
Send a message to all connected users.

**Payload:**
```json
{
  "content": "Hello everyone!",
  "type": "text"
}
```

#### typing
Send typing indicator.

**Payload:**
```json
{
  "isTyping": true
}
```

### Server to Client Events

#### userJoined
Broadcast when a user joins.

**Payload:**
```json
{
  "id": "507f1f77bcf86cd799439011",
  "username": "john.doe"
}
```

#### userLeft
Broadcast when a user leaves.

**Payload:**
```json
{
  "id": "507f1f77bcf86cd799439011",
  "username": "john.doe"
}
```

#### newMessage
Broadcast new message to all users.

**Payload:**
```json
{
  "id": "507f1f77bcf86cd799439015",
  "senderId": "507f1f77bcf86cd799439011",
  "senderName": "John Doe",
  "content": "Hello everyone!",
  "timestamp": "2024-01-15T10:30:00.000Z",
  "type": "text"
}
```

#### userTyping
Broadcast typing indicator.

**Payload:**
```json
{
  "userId": "507f1f77bcf86cd799439011",
  "username": "john.doe",
  "isTyping": true
}
```

#### usersList
Send current connected users list.

**Payload:**
```json
[
  {
    "id": "507f1f77bcf86cd799439011",
    "username": "john.doe",
    "socketId": "socket_123456789"
  }
]
```

---

## Error Handling

### Common Error Responses

#### 400 Bad Request
```json
{
  "error": "Validation failed",
  "details": [
    "Name must be at least 2 characters long",
    "Email is required"
  ]
}
```

#### 401 Unauthorized
```json
{
  "error": "Invalid credentials"
}
```

#### 403 Forbidden
```json
{
  "error": "You are not a participant in this room"
}
```

#### 404 Not Found
```json
{
  "error": "Room not found"
}
```

#### 409 Conflict
```json
{
  "error": "User with this email already exists"
}
```

#### 500 Internal Server Error
```json
{
  "error": "Internal server error"
}
```

## Rate Limiting

API endpoints are rate-limited to prevent abuse:

- **Authentication endpoints:** 5 requests per minute per IP
- **General endpoints:** 100 requests per 15 minutes per user
- **Message endpoints:** 30 requests per minute per user

## Pagination

Paginated endpoints support the following query parameters:

- `page`: Page number (default: 1)
- `limit`: Items per page (default: 50, max: 100)

**Pagination Response:**
```json
{
  "pagination": {
    "page": 1,
    "limit": 50,
    "total": 150,
    "pages": 3
  }
}
```

## WebSocket Connection

### Connection URL
```
ws://localhost:8000/socket.io/
```

### Authentication
Include JWT token in connection query:
```
ws://localhost:8000/socket.io/?token=<jwt_token>
```

### Connection Events
- `connect`: Successful connection
- `disconnect`: Connection lost
- `error`: Connection error
