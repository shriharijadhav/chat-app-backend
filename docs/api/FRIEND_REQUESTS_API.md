# Friend Requests API Documentation

## Overview

The Friend Requests API provides endpoints for managing friend relationships in the chat application. This includes sending friend requests, responding to requests, and managing friendships.

## Base URL
```
http://localhost:8000/api/friends
```

## Authentication

All endpoints require authentication via JWT token in the Authorization header:
```
Authorization: Bearer <jwt_token>
```

## Endpoints

### 1. Send Friend Request

**POST** `/request`

Send a friend request to another user by email.

#### Request Body
```json
{
  "email": "user@example.com",
  "message": "Hey! Would you like to be friends?" // Optional
}
```

#### Request Parameters
| Field | Type | Required | Description |
|-------|------|----------|-------------|
| email | string | Yes | Email address of the user to send request to |
| message | string | No | Optional message (max 500 characters) |

#### Success Response (201 Created)
```json
{
  "success": true,
  "message": "Friend request sent successfully",
  "requestId": "507f1f77bcf86cd799439011",
  "data": {
    "id": "507f1f77bcf86cd799439011",
    "recipientEmail": "user@example.com",
    "message": "Hey! Would you like to be friends?",
    "status": "pending",
    "createdAt": "2024-01-01T10:30:00.000Z"
  }
}
```

#### Error Responses

**400 Bad Request**
```json
{
  "error": "Email is required",
  "code": "MISSING_EMAIL"
}
```

**404 Not Found**
```json
{
  "error": "No user found with the provided email address",
  "code": "USER_NOT_FOUND"
}
```

**409 Conflict**
```json
{
  "error": "Friend request already exists between these users",
  "code": "DUPLICATE_REQUEST"
}
```

### 2. Get Friend Requests

**GET** `/requests`

Get all pending friend requests for the current user.

#### Query Parameters
| Parameter | Type | Default | Description |
|-----------|------|---------|-------------|
| status | string | "pending" | Filter by status: pending, accepted, declined, cancelled |

#### Success Response (200 OK)
```json
{
  "success": true,
  "count": 2,
  "data": [
    {
      "id": "507f1f77bcf86cd799439011",
      "senderId": "507f1f77bcf86cd799439012",
      "senderName": "Alice Johnson",
      "senderEmail": "alice@example.com",
      "senderAvatar": "https://example.com/avatar.jpg",
      "message": "Hey! Would you like to be friends?",
      "status": "pending",
      "createdAt": "2024-01-01T10:30:00.000Z",
      "respondedAt": null
    }
  ]
}
```

### 3. Respond to Friend Request

**PATCH** `/requests/:id`

Accept or decline a friend request.

#### Path Parameters
| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| id | string | Yes | Friend request ID |

#### Request Body
```json
{
  "action": "accept" // or "decline"
}
```

#### Success Response (200 OK)
```json
{
  "success": true,
  "message": "Friend request accepted successfully",
  "data": {
    "id": "507f1f77bcf86cd799439011",
    "status": "accepted",
    "friendshipCreated": true
  }
}
```

#### Error Responses

**404 Not Found**
```json
{
  "error": "Friend request not found or already processed",
  "code": "REQUEST_NOT_FOUND"
}
```

### 4. Get Friends List

**GET** `/`

Get all friends (accepted friend requests).

#### Success Response (200 OK)
```json
{
  "success": true,
  "count": 2,
  "data": [
    {
      "id": "507f1f77bcf86cd799439012",
      "name": "Alice Johnson",
      "email": "alice@example.com",
      "avatar": "https://example.com/avatar.jpg",
      "status": "online",
      "lastSeen": "2024-01-01T12:00:00.000Z",
      "acceptedAt": "2024-01-01T10:30:00.000Z"
    }
  ]
}
```

### 5. Get Sent Friend Requests

**GET** `/sent`

Get all friend requests sent by the current user.

#### Query Parameters
| Parameter | Type | Default | Description |
|-----------|------|---------|-------------|
| status | string | "pending" | Filter by status: pending, accepted, declined, cancelled |

#### Success Response (200 OK)
```json
{
  "success": true,
  "count": 1,
  "data": [
    {
      "id": "507f1f77bcf86cd799439011",
      "recipientId": "507f1f77bcf86cd799439013",
      "recipientName": "Bob Smith",
      "recipientEmail": "bob@example.com",
      "recipientAvatar": "https://example.com/avatar.jpg",
      "message": "Let's connect!",
      "status": "pending",
      "createdAt": "2024-01-01T10:30:00.000Z",
      "respondedAt": null
    }
  ]
}
```

### 6. Cancel Friend Request

**DELETE** `/requests/:id/cancel`

Cancel a sent friend request.

#### Path Parameters
| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| id | string | Yes | Friend request ID |

#### Success Response (200 OK)
```json
{
  "success": true,
  "message": "Friend request cancelled successfully",
  "data": {
    "id": "507f1f77bcf86cd799439011",
    "status": "cancelled"
  }
}
```

### 7. Get Friend Request Statistics

**GET** `/stats`

Get friend request statistics for the current user.

#### Success Response (200 OK)
```json
{
  "success": true,
  "data": {
    "pendingIncoming": 3,
    "pendingSent": 1,
    "totalFriends": 15
  }
}
```

### 8. Check Friendship Status

**GET** `/check/:userId`

Check if the current user is friends with another user.

#### Path Parameters
| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| userId | string | Yes | Other user's ID |

