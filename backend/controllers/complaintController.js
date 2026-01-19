const Order = require('../models/Order');
const Conversation = require('../models/Conversation');
const asyncHandler = require('../utils/asyncHandler');
const ErrorResponse = require('../utils/ErrorResponse');

// @desc    Submit complaint
// @route   POST /api/orders/:id/complaint
// @access  Private (Farmer)
exports.submitComplaint = asyncHandler(async (req, res, next) => {
  const order = await Order.findById(req.params.id);

  if (!order) {
    return next(new ErrorResponse('Order not found', 404));
  }

  // Check authorization
  if (order.farmerId.toString() !== req.user._id.toString()) {
    return next(new ErrorResponse('Not authorized to submit complaint for this order', 403));
  }

  // Check if order is delivered
  if (order.status !== 'delivered') {
    return next(new ErrorResponse('Complaint can only be submitted for delivered orders', 400));
  }

  const { subject, details, category, priority } = req.body;

  if (!subject || !details) {
    return next(new ErrorResponse('Subject and details are required', 400));
  }

  // Update order with complaint
  order.complaint = {
    subject,
    details,
    category: category || 'other',
    priority: priority || 'medium',
    status: 'open',
    raisedAt: Date.now()
  };
  order.status = 'complaint';
  await order.save();

  // Create conversation for complaint
  const conversation = await Conversation.createOrGet(
    order.farmerId,
    order.sellerId,
    'complaint',
    order._id
  );

  res.status(200).json({
    success: true,
    message: 'Complaint submitted',
    order,
    conversationId: conversation._id
  });
});

// @desc    Resolve complaint
// @route   PUT /api/orders/:id/complaint/resolve
// @access  Private (Seller)
exports.resolveComplaint = asyncHandler(async (req, res, next) => {
  const order = await Order.findById(req.params.id);

  if (!order) {
    return next(new ErrorResponse('Order not found', 404));
  }

  // Check authorization
  if (order.sellerId.toString() !== req.user._id.toString()) {
    return next(new ErrorResponse('Not authorized to resolve complaint for this order', 403));
  }

  if (!order.complaint || order.complaint.status !== 'open') {
    return next(new ErrorResponse('No open complaint found', 400));
  }

  const { resolution } = req.body;

  if (!resolution) {
    return next(new ErrorResponse('Resolution details are required', 400));
  }

  order.complaint.status = 'resolved';
  order.complaint.resolution = resolution;
  order.complaint.resolvedAt = Date.now();
  await order.save();

  res.status(200).json({
    success: true,
    message: 'Complaint resolved',
    order
  });
});

// @desc    Get seller complaints
// @route   GET /api/sellers/complaints
// @access  Private (Seller)
exports.getSellerComplaints = asyncHandler(async (req, res, next) => {
  const { status, priority, page = 1, limit = 20 } = req.query;

  const query = { sellerId: req.user._id, status: 'complaint' };
  
  if (status) {
    query['complaint.status'] = status;
  }

  const pageNum = parseInt(page);
  const limitNum = parseInt(limit);
  const skip = (pageNum - 1) * limitNum;

  const orders = await Order.find(query)
    .populate('farmerId', 'name phone')
    .sort({ 'complaint.raisedAt': -1 })
    .skip(skip)
    .limit(limitNum);

  const total = await Order.countDocuments(query);

  // Calculate stats
  const stats = {
    total: await Order.countDocuments({ sellerId: req.user._id, status: 'complaint' }),
    open: await Order.countDocuments({ sellerId: req.user._id, status: 'complaint', 'complaint.status': 'open' }),
    in_progress: await Order.countDocuments({ sellerId: req.user._id, status: 'complaint', 'complaint.status': 'in_progress' }),
    resolved: await Order.countDocuments({ sellerId: req.user._id, status: 'complaint', 'complaint.status': 'resolved' })
  };

  res.status(200).json({
    success: true,
    complaints: orders,
    stats,
    pagination: {
      currentPage: pageNum,
      totalPages: Math.ceil(total / limitNum),
      totalComplaints: total
    }
  });
});

