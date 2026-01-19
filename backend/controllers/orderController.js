const Order = require('../models/Order');
const Product = require('../models/Product');
const Cart = require('../models/Cart');
const asyncHandler = require('../utils/asyncHandler');
const ErrorResponse = require('../utils/ErrorResponse');

// @desc    Create order
// @route   POST /api/orders
// @access  Private (Farmer)
exports.createOrder = asyncHandler(async (req, res, next) => {
  const { sellerId, items, deliveryAddress, paymentMethod, notes } = req.body;
  const deliveryChargeInput = req.body.deliveryCharge ?? req.body.deliveryCharges ?? 0;
  const deliveryCharge = Math.max(0, Number(deliveryChargeInput) || 0);

  // Validate items
  if (!items || items.length === 0) {
    return next(new ErrorResponse('Order must contain at least one item', 400));
  }

  // Process items and calculate totals
  const orderItems = [];
  let subtotal = 0;

  for (const item of items) {
    const product = await Product.findById(item.productId);
    
    if (!product) {
      return next(new ErrorResponse(`Product ${item.productId} not found`, 404));
    }

    if (!product.isAvailable()) {
      return next(new ErrorResponse(`Product ${product.name} is not available`, 400));
    }

    if (product.quantity < item.quantity) {
      return next(new ErrorResponse(`Insufficient stock for ${product.name}`, 400));
    }

    const itemSubtotal = product.price * item.quantity;
    subtotal += itemSubtotal;

    // Get first image from product
    const productImage = (product.images && product.images.length > 0) 
      ? product.images[0] 
      : (product.image || product.imageUrl || null);

    orderItems.push({
      productId: product._id,
      productName: product.name,
      price: product.price,
      quantity: item.quantity,
      unit: product.unit,
      emoji: product.emoji,
      image: productImage, // Store image URL in order item
      subtotal: itemSubtotal
    });

    // Update product stock
    await product.updateStock(-item.quantity);
  }

  // Generate order number
  const orderNumber = await Order.generateOrderNumber();

  // Create order
  const order = await Order.create({
    orderNumber,
    farmerId: req.user._id,
    sellerId,
    items: orderItems,
    subtotal,
    deliveryCharge,
    total: subtotal + deliveryCharge,
    deliveryAddress,
    paymentMethod: paymentMethod || 'cash_on_delivery',
    notes
  });

  // Clear cart if order created from cart
  if (req.body.fromCart) {
    const cart = await Cart.findOne({ farmerId: req.user._id });
    if (cart) {
      await cart.clearCart();
    }
  }

  res.status(201).json({
    success: true,
    message: 'Order placed successfully',
    order
  });
});

// @desc    Get all orders
// @route   GET /api/orders
// @access  Private
exports.getOrders = asyncHandler(async (req, res, next) => {
  const { status, page = 1, limit = 20, startDate, endDate } = req.query;

  let query = {};
  
  // Filter by user role
  if (req.user.role === 'farmer') {
    query.farmerId = req.user._id;
  } else if (req.user.role === 'seller') {
    query.sellerId = req.user._id;
  }

  if (status) query.status = status;

  // Optional date range filter (by createdAt)
  const createdAt = {};
  if (startDate) {
    const start = new Date(startDate);
    if (!isNaN(start)) {
      start.setHours(0, 0, 0, 0);
      createdAt.$gte = start;
    }
  }
  if (endDate) {
    const end = new Date(endDate);
    if (!isNaN(end)) {
      end.setHours(23, 59, 59, 999);
      createdAt.$lte = end;
    }
  }
  if (Object.keys(createdAt).length > 0) {
    query.createdAt = createdAt;
  }

  const pageNum = parseInt(page);
  const limitNum = parseInt(limit);
  const skip = (pageNum - 1) * limitNum;

  const orders = await Order.find(query)
    .populate('farmerId', 'name phone')
    .populate('sellerId', 'name sellerProfile.shopName')
    .populate({
      path: 'items.productId',
      select: 'name images image imageUrl emoji'
    })
    .sort({ createdAt: -1 })
    .skip(skip)
    .limit(limitNum);

  const total = await Order.countDocuments(query);

  res.status(200).json({
    success: true,
    orders,
    pagination: {
      currentPage: pageNum,
      totalPages: Math.ceil(total / limitNum),
      totalOrders: total
    }
  });
});

// @desc    Get single order
// @route   GET /api/orders/:id
// @access  Private
exports.getOrder = asyncHandler(async (req, res, next) => {
  const order = await Order.findById(req.params.id)
    .populate('farmerId', 'name phone farmerProfile.location')
    .populate('sellerId', 'name sellerProfile.shopName sellerProfile.location')
    .populate({
      path: 'items.productId',
      select: 'name images image imageUrl emoji'
    });

  if (!order) {
    return next(new ErrorResponse('Order not found', 404));
  }

  // Check authorization
  if (req.user.role === 'farmer' && order.farmerId.toString() !== req.user._id.toString()) {
    return next(new ErrorResponse('Not authorized to access this order', 403));
  }
  if (req.user.role === 'seller' && order.sellerId.toString() !== req.user._id.toString()) {
    return next(new ErrorResponse('Not authorized to access this order', 403));
  }

  res.status(200).json({
    success: true,
    order
  });
});

// @desc    Update order status
// @route   PUT /api/orders/:id/status
// @access  Private (Seller)
exports.updateOrderStatus = asyncHandler(async (req, res, next) => {
  const order = await Order.findById(req.params.id);

  if (!order) {
    return next(new ErrorResponse('Order not found', 404));
  }

  // Check authorization
  if (order.sellerId.toString() !== req.user._id.toString()) {
    return next(new ErrorResponse('Not authorized to update this order', 403));
  }

  const { status, notes } = req.body;

  if (status) {
    await order.updateStatus(status);
  }

  if (notes) {
    order.notes = notes;
    await order.save();
  }

  res.status(200).json({
    success: true,
    message: 'Order status updated',
    order
  });
});

// @desc    Cancel order
// @route   POST /api/orders/:id/cancel
// @access  Private
exports.cancelOrder = asyncHandler(async (req, res, next) => {
  const order = await Order.findById(req.params.id);

  if (!order) {
    return next(new ErrorResponse('Order not found', 404));
  }

  // Check authorization
  const isOwner = (req.user.role === 'farmer' && order.farmerId.toString() === req.user._id.toString()) ||
                  (req.user.role === 'seller' && order.sellerId.toString() === req.user._id.toString());

  if (!isOwner) {
    return next(new ErrorResponse('Not authorized to cancel this order', 403));
  }

  const { reason } = req.body;

  await order.cancelOrder(req.user._id, reason || 'Cancelled by user');

  // Restore product stock
  for (const item of order.items) {
    const product = await Product.findById(item.productId);
    if (product) {
      await product.updateStock(item.quantity);
    }
  }

  res.status(200).json({
    success: true,
    message: 'Order cancelled successfully',
    order
  });
});

