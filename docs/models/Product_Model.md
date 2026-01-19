# Product Model Documentation

## Overview
Product model sabhi products ko represent karta hai jo sellers apne catalog mein list karte hain. Har product ki detailed information, pricing, availability, aur reviews hoti hain.

## MongoDB Schema

```javascript
{
  _id: ObjectId,                    // MongoDB auto-generated ID
  sellerId: ObjectId,               // Reference to User (seller) - required, indexed
  name: String,                      // Product name (required, indexed)
  description: String,               // Product description
  price: Number,                     // Price per unit (required, min: 0)
  unit: String,                      // Unit of measurement (required) - e.g., "kg", "litre", "piece"
  quantity: Number,                  // Available quantity (required, min: 0)
  status: String,                    // 'active' | 'inactive' | 'out_of_stock' (default: 'active')
  category: String,                  // Product category (indexed) - e.g., "Vegetables", "Grains", "Dairy"
  images: [String],                  // Array of image URLs
  emoji: String,                     // Emoji icon for quick identification
  tags: [String],                    // Searchable tags
  
  // Pricing & Discounts
  originalPrice: Number,             // Original price (for discount display)
  discount: Number,                  // Discount percentage (0-100)
  isOnSale: Boolean,                 // Sale status flag
  
  // Stock Management
  minOrderQuantity: Number,          // Minimum order quantity (default: 1)
  maxOrderQuantity: Number,          // Maximum order quantity per order
  lowStockThreshold: Number,         // Alert when stock falls below this (default: 10)
  
  // Quality & Certifications
  quality: String,                   // 'organic' | 'premium' | 'standard'
  certifications: [String],          // e.g., ["Organic Certified", "FPO Member"]
  expiryDate: Date,                  // For perishable items
  
  // Reviews & Ratings (aggregated)
  averageRating: Number,             // Average rating (0-5, default: 0)
  totalReviews: Number,              // Total number of reviews (default: 0)
  
  // Metadata
  views: Number,                     // Product view count (default: 0)
  salesCount: Number,                // Total units sold (default: 0)
  createdAt: Date,                   // Creation timestamp
  updatedAt: Date,                   // Last update timestamp
  createdBy: ObjectId,               // Reference to User who created
  lastModifiedBy: ObjectId           // Reference to User who last modified
}
```

## Indexes

```javascript
// Required indexes for performance
db.products.createIndex({ sellerId: 1 })
db.products.createIndex({ name: 1 })
db.products.createIndex({ category: 1 })
db.products.createIndex({ status: 1 })
db.products.createIndex({ price: 1 })
db.products.createIndex({ createdAt: -1 })
db.products.createIndex({ averageRating: -1 })
db.products.createIndex({ name: "text", description: "text", tags: "text" }) // Text search
```

## Model Methods (Mongoose)

### Static Methods

#### `findBySeller(sellerId)`
```javascript
// Find all products by seller
Product.findBySeller('507f1f77bcf86cd799439011')
```

#### `findActiveProducts()`
```javascript
// Find all active products
Product.findActiveProducts()
```

#### `searchProducts(query)`
```javascript
// Search products by name, description, or tags
Product.searchProducts('tomato')
```

#### `findByCategory(category)`
```javascript
// Find products by category
Product.findByCategory('Vegetables')
```

#### `findLowStock()`
```javascript
// Find products with low stock
Product.findLowStock()
```

### Instance Methods

#### `updateStock(quantity)`
```javascript
// Update product stock after order
product.updateStock(-5) // Decrease by 5
```

#### `calculateDiscount()`
```javascript
// Calculate discount percentage
const discount = product.calculateDiscount()
```

#### `isAvailable()`
```javascript
// Check if product is available for purchase
const available = product.isAvailable()
```

#### `updateRating()`
```javascript
// Recalculate average rating from reviews
await product.updateRating()
```

## API Endpoints

### Product Listing Endpoints

