# Review Model Documentation

## Overview
Review model products par farmers ke reviews aur ratings ko represent karta hai. Har review mein rating (1-5 stars), text review, aur metadata hoti hai.

## MongoDB Schema

```javascript
{
  _id: ObjectId,                    // MongoDB auto-generated ID
  productId: ObjectId,              // Reference to Product - required, indexed
  farmerId: ObjectId,               // Reference to User (farmer) - required, indexed
  orderId: ObjectId,                // Reference to Order (optional) - indexed
  
  // Review Content
  rating: Number,                    // Rating 1-5 (required)
  text: String,                      // Review text (optional but recommended)
  
  // Review Status
  status: String,                   // 'pending' | 'approved' | 'rejected' | 'hidden'
  isVerified: Boolean,              // Verified purchase (default: false)
  
  // Helpful Votes
  helpfulCount: Number,             // Number of users who found this helpful (default: 0)
  helpfulVotes: [ObjectId],         // Array of user IDs who voted helpful
  
  // Moderation
  reportedCount: Number,            // Number of times reported (default: 0)
  reportedBy: [ObjectId],           // Array of user IDs who reported
  moderationNotes: String,          // Admin moderation notes
  
  // Metadata
  createdAt: Date,                  // Review creation timestamp - indexed
  updatedAt: Date,                  // Last update timestamp
  approvedAt: Date,                  // Approval timestamp
  editedAt: Date                     // Last edit timestamp
}
```

## Indexes

```javascript
// Required indexes for performance
db.reviews.createIndex({ productId: 1 })
db.reviews.createIndex({ farmerId: 1 })
db.reviews.createIndex({ orderId: 1 })
db.reviews.createIndex({ rating: 1 })
db.reviews.createIndex({ status: 1 })
db.reviews.createIndex({ createdAt: -1 })
db.reviews.createIndex({ productId: 1, status: 1 })
db.reviews.createIndex({ productId: 1, rating: 1 })
```

## Model Methods (Mongoose)

### Static Methods

#### `findByProduct(productId, status)`
```javascript
// Find reviews by product
Review.findByProduct('507f1f77bcf86cd799439012', 'approved')
```

#### `findByFarmer(farmerId)`
```javascript
// Find all reviews by farmer
Review.findByFarmer('507f1f77bcf86cd799439010')
```

#### `getProductRating(productId)`
```javascript
// Get aggregated rating for product
const rating = await Review.getProductRating('507f1f77bcf86cd799439012')
// Returns: { averageRating: 4.5, totalReviews: 12, ratingDistribution: {...} }
```

#### `findPendingReviews()`
```javascript
// Find all pending reviews for moderation
Review.findPendingReviews()
```

### Instance Methods

#### `markHelpful(userId)`
```javascript
// Mark review as helpful
await review.markHelpful('507f1f77bcf86cd799439010')
```

#### `reportReview(userId, reason)`
```javascript
// Report review
await review.reportReview('507f1f77bcf86cd799439010', 'Spam')
```

#### `approve()`
```javascript
// Approve review
await review.approve()
```

#### `reject(reason)`
```javascript
// Reject review
await review.reject('Inappropriate content')
```

## API Endpoints

### Review Management Endpoints

#### `POST /api/reviews`
**Headers:** `Authorization: Bearer <token>`

**Request Body:**
```json
{
  "productId": "507f1f77bcf86cd799439012",
  "orderId": "507f1f77bcf86cd799439020",
  "rating": 5,
  "text": "Excellent quality tomatoes. Fresh and organic. Highly recommended!"
}
```

**Response:**
```json
{
  "success": true,
  "message": "Review submitted successfully",
  "review": {
    "_id": "507f1f77bcf86cd799439030",
    "productId": "507f1f77bcf86cd799439012",
    "farmerId": "507f1f77bcf86cd799439010",
    "orderId": "507f1f77bcf86cd799439020",
    "rating": 5,
    "text": "Excellent quality tomatoes...",
    "status": "pending",
    "isVerified": true,
    "createdAt": "2024-01-15T10:30:00Z"
  }
}
```

