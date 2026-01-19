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
  description: String,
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
      image: product.images?.[0] || product.image || '',
      description: product.description || '',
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
  this.subtotal = this.items.reduce((sum, item) => sum + (item.subtotal || 0), 0);
  this.total = this.subtotal + this.deliveryCharge - this.discount;
  return this;
};

// Auto-update timestamp
cartSchema.pre('save', function(next) {
  this.updatedAt = Date.now();
  next();
});

module.exports = mongoose.model('Cart', cartSchema);

