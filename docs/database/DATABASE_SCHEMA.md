# Database Schema Documentation

## Overview

This document describes the MongoDB database schema for the Chat App backend. The application uses Mongoose ODM with three main collections: Users, Rooms, and Messages.

## Collections

### 1. Users Collection

**Collection Name:** `users`

**Purpose:** Store user account information, authentication data, and user status.

#### Schema Fields

| Field | Type | Required | Description | Validation |
|-------|------|----------|-------------|------------|
| `name` | String | Yes | User's full name | 2-50 characters |
| `username` | String | Yes | Unique username | 3-30 characters, alphanumeric + dots/underscores |
| `email` | String | Yes | User's email address | Valid email format, unique |
| `password` | String | Yes | Hashed password | Min 6 characters, bcrypt hashed |
| `avatar` | String | No | Avatar URL or empty string | Empty string by default |
| `profilePicture` | String | No | Profile picture URL | Empty string by default |
| `status` | String | No | Online status | Enum: online, away, busy, offline |
| `lastSeen` | Date | No | Last activity timestamp | Auto-updated |
| `isActive` | Boolean | No | Account status | Default: true |
| `socketId` | String | No | Current socket connection ID | For real-time features |
| `createdAt` | Date | Auto | Account creation timestamp | Auto-generated |
| `updatedAt` | Date | Auto | Last update timestamp | Auto-generated |

#### Indexes

```javascript
// Performance indexes
{ email: 1 }           // Unique index for login
{ username: 1 }        // Unique index for username lookup
{ status: 1 }          // For filtering online users
{ lastSeen: -1 }       // For sorting by activity
```

#### Example Document

```json
{
  "_id": "507f1f77bcf86cd799439011",
  "name": "John Doe",
  "username": "john.doe",
  "email": "john@example.com",
  "password": "$2a$12$LQv3c1yqBWVHxkd0LHAkCOYz6TtxMQJqhN8/LewdBPj4j4j4j4j4j4",
  "avatar": "",
  "profilePicture": "",
  "status": "online",
  "lastSeen": "2024-01-15T10:30:00.000Z",
  "isActive": true,
  "socketId": "socket_123456789",
  "createdAt": "2024-01-01T00:00:00.000Z",
  "updatedAt": "2024-01-15T10:30:00.000Z"
}
```

### 2. Rooms Collection

**Collection Name:** `rooms`

**Purpose:** Store chat room information, participants, and room metadata.

#### Schema Fields

| Field | Type | Required | Description | Validation |
|-------|------|----------|-------------|------------|
| `name` | String | Yes | Room name | 2-50 characters |
| `description` | String | No | Room description | Max 200 characters |
| `type` | String | No | Room type | Enum: public, private, direct |
| `participants` | Array[ObjectId] | Yes | User IDs in room | References to users collection |
| `admins` | Array[ObjectId] | No | Admin user IDs | References to users collection |
| `createdBy` | ObjectId | Yes | Room creator | References to users collection |
| `isActive` | Boolean | No | Room status | Default: true |
| `lastMessage` | ObjectId | No | Last message ID | References to messages collection |
| `lastActivity` | Date | No | Last activity timestamp | Auto-updated |
| `createdAt` | Date | Auto | Room creation timestamp | Auto-generated |
| `updatedAt` | Date | Auto | Last update timestamp | Auto-generated |

#### Indexes

```javascript
// Performance indexes
{ name: 1 }                    // For room name searches
{ participants: 1 }            // For finding user rooms
{ type: 1 }                    // For filtering room types
{ lastActivity: -1 }           // For sorting by activity
{ "participants": 1, "type": 1 } // Compound index for direct messages
```

#### Example Document

```json
{
  "_id": "507f1f77bcf86cd799439012",
  "name": "General Chat",
  "description": "Main discussion room for everyone",
  "type": "public",
  "participants": [
    "507f1f77bcf86cd799439011",
    "507f1f77bcf86cd799439013",
    "507f1f77bcf86cd799439014"
  ],
  "admins": ["507f1f77bcf86cd799439011"],
  "createdBy": "507f1f77bcf86cd799439011",
  "isActive": true,
  "lastMessage": "507f1f77bcf86cd799439015",
  "lastActivity": "2024-01-15T10:30:00.000Z",
  "createdAt": "2024-01-01T00:00:00.000Z",
  "updatedAt": "2024-01-15T10:30:00.000Z"
}
```

