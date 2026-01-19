# Message & Conversation Model Documentation

## Overview
Message model farmers aur sellers ke beech communication ko represent karta hai. Conversation model related messages ko group karta hai. Yeh system complaints, return requests, aur general inquiries handle karta hai.

## MongoDB Schema

### Conversation Schema

```javascript
{
  _id: ObjectId,                    // MongoDB auto-generated ID
  participants: [ObjectId],          // Array of User IDs (farmer and seller) - indexed
  farmerId: ObjectId,               // Reference to User (farmer) - indexed
  sellerId: ObjectId,               // Reference to User (seller) - indexed
  
  // Conversation Metadata
  type: String,                     // 'general' | 'order' | 'return' | 'complaint'
  orderId: ObjectId,                // Reference to Order (if type is order-related)
  subject: String,                  // Conversation subject/title
  
  // Last Message Info
  lastMessage: String,              // Last message text preview
  lastMessageAt: Date,               // Last message timestamp - indexed
  lastMessageBy: ObjectId,          // User ID who sent last message
  
  // Unread Tracking
  unreadCount: {                    // Unread count per participant
    farmer: Number,                 // Unread messages for farmer (default: 0)
    seller: Number                  // Unread messages for seller (default: 0)
  },
  
  // Status
  status: String,                   // 'active' | 'archived' | 'closed'
  isArchived: Boolean,              // Archive flag (default: false)
  
  // Metadata
  createdAt: Date,                 // Conversation creation timestamp
  updatedAt: Date,                  // Last update timestamp
  closedAt: Date                    // Conversation close timestamp
}
```

### Message Schema

```javascript
{
  _id: ObjectId,                    // MongoDB auto-generated ID
  conversationId: ObjectId,         // Reference to Conversation - required, indexed
  senderId: ObjectId,               // Reference to User (sender) - required, indexed
  receiverId: ObjectId,             // Reference to User (receiver) - required
  
  // Message Content
  text: String,                     // Message text (required)
  type: String,                     // 'text' | 'image' | 'file' | 'system'
  attachments: [{
    url: String,                    // Attachment URL
    type: String,                   // 'image' | 'document' | 'other'
    name: String                    // Original filename
  }],
  
  // Message Status
  isRead: Boolean,                  // Read status (default: false)
  readAt: Date,                     // Read timestamp
  isDelivered: Boolean,             // Delivery status (default: true)
  deliveredAt: Date,                // Delivery timestamp
  
  // System Messages
  isSystem: Boolean,                // System-generated message (default: false)
  systemType: String,               // 'order_placed' | 'order_delivered' | 'return_requested' | etc.
  
  // Metadata
  createdAt: Date,                 // Message creation timestamp - indexed
  updatedAt: Date,                  // Last update timestamp
  deletedAt: Date                   // Soft delete timestamp
}
```

## Indexes

```javascript
// Conversation indexes
db.conversations.createIndex({ farmerId: 1 })
db.conversations.createIndex({ sellerId: 1 })
db.conversations.createIndex({ orderId: 1 })
db.conversations.createIndex({ type: 1 })
db.conversations.createIndex({ lastMessageAt: -1 })
db.conversations.createIndex({ status: 1 })
db.conversations.createIndex({ farmerId: 1, sellerId: 1 })

// Message indexes
db.messages.createIndex({ conversationId: 1 })
db.messages.createIndex({ senderId: 1 })
db.messages.createIndex({ receiverId: 1 })
db.messages.createIndex({ createdAt: -1 })
db.messages.createIndex({ conversationId: 1, createdAt: -1 })
db.messages.createIndex({ isRead: 1 })
```

## Model Methods (Mongoose)

### Conversation Methods

#### `findByUser(userId)`
```javascript
// Find all conversations for a user
Conversation.findByUser('507f1f77bcf86cd799439010')
```

#### `findByOrder(orderId)`
```javascript
// Find conversation related to order
Conversation.findByOrder('507f1f77bcf86cd799439020')
```

#### `createOrGet(farmerId, sellerId, type, orderId)`
```javascript
// Get existing conversation or create new
const conv = await Conversation.createOrGet(farmerId, sellerId, 'order', orderId)
```

### Message Methods

#### `findByConversation(conversationId, page, limit)`
```javascript
// Find messages in conversation
Message.findByConversation('507f1f77bcf86cd799439025', 1, 20)
```

#### `markAsRead(conversationId, userId)`
```javascript
// Mark messages as read
await Message.markAsRead('507f1f77bcf86cd799439025', '507f1f77bcf86cd799439010')
```

