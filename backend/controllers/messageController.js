const Conversation = require('../models/Conversation');
const Message = require('../models/Message');
const Order = require('../models/Order');
const asyncHandler = require('../utils/asyncHandler');
const ErrorResponse = require('../utils/ErrorResponse');

// @desc    Get all conversations
// @route   GET /api/conversations
// @access  Private
exports.getConversations = asyncHandler(async (req, res, next) => {
  const { type, status } = req.query;

  const query = {
    $or: [{ farmerId: req.user._id }, { sellerId: req.user._id }]
  };

  if (type) query.type = type;
  if (status) query.status = status;

  const conversations = await Conversation.find(query)
    .populate('farmerId', 'name avatar role')
    .populate('sellerId', 'name avatar role')
    .populate('orderId', 'orderNumber total')
    .sort({ lastMessageAt: -1 });

  res.status(200).json({
    success: true,
    conversations
  });
});

// @desc    Get single conversation
// @route   GET /api/conversations/:id
// @access  Private
exports.getConversation = asyncHandler(async (req, res, next) => {
  const conversation = await Conversation.findById(req.params.id)
    .populate('farmerId', 'name avatar role')
    .populate('sellerId', 'name avatar role')
    .populate('orderId');

  if (!conversation) {
    return next(new ErrorResponse('Conversation not found', 404));
  }

  // Check authorization
  const isParticipant = conversation.farmerId._id.toString() === req.user._id.toString() ||
                        conversation.sellerId._id.toString() === req.user._id.toString();

  if (!isParticipant) {
    return next(new ErrorResponse('Not authorized to access this conversation', 403));
  }

  res.status(200).json({
    success: true,
    conversation
  });
});

// @desc    Create conversation
// @route   POST /api/conversations
// @access  Private
exports.createConversation = asyncHandler(async (req, res, next) => {
  const { sellerId, type = 'general', orderId, subject } = req.body;

  if (req.user.role !== 'farmer') {
    return next(new ErrorResponse('Only farmers can create conversations', 403));
  }

  if (!sellerId) {
    return next(new ErrorResponse('Seller ID is required', 400));
  }

  // Verify order if provided
  if (orderId) {
    const order = await Order.findById(orderId);
    if (!order) {
      return next(new ErrorResponse('Order not found', 404));
    }
    if (order.farmerId.toString() !== req.user._id.toString()) {
      return next(new ErrorResponse('Order does not belong to you', 403));
    }
  }

  const conversation = await Conversation.createOrGet(
    req.user._id,
    sellerId,
    type,
    orderId
  );

  if (subject) {
    conversation.subject = subject;
    await conversation.save();
  }

  res.status(201).json({
    success: true,
    message: 'Conversation created',
    conversation
  });
});

// @desc    Create conversation from order
// @route   POST /api/conversations/from-order
// @access  Private (Farmer)
exports.createConversationFromOrder = asyncHandler(async (req, res, next) => {
  const { orderId, type } = req.body;

  if (!orderId || !type) {
    return next(new ErrorResponse('Order ID and type are required', 400));
  }

  const order = await Order.findById(orderId);
  if (!order) {
    return next(new ErrorResponse('Order not found', 404));
  }

  if (order.farmerId.toString() !== req.user._id.toString()) {
    return next(new ErrorResponse('Order does not belong to you', 403));
  }

  const conversation = await Conversation.createOrGet(
    req.user._id,
    order.sellerId,
    type,
    orderId
  );

  res.status(201).json({
    success: true,
    message: 'Conversation created from order',
    conversation
  });
});

// @desc    Get conversation messages
// @route   GET /api/conversations/:conversationId/messages
// @access  Private
exports.getMessages = asyncHandler(async (req, res, next) => {
  const { conversationId } = req.params;
  const { page = 1, limit = 50 } = req.query;

  // Verify conversation exists and user is participant
  const conversation = await Conversation.findById(conversationId);
  if (!conversation) {
    return next(new ErrorResponse('Conversation not found', 404));
  }

  const isParticipant = conversation.farmerId.toString() === req.user._id.toString() ||
                        conversation.sellerId.toString() === req.user._id.toString();

  if (!isParticipant) {
    return next(new ErrorResponse('Not authorized to access this conversation', 403));
  }

  const messages = await Message.findByConversation(conversationId, parseInt(page), parseInt(limit));
  const total = await Message.countDocuments({ conversationId, deletedAt: null });

  res.status(200).json({
    success: true,
    messages: messages.reverse(), // Reverse to show oldest first
    pagination: {
      currentPage: parseInt(page),
      totalPages: Math.ceil(total / parseInt(limit)),
      totalMessages: total
    }
  });
});

// @desc    Send message
// @route   POST /api/conversations/:conversationId/messages
// @access  Private
exports.sendMessage = asyncHandler(async (req, res, next) => {
  const { conversationId } = req.params;
  const { text } = req.body;

  if (!text || !text.trim()) {
    return next(new ErrorResponse('Message text is required', 400));
  }

  // Verify conversation exists and user is participant
  const conversation = await Conversation.findById(conversationId);
  if (!conversation) {
    return next(new ErrorResponse('Conversation not found', 404));
  }

  const isParticipant = conversation.farmerId.toString() === req.user._id.toString() ||
                        conversation.sellerId.toString() === req.user._id.toString();

  if (!isParticipant) {
    return next(new ErrorResponse('Not authorized to send messages in this conversation', 403));
  }

  // Determine receiver
  const receiverId = conversation.farmerId.toString() === req.user._id.toString()
    ? conversation.sellerId
    : conversation.farmerId;

  // Create message
  const message = await Message.create({
    conversationId,
    senderId: req.user._id,
    receiverId,
    text: text.trim()
  });

  // Update conversation
  conversation.lastMessage = text.length > 50 ? text.substring(0, 50) + '...' : text;
  conversation.lastMessageAt = Date.now();
  conversation.lastMessageBy = req.user._id;

  // Update unread count
  if (receiverId.toString() === conversation.farmerId.toString()) {
    conversation.unreadCount.farmer += 1;
  } else {
    conversation.unreadCount.seller += 1;
  }

  await conversation.save();

  res.status(201).json({
    success: true,
    message: 'Message sent',
    message: await Message.findById(message._id).populate('senderId', 'name avatar role')
  });
});

// @desc    Mark messages as read
// @route   PUT /api/conversations/:conversationId/messages/read
// @access  Private
exports.markAsRead = asyncHandler(async (req, res, next) => {
  const { conversationId } = req.params;

  // Verify conversation exists and user is participant
  const conversation = await Conversation.findById(conversationId);
  if (!conversation) {
    return next(new ErrorResponse('Conversation not found', 404));
  }

  const isParticipant = conversation.farmerId.toString() === req.user._id.toString() ||
                        conversation.sellerId.toString() === req.user._id.toString();

  if (!isParticipant) {
    return next(new ErrorResponse('Not authorized to access this conversation', 403));
  }

  await Message.markAsRead(conversationId, req.user._id);

  const updatedConversation = await Conversation.findById(conversationId);

  res.status(200).json({
    success: true,
    message: 'Messages marked as read',
    unreadCount: req.user.role === 'farmer' 
      ? updatedConversation.unreadCount.farmer 
      : updatedConversation.unreadCount.seller
  });
});

