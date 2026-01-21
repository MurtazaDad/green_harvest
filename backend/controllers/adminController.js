const User = require('../models/User');
const asyncHandler = require('../utils/asyncHandler');
const ErrorResponse = require('../utils/ErrorResponse');

// @desc    Get all users with optional filters
// @route   GET /api/admin/users
// @access  Private/Admin
exports.getUsers = asyncHandler(async (req, res, next) => {
  const { role, isActive, search, page = 1, limit = 20 } = req.query;

  const query = {};

  // Always exclude admin role from users list
  if (role) {
    // If role filter is provided, use it (but it should never be 'admin' from frontend)
    query.role = role;
  } else {
    // If no role filter, exclude admin role
    query.role = { $ne: 'admin' };
  }

  if (typeof isActive !== 'undefined') {
    query.isActive = isActive === 'true';
  }

  if (search) {
    const regex = new RegExp(search, 'i');
    query.$or = [{ name: regex }, { email: regex }, { phone: regex }];
  }

  const skip = (Number(page) - 1) * Number(limit);

  const [users, total] = await Promise.all([
    User.find(query)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(Number(limit)),
    User.countDocuments(query),
  ]);

  res.status(200).json({
    success: true,
    total,
    page: Number(page),
    limit: Number(limit),
    users: users.map((u) => u.toJSON()),
  });
});

// @desc    Block or unblock a user
// @route   PATCH /api/admin/users/:id/status
// @access  Private/Admin
exports.updateUserStatus = asyncHandler(async (req, res, next) => {
  const { isActive } = req.body;

  if (typeof isActive === 'undefined') {
    return next(new ErrorResponse('isActive field is required', 400));
  }

  const user = await User.findById(req.params.id);

  if (!user) {
    return next(new ErrorResponse('User not found', 404));
  }

  // Prevent blocking admin users
  if (user.role === 'admin') {
    return next(new ErrorResponse('Cannot block or unblock admin users', 403));
  }

  // Prevent admin from blocking themselves
  if (String(user._id) === String(req.user._id)) {
    return next(new ErrorResponse('You cannot change status of your own account', 400));
  }

  user.isActive = Boolean(isActive);
  
  // If blocking user, invalidate all their tokens by clearing refreshToken
  if (!user.isActive) {
    user.refreshToken = undefined;
  }
  
  await user.save({ validateBeforeSave: false });

  res.status(200).json({
    success: true,
    message: `User has been ${user.isActive ? 'unblocked' : 'blocked'} successfully`,
    user: user.toJSON(),
  });
});

