# Cart Model Documentation

## Overview
Cart model temporary shopping cart ko represent karta hai jo farmers products ko add karte hain order place karne se pehle. Cart session-based ya user-based ho sakta hai.

## MongoDB Schema

```javascript
{
  _id: ObjectId,                    // MongoDB auto-generated ID
  farmerId: ObjectId,               // Reference to User (farmer) - required, indexed
  sessionId: String,                // Session ID for guest users (optional)
  
  // Cart Items
  items: [{
    productId: ObjectId,            // Reference to Product - required
    productName: String,            // Product name snapshot
    price: Number,                   // Price per unit at time of adding
    quantity: Number,               // Quantity in cart (min: 1)
    unit: String,                   // Unit of measurement
    emoji: String,                  // Product emoji
    image: String,                  // Product image URL
    subtotal: Number                // price * quantity
  }],
  
  // Cart Totals
  subtotal: Number,                 // Sum of all item subtotals
  deliveryCharge: Number,           // Estimated delivery charge
  discount: Number,                 // Applied discount
  total: Number,                    // Final total amount
  
  // Metadata
  createdAt: Date,                 // Cart creation timestamp
  updatedAt: Date,                  // Last update timestamp
  expiresAt: Date                  // Cart expiration (for guest users)
}
```

## Indexes

```javascript
// Required indexes for performance
db.carts.createIndex({ farmerId: 1 }, { unique: true, sparse: true })
db.carts.createIndex({ sessionId: 1 }, { unique: true, sparse: true })
db.carts.createIndex({ expiresAt: 1 }, { expireAfterSeconds: 0 }) // TTL index
db.carts.createIndex({ updatedAt: -1 })
```

## Model Methods (Mongoose)

### Static Methods

#### `findByFarmer(farmerId)`
```javascript
// Find cart by farmer ID
Cart.findByFarmer('507f1f77bcf86cd799439011')
```

#### `findBySession(sessionId)`
```javascript
// Find cart by session ID
Cart.findBySession('session123')
```

#### `createOrGetCart(farmerId)`
```javascript
// Get existing cart or create new one
const cart = await Cart.createOrGetCart('507f1f77bcf86cd799439011')
```

### Instance Methods

#### `addItem(productId, quantity)`
```javascript
// Add item to cart
await cart.addItem('507f1f77bcf86cd799439012', 5)
```

#### `updateItemQuantity(productId, quantity)`
```javascript
// Update item quantity
await cart.updateItemQuantity('507f1f77bcf86cd799439012', 10)
```

#### `removeItem(productId)`
```javascript
// Remove item from cart
await cart.removeItem('507f1f77bcf86cd799439012')
```

#### `clearCart()`
```javascript
// Clear all items from cart
await cart.clearCart()
```

#### `calculateTotals()`
```javascript
// Recalculate cart totals
cart.calculateTotals()
```

#### `mergeCart(otherCart)`
```javascript
// Merge another cart into this cart
await cart.mergeCart(guestCart)
```

## API Endpoints

### Cart Management Endpoints

#### `GET /api/cart`
**Headers:** `Authorization: Bearer <token>`

**Response:**
```json
{
  "success": true,
  "cart": {
    "_id": "507f1f77bcf86cd799439025",
    "farmerId": "507f1f77bcf86cd799439010",
    "items": [
      {
        "productId": "507f1f77bcf86cd799439012",
        "productName": "Organic Tomatoes",
        "price": 30,
        "quantity": 5,
        "unit": "kg",
        "emoji": "🍅",
        "subtotal": 150
      },
      {
        "productId": "507f1f77bcf86cd799439013",
        "productName": "Fresh Milk",
        "price": 45,
        "quantity": 10,
        "unit": "litre",
        "emoji": "🥛",
        "subtotal": 450
      }
    ],
    "subtotal": 600,
    "deliveryCharge": 0,
    "discount": 0,
    "total": 600,
    "updatedAt": "2024-01-15T10:30:00Z"
  }
}
```

#### `POST /api/cart/items`
**Headers:** `Authorization: Bearer <token>`

**Request Body:**
```json
{
  "productId": "507f1f77bcf86cd799439012",
  "quantity": 5
}
```

**Response:**
```json
{
  "success": true,
  "message": "Item added to cart",
  "cart": { /* updated cart object */ }
}
```

#### `PUT /api/cart/items/:productId`
**Headers:** `Authorization: Bearer <token>`

**Request Body:**
```json
{
  "quantity": 10
}
```

**Response:**
```json
{
  "success": true,
  "message": "Cart item updated",
  "cart": { /* updated cart object */ }
}
```

#### `DELETE /api/cart/items/:productId`
**Headers:** `Authorization: Bearer <token>`

**Response:**
```json
{
  "success": true,
  "message": "Item removed from cart",
  "cart": { /* updated cart object */ }
}
```

#### `DELETE /api/cart`
**Headers:** `Authorization: Bearer <token>`

**Response:**
```json
{
  "success": true,
  "message": "Cart cleared"
}
```

## Validation Rules

### Required Fields
- `farmerId` or `sessionId`: At least one must be present
- `items`: Array (can be empty)
- Each item must have: `productId`, `quantity` (min: 1)

