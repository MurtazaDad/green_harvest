# Return Request Model Documentation

## Overview
Return Request model farmers ke return requests ko represent karta hai jo orders ke items return karne ke liye raise kiye jaate hain. Har return request mein return reason, status tracking, aur refund information hoti hai.

## MongoDB Schema

```javascript
{
  _id: ObjectId,                    // MongoDB auto-generated ID
  orderId: ObjectId,                // Reference to Order - required, indexed
  farmerId: ObjectId,               // Reference to User (farmer) - required, indexed
  sellerId: ObjectId,               // Reference to User (seller) - required, indexed
  
  // Return Details
  reason: String,                   // Return reason (required)
  // Reasons: 'damaged_items', 'wrong_item', 'wrong_quantity', 
  //         'quality_issue', 'not_as_described', 'changed_mind', 'other'
  details: String,                   // Detailed explanation (required)
  
  // Items to Return
  items: [{
    productId: ObjectId,             // Reference to Product
    productName: String,            // Product name snapshot
    quantity: Number,                // Quantity to return
    unit: String,                   // Unit of measurement
    price: Number,                   // Price per unit at time of order
    refundAmount: Number           // Refund amount for this item
  }],
  
  // Refund Information
  totalRefundAmount: Number,         // Total refund amount
  refundMethod: String,             // 'original_payment' | 'wallet' | 'bank_transfer'
  refundStatus: String,             // 'pending' | 'processing' | 'completed' | 'failed'
  refundId: String,                 // Payment gateway refund transaction ID
  refundedAt: Date,                 // Refund completion timestamp
  
  // Status & Approval
  status: String,                    // Return request status - indexed
  // Status values:
  // 'pending' - Return requested, awaiting seller approval
  // 'approved' - Return approved by seller
  // 'rejected' - Return rejected by seller
  // 'pickup_scheduled' - Pickup scheduled
  // 'picked_up' - Items picked up
  // 'processing' - Return being processed
  // 'completed' - Return completed, refund processed
  // 'cancelled' - Return cancelled by farmer
  
  // Approval Details
  approvedAt: Date,                  // Approval timestamp
  approvedBy: ObjectId,             // User who approved (seller/admin)
  rejectionReason: String,          // Reason for rejection
  rejectedAt: Date,                 // Rejection timestamp
  rejectedBy: ObjectId,              // User who rejected
  
  // Pickup Information
  pickupAddress: {                   // Pickup address
    addressLine1: String,
    addressLine2: String,
    city: String,
    state: String,
    pincode: String,
    contactPhone: String
  },
  pickupDate: Date,                  // Scheduled pickup date
  pickupTime: String,                // Scheduled pickup time slot
  pickupPerson: String,              // Pickup person name/ID
  pickedUpAt: Date,                  // Actual pickup timestamp
  
  // Evidence
  attachments: [{
    url: String,                    // Attachment URL
    type: String,                   // 'image' | 'document'
    name: String                    // Original filename
  }],
  
  // Communication
  conversationId: ObjectId,         // Reference to Conversation (for messaging)
  
  // Return Policy
  returnPolicy: {
    eligible: Boolean,               // Whether return is eligible
    returnPeriod: Number,            // Days within which return is allowed (default: 7)
    returnWindow: Date,              // Last date for return eligibility
    conditions: [String]             // Return conditions met
  },
  
  // Metadata
  createdAt: Date,                 // Return request creation timestamp - indexed
  updatedAt: Date,                  // Last update timestamp
  completedAt: Date                  // Return completion timestamp
}
```

## Indexes

```javascript
// Required indexes for performance
db.returnrequests.createIndex({ orderId: 1 })
db.returnrequests.createIndex({ farmerId: 1 })
db.returnrequests.createIndex({ sellerId: 1 })
db.returnrequests.createIndex({ status: 1 })
db.returnrequests.createIndex({ createdAt: -1 })
db.returnrequests.createIndex({ refundStatus: 1 })
db.returnrequests.createIndex({ sellerId: 1, status: 1 })
```

## Model Methods (Mongoose)

### Static Methods

#### `findByOrder(orderId)`
```javascript
// Find return request by order
ReturnRequest.findByOrder('507f1f77bcf86cd799439020')
```

#### `findByFarmer(farmerId, status)`
```javascript
// Find return requests by farmer
ReturnRequest.findByFarmer('507f1f77bcf86cd799439010', 'pending')
```

#### `findBySeller(sellerId, status)`
```javascript
// Find return requests by seller
ReturnRequest.findBySeller('507f1f77bcf86cd799439011', 'pending')
```

#### `findPendingReturns()`
```javascript
// Find all pending return requests
ReturnRequest.findPendingReturns()
```

### Instance Methods

#### `approve(approvedBy)`
```javascript
// Approve return request
await returnRequest.approve('507f1f77bcf86cd799439011')
```

#### `reject(rejectionReason, rejectedBy)`
```javascript
// Reject return request
await returnRequest.reject('Return period expired', '507f1f77bcf86cd799439011')
```

#### `schedulePickup(pickupDate, pickupTime, pickupAddress)`
```javascript
// Schedule pickup
await returnRequest.schedulePickup('2024-01-20', '10:00-12:00', address)
```

