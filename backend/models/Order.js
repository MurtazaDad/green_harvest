const mongoose = require('mongoose');

const orderItemSchema = new mongoose.Schema({
  productId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Product',
    required: true
  },
  productName: String,
  price: Number,
  quantity: Number,
  unit: String,
  emoji: String,
  image: String, // Store first image URL for historical reference
  subtotal: Number
});

const deliveryAddressSchema = new mongoose.Schema({
  addressLine1: String,
  addressLine2: String,
  city: String,
  state: String,
  pincode: String,
  contactPhone: String
});

const returnRequestSchema = new mongoose.Schema({
  reason: String,
  details: String,
  status: {
    type: String,
    enum: ['pending', 'approved', 'rejected'],
    default: 'pending'
  },
  requestedAt: { type: Date, default: Date.now },
  approvedAt: Date,
  rejectedAt: Date,
  rejectionReason: String,
  pickupDate: Date,
  returnedAt: Date
});

const complaintSchema = new mongoose.Schema({
  subject: String,
  details: String,
  status: {
    type: String,
    enum: ['open', 'resolved', 'closed'],
    default: 'open'
  },
  raisedAt: { type: Date, default: Date.now },
  resolvedAt: Date,
  resolution: String
});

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
    required: [true, 'Farmer ID is required'],
    index: true
  },
  sellerId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: [true, 'Seller ID is required'],
    index: true
  },
  
  // Order Items
  items: [orderItemSchema],
  
  // Pricing
  subtotal: { type: Number, required: true },
  deliveryCharge: { type: Number, default: 0 },
  discount: { type: Number, default: 0 },
  total: { type: Number, required: true },
  
  // Order Status
  status: {
    type: String,
    enum: ['pending', 'confirmed', 'processing', 'shipped', 'delivered',
           'cancelled', 'return_requested', 'return_approved', 'return_rejected',
           'returned', 'complaint'],
    default: 'pending',
    index: true
  },
  
  // Delivery Information
  deliveryAddress: deliveryAddressSchema,
  
  // Payment Information
  paymentMethod: {
    type: String,
    enum: ['cash_on_delivery', 'upi', 'card', 'wallet'],
    required: true
  },
  paymentStatus: {
    type: String,
    enum: ['pending', 'paid', 'failed', 'refunded'],
    default: 'pending',
    index: true
  },
  paymentId: String,
  paidAt: Date,
  
  // Delivery Timeline
  estimatedDelivery: Date,
  deliveredAt: Date,
  deliveryPerson: String,
  
  // Return Information
  returnRequest: returnRequestSchema,
  
  // Complaint Information
  complaint: complaintSchema,
  
  // Tracking
  trackingNumber: String,
  trackingUrl: String,
  
  // Metadata
  notes: String,
  createdAt: { type: Date, default: Date.now, index: true },
  updatedAt: { type: Date, default: Date.now },
  cancelledAt: Date,
  cancelledBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  },
  cancellationReason: String
});

// Indexes
orderSchema.index({ orderNumber: 1 }, { unique: true });
orderSchema.index({ farmerId: 1 });
orderSchema.index({ sellerId: 1 });
orderSchema.index({ status: 1 });
orderSchema.index({ createdAt: -1 });
orderSchema.index({ paymentStatus: 1 });
orderSchema.index({ farmerId: 1, status: 1 });
orderSchema.index({ sellerId: 1, status: 1 });

// Generate unique order number
orderSchema.statics.generateOrderNumber = async function() {
  const count = await this.countDocuments();
  return `ORD${String(count + 1).padStart(6, '0')}`;
};

// Calculate total
orderSchema.methods.calculateTotal = function() {
  this.subtotal = this.items.reduce((sum, item) => sum + (item.subtotal || 0), 0);
  this.total = this.subtotal + this.deliveryCharge - this.discount;
  return this;
};

// Update status with validation
orderSchema.methods.updateStatus = function(newStatus) {
  const validTransitions = {
    'pending': ['confirmed', 'processing', 'cancelled'],
    'confirmed': ['processing', 'cancelled'],
    'processing': ['shipped', 'cancelled'],
    'shipped': ['delivered'],
    'delivered': ['return_requested', 'complaint']
  };
  
  if (validTransitions[this.status]?.includes(newStatus)) {
    this.status = newStatus;
    this.updatedAt = Date.now();
    
    if (newStatus === 'delivered') {
      this.deliveredAt = Date.now();
      if (this.paymentMethod === 'cash_on_delivery') {
        this.paymentStatus = 'paid';
        this.paidAt = Date.now();
      }
    }
    
    return this.save();
  }
  throw new Error(`Invalid status transition from ${this.status} to ${newStatus}`);
};

// Request return
orderSchema.methods.requestReturn = function(reason, details) {
  if (this.status !== 'delivered') {
    throw new Error('Return can only be requested for delivered orders');
  }
  
  this.status = 'return_requested';
  this.returnRequest = {
    reason,
    details,
    status: 'pending',
    requestedAt: Date.now()
  };
  this.updatedAt = Date.now();
  return this.save();
};

// Approve return
orderSchema.methods.approveReturn = function() {
  if (!this.returnRequest || this.returnRequest.status !== 'pending') {
    throw new Error('No pending return request found');
  }
  
  this.status = 'return_approved';
  this.returnRequest.status = 'approved';
  this.returnRequest.approvedAt = Date.now();
  this.updatedAt = Date.now();
  return this.save();
};

// Reject return
orderSchema.methods.rejectReturn = function(rejectionReason) {
  if (!this.returnRequest || this.returnRequest.status !== 'pending') {
    throw new Error('No pending return request found');
  }
  
  this.status = 'return_rejected';
  this.returnRequest.status = 'rejected';
  this.returnRequest.rejectionReason = rejectionReason;
  this.returnRequest.rejectedAt = Date.now();
  this.updatedAt = Date.now();
  return this.save();
};

// Cancel order
orderSchema.methods.cancelOrder = function(userId, reason) {
  if (!['pending', 'confirmed'].includes(this.status)) {
    throw new Error('Order cannot be cancelled at this stage');
  }
  
  this.status = 'cancelled';
  this.cancelledAt = Date.now();
  this.cancelledBy = userId;
  this.cancellationReason = reason;
  this.updatedAt = Date.now();
  return this.save();
};

// Static methods
orderSchema.statics.findByFarmer = function(farmerId, status) {
  const query = { farmerId };
  if (status) query.status = status;
  return this.find(query).sort({ createdAt: -1 });
};

orderSchema.statics.findBySeller = function(sellerId, status) {
  const query = { sellerId };
  if (status) query.status = status;
  return this.find(query).sort({ createdAt: -1 });
};

orderSchema.statics.findByStatus = function(status) {
  return this.find({ status }).sort({ createdAt: -1 });
};

// Auto-update timestamp
orderSchema.pre('save', function(next) {
  this.updatedAt = Date.now();
  next();
});

module.exports = mongoose.model('Order', orderSchema);

