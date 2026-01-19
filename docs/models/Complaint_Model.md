# Complaint Model Documentation

## Overview
Complaint model farmers ke complaints ko represent karta hai jo orders ke related issues ke liye raise kiye jaate hain. Har complaint mein issue details, status tracking, aur resolution information hoti hai.

## MongoDB Schema

```javascript
{
  _id: ObjectId,                    // MongoDB auto-generated ID
  orderId: ObjectId,                // Reference to Order - required, indexed
  farmerId: ObjectId,               // Reference to User (farmer) - required, indexed
  sellerId: ObjectId,                // Reference to User (seller) - required, indexed
  
  // Complaint Details
  subject: String,                  // Complaint subject/title (required)
  details: String,                  // Detailed complaint description (required)
  category: String,                 // Complaint category - indexed
  // Categories: 'damaged_items', 'wrong_quantity', 'wrong_item', 
  //            'quality_issue', 'delivery_issue', 'payment_issue', 'other'
  
  // Status & Resolution
  status: String,                    // Complaint status - indexed
  // Status values:
  // 'open' - Complaint raised, awaiting seller response
  // 'in_progress' - Seller is working on resolution
  // 'resolved' - Complaint resolved
  // 'closed' - Complaint closed (resolved or dismissed)
  // 'escalated' - Escalated to admin
  
  // Resolution Details
  resolution: String,                // Resolution details from seller
  resolvedAt: Date,                 // Resolution timestamp
  resolvedBy: ObjectId,             // User who resolved (seller/admin)
  
  // Evidence
  attachments: [{
    url: String,                    // Attachment URL
    type: String,                   // 'image' | 'document'
    name: String                    // Original filename
  }],
  
  // Communication
  conversationId: ObjectId,         // Reference to Conversation (for messaging)
  messagesCount: Number,            // Number of messages exchanged (default: 0)
  
  // Priority
  priority: String,                 // 'low' | 'medium' | 'high' | 'urgent'
  isUrgent: Boolean,                // Urgent flag (default: false)
  
  // Admin Actions
  escalatedAt: Date,                // Escalation timestamp
  escalatedBy: ObjectId,            // Admin who escalated
  adminNotes: String,                // Admin internal notes
  
  // Metadata
  createdAt: Date,                 // Complaint creation timestamp - indexed
  updatedAt: Date,                  // Last update timestamp
  closedAt: Date                     // Complaint close timestamp
}
```

## Indexes

```javascript
// Required indexes for performance
db.complaints.createIndex({ orderId: 1 })
db.complaints.createIndex({ farmerId: 1 })
db.complaints.createIndex({ sellerId: 1 })
db.complaints.createIndex({ status: 1 })
db.complaints.createIndex({ category: 1 })
db.complaints.createIndex({ createdAt: -1 })
db.complaints.createIndex({ priority: 1 })
db.complaints.createIndex({ sellerId: 1, status: 1 })
```

## Model Methods (Mongoose)

### Static Methods

#### `findByOrder(orderId)`
```javascript
// Find complaint by order
Complaint.findByOrder('507f1f77bcf86cd799439020')
```

#### `findByFarmer(farmerId, status)`
```javascript
// Find complaints by farmer
Complaint.findByFarmer('507f1f77bcf86cd799439010', 'open')
```

#### `findBySeller(sellerId, status)`
```javascript
// Find complaints by seller
Complaint.findBySeller('507f1f77bcf86cd799439011', 'open')
```

#### `findOpenComplaints()`
```javascript
// Find all open complaints
Complaint.findOpenComplaints()
```

#### `findUrgentComplaints()`
```javascript
// Find urgent complaints
Complaint.findUrgentComplaints()
```

### Instance Methods

#### `updateStatus(newStatus)`
```javascript
// Update complaint status
await complaint.updateStatus('in_progress')
```

#### `resolve(resolution, resolvedBy)`
```javascript
// Resolve complaint
await complaint.resolve('Refund processed', '507f1f77bcf86cd799439011')
```

#### `escalate(escalatedBy)`
```javascript
// Escalate to admin
await complaint.escalate('507f1f77bcf86cd799439099')
```

#### `close(reason)`
```javascript
// Close complaint
await complaint.close('Resolved to customer satisfaction')
```

## API Endpoints

### Complaint Management Endpoints

#### `POST /api/complaints`
**Headers:** `Authorization: Bearer <token>`