#### `markPickedUp()`
```javascript
// Mark items as picked up
await returnRequest.markPickedUp()
```

#### `processRefund(refundId)`
```javascript
// Process refund
await returnRequest.processRefund('refund_txn_123')
```

## API Endpoints

### Return Request Management Endpoints

#### `POST /api/return-requests`
**Headers:** `Authorization: Bearer <token>`

**Request Body:**
```json
{
  "orderId": "507f1f77bcf86cd799439020",
  "reason": "damaged_items",
  "details": "Items received in damaged condition. Need replacement or refund.",
  "items": [
    {
      "productId": "507f1f77bcf86cd799439012",
      "quantity": 2
    }
  ],
  "attachments": [
    {
      "url": "https://example.com/damaged_items.jpg",
      "type": "image"
    }
  ]
}
```

**Response:**
```json
{
  "success": true,
  "message": "Return request submitted successfully",
  "returnRequest": {
    "_id": "507f1f77bcf86cd799439050",
    "orderId": "507f1f77bcf86cd799439020",
    "farmerId": "507f1f77bcf86cd799439010",
    "sellerId": "507f1f77bcf86cd799439011",
    "reason": "damaged_items",
    "details": "Items received in damaged condition...",
    "status": "pending",
    "totalRefundAmount": 60,
    "createdAt": "2024-01-15T10:30:00Z"
  }
}
```

#### `GET /api/return-requests`
**Headers:** `Authorization: Bearer <token>`

**Query Parameters:**
- `status`: Filter by status
- `page`: Page number
- `limit`: Items per page

**Response:**
```json
{
  "success": true,
  "returnRequests": [
    {
      "_id": "507f1f77bcf86cd799439050",
      "orderId": "507f1f77bcf86cd799439020",
      "orderNumber": "ORD001",
      "reason": "damaged_items",
      "status": "pending",
      "totalRefundAmount": 60,
      "createdAt": "2024-01-15T10:30:00Z"
    }
  ],
  "pagination": {
    "currentPage": 1,
    "totalPages": 2,
    "totalReturns": 15
  }
}
```

#### `GET /api/return-requests/:id`
**Headers:** `Authorization: Bearer <token>`

**Response:**
```json
{
  "success": true,
  "returnRequest": {
    "_id": "507f1f77bcf86cd799439050",
    "orderId": "507f1f77bcf86cd799439020",
    "orderNumber": "ORD001",
    "farmerId": "507f1f77bcf86cd799439010",
    "farmerName": "Ramesh Kumar",
    "sellerId": "507f1f77bcf86cd799439011",
    "sellerName": "Green Harvest Traders",
    "reason": "damaged_items",
    "details": "Items received in damaged condition...",
    "items": [ /* items array */ ],
    "status": "pending",
    "totalRefundAmount": 60,
    "refundStatus": "pending",
    "createdAt": "2024-01-15T10:30:00Z"
  }
}
```

#### `PUT /api/return-requests/:id/approve`
**Headers:** `Authorization: Bearer <token>`

**Request Body:**
```json
{
  "pickupDate": "2024-01-20",
  "pickupTime": "10:00-12:00",
  "pickupAddress": {
    "addressLine1": "123 Farm Road",
    "city": "Nashik",
    "state": "Maharashtra",
    "pincode": "422001",
    "contactPhone": "+92 300 0000000"
  }
}
```

**Response:**
```json
{
  "success": true,
  "message": "Return request approved",
  "returnRequest": { /* updated return request */ }
}
```

#### `PUT /api/return-requests/:id/reject`
**Headers:** `Authorization: Bearer <token>`

**Request Body:**
```json
{
  "rejectionReason": "Return period expired. Items can only be returned within 7 days of delivery."
}
```

**Response:**
```json
{
  "success": true,
  "message": "Return request rejected",
  "returnRequest": { /* updated return request */ }
}
```

#### `PUT /api/return-requests/:id/picked-up`
**Headers:** `Authorization: Bearer <token>`

**Response:**
```json
{
  "success": true,
  "message": "Items marked as picked up",
  "returnRequest": { /* updated return request */ }
}
```

#### `PUT /api/return-requests/:id/complete`
**Headers:** `Authorization: Bearer <token>`

**Request Body:**
```json
{
  "refundId": "refund_txn_12345"
}
```

**Response:**
```json
{
  "success": true,
  "message": "Return completed and refund processed",
  "returnRequest": { /* updated return request */ }
}
```

## Validation Rules

### Required Fields
- `orderId`: Must be valid ObjectId, must reference existing order
- `farmerId`: Must be valid ObjectId, must reference existing farmer
- `sellerId`: Must be valid ObjectId, must reference existing seller
- `reason`: Must be valid return reason
- `details`: Minimum 10 characters, maximum 1000 characters
- `items`: Array with at least one item

### Business Rules
- One return request per order (can update existing)
- Return can only be requested for delivered orders
- Return must be requested within return period (default: 7 days)
- Items must be in original condition
- Only seller or admin can approve/reject returns
- Refund amount calculated from order item prices

