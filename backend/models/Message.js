const mongoose = require('mongoose');

const attachmentSchema = new mongoose.Schema({
  url: String,
  type: { type: String, enum: ['image', 'document', 'other'] },
  name: String
});

const messageSchema = new mongoose.Schema({
  conversationId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Conversation',
    required: [true, 'Conversation ID is required'],
    index: true
  },
  senderId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: [true, 'Sender ID is required'],
    index: true
  },
  receiverId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: [true, 'Receiver ID is required']
  },
  text: {
    type: String,
    required: [true, 'Message text is required'],
    maxlength: [5000, 'Message cannot exceed 5000 characters'],
    trim: true
  },
  type: {
    type: String,
    enum: ['text', 'image', 'file', 'system'],
    default: 'text'
  },
  attachments: [attachmentSchema],
  isRead: { type: Boolean, default: false, index: true },
  readAt: Date,
  isDelivered: { type: Boolean, default: true },
  deliveredAt: { type: Date, default: Date.now },
  isSystem: { type: Boolean, default: false },
  systemType: String,
  createdAt: { type: Date, default: Date.now, index: true },
  updatedAt: { type: Date, default: Date.now },
  deletedAt: Date
});

// Indexes
messageSchema.index({ conversationId: 1, createdAt: -1 });

// Mark messages as read
messageSchema.statics.markAsRead = async function(conversationId, userId) {
  await this.updateMany(
    { conversationId, receiverId: userId, isRead: false },
    { $set: { isRead: true, readAt: Date.now() } }
  );
  
  // Update conversation unread count
  const Conversation = mongoose.model('Conversation');
  const conversation = await Conversation.findById(conversationId);
  if (conversation) {
    if (conversation.farmerId.toString() === userId.toString()) {
      conversation.unreadCount.farmer = 0;
    } else {
      conversation.unreadCount.seller = 0;
    }
    await conversation.save();
  }
};

// Find by conversation
messageSchema.statics.findByConversation = function(conversationId, page = 1, limit = 50) {
  const skip = (page - 1) * limit;
  return this.find({ conversationId, deletedAt: null })
    .populate('senderId', 'name avatar role')
    .sort({ createdAt: -1 })
    .skip(skip)
    .limit(limit);
};

module.exports = mongoose.model('Message', messageSchema);