#### Success Response (200 OK)
```json
{
  "success": true,
  "data": {
    "areFriends": true,
    "userId": "507f1f77bcf86cd799439012"
  }
}
```

### 9. Get Friend Request Details

**GET** `/requests/:id`

Get details of a specific friend request.

#### Path Parameters
| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| id | string | Yes | Friend request ID |

#### Success Response (200 OK)
```json
{
  "success": true,
  "data": {
    "id": "507f1f77bcf86cd799439011",
    "sender": {
      "id": "507f1f77bcf86cd799439012",
      "name": "Alice Johnson",
      "email": "alice@example.com",
      "avatar": "https://example.com/avatar.jpg"
    },
    "recipient": {
      "id": "507f1f77bcf86cd799439013",
      "name": "Bob Smith",
      "email": "bob@example.com",
      "avatar": "https://example.com/avatar.jpg"
    },
    "message": "Hey! Would you like to be friends?",
    "status": "pending",
    "createdAt": "2024-01-01T10:30:00.000Z",
    "respondedAt": null,
    "friendshipCreatedAt": null
  }
}
```

## Status Codes

| Status | Description |
|--------|-------------|
| 200 | OK - Request successful |
| 201 | Created - Resource created successfully |
| 400 | Bad Request - Invalid input |
| 401 | Unauthorized - Missing or invalid token |
| 403 | Forbidden - Invalid or expired token |
| 404 | Not Found - Resource not found |
| 409 | Conflict - Resource already exists |
| 500 | Internal Server Error - Server error |

## Error Codes

| Code | Description |
|------|-------------|
| MISSING_TOKEN | Access token required |
| INVALID_TOKEN | Invalid or expired token |
| MISSING_EMAIL | Email is required |
| INVALID_EMAIL_FORMAT | Invalid email format |
| MESSAGE_TOO_LONG | Message exceeds 500 characters |
| USER_NOT_FOUND | No user found with email |
| SELF_REQUEST | Cannot send request to yourself |
| DUPLICATE_REQUEST | Friend request already exists |
| ALREADY_FRIENDS | Users are already friends |
| MISSING_REQUEST_ID | Friend request ID required |
| INVALID_ACTION | Invalid action (accept/decline) |
| REQUEST_NOT_FOUND | Friend request not found |
| INVALID_STATUS | Invalid status parameter |
| MISSING_USER_ID | User ID required |
| INTERNAL_ERROR | Internal server error |

## Request Statuses

| Status | Description |
|--------|-------------|
| pending | Waiting for response |
| accepted | Friendship created |
| declined | Request rejected |
| cancelled | Request cancelled by sender |

## Rate Limiting

All endpoints are subject to rate limiting:
- **Limit**: 100 requests per 15 minutes per IP
- **Headers**: Rate limit information is included in response headers

## Examples

### Send a Friend Request
```bash
curl -X POST http://localhost:8000/api/friends/request \
  -H "Authorization: Bearer <token>" \
  -H "Content-Type: application/json" \
  -d '{
    "email": "friend@example.com",
    "message": "Hey! Would you like to be friends?"
  }'
```

### Accept a Friend Request
```bash
curl -X PATCH http://localhost:8000/api/friends/requests/507f1f77bcf86cd799439011 \
  -H "Authorization: Bearer <token>" \
  -H "Content-Type: application/json" \
  -d '{
    "action": "accept"
  }'
```

### Get Pending Friend Requests
```bash
curl -X GET http://localhost:8000/api/friends/requests \
  -H "Authorization: Bearer <token>"
```

### Get Friends List
```bash
curl -X GET http://localhost:8000/api/friends \
  -H "Authorization: Bearer <token>"
```

## Database Schema

### FriendRequest Model
```javascript
{
  _id: ObjectId,
  sender: ObjectId (ref: User),
  recipient: ObjectId (ref: User),
  status: String (enum: ['pending', 'accepted', 'declined', 'cancelled']),
  message: String (max 500 chars),
  respondedAt: Date,
  cancelledAt: Date,
  friendshipCreatedAt: Date,
  createdAt: Date,
  updatedAt: Date
}
```

### Indexes
- `{ sender: 1, recipient: 1 }` - Unique compound index
- `{ recipient: 1, status: 1 }` - For querying requests by recipient
- `{ sender: 1, status: 1 }` - For querying sent requests
- `{ status: 1, createdAt: -1 }` - For sorting by status and date

## Security Considerations

1. **Authentication**: All endpoints require valid JWT tokens
2. **Authorization**: Users can only access their own friend requests
3. **Input Validation**: All inputs are validated and sanitized
4. **Rate Limiting**: Prevents abuse and spam
5. **Error Handling**: Secure error messages without sensitive information
6. **Data Sanitization**: User data is sanitized before storage

## Performance Considerations

1. **Database Indexes**: Optimized queries with proper indexing
2. **Population**: Efficient population of related user data
3. **Pagination**: Ready for pagination implementation
4. **Caching**: Ready for Redis caching integration
5. **Connection Pooling**: MongoDB connection pooling configured

## Future Enhancements

1. **Pagination**: Add pagination for large result sets
2. **Caching**: Implement Redis caching for frequently accessed data
3. **Real-time Updates**: WebSocket notifications for friend requests
4. **Bulk Operations**: Support for bulk friend request operations
5. **Advanced Filtering**: More sophisticated filtering options
6. **Analytics**: Friend request analytics and insights
