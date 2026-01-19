const mongoose = require('mongoose');

const productSchema = new mongoose.Schema({
  sellerId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: [true, 'Seller ID is required'],
    index: true
  },
  name: {
    type: String,
    required: [true, 'Product name is required'],
    trim: true,
    maxlength: [200, 'Product name cannot exceed 200 characters'],
    index: true
  },
  description: {
    type: String,
    trim: true
  },
  price: {
    type: Number,
    required: [true, 'Price is required'],
    min: [0.01, 'Price must be greater than 0']
  },
  unit: {
    type: String,
    required: [true, 'Unit is required'],
    enum: ['kg', 'litre', 'piece', 'pack', 'dozen']
  },
  quantity: {
    type: Number,
    required: [true, 'Quantity is required'],
    min: [0, 'Quantity cannot be negative'],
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
  
  // Pricing & Discounts
  originalPrice: Number,
  discount: {
    type: Number,
    min: 0,
    max: 100,
    default: 0
  },
  isOnSale: { type: Boolean, default: false },
  
  // Stock Management
  minOrderQuantity: { type: Number, default: 1, min: 1 },
  maxOrderQuantity: Number,
  lowStockThreshold: { type: Number, default: 10 },
  
  // Quality & Certifications
  quality: {
    type: String,
    enum: ['organic', 'premium', 'standard']
  },
  certifications: [String],
  expiryDate: Date,
  
  // Reviews & Ratings (aggregated)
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
  
  // Metadata
  views: { type: Number, default: 0 },
  salesCount: { type: Number, default: 0 },
  createdAt: { type: Date, default: Date.now, index: true },
  updatedAt: { type: Date, default: Date.now },
  createdBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  },
  lastModifiedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  }
});

// Indexes
productSchema.index({ sellerId: 1 });
productSchema.index({ name: 1 });
productSchema.index({ category: 1 });
productSchema.index({ status: 1 });
productSchema.index({ price: 1 });
productSchema.index({ createdAt: -1 });
productSchema.index({ averageRating: -1 });
productSchema.index({ name: 'text', description: 'text', tags: 'text' });

// Update stock method
productSchema.methods.updateStock = function(quantity) {
  this.quantity += quantity;
  if (this.quantity <= 0) {
    this.quantity = 0;
    this.status = 'inactive'; // Auto-set to inactive when stock becomes 0
  } else if (this.status === 'inactive' && this.quantity > 0) {
    // If stock is restored and was inactive, set back to active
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
  const reviews = await Review.find({ productId: this._id, status: 'approved' });
  
  if (reviews.length === 0) {
    this.averageRating = 0;
    this.totalReviews = 0;
  } else {
    const totalRating = reviews.reduce((sum, review) => sum + review.rating, 0);
    this.averageRating = Math.round((totalRating / reviews.length) * 10) / 10;
    this.totalReviews = reviews.length;
  }
  
  return this.save();
};

// Auto-update status based on quantity
productSchema.pre('save', function(next) {
  // If quantity is 0, automatically set status to inactive
  if (this.quantity === 0 || this.quantity <= 0) {
    this.quantity = 0; // Ensure quantity is not negative
    this.status = 'inactive';
  }
  this.updatedAt = Date.now();
  next();
});

// Static methods
productSchema.statics.findBySeller = function(sellerId) {
  return this.find({ sellerId, isActive: true });
};

productSchema.statics.findActiveProducts = function() {
  return this.find({ status: 'active' });
};

productSchema.statics.findByCategory = function(category) {
  return this.find({ category, status: 'active' });
};

productSchema.statics.findLowStock = function() {
  return this.find({
    status: 'active',
    $expr: { $lt: ['$quantity', '$lowStockThreshold'] }
  });
};

module.exports = mongoose.model('Product', productSchema);

