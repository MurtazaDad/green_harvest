# Order Model Documentation

## Overview
Order model sabhi orders ko represent karta hai jo farmers sellers se place karte hain. Har order mein items, pricing, delivery details, payment information, aur status tracking hoti hai.

## MongoDB Schema

```javascript
{
  _id: ObjectId,                    // MongoDB auto-generated ID
  orderNumber: String,               // Unique order number (e.g., "ORD001") - indexed
  farmerId: ObjectId,               // Reference to User (farmer) - required, indexed
  sellerId: ObjectId,               // Reference to User (seller) - required, indexed
  
  // Order Items
  items: [{
    productId: ObjectId,            // Reference to Product
    productName: String,            // Snapshot of product name at time of order
    price: Number,                   // Price per unit at time of order
    quantity: Number,               // Quantity ordered
    unit: String,                   // Unit of measurement
    emoji: String,                  // Product emoji
    subtotal: Number                // price * quantity
  }],
  
  // Pricing
  subtotal: Number,                 // Sum of all item subtotals
  deliveryCharge: Number,          // Delivery charges (default: 0)
  discount: Number,                 // Discount amount (default: 0)
  total: Number,                    // Final total amount (required)
  
  // Order Status
  status: String,                   // Order status - indexed
  // Status values:
  // 'pending' - Order placed, awaiting seller confirmation
  // 'confirmed' - Seller confirmed the order
  // 'processing' - Order is being prepared
  // 'shipped' - Order has been shipped
  // 'delivered' - Order delivered successfully
  // 'cancelled' - Order cancelled
  // 'return_requested' - Return requested by farmer
  // 'return_approved' - Return approved by seller
  // 'return_rejected' - Return rejected by seller
  // 'returned' - Items returned successfully
  // 'complaint' - Complaint raised
  
  // Delivery Information
  deliveryAddress: {
    addressLine1: String,
    addressLine2: String,
    city: String,
    state: String,
    pincode: String,
    contactPhone: String
  },
  
  // Payment Information
  paymentMethod: String,            // 'cash_on_delivery' | 'upi' | 'card' | 'wallet'
  paymentStatus: String,            // 'pending' | 'paid' | 'failed' | 'refunded'
  paymentId: String,                // Payment gateway transaction ID
  paidAt: Date,                     // Payment timestamp
  
  // Delivery Timeline
  estimatedDelivery: Date,          // Estimated delivery date
  deliveredAt: Date,                // Actual delivery timestamp
  deliveryPerson: String,           // Delivery person name/ID
  
  // Return Information
  returnRequest: {
    reason: String,                 // Return reason
    details: String,                // Detailed explanation
    status: String,                 // 'pending' | 'approved' | 'rejected'
    requestedAt: Date,              // Return request timestamp
    approvedAt: Date,               // Approval timestamp
    rejectedAt: Date,                // Rejection timestamp
    rejectionReason: String,        // Reason for rejection
    pickupDate: Date,               // Scheduled pickup date
    returnedAt: Date                // Actual return timestamp
  },
  
  // Complaint Information
  complaint: {
    subject: String,                 // Complaint subject
    details: String,                // Complaint details
    status: String,                 // 'open' | 'resolved' | 'closed'
    raisedAt: Date,                 // Complaint timestamp
    resolvedAt: Date,               // Resolution timestamp
    resolution: String              // Resolution details
  },
  
  // Tracking
  trackingNumber: String,           // Shipping tracking number
  trackingUrl: String,              // Tracking URL
  
  // Metadata
  notes: String,                   // Additional notes from farmer or seller
  createdAt: Date,                 // Order creation timestamp - indexed
  updatedAt: Date,                  // Last update timestamp
  cancelledAt: Date,                // Cancellation timestamp
  cancelledBy: ObjectId,            // User who cancelled (farmer or seller)
  cancellationReason: String        // Reason for cancellation
}
```

## Indexes