#### `GET /api/products/:productId/reviews`
**Query Parameters:**
- `status`: Filter by status (default: 'approved')
- `rating`: Filter by rating (1-5)
- `sort`: Sort by (newest, oldest, helpful, rating)
- `page`: Page number
- `limit`: Items per page

**Response:**
```json
{
  "success": true,
  "reviews": [
    {
      "_id": "507f1f77bcf86cd799439030",
      "farmerId": "507f1f77bcf86cd799439010",
      "farmerName": "Ramesh Kumar",
      "rating": 5,
      "text": "Excellent quality tomatoes...",
      "isVerified": true,
      "helpfulCount": 3,
      "createdAt": "2024-01-15T10:30:00Z"
    }
  ],
  "pagination": {
    "currentPage": 1,
    "totalPages": 3,
    "totalReviews": 25
  },
  "summary": {
    "averageRating": 4.5,
    "totalReviews": 25,
    "ratingDistribution": {
      "5": 12,
      "4": 8,
      "3": 3,
      "2": 1,
      "1": 1
    }
  }
}
```

#### `GET /api/reviews/:id`
**Response:**
```json
{
  "success": true,
  "review": {
    "_id": "507f1f77bcf86cd799439030",
    "productId": "507f1f77bcf86cd799439012",
    "productName": "Organic Tomatoes",
    "farmerId": "507f1f77bcf86cd799439010",
    "farmerName": "Ramesh Kumar",
    "rating": 5,
    "text": "Excellent quality tomatoes...",
    "isVerified": true,
    "helpfulCount": 3,
    "createdAt": "2024-01-15T10:30:00Z"
  }
}
```

#### `PUT /api/reviews/:id`
**Headers:** `Authorization: Bearer <token>`

**Request Body:**
```json
{
  "rating": 4,
  "text": "Updated review text"
}
```

**Response:**
```json
{
  "success": true,
  "message": "Review updated successfully",
  "review": { /* updated review */ }
}
```

#### `DELETE /api/reviews/:id`
**Headers:** `Authorization: Bearer <token>`

**Response:**
```json
{
  "success": true,
  "message": "Review deleted successfully"
}
```

#### `POST /api/reviews/:id/helpful`
**Headers:** `Authorization: Bearer <token>`

**Response:**
```json
{
  "success": true,
  "message": "Marked as helpful",
  "helpfulCount": 4
}
```

#### `POST /api/reviews/:id/report`
**Headers:** `Authorization: Bearer <token>`

**Request Body:**
```json
{
  "reason": "Spam"
}
```

**Response:**
```json
{
  "success": true,
  "message": "Review reported"
}
```

### Admin Endpoints

#### `PUT /api/admin/reviews/:id/approve`
**Headers:** `Authorization: Bearer <admin_token>`

**Response:**
```json
{
  "success": true,
  "message": "Review approved",
  "review": { /* updated review */ }
}
```

#### `PUT /api/admin/reviews/:id/reject`
**Headers:** `Authorization: Bearer <admin_token>`

**Request Body:**
```json
{
  "reason": "Inappropriate content"
}
```

**Response:**
```json
{
  "success": true,
  "message": "Review rejected",
  "review": { /* updated review */ }
}
```

## Validation Rules

### Required Fields
- `productId`: Must be valid ObjectId, must reference existing product
- `farmerId`: Must be valid ObjectId, must reference existing farmer
- `rating`: Must be integer between 1 and 5

### Optional Fields
- `text`: Maximum 1000 characters
- `orderId`: If provided, must reference existing order

### Business Rules
- One review per product per farmer (can update existing)
- Review can only be submitted after order is delivered
- Verified purchase if orderId is provided
- Reviews are pending moderation by default
- Text review is optional but recommended for ratings below 4

## Business Logic

### Review Submission Flow
1. Authenticate farmer via JWT token
2. Validate product exists
3. Check if farmer already reviewed this product
4. If orderId provided, verify order belongs to farmer and is delivered
5. Validate rating (1-5)
6. Create review with status 'pending'
7. If orderId provided, mark as verified purchase
8. Trigger product rating recalculation (async)
9. Send notification to seller
10. Return review object

