const Order = require('../models/Order');
const Product = require('../models/Product');
const Conversation = require('../models/Conversation');
const asyncHandler = require('../utils/asyncHandler');
const ErrorResponse = require('../utils/ErrorResponse');

// @desc    Request return
// @route   POST /api/orders/:id/return
// @access  Private (Farmer)
exports.requestReturn = asyncHandler(async (req, res, next) => {
  const order = await Order.findById(req.params.id);

  if (!order) {
    return next(new ErrorResponse('Order not found', 404));
  }

  // Check authorization
  if (order.farmerId.toString() !== req.user._id.toString()) {
    return next(new ErrorResponse('Not authorized to request return for this order', 403));
  }

  // Check if order is delivered
  if (order.status !== 'delivered') {
    return next(new ErrorResponse('Return can only be requested for delivered orders', 400));
  }

  // Check return period (7 days)
  const daysSinceDelivery = (Date.now() - order.deliveredAt) / (1000 * 60 * 60 * 24);
  if (daysSinceDelivery > 7) {
    return next(new ErrorResponse('Return period expired. Returns can only be requested within 7 days of delivery', 400));
  }

  const { reason, details, items } = req.body;

  if (!reason) {
    return next(new ErrorResponse('Return reason is required', 400));
  }

  // Request return
  await order.requestReturn(reason, details || '');

  // Create conversation for return
  const conversation = await Conversation.createOrGet(
    order.farmerId,
    order.sellerId,
    'return',
    order._id
  );

  res.status(200).json({
    success: true,
    message: 'Return request submitted',
    order,
    conversationId: conversation._id
  });
});

// @desc    Approve return
// @route   PUT /api/orders/:id/return/approve
// @access  Private (Seller)
exports.approveReturn = asyncHandler(async (req, res, next) => {
  const order = await Order.findById(req.params.id);

  if (!order) {
    return next(new ErrorResponse('Order not found', 404));
  }

  // Check authorization
  if (order.sellerId.toString() !== req.user._id.toString()) {
    return next(new ErrorResponse('Not authorized to approve return for this order', 403));
  }

  // Check if return request exists
  if (!order.returnRequest || order.returnRequest.status !== 'pending') {
    return next(new ErrorResponse('No pending return request found', 400));
  }

  const { pickupDate, pickupAddress } = req.body;

  // Approve return
  await order.approveReturn();

  // Update pickup information if provided
  if (pickupDate) {
    order.returnRequest.pickupDate = new Date(pickupDate);
  }
  if (pickupAddress) {
    order.returnRequest.pickupAddress = pickupAddress;
  }
  await order.save();

  res.status(200).json({
    success: true,
    message: 'Return request approved',
    order
  });
});

// @desc    Reject return
// @route   PUT /api/orders/:id/return/reject
// @access  Private (Seller)
exports.rejectReturn = asyncHandler(async (req, res, next) => {
  const order = await Order.findById(req.params.id);

  if (!order) {
    return next(new ErrorResponse('Order not found', 404));
  }

  // Check authorization
  if (order.sellerId.toString() !== req.user._id.toString()) {
    return next(new ErrorResponse('Not authorized to reject return for this order', 403));
  }

  // Check if return request exists
  if (!order.returnRequest || order.returnRequest.status !== 'pending') {
    return next(new ErrorResponse('No pending return request found', 400));
  }

  const { rejectionReason } = req.body;

  if (!rejectionReason) {
    return next(new ErrorResponse('Rejection reason is required', 400));
  }

  // Reject return
  await order.rejectReturn(rejectionReason);

  res.status(200).json({
    success: true,
    message: 'Return request rejected',
    order
  });
});

// @desc    Mark return as picked up
// @route   PUT /api/orders/:id/return/picked-up
// @access  Private (Seller)
exports.markPickedUp = asyncHandler(async (req, res, next) => {
  const order = await Order.findById(req.params.id);

  if (!order) {
    return next(new ErrorResponse('Order not found', 404));
  }

  // Check authorization
  if (order.sellerId.toString() !== req.user._id.toString()) {
    return next(new ErrorResponse('Not authorized', 403));
  }

  if (!order.returnRequest || order.returnRequest.status !== 'approved') {
    return next(new ErrorResponse('Return request not approved', 400));
  }

  order.returnRequest.returnedAt = Date.now();
  order.status = 'returned';
  await order.save();

  // Restore product stock
  for (const item of order.items) {
    const product = await Product.findById(item.productId);
    if (product) {
      await product.updateStock(item.quantity);
    }
  }

  res.status(200).json({
    success: true,
    message: 'Items marked as picked up',
    order
  });
});