```javascript
// Required indexes for performance
db.orders.createIndex({ orderNumber: 1 }, { unique: true })
db.orders.createIndex({ farmerId: 1 })
db.orders.createIndex({ sellerId: 1 })
db.orders.createIndex({ status: 1 })
db.orders.createIndex({ createdAt: -1 })
db.orders.createIndex({ paymentStatus: 1 })
db.orders.createIndex({ farmerId: 1, status: 1 })
db.orders.createIndex({ sellerId: 1, status: 1 })
```

## Model Methods (Mongoose)

### Static Methods

#### `findByFarmer(farmerId, status)`
```javascript
// Find orders by farmer
Order.findByFarmer('507f1f77bcf86cd799439011', 'pending')
```

#### `findBySeller(sellerId, status)`
```javascript
// Find orders by seller
Order.findBySeller('507f1f77bcf86cd799439011', 'processing')
```

#### `findByStatus(status)`
```javascript
// Find all orders by status
Order.findByStatus('pending')
```

#### `generateOrderNumber()`
```javascript
// Generate unique order number
const orderNumber = await Order.generateOrderNumber()
```

### Instance Methods

#### `calculateTotal()`
```javascript
// Calculate order total
order.calculateTotal()
```

#### `updateStatus(newStatus)`
```javascript
// Update order status with validation
await order.updateStatus('processing')
```

#### `cancelOrder(userId, reason)`
```javascript
// Cancel order
await order.cancelOrder('507f1f77bcf86cd799439011', 'Out of stock')
```

#### `requestReturn(reason, details)`
```javascript
// Request return
await order.requestReturn('Damaged items', 'Items received in damaged condition')
```

#### `approveReturn()`
```javascript
// Approve return request
await order.approveReturn()
```

#### `rejectReturn(reason)`
```javascript
// Reject return request
await order.rejectReturn('Return period expired')
```

## API Endpoints

### Order Creation & Management

#### `POST /api/orders`
**Headers:** `Authorization: Bearer <token>`

**Request Body:**
```json
{
  "sellerId": "507f1f77bcf86cd799439011",
  "items": [
    {
      "productId": "507f1f77bcf86cd799439012",
      "quantity": 5,
      "price": 30
    },
    {
      "productId": "507f1f77bcf86cd799439013",
      "quantity": 10,
      "price": 45
    }
  ],
  "deliveryAddress": {
    "addressLine1": "123 Farm Road",
    "city": "Nashik",
    "state": "Maharashtra",
    "pincode": "422001",
    "contactPhone": "+92 300 0000000"
  },
  "paymentMethod": "cash_on_delivery",
  "notes": "Please deliver in morning"
}
```

**Response:**
```json
{
  "success": true,
  "message": "Order placed successfully",
  "order": {
    "_id": "507f1f77bcf86cd799439020",
    "orderNumber": "ORD001",
    "farmerId": "507f1f77bcf86cd799439010",
    "sellerId": "507f1f77bcf86cd799439011",
    "items": [
      {
        "productId": "507f1f77bcf86cd799439012",
        "productName": "Organic Tomatoes",
        "price": 30,
        "quantity": 5,
        "unit": "kg",
        "subtotal": 150
      }
    ],
    "subtotal": 600,
    "deliveryCharge": 0,
    "total": 600,
    "status": "pending",
    "paymentStatus": "pending",
    "createdAt": "2024-01-15T10:30:00Z"
  }
}
```

#### `GET /api/orders`
**Headers:** `Authorization: Bearer <token>`

**Query Parameters:**
- `status`: Filter by status
- `page`: Page number
- `limit`: Items per page

**Response:**
```json
{
  "success": true,
  "orders": [
    {
      "_id": "507f1f77bcf86cd799439020",
      "orderNumber": "ORD001",
      "status": "pending",
      "total": 600,
      "items": [ /* items array */ ],
      "createdAt": "2024-01-15T10:30:00Z"
    }
  ],
  "pagination": {
    "currentPage": 1,
    "totalPages": 5,
    "totalOrders": 50
  }
}
```