## API Endpoints

### Conversation Endpoints

#### `GET /api/conversations`
**Headers:** `Authorization: Bearer <token>`

**Query Parameters:**
- `type`: Filter by type (general, order, return, complaint)
- `status`: Filter by status (active, archived, closed)

**Response:**
```json
{
  "success": true,
  "conversations": [
    {
      "_id": "507f1f77bcf86cd799439025",
      "type": "order",
      "orderId": "507f1f77bcf86cd799439020",
      "subject": "Order #ORD001",
      "lastMessage": "Thanks for the quick delivery!",
      "lastMessageAt": "2024-01-15T10:30:00Z",
      "unreadCount": {
        "farmer": 0,
        "seller": 2
      },
      "participants": [
        {
          "_id": "507f1f77bcf86cd799439010",
          "name": "Ramesh Kumar",
          "role": "farmer"
        },
        {
          "_id": "507f1f77bcf86cd799439011",
          "name": "Green Harvest Traders",
          "role": "seller"
        }
      ]
    }
  ]
}
```

#### `GET /api/conversations/:id`
**Headers:** `Authorization: Bearer <token>`

**Response:**
```json
{
  "success": true,
  "conversation": {
    "_id": "507f1f77bcf86cd799439025",
    "type": "order",
    "orderId": "507f1f77bcf86cd799439020",
    "subject": "Order #ORD001",
    "participants": [ /* participants array */ ],
    "unreadCount": { /* unread counts */ },
    "createdAt": "2024-01-15T10:30:00Z"
  }
}
```

#### `POST /api/conversations`
**Headers:** `Authorization: Bearer <token>`

**Request Body:**
```json
{
  "sellerId": "507f1f77bcf86cd799439011",
  "type": "general",
  "subject": "Product Inquiry"
}
```

**Response:**
```json
{
  "success": true,
  "message": "Conversation created",
  "conversation": { /* conversation object */ }
}
```

#### `POST /api/conversations/from-order`
**Headers:** `Authorization: Bearer <token>`

**Request Body:**
```json
{
  "orderId": "507f1f77bcf86cd799439020",
  "type": "return"
}
```

**Response:**
```json
{
  "success": true,
  "message": "Conversation created from order",
  "conversation": { /* conversation object */ }
}
```

### Message Endpoints

#### `GET /api/conversations/:conversationId/messages`
**Headers:** `Authorization: Bearer <token>`

**Query Parameters:**
- `page`: Page number (default: 1)
- `limit`: Messages per page (default: 50)

**Response:**
```json
{
  "success": true,
  "messages": [
    {
      "_id": "507f1f77bcf86cd799439030",
      "senderId": "507f1f77bcf86cd799439010",
      "senderName": "Ramesh Kumar",
      "text": "Hi! We need 50kg of tomatoes for this week.",
      "type": "text",
      "isRead": true,
      "createdAt": "2024-01-15T10:30:00Z"
    },
    {
      "_id": "507f1f77bcf86cd799439031",
      "senderId": "507f1f77bcf86cd799439011",
      "senderName": "Green Harvest Traders",
      "text": "Sure! I can deliver them by Thursday.",
      "type": "text",
      "isRead": false,
      "createdAt": "2024-01-15T10:35:00Z"
    }
  ],
  "pagination": {
    "currentPage": 1,
    "totalPages": 2,
    "totalMessages": 75
  }
}
```

#### `POST /api/conversations/:conversationId/messages`
**Headers:** `Authorization: Bearer <token>`

**Request Body:**
```json
{
  "text": "Thanks for the quick delivery! Quality was excellent."
}
```

**Response:**
```json
{
  "success": true,
  "message": "Message sent",
  "message": {
    "_id": "507f1f77bcf86cd799439032",
    "conversationId": "507f1f77bcf86cd799439025",
    "senderId": "507f1f77bcf86cd799439010",
    "text": "Thanks for the quick delivery!",
    "isRead": false,
    "createdAt": "2024-01-15T10:40:00Z"
  }
}
```

#### `PUT /api/conversations/:conversationId/messages/read`
**Headers:** `Authorization: Bearer <token>`

**Response:**
```json
{
  "success": true,
  "message": "Messages marked as read",
  "unreadCount": 0
}
```

## Validation Rules

### Conversation
- `farmerId`: Must be valid ObjectId, must reference farmer user
- `sellerId`: Must be valid ObjectId, must reference seller user
- `type`: Must be one of: 'general', 'order', 'return', 'complaint'
- `orderId`: Required if type is 'order', 'return', or 'complaint'

