const Product = require('../models/Product');
const User = require('../models/User');
const asyncHandler = require('../utils/asyncHandler');
const ErrorResponse = require('../utils/ErrorResponse');

// @desc    Get all products
// @route   GET /api/products
// @access  Public
exports.getProducts = asyncHandler(async (req, res, next) => {
  const {
    sellerId,
    category,
    status,
    unit,
    minPrice,
    maxPrice,
    minRating,
    maxRating,
    inStock,
    search,
    sort = 'createdAt',
    order = 'desc',
    page = 1,
    limit = 20
  } = req.query;

  // Build query
  const query = {};

  if (sellerId) query.sellerId = sellerId;
  if (category) {
    const categories = String(category)
      .split(',')
      .map(value => value.trim())
      .filter(Boolean);
    query.category = categories.length > 1 ? { $in: categories } : categories[0];
  }
  if (status) query.status = status;
  if (unit) query.unit = unit;
  if (minPrice || maxPrice) {
    query.price = {};
    if (minPrice) query.price.$gte = Number(minPrice);
    if (maxPrice) query.price.$lte = Number(maxPrice);
  }
  if (minRating || maxRating) {
    query.averageRating = {};
    if (minRating) query.averageRating.$gte = Number(minRating);
    if (maxRating) query.averageRating.$lte = Number(maxRating);
  }
  if (inStock === 'true') {
    query.quantity = { $gt: 0 };
    if (!status) query.status = 'active';
  }
  if (search) {
    const escaped = String(search).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const regex = new RegExp(escaped, 'i');
    query.$or = [
      { name: regex },
      { description: regex },
      { tags: regex },
      { category: regex },
    ];
  }

  // Pagination
  const pageNum = parseInt(page);
  const limitNum = parseInt(limit);
  const skip = (pageNum - 1) * limitNum;

  // Sort
  const sortObj = {};
  sortObj[sort] = order === 'asc' ? 1 : -1;

  // Get only active sellers' IDs to filter products
  const activeSellers = await User.find({ 
    role: 'seller', 
    isActive: true 
  }).select('_id');
  
  const activeSellerIds = activeSellers.map(seller => seller._id);
  
  // Only show products from active sellers
  if (activeSellerIds.length === 0) {
    // If no active sellers, return empty result
    query.sellerId = { $in: [] };
  } else if (query.sellerId) {
    // If specific sellerId is requested, check if that seller is active
    const requestedSellerId = query.sellerId;
    const isActiveSeller = activeSellerIds.some(sid => sid.toString() === requestedSellerId.toString());
    if (!isActiveSeller) {
      // Requested seller is blocked, return empty result
      query.sellerId = { $in: [] };
    }
    // If seller is active, keep the original query.sellerId
  } else {
    // No specific seller requested, show only active sellers' products
    query.sellerId = { $in: activeSellerIds };
  }

  // Execute query
  const products = await Product.find(query)
    .populate('sellerId', 'name avatar sellerProfile.shopName')
    .sort(sortObj)
    .skip(skip)
    .limit(limitNum);

  const total = await Product.countDocuments(query);

  res.status(200).json({
    success: true,
    products,
    pagination: {
      currentPage: pageNum,
      totalPages: Math.ceil(total / limitNum),
      totalProducts: total,
      hasNext: pageNum * limitNum < total,
      hasPrev: pageNum > 1
    }
  });
});

// @desc    Get single product
// @route   GET /api/products/:id
// @access  Public
exports.getProduct = asyncHandler(async (req, res, next) => {
  const product = await Product.findById(req.params.id)
    .populate('sellerId', 'name avatar sellerProfile.shopName sellerProfile.location isActive role');

  if (!product) {
    return next(new ErrorResponse('Product not found', 404));
  }

  // Check if seller is active
  if (!product.sellerId || product.sellerId.role !== 'seller' || !product.sellerId.isActive) {
    return next(new ErrorResponse('Product not available', 404));
  }

  // Increment views
  product.views += 1;
  await product.save();

  res.status(200).json({
    success: true,
    product
  });
});

// @desc    Create product
// @route   POST /api/products
// @access  Private (Seller)
exports.createProduct = asyncHandler(async (req, res, next) => {
  // Map frontend fields to backend schema
  const quantity = req.body.quantity || req.body.stock || 0;
  const imageValue =
    req.body.image ||
    req.body.imageUrl ||
    req.body.imageUri ||
    null;
  const imagesValue =
    req.body.images ||
    (imageValue ? [imageValue] : []);
  const productData = {
    sellerId: req.user._id,
    createdBy: req.user._id,
    lastModifiedBy: req.user._id,
    name: req.body.name,
    price: req.body.price,
    quantity: quantity,
    unit: req.body.unit || 'kg',
    description: req.body.description || '',
    // If quantity is 0, set status to inactive automatically
    status: quantity === 0 || quantity <= 0 ? 'inactive' : (req.body.status || 'active'),
    category: req.body.category,
    images: imagesValue,
    emoji: req.body.emoji,
    tags: req.body.tags || [],
    lowStockThreshold: req.body.lowStockThreshold,
  };

  // Remove undefined fields
  Object.keys(productData).forEach(key => {
    if (productData[key] === undefined) {
      delete productData[key];
    }
  });

  const product = await Product.create(productData);

  res.status(201).json({
    success: true,
    message: 'Product created successfully',
    product
  });
});