**Request Body:**
```json
{
  "orderId": "507f1f77bcf86cd799439020",
  "subject": "Wrong quantity received",
  "details": "Ordered 5kg but received only 3kg of tomatoes",
  "category": "wrong_quantity",
  "priority": "high",
  "attachments": [
    {
      "url": "https://example.com/evidence.jpg",
      "type": "image"
    }
  ]
}
```

**Response:**
```json
{
  "success": true,
  "message": "Complaint submitted successfully",
  "complaint": {
    "_id": "507f1f77bcf86cd799439040",
    "orderId": "507f1f77bcf86cd799439020",
    "farmerId": "507f1f77bcf86cd799439010",
    "sellerId": "507f1f77bcf86cd799439011",
    "subject": "Wrong quantity received",
    "details": "Ordered 5kg but received only 3kg...",
    "category": "wrong_quantity",
    "status": "open",
    "priority": "high",
    "createdAt": "2024-01-15T10:30:00Z"
  }
}
```

#### `GET /api/complaints`
**Headers:** `Authorization: Bearer <token>`

**Query Parameters:**
- `status`: Filter by status
- `category`: Filter by category
- `priority`: Filter by priority
- `page`: Page number
- `limit`: Items per page

**Response:**
```json
{
  "success": true,
  "complaints": [
    {
      "_id": "507f1f77bcf86cd799439040",
      "orderId": "507f1f77bcf86cd799439020",
      "orderNumber": "ORD001",
      "subject": "Wrong quantity received",
      "category": "wrong_quantity",
      "status": "open",
      "priority": "high",
      "createdAt": "2024-01-15T10:30:00Z"
    }
  ],
  "pagination": {
    "currentPage": 1,
    "totalPages": 3,
    "totalComplaints": 25
  }
}
```

#### `GET /api/complaints/:id`
**Headers:** `Authorization: Bearer <token>`

**Response:**
```json
{
  "success": true,
  "complaint": {
    "_id": "507f1f77bcf86cd799439040",
    "orderId": "507f1f77bcf86cd799439020",
    "orderNumber": "ORD001",
    "farmerId": "507f1f77bcf86cd799439010",
    "farmerName": "Ramesh Kumar",
    "sellerId": "507f1f77bcf86cd799439011",
    "sellerName": "Green Harvest Traders",
    "subject": "Wrong quantity received",
    "details": "Ordered 5kg but received only 3kg...",
    "category": "wrong_quantity",
    "status": "open",
    "priority": "high",
    "attachments": [ /* attachments array */ ],
    "createdAt": "2024-01-15T10:30:00Z",
    "updatedAt": "2024-01-15T10:30:00Z"
  }
}
```

#### `PUT /api/complaints/:id/status`
**Headers:** `Authorization: Bearer <token>`

**Request Body:**
```json
{
  "status": "in_progress",
  "resolution": "Investigating the issue. Will update within 24 hours."
}
```

**Response:**
```json
{
  "success": true,
  "message": "Complaint status updated",
  "complaint": { /* updated complaint */ }
}
```

#### `PUT /api/complaints/:id/resolve`
**Headers:** `Authorization: Bearer <token>`

**Request Body:**
```json
{
  "resolution": "Issue resolved. Refund of Rs 60 processed. Replacement order will be delivered tomorrow."
}
```

**Response:**
```json
{
  "success": true,
  "message": "Complaint resolved",
  "complaint": { /* updated complaint */ }
}
```

### Seller Complaint Resolution Endpoints

#### `GET /api/sellers/complaints`
**Headers:** `Authorization: Bearer <token>`

**Query Parameters:**
- `status`: Filter by status (default: 'open')
- `priority`: Filter by priority
- `page`: Page number

**Response:**
```json
{
  "success": true,
  "complaints": [ /* complaints array */ ],
  "stats": {
    "total": 15,
    "open": 8,
    "in_progress": 4,
    "resolved": 3
  }
}
```

#### `PUT /api/sellers/complaints/:id/resolve`
**Headers:** `Authorization: Bearer <token>`

**Request Body:**
```json
{
  "resolution": "Refund processed. Replacement order dispatched."
}
```

**Response:**
```json
{
  "success": true,
  "message": "Complaint resolved successfully",
  "complaint": { /* updated complaint */ }
}
```

## Validation Rules

### Required Fields
- `orderId`: Must be valid ObjectId, must reference existing order
- `farmerId`: Must be valid ObjectId, must reference existing farmer
- `sellerId`: Must be valid ObjectId, must reference existing seller
- `subject`: Minimum 5 characters, maximum 200 characters
- `details`: Minimum 10 characters, maximum 2000 characters