### Message
- `conversationId`: Must be valid ObjectId, must reference existing conversation
- `senderId`: Must be valid ObjectId, must be participant in conversation
- `text`: Required, minimum 1 character, maximum 5000 characters
- `type`: Must be one of: 'text', 'image', 'file', 'system'

## Business Logic

### Conversation Creation Flow
1. Authenticate user via JWT token
2. If order-based, verify order exists and user has access
3. Check if conversation already exists
4. If exists, return existing conversation
5. If not, create new conversation
6. Set participants (farmer and seller)
7. Set type and related orderId if applicable
8. Return conversation object

### Message Sending Flow
1. Authenticate user via JWT token
2. Find conversation by ID
3. Verify user is participant in conversation
4. Validate message text
5. Create message document
6. Update conversation's lastMessage and lastMessageAt
7. Increment unread count for receiver
8. Send push notification to receiver
9. Return message object

### Mark as Read Flow
1. Authenticate user via JWT token
2. Find conversation by ID
3. Verify user is participant
4. Update all unread messages in conversation
5. Reset unread count for user
6. Return updated unread count

## Example Usage (Node.js/Express)

```javascript
const mongoose = require('mongoose');

const conversationSchema = new mongoose.Schema({
  farmerId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
    index: true
  },
  sellerId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
    index: true
  },
  type: {
    type: String,
    enum: ['general', 'order', 'return', 'complaint'],
    default: 'general'
  },
  orderId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Order',
    index: true
  },
  subject: String,
  lastMessage: String,
  lastMessageAt: { type: Date, index: true },
  lastMessageBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  },
  unreadCount: {
    farmer: { type: Number, default: 0 },
    seller: { type: Number, default: 0 }
  },
  status: {
    type: String,
    enum: ['active', 'archived', 'closed'],
    default: 'active'
  },
  createdAt: { type: Date, default: Date.now },
  updatedAt: { type: Date, default: Date.now }
});

// Create or get conversation
conversationSchema.statics.createOrGet = async function(farmerId, sellerId, type, orderId) {
  const query = { farmerId, sellerId, type };
  if (orderId) query.orderId = orderId;
  
  let conversation = await this.findOne(query);
  if (!conversation) {
    conversation = await this.create({
      farmerId,
      sellerId,
      type,
      orderId,
      subject: orderId ? `Order #${orderId}` : 'General Inquiry'
    });
  }
  return conversation;
};

const messageSchema = new mongoose.Schema({
  conversationId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Conversation',
    required: true,
    index: true
  },
  senderId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
    index: true
  },
  receiverId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  text: {
    type: String,
    required: true,
    maxlength: 5000,
    trim: true
  },
  type: {
    type: String,
    enum: ['text', 'image', 'file', 'system'],
    default: 'text'
  },
  isRead: { type: Boolean, default: false },
  readAt: Date,
  isDelivered: { type: Boolean, default: true },
  deliveredAt: { type: Date, default: Date.now },
  createdAt: { type: Date, default: Date.now, index: true }
});

// Mark messages as read
messageSchema.statics.markAsRead = async function(conversationId, userId) {
  await this.updateMany(
    { conversationId, receiverId: userId, isRead: false },
    { $set: { isRead: true, readAt: Date.now() } }
  );
  
  // Update conversation unread count
  const Conversation = mongoose.model('Conversation');
  const conversation = await Conversation.findById(conversationId);
  if (conversation) {
    if (conversation.farmerId.toString() === userId.toString()) {
      conversation.unreadCount.farmer = 0;
    } else {
      conversation.unreadCount.seller = 0;
    }
    await conversation.save();
  }
};

const Conversation = mongoose.model('Conversation', conversationSchema);
const Message = mongoose.model('Message', messageSchema);

module.exports = { Conversation, Message };
```

## Database Relationships

- **Conversation → Farmer (User)**: Many-to-One
- **Conversation → Seller (User)**: Many-to-One
- **Conversation → Order**: Many-to-One (optional)
- **Message → Conversation**: Many-to-One
- **Message → Sender (User)**: Many-to-One
- **Message → Receiver (User)**: Many-to-One

## Notes

- Conversations can be created automatically from orders (return/complaint)
- Real-time messaging can be implemented using WebSockets or Socket.io
- Push notifications should be sent for new messages
- Message history should be paginated for performance
- Consider implementing message search functionality
- File attachments should be stored in cloud storage (AWS S3, etc.)

