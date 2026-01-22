const Review = require('../models/Review');
const Product = require('../models/Product');
const Order = require('../models/Order');
const asyncHandler = require('../utils/asyncHandler');
const ErrorResponse = require('../utils/ErrorResponse');

// @desc    Create review
// @route   POST /api/reviews
// @access  Private (Farmer)
exports.createReview = asyncHandler(async (req, res, next) => {
  const { productId, orderId, rating, text } = req.body;

  // Validate required fields
  if (!productId || !rating) {
    return next(new ErrorResponse('Product ID and rating are required', 400));
  }

  // Check if product exists
  const product = await Product.findById(productId);
  if (!product) {
    return next(new ErrorResponse('Product not found', 404));
  }

  // Check if order exists and belongs to farmer (for verified purchase)
  let isVerified = false;
  if (orderId) {
    const order = await Order.findById(orderId);
    if (!order) {
      return next(new ErrorResponse('Order not found', 404));
    }
    if (order.farmerId.toString() !== req.user._id.toString()) {
      return next(new ErrorResponse('Order does not belong to you', 403));
    }
    if (order.status !== 'delivered') {
      return next(new ErrorResponse('Can only review delivered orders', 400));
    }
    isVerified = true;
  }

  // Check if review already exists
  const existingReview = await Review.findOne({ productId, farmerId: req.user._id });
  if (existingReview) {
    // Update existing review
    existingReview.rating = rating;
    existingReview.text = text || existingReview.text;
    existingReview.orderId = orderId || existingReview.orderId;
    existingReview.isVerified = isVerified || existingReview.isVerified;
    existingReview.status = 'approved';
    existingReview.approvedAt = Date.now();
    await existingReview.save();
    
    // Populate farmer info before returning
    await existingReview.populate('farmerId', 'name avatar');
    
    // Update product rating
    await product.updateRating();

    return res.status(200).json({
      success: true,
      message: 'Review updated successfully',
      review: existingReview
    });
  }

  // Create new review
  const review = await Review.create({
    productId,
    farmerId: req.user._id,
    orderId,
    rating,
    text,
    isVerified,
    status: 'approved',
    approvedAt: Date.now()
  });

  // Populate farmer info before returning
  await review.populate('farmerId', 'name avatar');

  // Update product rating
  await product.updateRating();

  res.status(201).json({
    success: true,
    message: 'Review submitted successfully',
    review
  });
});

// @desc    Get product reviews
// @route   GET /api/products/:productId/reviews
// @access  Public
exports.getProductReviews = asyncHandler(async (req, res, next) => {
  const { productId } = req.params;
  const { status = 'approved', rating, sort = 'newest', page = 1, limit = 20 } = req.query;

  const query = { productId, status };
  if (rating) query.rating = parseInt(rating);

  const pageNum = parseInt(page);
  const limitNum = parseInt(limit);
  const skip = (pageNum - 1) * limitNum;

  // Sort
  let sortObj = {};
  switch (sort) {
    case 'newest':
      sortObj = { createdAt: -1 };
      break;
    case 'oldest':
      sortObj = { createdAt: 1 };
      break;
    case 'helpful':
      sortObj = { helpfulCount: -1 };
      break;
    case 'rating':
      sortObj = { rating: -1 };
      break;
    default:
      sortObj = { createdAt: -1 };
  }

  const reviews = await Review.find(query)
    .populate('farmerId', 'name avatar')
    .sort(sortObj)
    .skip(skip)
    .limit(limitNum);

  const total = await Review.countDocuments(query);

  // Get rating summary
  const ratingSummary = await Review.getProductRating(productId);

  res.status(200).json({
    success: true,
    reviews,
    pagination: {
      currentPage: pageNum,
      totalPages: Math.ceil(total / limitNum),
      totalReviews: total
    },
    summary: ratingSummary
  });
});

// @desc    Get single review
// @route   GET /api/reviews/:id
// @access  Public
exports.getReview = asyncHandler(async (req, res, next) => {
  const review = await Review.findById(req.params.id)
    .populate('productId', 'name images')
    .populate('farmerId', 'name avatar');

  if (!review) {
    return next(new ErrorResponse('Review not found', 404));
  }

  res.status(200).json({
    success: true,
    review
  });
});

// @desc    Update review
// @route   PUT /api/reviews/:id
// @access  Private (Farmer)
exports.updateReview = asyncHandler(async (req, res, next) => {
  const review = await Review.findById(req.params.id);

  if (!review) {
    return next(new ErrorResponse('Review not found', 404));
  }

  // Check ownership
  if (review.farmerId.toString() !== req.user._id.toString()) {
    return next(new ErrorResponse('Not authorized to update this review', 403));
  }

  // Check if can be edited (within 7 days)
  const daysSinceCreation = (Date.now() - review.createdAt) / (1000 * 60 * 60 * 24);
  if (daysSinceCreation > 7) {
    return next(new ErrorResponse('Review can only be edited within 7 days of creation', 400));
  }

  const { rating, text } = req.body;

  if (rating) review.rating = rating;
  if (text !== undefined) review.text = text;

  review.status = 'approved';
  review.approvedAt = Date.now();
  await review.save();

  // Update product rating
  const product = await Product.findById(review.productId);
  if (product) {
    await product.updateRating();
  }

  res.status(200).json({
    success: true,
    message: 'Review updated successfully',
    review
  });
});

// @desc    Delete review
// @route   DELETE /api/reviews/:id
// @access  Private (Farmer)
exports.deleteReview = asyncHandler(async (req, res, next) => {
  const review = await Review.findById(req.params.id);

  if (!review) {
    return next(new ErrorResponse('Review not found', 404));
  }

  // Check ownership
  if (review.farmerId.toString() !== req.user._id.toString()) {
    return next(new ErrorResponse('Not authorized to delete this review', 403));
  }

  const productId = review.productId;
  await review.deleteOne();

  // Update product rating
  const product = await Product.findById(productId);
  if (product) {
    await product.updateRating();
  }

  res.status(200).json({
    success: true,
    message: 'Review deleted successfully'
  });
});

// @desc    Mark review as helpful
// @route   POST /api/reviews/:id/helpful
// @access  Private
exports.markHelpful = asyncHandler(async (req, res, next) => {
  const review = await Review.findById(req.params.id);

  if (!review) {
    return next(new ErrorResponse('Review not found', 404));
  }

  await review.markHelpful(req.user._id);

  res.status(200).json({
    success: true,
    message: 'Marked as helpful',
    helpfulCount: review.helpfulCount
  });
});

// @desc    Get seller product reviews
// @route   GET /api/sellers/products/reviews
// @access  Private (Seller)
exports.getSellerProductReviews = asyncHandler(async (req, res, next) => {
  const Product = require('../models/Product');
  const products = await Product.find({ sellerId: req.user._id });

  const productIds = products.map(p => p._id);
  const reviews = await Review.find({ productId: { $in: productIds }, status: 'approved' })
    .populate('productId', 'name images emoji')
    .populate('farmerId', 'name avatar')
    .sort({ createdAt: -1 });

  res.status(200).json({
    success: true,
    reviews
  });
});