#### `GET /api/products`
**Query Parameters:**
- `sellerId`: Filter by seller ID
- `category`: Filter by category
- `status`: Filter by status (active, inactive, out_of_stock)
- `minPrice`: Minimum price filter
- `maxPrice`: Maximum price filter
- `search`: Search in name, description, tags
- `sort`: Sort by (price, rating, createdAt, salesCount)
- `order`: Sort order (asc, desc)
- `page`: Page number (default: 1)
- `limit`: Items per page (default: 20)

**Response:**
```json
{
  "success": true,
  "products": [
    {
      "_id": "507f1f77bcf86cd799439012",
      "name": "Organic Tomatoes",
      "description": "Fresh, organic farm tomatoes",
      "price": 30,
      "unit": "kg",
      "quantity": 50,
      "status": "active",
      "category": "Vegetables",
      "images": ["https://example.com/tomato.jpg"],
      "emoji": "🍅",
      "averageRating": 4.5,
      "totalReviews": 12,
      "sellerId": "507f1f77bcf86cd799439011",
      "sellerName": "Green Harvest Farm"
    }
  ],
  "pagination": {
    "currentPage": 1,
    "totalPages": 5,
    "totalProducts": 100,
    "hasNext": true,
    "hasPrev": false
  }
}
```

#### `GET /api/products/:id`
**Response:**
```json
{
  "success": true,
  "product": {
    "_id": "507f1f77bcf86cd799439012",
    "name": "Organic Tomatoes",
    "description": "Fresh, organic farm tomatoes",
    "price": 30,
    "unit": "kg",
    "quantity": 50,
    "status": "active",
    "category": "Vegetables",
    "images": ["https://example.com/tomato.jpg"],
    "emoji": "🍅",
    "tags": ["organic", "fresh", "vegetables"],
    "averageRating": 4.5,
    "totalReviews": 12,
    "sellerId": "507f1f77bcf86cd799439011",
    "sellerName": "Green Harvest Farm",
    "sellerLocation": "Nashik, Maharashtra",
    "createdAt": "2024-01-15T10:30:00Z",
    "updatedAt": "2024-01-20T15:45:00Z"
  }
}
```

### Seller Product Management Endpoints

#### `POST /api/products`
**Headers:** `Authorization: Bearer <token>`

**Request Body:**
```json
{
  "name": "Organic Tomatoes",
  "description": "Fresh, organic farm tomatoes",
  "price": 30,
  "unit": "kg",
  "quantity": 50,
  "category": "Vegetables",
  "images": ["https://example.com/tomato.jpg"],
  "emoji": "🍅",
  "tags": ["organic", "fresh"],
  "quality": "organic",
  "minOrderQuantity": 1,
  "maxOrderQuantity": 100
}
```

**Response:**
```json
{
  "success": true,
  "message": "Product created successfully",
  "product": {
    "_id": "507f1f77bcf86cd799439012",
    "name": "Organic Tomatoes",
    "price": 30,
    "status": "active",
    "createdAt": "2024-01-15T10:30:00Z"
  }
}
```

#### `PUT /api/products/:id`
**Headers:** `Authorization: Bearer <token>`

**Request Body:**
```json
{
  "name": "Premium Organic Tomatoes",
  "price": 35,
  "quantity": 40,
  "status": "active"
}
```

**Response:**
```json
{
  "success": true,
  "message": "Product updated successfully",
  "product": { /* updated product object */ }
}
```

#### `DELETE /api/products/:id`
**Headers:** `Authorization: Bearer <token>`

**Response:**
```json
{
  "success": true,
  "message": "Product deleted successfully"
}
```

#### `GET /api/sellers/:sellerId/products`
**Response:**
```json
{
  "success": true,
  "products": [ /* array of products */ ],
  "stats": {
    "totalProducts": 25,
    "activeProducts": 20,
    "inactiveProducts": 3,
    "outOfStock": 2,
    "lowStock": 5
  }
}
```

## Validation Rules

### Required Fields
- `sellerId`: Must be valid ObjectId, must reference existing seller user
- `name`: Minimum 2 characters, maximum 200 characters
- `price`: Must be positive number, minimum 0.01
- `unit`: Must be one of valid units (kg, litre, piece, etc.)
- `quantity`: Must be non-negative integer