### 3. Messages Collection

**Collection Name:** `messages`

**Purpose:** Store chat messages, reactions, read receipts, and message metadata.

#### Schema Fields

| Field | Type | Required | Description | Validation |
|-------|------|----------|-------------|------------|
| `content` | String | Yes | Message content | Max 1000 characters |
| `type` | String | No | Message type | Enum: text, image, file, system |
| `sender` | ObjectId | Yes | Message sender | References to users collection |
| `room` | ObjectId | Yes | Room ID | References to rooms collection |
| `replyTo` | ObjectId | No | Replied message ID | References to messages collection |
| `attachments` | Array | No | File attachments | Array of attachment objects |
| `isEdited` | Boolean | No | Edit status | Default: false |
| `editedAt` | Date | No | Edit timestamp | Set when edited |
| `isDeleted` | Boolean | No | Deletion status | Default: false |
| `deletedAt` | Date | No | Deletion timestamp | Set when deleted |
| `reactions` | Array | No | Message reactions | Array of reaction objects |
| `readBy` | Array | No | Read receipts | Array of read objects |
| `createdAt` | Date | Auto | Message timestamp | Auto-generated |
| `updatedAt` | Date | Auto | Last update timestamp | Auto-generated |

#### Sub-documents

**Attachment Object:**
```javascript
{
  filename: String,      // Stored filename
  originalName: String,  // Original filename
  mimeType: String,      // File MIME type
  size: Number,          // File size in bytes
  url: String           // File URL
}
```

**Reaction Object:**
```javascript
{
  user: ObjectId,        // User who reacted
  emoji: String,         // Reaction emoji
  createdAt: Date       // Reaction timestamp
}
```

**Read Object:**
```javascript
{
  user: ObjectId,        // User who read
  readAt: Date          // Read timestamp
}
```

#### Indexes

```javascript
// Performance indexes
{ room: 1, createdAt: -1 }  // For room message queries
{ sender: 1 }               // For user message queries
{ type: 1 }                 // For message type filtering
{ isDeleted: 1 }            // For filtering deleted messages
{ "room": 1, "isDeleted": 1, "createdAt": -1 } // Compound index
```

#### Example Document

```json
{
  "_id": "507f1f77bcf86cd799439015",
  "content": "Hello everyone! 👋",
  "type": "text",
  "sender": "507f1f77bcf86cd799439011",
  "room": "507f1f77bcf86cd799439012",
  "replyTo": null,
  "attachments": [],
  "isEdited": false,
  "editedAt": null,
  "isDeleted": false,
  "deletedAt": null,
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
```

## Relationships

### User ↔ Room (Many-to-Many)
- Users can be in multiple rooms
- Rooms can have multiple users
- Relationship stored in `rooms.participants` array

### User ↔ Message (One-to-Many)
- Users can send multiple messages
- Each message has one sender
- Relationship via `messages.sender` field

### Room ↔ Message (One-to-Many)
- Rooms can have multiple messages
- Each message belongs to one room
- Relationship via `messages.room` field

### Message ↔ Message (Self-Reference)
- Messages can reply to other messages
- Relationship via `messages.replyTo` field

## Data Integrity

### Constraints
- **Unique Constraints:** email, username
- **Required Fields:** name, username, email, password, sender, room, content
- **Enum Constraints:** status, type, room type
- **Length Constraints:** Various field length limits

### Validation Rules
- Email format validation
- Username format validation (alphanumeric + dots/underscores)
- Password minimum length (6 characters)
- Message content maximum length (1000 characters)
- Room name length (2-50 characters)

## Performance Considerations

### Indexing Strategy
- Primary indexes on frequently queried fields
- Compound indexes for complex queries
- Sparse indexes for optional fields

### Query Optimization
- Use projection to limit returned fields
- Implement pagination for large result sets
- Use aggregation pipelines for complex queries

### Data Archiving
- Consider archiving old messages
- Implement soft deletion for data recovery
- Use TTL indexes for temporary data

## Migration Notes

### Version 1.0.0
- Initial schema implementation
- Basic user, room, and message collections
- Core functionality indexes

### Future Versions
- Message threading improvements
- File attachment enhancements
- Advanced search capabilities
- Analytics and reporting features