// @desc    Update product
// @route   PUT /api/products/:id
// @access  Private (Seller)
exports.updateProduct = asyncHandler(async (req, res, next) => {
  let product = await Product.findById(req.params.id);

  if (!product) {
    return next(new ErrorResponse('Product not found', 404));
  }

  // Check ownership
  if (product.sellerId.toString() !== req.user._id.toString()) {
    return next(new ErrorResponse('Not authorized to update this product', 403));
  }

  // Map frontend fields to backend schema
  const updateData = {};
  if (req.body.name !== undefined) updateData.name = req.body.name;
  if (req.body.price !== undefined) updateData.price = req.body.price;
  if (req.body.quantity !== undefined) updateData.quantity = req.body.quantity;
  if (req.body.stock !== undefined) updateData.quantity = req.body.stock; // Support both stock and quantity
  if (req.body.unit !== undefined) updateData.unit = req.body.unit;
  if (req.body.description !== undefined) updateData.description = req.body.description;
  if (req.body.status !== undefined) updateData.status = req.body.status;
  if (req.body.isActive !== undefined) {
    // Map isActive to status
    updateData.status = req.body.isActive ? 'active' : 'inactive';
  }
  if (req.body.image !== undefined) {
    updateData.images = req.body.image ? [req.body.image] : [];
  }
  if (req.body.imageUrl !== undefined) {
    updateData.images = req.body.imageUrl ? [req.body.imageUrl] : [];
  }
  if (req.body.imageUri !== undefined) {
    updateData.images = req.body.imageUri ? [req.body.imageUri] : [];
  }
  if (req.body.images !== undefined) updateData.images = req.body.images;
  if (req.body.category !== undefined) updateData.category = req.body.category;
  if (req.body.emoji !== undefined) updateData.emoji = req.body.emoji;
  if (req.body.tags !== undefined) updateData.tags = req.body.tags;
  if (req.body.lowStockThreshold !== undefined) {
    updateData.lowStockThreshold = req.body.lowStockThreshold;
  }
  
  // Auto-set status to inactive if quantity becomes 0
  const newQuantity = updateData.quantity !== undefined ? updateData.quantity : product.quantity;
  if (newQuantity === 0 || newQuantity <= 0) {
    updateData.quantity = 0; // Ensure quantity is not negative
    updateData.status = 'inactive';
  }
  
  updateData.lastModifiedBy = req.user._id;

  product = await Product.findByIdAndUpdate(req.params.id, updateData, {
    new: true,
    runValidators: true
  });

  res.status(200).json({
    success: true,
    message: 'Product updated successfully',
    product
  });
});

// @desc    Delete product
// @route   DELETE /api/products/:id
// @access  Private (Seller)
exports.deleteProduct = asyncHandler(async (req, res, next) => {
  const product = await Product.findById(req.params.id);

  if (!product) {
    return next(new ErrorResponse('Product not found', 404));
  }

  // Check ownership
  if (product.sellerId.toString() !== req.user._id.toString()) {
    return next(new ErrorResponse('Not authorized to delete this product', 403));
  }

  // Hard delete - actually remove from database
  await Product.findByIdAndDelete(req.params.id);

  res.status(200).json({
    success: true,
    message: 'Product deleted successfully'
  });
});

// @desc    Get seller products
// @route   GET /api/products/sellers/:sellerId/products
// @access  Public
exports.getSellerProducts = asyncHandler(async (req, res, next) => {
  const { filter = 'All' } = req.query;
  const sellerId = req.params.sellerId;

  // Check if seller exists and is active
  const seller = await User.findById(sellerId);
  if (!seller || seller.role !== 'seller' || !seller.isActive) {
    return next(new ErrorResponse('Seller not found or inactive', 404));
  }

  // Build query based on filter
  const query = { sellerId };

  // Apply filter logic
  if (filter === 'Active') {
    query.status = 'active';
  } else if (filter === 'Inactive') {
    query.status = 'inactive';
  } else if (filter === 'Low Stock') {
    query.status = 'active';
    query.quantity = { $lt: 20 };
  }
  // If filter is 'All', no additional query conditions (show all products)

  // Get filtered products
  const products = await Product.find(query)
    .sort({ createdAt: -1 });

  const stats = {
    totalProducts: await Product.countDocuments({ sellerId }),
    activeProducts: await Product.countDocuments({ sellerId, status: 'active' }),
    inactiveProducts: await Product.countDocuments({ sellerId, status: 'inactive' }),
    outOfStock: await Product.countDocuments({ sellerId, status: 'out_of_stock' }),
    lowStock: await Product.countDocuments({
      sellerId,
      status: 'active',
      quantity: { $lt: 20 }
    })
  };

  res.status(200).json({
    success: true,
    products,
    stats
  });
});

// @desc    Upload product image
// @route   POST /api/products/upload
// @access  Private (Seller)
exports.uploadProductImage = asyncHandler(async (req, res, next) => {
  if (!req.file) {
    return next(new ErrorResponse('Product image file is required', 400));
  }

  const baseUrl = process.env.PUBLIC_BASE_URL || `${req.protocol}://${req.get('host')}`;
  const imageUrl = `${baseUrl}/uploads/${req.file.filename}`;

  res.status(200).json({
    success: true,
    imageUrl
  });
});