### Review Update Flow
1. Authenticate farmer via JWT token
2. Find review by ID
3. Verify review belongs to farmer
4. Check if review can be edited (within 7 days of creation)
5. Update review fields
6. Set editedAt timestamp
7. If rating changed, trigger product rating recalculation
8. Return updated review

### Rating Aggregation Flow
1. When review is added/updated/deleted
2. Find all approved reviews for the product
3. Calculate average rating
4. Count total reviews
5. Calculate rating distribution
6. Update product's averageRating and totalReviews
7. Save product

### Helpful Vote Flow
1. Authenticate user via JWT token
2. Find review by ID
3. Check if user already voted
4. If not voted, add user to helpfulVotes array
5. Increment helpfulCount
6. Return updated helpfulCount

## Example Usage (Node.js/Express)

```javascript
const mongoose = require('mongoose');

const reviewSchema = new mongoose.Schema({
  productId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Product',
    required: true,
    index: true
  },
  farmerId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
    index: true
  },
  orderId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Order',
    index: true
  },
  rating: {
    type: Number,
    required: true,
    min: 1,
    max: 5,
    index: true
  },
  text: {
    type: String,
    maxlength: 1000,
    trim: true
  },
  status: {
    type: String,
    enum: ['pending', 'approved', 'rejected', 'hidden'],
    default: 'pending',
    index: true
  },
  isVerified: {
    type: Boolean,
    default: false
  },
  helpfulCount: {
    type: Number,
    default: 0
  },
  helpfulVotes: [{
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  }],
  reportedCount: {
    type: Number,
    default: 0
  },
  createdAt: { type: Date, default: Date.now, index: true },
  updatedAt: { type: Date, default: Date.now },
  editedAt: Date
});

// One review per product per farmer
reviewSchema.index({ productId: 1, farmerId: 1 }, { unique: true });

// Get product rating aggregation
reviewSchema.statics.getProductRating = async function(productId) {
  const reviews = await this.find({
    productId,
    status: 'approved'
  });
  
  if (reviews.length === 0) {
    return {
      averageRating: 0,
      totalReviews: 0,
      ratingDistribution: { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 }
    };
  }
  
  const totalRating = reviews.reduce((sum, r) => sum + r.rating, 0);
  const averageRating = totalRating / reviews.length;
  
  const distribution = { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 };
  reviews.forEach(r => distribution[r.rating]++);
  
  return {
    averageRating: Math.round(averageRating * 10) / 10,
    totalReviews: reviews.length,
    ratingDistribution: distribution
  };
};

// Mark as helpful
reviewSchema.methods.markHelpful = function(userId) {
  if (!this.helpfulVotes.includes(userId)) {
    this.helpfulVotes.push(userId);
    this.helpfulCount = this.helpfulVotes.length;
    return this.save();
  }
  return Promise.resolve(this);
};

// Approve review
reviewSchema.methods.approve = async function() {
  this.status = 'approved';
  this.approvedAt = Date.now();
  await this.save();
  
  // Update product rating
  const Product = mongoose.model('Product');
  const product = await Product.findById(this.productId);
  if (product) {
    await product.updateRating();
  }
  
  return this;
};

// Auto-update timestamp
reviewSchema.pre('save', function(next) {
  this.updatedAt = Date.now();
  if (this.isModified('text') || this.isModified('rating')) {
    this.editedAt = Date.now();
  }
  next();
});

const Review = mongoose.model('Review', reviewSchema);
module.exports = Review;
```

## Database Relationships

- **Review → Product**: Many-to-One (Multiple reviews for one product)
- **Review → Farmer (User)**: Many-to-One (Multiple reviews by one farmer)
- **Review → Order**: Many-to-One (Review can be linked to order)

## Notes

- Reviews should be moderated before showing publicly
- One review per product per farmer (can update existing)
- Verified purchase badge if review is linked to order
- Rating aggregation should be done asynchronously
- Consider implementing review helpfulness algorithm
- Spam detection and reporting mechanism important
- Reviews can be edited within 7 days of creation