## Business Logic

### Return Request Submission Flow
1. Authenticate farmer via JWT token
2. Validate order exists and belongs to farmer
3. Check if order is delivered
4. Check if return request already exists
5. Validate return period (7 days from delivery)
6. Validate items to return (must be from order)
7. Calculate refund amount
8. Create return request with status 'pending'
9. Update order status to 'return_requested'
10. Create conversation for communication
11. Send notification to seller
12. Return return request object

### Return Approval Flow
1. Authenticate seller via JWT token
2. Find return request by ID
3. Verify return request belongs to seller
4. Validate return eligibility
5. Schedule pickup (if applicable)
6. Update status to 'approved'
7. Set approvedAt timestamp
8. Send notification to farmer
9. Update order status to 'return_approved'
10. Return updated return request

### Return Rejection Flow
1. Authenticate seller via JWT token
2. Find return request by ID
3. Verify return request belongs to seller
4. Update status to 'rejected'
5. Set rejectionReason and rejectedAt
6. Send notification to farmer
7. Update order status to 'return_rejected'
8. Return updated return request

### Refund Processing Flow
1. After items are picked up and verified
2. Process refund through payment gateway
3. Update refundStatus to 'processing'
4. On successful refund:
   - Update refundStatus to 'completed'
   - Set refundedAt timestamp
   - Update return request status to 'completed'
   - Update order status to 'returned'
5. Send notification to farmer
6. Return updated return request

## Example Usage (Node.js/Express)

```javascript
const mongoose = require('mongoose');

const returnRequestSchema = new mongoose.Schema({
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
  reason: {
    type: String,
    required: true,
    enum: ['damaged_items', 'wrong_item', 'wrong_quantity', 
           'quality_issue', 'not_as_described', 'changed_mind', 'other']
  },
  details: {
    type: String,
    required: true,
    minlength: 10,
    maxlength: 1000,
    trim: true
  },
  items: [{
    productId: { type: mongoose.Schema.Types.ObjectId, ref: 'Product' },
    productName: String,
    quantity: Number,
    unit: String,
    price: Number,
    refundAmount: Number
  }],
  totalRefundAmount: {
    type: Number,
    required: true,
    min: 0
  },
  refundMethod: {
    type: String,
    enum: ['original_payment', 'wallet', 'bank_transfer'],
    default: 'original_payment'
  },
  refundStatus: {
    type: String,
    enum: ['pending', 'processing', 'completed', 'failed'],
    default: 'pending'
  },
  status: {
    type: String,
    enum: ['pending', 'approved', 'rejected', 'pickup_scheduled', 
           'picked_up', 'processing', 'completed', 'cancelled'],
    default: 'pending',
    index: true
  },
  approvedAt: Date,
  approvedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  rejectionReason: String,
  rejectedAt: Date,
  rejectedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  pickupDate: Date,
  pickedUpAt: Date,
  refundedAt: Date,
  createdAt: { type: Date, default: Date.now, index: true },
  updatedAt: { type: Date, default: Date.now },
  completedAt: Date
});

// One return request per order
returnRequestSchema.index({ orderId: 1 }, { unique: true });

// Approve return
returnRequestSchema.methods.approve = function(approvedBy) {
  this.status = 'approved';
  this.approvedBy = approvedBy;
  this.approvedAt = Date.now();
  this.updatedAt = Date.now();
  return this.save();
};

// Reject return
returnRequestSchema.methods.reject = function(rejectionReason, rejectedBy) {
  this.status = 'rejected';
  this.rejectionReason = rejectionReason;
  this.rejectedBy = rejectedBy;
  this.rejectedAt = Date.now();
  this.updatedAt = Date.now();
  return this.save();
};

// Mark as picked up
returnRequestSchema.methods.markPickedUp = function() {
  this.status = 'picked_up';
  this.pickedUpAt = Date.now();
  this.updatedAt = Date.now();
  return this.save();
};

// Process refund
returnRequestSchema.methods.processRefund = async function(refundId) {
  this.refundStatus = 'processing';
  this.refundId = refundId;
  this.updatedAt = Date.now();
  await this.save();
  
  // Process refund through payment gateway
  // On success:
  this.refundStatus = 'completed';
  this.status = 'completed';
  this.refundedAt = Date.now();
  this.completedAt = Date.now();
  return this.save();
};

// Auto-update timestamp
returnRequestSchema.pre('save', function(next) {
  this.updatedAt = Date.now();
  next();
});

const ReturnRequest = mongoose.model('ReturnRequest', returnRequestSchema);
module.exports = ReturnRequest;
```

## Database Relationships

- **Return Request → Order**: One-to-One (One return request per order)
- **Return Request → Farmer (User)**: Many-to-One
- **Return Request → Seller (User)**: Many-to-One
- **Return Request → Products**: Many-to-Many (Return contains multiple products)
- **Return Request → Conversation**: One-to-One (optional)

## Notes

- One return request per order (can update existing)
- Return period: 7 days from delivery date
- Items must be in original condition
- Refund processed after items are verified
- Automatic conversation creation for communication
- Pickup scheduling for approved returns
- Refund tracking and status updates