#### `GET /api/orders/:id`
**Headers:** `Authorization: Bearer <token>`

**Response:**
```json
{
  "success": true,
  "order": {
    "_id": "507f1f77bcf86cd799439020",
    "orderNumber": "ORD001",
    "farmerId": "507f1f77bcf86cd799439010",
    "sellerId": "507f1f77bcf86cd799439011",
    "items": [ /* detailed items */ ],
    "subtotal": 600,
    "total": 600,
    "status": "pending",
    "deliveryAddress": { /* address object */ },
    "paymentMethod": "cash_on_delivery",
    "paymentStatus": "pending",
    "createdAt": "2024-01-15T10:30:00Z"
  }
}
```

#### `PUT /api/orders/:id/status`
**Headers:** `Authorization: Bearer <token>`

**Request Body:**
```json
{
  "status": "processing",
  "notes": "Order is being prepared"
}
```

**Response:**
```json
{
  "success": true,
  "message": "Order status updated",
  "order": { /* updated order */ }
}
```

#### `POST /api/orders/:id/cancel`
**Headers:** `Authorization: Bearer <token>`

**Request Body:**
```json
{
  "reason": "Out of stock"
}
```

**Response:**
```json
{
  "success": true,
  "message": "Order cancelled successfully",
  "order": { /* updated order */ }
}
```

### Return Request Endpoints

#### `POST /api/orders/:id/return`
**Headers:** `Authorization: Bearer <token>`

**Request Body:**
```json
{
  "reason": "Damaged items",
  "details": "Items received in damaged condition. Need replacement."
}
```

**Response:**
```json
{
  "success": true,
  "message": "Return request submitted",
  "order": { /* updated order with returnRequest */ }
}
```

#### `PUT /api/orders/:id/return/approve`
**Headers:** `Authorization: Bearer <token>`

**Response:**
```json
{
  "success": true,
  "message": "Return request approved",
  "order": { /* updated order */ }
}
```

#### `PUT /api/orders/:id/return/reject`
**Headers:** `Authorization: Bearer <token>`

**Request Body:**
```json
{
  "rejectionReason": "Return period expired"
}
```

**Response:**
```json
{
  "success": true,
  "message": "Return request rejected",
  "order": { /* updated order */ }
}
```

### Complaint Endpoints

#### `POST /api/orders/:id/complaint`
**Headers:** `Authorization: Bearer <token>`

**Request Body:**
```json
{
  "subject": "Wrong quantity received",
  "details": "Ordered 5kg but received only 3kg"
}
```

**Response:**
```json
{
  "success": true,
  "message": "Complaint submitted",
  "order": { /* updated order with complaint */ }
}
```

## Validation Rules

### Required Fields
- `farmerId`: Must be valid ObjectId, must reference existing farmer user
- `sellerId`: Must be valid ObjectId, must reference existing seller user
- `items`: Array with at least one item
- `total`: Must be positive number
- `deliveryAddress`: Complete address object required
- `paymentMethod`: Must be valid payment method

### Status Transitions
Valid status transitions:
- `pending` → `confirmed` | `cancelled`
- `confirmed` → `processing` | `cancelled`
- `processing` → `shipped` | `cancelled`
- `shipped` → `delivered`
- `delivered` → `return_requested` | `complaint`
- `return_requested` → `return_approved` | `return_rejected`
- `return_approved` → `returned`

## Business Logic

### Order Creation Flow
1. Authenticate farmer via JWT token
2. Validate all items (check product availability, stock)
3. Calculate subtotal for each item
4. Calculate total (subtotal + delivery - discount)
5. Generate unique order number
6. Create order document with status 'pending'
7. Update product stock (decrease quantity)
8. Clear farmer's cart
9. Send notification to seller
10. Return order object

### Status Update Flow
1. Authenticate user (farmer or seller based on action)
2. Find order by ID
3. Verify user has permission to update status
4. Validate status transition
5. Update order status
6. If status is 'delivered', update payment status to 'paid' (if COD)
7. Send notification to relevant party
8. Return updated order