### Optional Fields
- `status`: Must be one of: 'active', 'inactive', 'out_of_stock'
- `category`: Predefined categories list
- `discount`: Must be between 0 and 100
- `minOrderQuantity`: Must be positive, default: 1
- `maxOrderQuantity`: Must be greater than minOrderQuantity

## Business Logic

### Product Creation Flow
1. Authenticate seller via JWT token
2. Validate all required fields
3. Check if seller exists and is active
4. Set default values (status: 'active', averageRating: 0, etc.)
5. Create product document
6. Return created product

### Product Update Flow
1. Authenticate seller via JWT token
2. Find product by ID
3. Verify product belongs to authenticated seller
4. Validate update data
5. If quantity is updated, check if status needs to change
6. Update product document
7. Return updated product

### Stock Management Flow
1. When order is placed, decrease product quantity
2. If quantity reaches 0, set status to 'out_of_stock'
3. If quantity falls below lowStockThreshold, trigger alert
4. When order is cancelled, increase product quantity back

### Rating Update Flow
1. When review is added/updated/deleted
2. Aggregate all reviews for the product
3. Calculate new average rating
4. Update product's averageRating and totalReviews
5. Save product

## Example Usage (Node.js/Express)

```javascript
const mongoose = require('mongoose');

const productSchema = new mongoose.Schema({
  sellerId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
    index: true
  },
  name: {
    type: String,
    required: true,
    trim: true,
    maxlength: 200,
    index: true
  },
  description: String,
  price: {
    type: Number,
    required: true,
    min: 0.01
  },
  unit: {
    type: String,
    required: true,
    enum: ['kg', 'litre', 'piece', 'pack', 'dozen']
  },
  quantity: {
    type: Number,
    required: true,
    min: 0,
    default: 0
  },
  status: {
    type: String,
    enum: ['active', 'inactive', 'out_of_stock'],
    default: 'active',
    index: true
  },
  category: {
    type: String,
    index: true
  },
  images: [String],
  emoji: String,
  tags: [String],
  averageRating: {
    type: Number,
    default: 0,
    min: 0,
    max: 5
  },
  totalReviews: {
    type: Number,
    default: 0
  },
  createdAt: { type: Date, default: Date.now },
  updatedAt: { type: Date, default: Date.now }
});

// Update stock method
productSchema.methods.updateStock = function(quantity) {
  this.quantity += quantity;
  if (this.quantity <= 0) {
    this.quantity = 0;
    this.status = 'out_of_stock';
  } else if (this.status === 'out_of_stock' && this.quantity > 0) {
    this.status = 'active';
  }
  return this.save();
};

// Check availability
productSchema.methods.isAvailable = function() {
  return this.status === 'active' && this.quantity > 0;
};

// Update rating from reviews
productSchema.methods.updateRating = async function() {
  const Review = mongoose.model('Review');
  const reviews = await Review.find({ productId: this._id });
  
  if (reviews.length === 0) {
    this.averageRating = 0;
    this.totalReviews = 0;
  } else {
    const totalRating = reviews.reduce((sum, review) => sum + review.rating, 0);
    this.averageRating = totalRating / reviews.length;
    this.totalReviews = reviews.length;
  }
  
  return this.save();
};

// Auto-update status based on quantity
productSchema.pre('save', function(next) {
  if (this.quantity === 0 && this.status === 'active') {
    this.status = 'out_of_stock';
  }
  this.updatedAt = Date.now();
  next();
});

const Product = mongoose.model('Product', productSchema);
module.exports = Product;
```

## Database Relationships

- **Product → Seller (User)**: Many-to-One (Multiple products belong to one seller)
- **Product → Order Items**: One-to-Many (Product can be in multiple order items)
- **Product → Reviews**: One-to-Many (Product can have multiple reviews)
- **Product → Cart Items**: One-to-Many (Product can be in multiple carts)

## Notes

- Product deletion should be soft delete (set status to 'inactive')
- Stock updates should be atomic operations
- Rating calculations should be done asynchronously
- Image uploads should be handled via file storage service (AWS S3, Cloudinary, etc.)
- Search functionality should use MongoDB text indexes or external search service (Elasticsearch)

