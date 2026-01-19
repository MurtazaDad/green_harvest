const mongoose = require('mongoose');

const reviewSchema = new mongoose.Schema({
  productId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Product',
    required: [true, 'Product ID is required'],
    index: true
  },
  farmerId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: [true, 'Farmer ID is required'],
    index: true
  },
  orderId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Order',
    index: true
  },
  rating: {
    type: Number,
    required: [true, 'Rating is required'],
    min: 1,
    max: 5,
    index: true
  },
  text: {
    type: String,
    maxlength: [1000, 'Review text cannot exceed 1000 characters'],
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
  reportedBy: [{
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  }],
  createdAt: { type: Date, default: Date.now, index: true },
  updatedAt: { type: Date, default: Date.now },
  editedAt: Date,
  approvedAt: Date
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

// Static methods
reviewSchema.statics.findByProduct = function(productId, status = 'approved') {
  return this.find({ productId, status })
    .populate('farmerId', 'name avatar')
    .sort({ createdAt: -1 });
};

reviewSchema.statics.findByFarmer = function(farmerId) {
  return this.find({ farmerId })
    .populate('productId', 'name images')
    .sort({ createdAt: -1 });
};

// Auto-update timestamp
reviewSchema.pre('save', function(next) {
  this.updatedAt = Date.now();
  if (this.isModified('text') || this.isModified('rating')) {
    this.editedAt = Date.now();
  }
  next();
});

module.exports = mongoose.model('Review', reviewSchema);

