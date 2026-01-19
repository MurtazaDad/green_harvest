const Order = require('../models/Order');
const Product = require('../models/Product');
const Review = require('../models/Review');
const asyncHandler = require('../utils/asyncHandler');
const ErrorResponse = require('../utils/ErrorResponse');

// @desc    Get seller dashboard stats
// @route   GET /api/sellers/dashboard
// @access  Private (Seller)
exports.getDashboardStats = asyncHandler(async (req, res, next) => {
  const sellerId = req.user._id;

  // Get today's date range
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const tomorrow = new Date(today);
  tomorrow.setDate(tomorrow.getDate() + 1);

  // Orders stats
  const totalOrders = await Order.countDocuments({ sellerId });
  const todayOrders = await Order.countDocuments({
    sellerId,
    createdAt: { $gte: today, $lt: tomorrow }
  });

  const orders = await Order.find({ sellerId });
  const todayOrdersList = await Order.find({
    sellerId,
    createdAt: { $gte: today, $lt: tomorrow }
  });

  const totalRevenue = orders.reduce((sum, order) => sum + order.total, 0);
  const todayRevenue = todayOrdersList.reduce((sum, order) => sum + order.total, 0);
  const avgOrderValue = totalOrders > 0 ? totalRevenue / totalOrders : 0;

  // Orders by status
  const ordersByStatus = {
    pending: await Order.countDocuments({ sellerId, status: 'pending' }),
    processing: await Order.countDocuments({ sellerId, status: 'processing' }),
    delivered: await Order.countDocuments({ sellerId, status: 'delivered' }),
    cancelled: await Order.countDocuments({ sellerId, status: 'cancelled' })
  };

  // Products stats
  const totalProducts = await Product.countDocuments({ sellerId });
  const activeProducts = await Product.countDocuments({ sellerId, status: 'active' });
  const outOfStock = await Product.countDocuments({ sellerId, status: 'out_of_stock' });
  const lowStock = await Product.countDocuments({
    sellerId,
    status: 'active',
    $expr: { $lt: ['$quantity', '$lowStockThreshold'] }
  });

  // Reviews stats
  const products = await Product.find({ sellerId });
  const productIds = products.map(p => p._id);
  const totalReviews = await Review.countDocuments({ productId: { $in: productIds }, status: 'approved' });
  const avgRating = products.length > 0
    ? products.reduce((sum, p) => sum + p.averageRating, 0) / products.length
    : 0;

  res.status(200).json({
    success: true,
    stats: {
      orders: {
        total: totalOrders,
        today: todayOrders,
        byStatus: ordersByStatus
      },
      revenue: {
        total: totalRevenue,
        today: todayRevenue,
        avgOrderValue: Math.round(avgOrderValue * 100) / 100
      },
      products: {
        total: totalProducts,
        active: activeProducts,
        outOfStock,
        lowStock
      },
      reviews: {
        total: totalReviews,
        avgRating: Math.round(avgRating * 10) / 10
      }
    }
  });
});

// @desc    Get seller return requests
// @route   GET /api/sellers/returns
// @access  Private (Seller)
exports.getSellerReturns = asyncHandler(async (req, res, next) => {
  const { status, page = 1, limit = 20 } = req.query;

  const query = { sellerId: req.user._id, status: { $in: ['return_requested', 'return_approved', 'return_rejected', 'returned'] } };
  
  if (status) {
    query.status = status;
  }

  const pageNum = parseInt(page);
  const limitNum = parseInt(limit);
  const skip = (pageNum - 1) * limitNum;

  const orders = await Order.find(query)
    .populate('farmerId', 'name phone')
    .sort({ 'returnRequest.requestedAt': -1 })
    .skip(skip)
    .limit(limitNum);

  const total = await Order.countDocuments(query);

  res.status(200).json({
    success: true,
    returns: orders,
    pagination: {
      currentPage: pageNum,
      totalPages: Math.ceil(total / limitNum),
      totalReturns: total
    }
  });
});