### Return Request Flow
1. Authenticate farmer via JWT token
2. Find order by ID
3. Verify order belongs to farmer
4. Check if order is eligible for return (status must be 'delivered', within return period)
5. Create return request
6. Update order status to 'return_requested'
7. Send notification to seller
8. Return updated order

### Return Approval Flow
1. Authenticate seller via JWT token
2. Find order by ID
3. Verify order belongs to seller
4. Check if return request exists and is pending
5. Update return request status to 'approved'
6. Update order status to 'return_approved'
7. Schedule pickup (if applicable)
8. Send notification to farmer
9. Return updated order

## Example Usage (Node.js/Express)

```javascript
const mongoose = require('mongoose');

const orderSchema = new mongoose.Schema({
  orderNumber: {
    type: String,
    unique: true,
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
  items: [{
    productId: { type: mongoose.Schema.Types.ObjectId, ref: 'Product' },
    productName: String,
    price: Number,
    quantity: Number,
    unit: String,
    emoji: String,
    subtotal: Number
  }],
  subtotal: { type: Number, required: true },
  deliveryCharge: { type: Number, default: 0 },
  discount: { type: Number, default: 0 },
  total: { type: Number, required: true },
  status: {
    type: String,
    enum: ['pending', 'confirmed', 'processing', 'shipped', 'delivered', 
           'cancelled', 'return_requested', 'return_approved', 'return_rejected', 
           'returned', 'complaint'],
    default: 'pending',
    index: true
  },
  deliveryAddress: {
    addressLine1: String,
    addressLine2: String,
    city: String,
    state: String,
    pincode: String,
    contactPhone: String
  },
  paymentMethod: {
    type: String,
    enum: ['cash_on_delivery', 'upi', 'card', 'wallet'],
    required: true
  },
  paymentStatus: {
    type: String,
    enum: ['pending', 'paid', 'failed', 'refunded'],
    default: 'pending'
  },
  createdAt: { type: Date, default: Date.now, index: true },
  updatedAt: { type: Date, default: Date.now }
});

// Generate unique order number
orderSchema.statics.generateOrderNumber = async function() {
  const count = await this.countDocuments();
  return `ORD${String(count + 1).padStart(6, '0')}`;
};

// Calculate total
orderSchema.methods.calculateTotal = function() {
  this.subtotal = this.items.reduce((sum, item) => sum + item.subtotal, 0);
  this.total = this.subtotal + this.deliveryCharge - this.discount;
  return this;
};

// Update status with validation
orderSchema.methods.updateStatus = function(newStatus) {
  const validTransitions = {
    'pending': ['confirmed', 'cancelled'],
    'confirmed': ['processing', 'cancelled'],
    'processing': ['shipped', 'cancelled'],
    'shipped': ['delivered'],
    'delivered': ['return_requested', 'complaint']
  };
  
  if (validTransitions[this.status]?.includes(newStatus)) {
    this.status = newStatus;
    this.updatedAt = Date.now();
    return this.save();
  }
  throw new Error(`Invalid status transition from ${this.status} to ${newStatus}`);
};

const Order = mongoose.model('Order', orderSchema);
module.exports = Order;
```

## Database Relationships

- **Order → Farmer (User)**: Many-to-One (Multiple orders belong to one farmer)
- **Order → Seller (User)**: Many-to-One (Multiple orders belong to one seller)
- **Order → Products**: Many-to-Many (Order contains multiple products)
- **Order → Return Request**: One-to-One (Order can have one return request)
- **Order → Complaint**: One-to-One (Order can have one complaint)

## Notes

- Order number should be unique and human-readable
- Product prices should be snapshotted at order time (don't reference current price)
- Stock should be updated atomically when order is created
- Status transitions should be validated
- Return requests should have time limits (e.g., 7 days after delivery)
- Payment status should be updated automatically based on payment method and order status

