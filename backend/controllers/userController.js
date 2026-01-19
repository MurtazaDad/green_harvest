const User = require('../models/User');
const asyncHandler = require('../utils/asyncHandler');
const ErrorResponse = require('../utils/ErrorResponse');

// @desc    Get user profile
// @route   GET /api/users/profile
// @access  Private
exports.getProfile = asyncHandler(async (req, res, next) => {
  const user = await User.findById(req.user._id);

  res.status(200).json({
    success: true,
    user: user.toJSON()
  });
});

// @desc    Update user profile
// @route   PUT /api/users/profile
// @access  Private
exports.updateProfile = asyncHandler(async (req, res, next) => {
  const { name, phone, gender, avatar, ...profileData } = req.body;

  const user = await User.findById(req.user._id);

  // Update basic fields
  if (name) user.name = name;
  if (phone) user.phone = phone;
  if (gender) user.gender = gender;
  if (avatar) user.avatar = avatar;

  // Update role-specific profile
  if (req.user.role === 'farmer' && profileData.farmerProfile) {
    user.farmerProfile = { ...user.farmerProfile, ...profileData.farmerProfile };
  } else if (req.user.role === 'seller' && profileData.sellerProfile) {
    // Preserve existing sellerProfile fields, especially bankDetails
    const existingSellerProfile = user.sellerProfile || {};
    const newSellerProfile = { ...existingSellerProfile, ...profileData.sellerProfile };
    
    // Ensure bankDetails is preserved if it exists
    if (existingSellerProfile.bankDetails && !newSellerProfile.bankDetails) {
      newSellerProfile.bankDetails = existingSellerProfile.bankDetails;
    } else if (!newSellerProfile.bankDetails) {
      // If bankDetails doesn't exist, set it to empty object to avoid undefined
      newSellerProfile.bankDetails = {};
    }
    
    user.sellerProfile = newSellerProfile;
  } else if (req.user.role === 'mentor' && profileData.mentorProfile) {
    user.mentorProfile = { ...user.mentorProfile, ...profileData.mentorProfile };
  }

  await user.save();

  res.status(200).json({
    success: true,
    message: 'Profile updated successfully',
    user: user.toJSON()
  });
});

// @desc    Update avatar
// @route   PUT /api/users/avatar
// @access  Private
exports.updateAvatar = asyncHandler(async (req, res, next) => {
  const { avatar } = req.body;

  if (!avatar) {
    return next(new ErrorResponse('Avatar URL is required', 400));
  }

  const user = await User.findById(req.user._id);
  user.avatar = avatar;
  await user.save();

  res.status(200).json({
    success: true,
    message: 'Avatar updated successfully',
    avatar: user.avatar
  });
});

// @desc    Change password
// @route   PUT /api/users/password
// @access  Private
exports.changePassword = asyncHandler(async (req, res, next) => {
  const { currentPassword, newPassword } = req.body;

  if (!currentPassword || !newPassword) {
    return next(new ErrorResponse('Current password and new password are required', 400));
  }

  const user = await User.findById(req.user._id).select('+password');

  // Check current password
  const isMatch = await user.comparePassword(currentPassword);
  if (!isMatch) {
    return next(new ErrorResponse('Current password is incorrect', 401));
  }

  // Update password
  user.password = newPassword;
  await user.save();

  res.status(200).json({
    success: true,
    message: 'Password changed successfully'
  });
});

// @desc    Get seller profile by id
// @route   GET /api/users/:id
// @access  Private
exports.getUserById = asyncHandler(async (req, res, next) => {
  const user = await User.findById(req.params.id);

  if (!user || user.role !== 'seller') {
    return next(new ErrorResponse('Seller not found', 404));
  }

  res.status(200).json({
    success: true,
    user: user.toJSON()
  });
});