### Optional Fields
- `category`: Must be valid category
- `priority`: Must be one of: 'low', 'medium', 'high', 'urgent'
- `attachments`: Array of valid attachment objects

### Business Rules
- One complaint per order (can update existing)
- Complaint can only be raised for delivered orders
- Complaint must be raised within 7 days of delivery
- Only seller or admin can resolve complaints
- Farmer can close complaint if satisfied

## Business Logic

### Complaint Submission Flow
1. Authenticate farmer via JWT token
2. Validate order exists and belongs to farmer
3. Check if order is delivered
4. Check if complaint already exists for this order
5. Validate complaint period (7 days from delivery)
6. Create complaint with status 'open'
7. Update order status to 'complaint'
8. Create conversation for communication
9. Send notification to seller
10. Return complaint object

### Complaint Resolution Flow
1. Authenticate seller via JWT token
2. Find complaint by ID
3. Verify complaint belongs to seller
4. Validate complaint status (must be 'open' or 'in_progress')
5. Update complaint with resolution details
6. Update status to 'resolved'
7. Set resolvedAt timestamp
8. Send notification to farmer
9. Update order status if applicable
10. Return updated complaint

### Status Update Flow
1. Authenticate user (seller or admin) via JWT token
2. Find complaint by ID
3. Verify user has permission
4. Validate status transition
5. Update complaint status
6. If status is 'resolved', set resolvedAt and resolvedBy
7. Send notification to relevant parties
8. Return updated complaint

## Example Usage (Node.js/Express)

```javascript
const mongoose = require('mongoose');

const complaintSchema = new mongoose.Schema({
  orderId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Order',
    required: true,
    index: true
  },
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
  subject: {
    type: String,
    required: true,
    minlength: 5,
    maxlength: 200,
    trim: true
  },
  details: {
    type: String,
    required: true,
    minlength: 10,
    maxlength: 2000,
    trim: true
  },
  category: {
    type: String,
    enum: ['damaged_items', 'wrong_quantity', 'wrong_item', 
           'quality_issue', 'delivery_issue', 'payment_issue', 'other'],
    index: true
  },
  status: {
    type: String,
    enum: ['open', 'in_progress', 'resolved', 'closed', 'escalated'],
    default: 'open',
    index: true
  },
  resolution: String,
  resolvedAt: Date,
  resolvedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  },
  attachments: [{
    url: String,
    type: { type: String, enum: ['image', 'document'] },
    name: String
  }],
  conversationId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Conversation'
  },
  priority: {
    type: String,
    enum: ['low', 'medium', 'high', 'urgent'],
    default: 'medium'
  },
  isUrgent: { type: Boolean, default: false },
  createdAt: { type: Date, default: Date.now, index: true },
  updatedAt: { type: Date, default: Date.now },
  closedAt: Date
});

// One complaint per order
complaintSchema.index({ orderId: 1 }, { unique: true });

// Resolve complaint
complaintSchema.methods.resolve = function(resolution, resolvedBy) {
  this.status = 'resolved';
  this.resolution = resolution;
  this.resolvedBy = resolvedBy;
  this.resolvedAt = Date.now();
  this.updatedAt = Date.now();
  return this.save();
};

// Update status
complaintSchema.methods.updateStatus = function(newStatus) {
  const validTransitions = {
    'open': ['in_progress', 'escalated', 'closed'],
    'in_progress': ['resolved', 'escalated', 'closed'],
    'resolved': ['closed'],
    'escalated': ['resolved', 'closed']
  };
  
  if (validTransitions[this.status]?.includes(newStatus)) {
    this.status = newStatus;
    this.updatedAt = Date.now();
    if (newStatus === 'closed') {
      this.closedAt = Date.now();
    }
    return this.save();
  }
  throw new Error(`Invalid status transition from ${this.status} to ${newStatus}`);
};

// Auto-update timestamp
complaintSchema.pre('save', function(next) {
  this.updatedAt = Date.now();
  next();
});

const Complaint = mongoose.model('Complaint', complaintSchema);
module.exports = Complaint;
```

## Database Relationships

- **Complaint → Order**: One-to-One (One complaint per order)
- **Complaint → Farmer (User)**: Many-to-One
- **Complaint → Seller (User)**: Many-to-One
- **Complaint → Conversation**: One-to-One (optional)

## Notes

- One complaint per order (can update existing)
- Complaint period: 7 days from delivery date
- Automatic conversation creation for communication
- Priority-based sorting for seller dashboard
- Escalation mechanism for unresolved complaints
- Attachment support for evidence
- Resolution tracking for analytics

