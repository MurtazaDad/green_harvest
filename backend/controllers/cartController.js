const Cart = require('../models/Cart');
const Product = require('../models/Product');
const asyncHandler = require('../utils/asyncHandler');
const ErrorResponse = require('../utils/ErrorResponse');

// @desc    Get cart
// @route   GET /api/cart
// @access  Private (Farmer)
exports.getCart = asyncHandler(async (req, res, next) => {
  let cart = await Cart.findOne({ farmerId: req.user._id })
    .populate({
      path: 'items.productId',
      select: 'name price unit images emoji quantity status description sellerId category',
      populate: {
        path: 'sellerId',
        select: 'name sellerProfile.shopName sellerProfile.location'
      }
    });

  if (!cart) {
    cart = await Cart.create({ farmerId: req.user._id, items: [] });
  }

  res.status(200).json({
    success: true,
    cart
  });
});

// @desc    Add item to cart
// @route   POST /api/cart/items
// @access  Private (Farmer)
exports.addItem = asyncHandler(async (req, res, next) => {
  const { productId, quantity } = req.body;

  if (!productId || !quantity) {
    return next(new ErrorResponse('Product ID and quantity are required', 400));
  }

  let cart = await Cart.findOne({ farmerId: req.user._id });

  if (!cart) {
    cart = await Cart.create({ farmerId: req.user._id, items: [] });
  }

  await cart.addItem(productId, quantity);

  // Re-populate to get updated product details
  cart = await Cart.findOne({ farmerId: req.user._id })
    .populate({
      path: 'items.productId',
      select: 'name price unit images emoji quantity status description sellerId category',
      populate: {
        path: 'sellerId',
        select: 'name sellerProfile.shopName sellerProfile.location'
      }
    });

  res.status(200).json({
    success: true,
    message: 'Item added to cart',
    cart
  });
});

// @desc    Update cart item quantity
// @route   PUT /api/cart/items/:productId
// @access  Private (Farmer)
exports.updateItemQuantity = asyncHandler(async (req, res, next) => {
  const { quantity } = req.body;

  if (!quantity || quantity < 0) {
    return next(new ErrorResponse('Valid quantity is required', 400));
  }

  let cart = await Cart.findOne({ farmerId: req.user._id });

  if (!cart) {
    return next(new ErrorResponse('Cart not found', 404));
  }

  await cart.updateItemQuantity(req.params.productId, quantity);

  // Re-populate to get updated product details
  cart = await Cart.findOne({ farmerId: req.user._id })
    .populate({
      path: 'items.productId',
      select: 'name price unit images emoji quantity status description sellerId category',
      populate: {
        path: 'sellerId',
        select: 'name sellerProfile.shopName sellerProfile.location'
      }
    });

  res.status(200).json({
    success: true,
    message: 'Cart item updated',
    cart
  });
});

// @desc    Remove item from cart
// @route   DELETE /api/cart/items/:productId
// @access  Private (Farmer)
exports.removeItem = asyncHandler(async (req, res, next) => {
  const cart = await Cart.findOne({ farmerId: req.user._id });

  if (!cart) {
    return next(new ErrorResponse('Cart not found', 404));
  }

  cart.removeItem(req.params.productId);

  res.status(200).json({
    success: true,
    message: 'Item removed from cart',
    cart
  });
});

// @desc    Clear cart
// @route   DELETE /api/cart
// @access  Private (Farmer)
exports.clearCart = asyncHandler(async (req, res, next) => {
  const cart = await Cart.findOne({ farmerId: req.user._id });

  if (!cart) {
    return next(new ErrorResponse('Cart not found', 404));
  }

  await cart.clearCart();

  res.status(200).json({
    success: true,
    message: 'Cart cleared'
  });
});

