# Models Documentation Index

Yeh directory sabhi database models ki detailed documentation contain karti hai. Har model ke liye separate file hai jo complete schema, API endpoints, validation rules, business logic, aur example code provide karti hai.

## Available Models

### 1. [User Model](./User_Model.md)
- **Purpose**: System ke sabhi users (Farmers, Sellers, Mentors) ko represent karta hai
- **Key Features**: 
  - Role-based profiles (farmer, seller, mentor)
  - Authentication & authorization
  - Profile management
  - Address management

### 2. [Product Model](./Product_Model.md)
- **Purpose**: Sellers ke products ko represent karta hai
- **Key Features**:
  - Product catalog management
  - Stock management
  - Pricing & discounts
  - Category & tags
  - Reviews & ratings aggregation

### 3. [Order Model](./Order_Model.md)
- **Purpose**: Farmers ke orders ko represent karta hai
- **Key Features**:
  - Order creation & management
  - Status tracking
  - Payment processing
  - Delivery management
  - Order history

### 4. [Cart Model](./Cart_Model.md)
- **Purpose**: Shopping cart functionality ko represent karta hai
- **Key Features**:
  - Add/remove items
  - Quantity management
  - Cart totals calculation
  - Session-based carts
  - Cart expiration

### 5. [Review Model](./Review_Model.md)
- **Purpose**: Products par reviews aur ratings ko represent karta hai
- **Key Features**:
  - Rating system (1-5 stars)
  - Text reviews
  - Verified purchases
  - Helpful votes
  - Review moderation

### 6. [Message Model](./Message_Model.md)
- **Purpose**: Farmers aur sellers ke beech communication ko represent karta hai
- **Key Features**:
  - Conversation management
  - Real-time messaging
  - Order-related conversations
  - Unread tracking
  - Message history

### 7. [Complaint Model](./Complaint_Model.md)
- **Purpose**: Order-related complaints ko represent karta hai
- **Key Features**:
  - Complaint submission
  - Status tracking
  - Resolution management
  - Priority levels
  - Evidence attachments

### 8. [Return Request Model](./Return_Request_Model.md)
- **Purpose**: Order returns ko represent karta hai
- **Key Features**:
  - Return request submission
  - Approval/rejection workflow
  - Pickup scheduling
  - Refund processing
  - Return policy validation

## Model Relationships

```
User (Farmer)
  ├── Orders (1:N)
  ├── Cart (1:1)
  ├── Reviews (1:N)
  ├── Messages (1:N)
  ├── Complaints (1:N)
  └── Return Requests (1:N)

User (Seller)
  ├── Products (1:N)
  ├── Orders (1:N)
  ├── Messages (1:N)
  ├── Complaints (1:N)
  └── Return Requests (1:N)

Product
  ├── Order Items (1:N)
  ├── Cart Items (1:N)
  └── Reviews (1:N)

Order
  ├── Products (N:M via items)
  ├── Complaint (1:1)
  ├── Return Request (1:1)
  └── Conversation (1:1)
```

## Common Patterns

### Authentication
Sabhi protected endpoints ke liye JWT token required hai:
```
Authorization: Bearer <token>
```

### Pagination
List endpoints pagination support karte hain:
```
GET /api/resource?page=1&limit=20
```

### Response Format
Standard response format:
```json
{
  "success": true,
  "data": { /* resource data */ },
  "message": "Operation successful",
  "pagination": { /* if applicable */ }
}
```

### Error Format
Standard error format:
```json
{
  "success": false,
  "error": "Error message",
  "code": "ERROR_CODE"
}
```

## Database Setup

### MongoDB Connection
```javascript
const mongoose = require('mongoose');
mongoose.connect(process.env.MONGODB_URI, {
  useNewUrlParser: true,
  useUnifiedTopology: true
});
```

### Indexes
Har model ki documentation mein required indexes mention kiye gaye hain. Production mein inhe create karna zaroori hai performance ke liye.

### Validation
Har model mein validation rules define kiye gaye hain jo:
- Required fields check karte hain
- Data types validate karte hain
- Business rules enforce karte hain

## Integration Guide

### Step 1: Install Dependencies
```bash
npm install mongoose bcryptjs jsonwebtoken
```

### Step 2: Create Models
Har model ki documentation mein complete schema definition hai. Unhe models directory mein create karein.

### Step 3: Setup Routes
API endpoints ki documentation har model file mein hai. Unhe routes mein implement karein.

### Step 4: Add Middleware
- Authentication middleware (JWT verification)
- Validation middleware (request validation)
- Error handling middleware

### Step 5: Test Endpoints
Har endpoint ko test karein aur expected responses verify karein.

## Best Practices

1. **Always validate input** - Client-side aur server-side dono
2. **Use indexes** - Performance ke liye required indexes create karein
3. **Handle errors gracefully** - Proper error messages return karein
4. **Log important actions** - Audit trail ke liye
5. **Use transactions** - Multiple operations ke liye
6. **Implement rate limiting** - API abuse se bachne ke liye
7. **Sanitize inputs** - Security ke liye
8. **Use environment variables** - Sensitive data ke liye

## Support

Agar kisi model ke baare mein aur details chahiye, to respective model file check karein. Har file mein:
- Complete schema definition
- All API endpoints
- Validation rules
- Business logic
- Example code
- Database relationships

sab kuch detail mein explain kiya gaya hai.

