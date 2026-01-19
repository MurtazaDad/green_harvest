const mongoose = require('mongoose');

const conversationSchema = new mongoose.Schema({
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
  type: {
    type: String,
    enum: ['general', 'order', 'return', 'complaint'],
    default: 'general',
    index: true
  },
  orderId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Order',
    index: true
  },
  subject: String,
  lastMessage: String,
  lastMessageAt: { type: Date, index: true },
  lastMessageBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  },
  unreadCount: {
    farmer: { type: Number, default: 0 },
    seller: { type: Number, default: 0 }
  },
  status: {
    type: String,
    enum: ['active', 'archived', 'closed'],
    default: 'active',
    index: true
  },
  createdAt: { type: Date, default: Date.now },
  updatedAt: { type: Date, default: Date.now }
});

// Create or get conversation
conversationSchema.statics.createOrGet = async function(farmerId, sellerId, type, orderId) {
  const query = { farmerId, sellerId, type };
  if (orderId) query.orderId = orderId;
  
  let conversation = await this.findOne(query);
  if (!conversation) {
    conversation = await this.create({
      farmerId,
      sellerId,
      type,
      orderId,
      subject: orderId ? `Order #${orderId}` : 'General Inquiry'
    });
  }
  return conversation;
};

// Static methods
conversationSchema.statics.findByUser = function(userId) {
  return this.find({
    $or: [{ farmerId: userId }, { sellerId: userId }]
  })
    .populate('farmerId', 'name avatar role')
    .populate('sellerId', 'name avatar role')
    .sort({ lastMessageAt: -1 });
};

conversationSchema.statics.findByOrder = function(orderId) {
  return this.findOne({ orderId })
    .populate('farmerId', 'name avatar')
    .populate('sellerId', 'name avatar');
};

module.exports = mongoose.model('Conversation', conversationSchema);