### Business Rules
- Maximum items in cart: 50 (configurable)
- Maximum quantity per item: Based on product's maxOrderQuantity
- Cart expires after 7 days of inactivity (for guest users)
- Product must be active and in stock to add to cart

## Business Logic

### Add Item Flow
1. Authenticate farmer via JWT token
2. Get or create cart for farmer
3. Validate product exists and is available
4. Check if product already in cart
5. If exists, update quantity (add to existing)
6. If not exists, add new item
7. Validate quantity limits (min, max)
8. Recalculate cart totals
9. Return updated cart

### Update Quantity Flow
1. Authenticate farmer via JWT token
2. Find cart by farmer ID
3. Find item in cart by productId
4. Validate new quantity (must be > 0)
5. If quantity is 0, remove item
6. Update item quantity
7. Recalculate cart totals
8. Return updated cart

### Remove Item Flow
1. Authenticate farmer via JWT token
2. Find cart by farmer ID
3. Remove item from items array
4. Recalculate cart totals
5. Return updated cart

### Clear Cart Flow
1. Authenticate farmer via JWT token
2. Find cart by farmer ID
3. Clear items array
4. Reset totals to 0
5. Return empty cart

### Cart to Order Flow
1. Authenticate farmer via JWT token
2. Get cart by farmer ID
3. Validate cart has items
4. Validate all products are still available
5. Create order from cart items
6. Clear cart
7. Return order object

## Example Usage (Node.js/Express)

```javascript
const mongoose = require('mongoose');

const cartItemSchema = new mongoose.Schema({
  productId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Product',
    required: true
  },
  productName: String,
  price: Number,
  quantity: {
    type: Number,
    required: true,
    min: 1
  },
  unit: String,
  emoji: String,
  image: String,
  subtotal: Number
});

const cartSchema = new mongoose.Schema({
  farmerId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    index: true,
    sparse: true
  },
  sessionId: {
    type: String,
    index: true,
    sparse: true
  },
  items: [cartItemSchema],
  subtotal: { type: Number, default: 0 },
  deliveryCharge: { type: Number, default: 0 },
  discount: { type: Number, default: 0 },
  total: { type: Number, default: 0 },
  createdAt: { type: Date, default: Date.now },
  updatedAt: { type: Date, default: Date.now },
  expiresAt: Date
});

// TTL index for automatic expiration
cartSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

// Get or create cart
cartSchema.statics.createOrGetCart = async function(farmerId) {
  let cart = await this.findOne({ farmerId });
  if (!cart) {
    cart = await this.create({ farmerId, items: [] });
  }
  return cart;
};

// Add item to cart
cartSchema.methods.addItem = async function(productId, quantity) {
  const Product = mongoose.model('Product');
  const product = await Product.findById(productId);
  
  if (!product || !product.isAvailable()) {
    throw new Error('Product not available');
  }
  
  const existingItem = this.items.find(
    item => item.productId.toString() === productId.toString()
  );
  
  if (existingItem) {
    existingItem.quantity += quantity;
    existingItem.subtotal = existingItem.price * existingItem.quantity;
  } else {
    this.items.push({
      productId,
      productName: product.name,
      price: product.price,
      quantity,
      unit: product.unit,
      emoji: product.emoji,
      image: product.images[0],
      subtotal: product.price * quantity
    });
  }
  
  this.calculateTotals();
  this.updatedAt = Date.now();
  return this.save();
};

// Update item quantity
cartSchema.methods.updateItemQuantity = async function(productId, quantity) {
  if (quantity <= 0) {
    return this.removeItem(productId);
  }
  
  const item = this.items.find(
    item => item.productId.toString() === productId.toString()
  );
  
  if (!item) {
    throw new Error('Item not found in cart');
  }
  
  item.quantity = quantity;
  item.subtotal = item.price * quantity;
  
  this.calculateTotals();
  this.updatedAt = Date.now();
  return this.save();
};

// Remove item
cartSchema.methods.removeItem = function(productId) {
  this.items = this.items.filter(
    item => item.productId.toString() !== productId.toString()
  );
  this.calculateTotals();
  this.updatedAt = Date.now();
  return this.save();
};

// Clear cart
cartSchema.methods.clearCart = function() {
  this.items = [];
  this.subtotal = 0;
  this.deliveryCharge = 0;
  this.discount = 0;
  this.total = 0;
  this.updatedAt = Date.now();
  return this.save();
};

// Calculate totals
cartSchema.methods.calculateTotals = function() {
  this.subtotal = this.items.reduce((sum, item) => sum + item.subtotal, 0);
  this.total = this.subtotal + this.deliveryCharge - this.discount;
  return this;
};

// Auto-update timestamp
cartSchema.pre('save', function(next) {
  this.updatedAt = Date.now();
  next();
});

const Cart = mongoose.model('Cart', cartSchema);
module.exports = Cart;
```

## Database Relationships

- **Cart → Farmer (User)**: One-to-One (One cart per farmer)
- **Cart → Products**: Many-to-Many (Cart contains multiple products)

## Notes

- Cart should be cleared after successful order placement
- Product prices should be snapshotted when added to cart
- Cart should validate product availability before checkout
- Guest carts (session-based) should be merged with user cart on login
- Cart expiration helps manage storage and ensures fresh data
- Consider implementing cart abandonment tracking for analytics

