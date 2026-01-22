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
  const { name, phone, gender, avatar, email, ...profileData } = req.body;

  const user = await User.findById(req.user._id);

  // Update basic fields
  if (name) user.name = name;
  if (phone) user.phone = phone;
  if (gender) user.gender = gender;
  if (avatar) user.avatar = avatar;
  if (email) user.email = email;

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
    const existingMentorProfile = user.mentorProfile
      ? user.mentorProfile.toObject?.() || user.mentorProfile
      : {};
    const newMentorProfile = { ...existingMentorProfile, ...profileData.mentorProfile };

    if (newMentorProfile.availability === undefined) {
      delete newMentorProfile.availability;
    }

    user.mentorProfile = newMentorProfile;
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

// @desc    Upload avatar
// @route   POST /api/users/avatar/upload
// @access  Private
exports.uploadAvatar = asyncHandler(async (req, res, next) => {
  if (!req.file) {
    return next(new ErrorResponse('Avatar file is required', 400));
  }

  const user = await User.findById(req.user._id);
  const baseUrl = process.env.PUBLIC_BASE_URL || `${req.protocol}://${req.get('host')}`;
  const avatarUrl = `${baseUrl}/uploads/${req.file.filename}`;
  user.avatar = avatarUrl;
  await user.save();

  res.status(200).json({
    success: true,
    message: 'Avatar uploaded successfully',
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

// @desc    Get mentor by id
// @route   GET /api/users/mentors/:id
// @access  Private
exports.getMentorById = asyncHandler(async (req, res, next) => {
  const mentor = await User.findById(req.params.id).lean();

  if (!mentor || mentor.role !== 'mentor') {
    return next(new ErrorResponse('Mentor not found', 404));
  }

  res.status(200).json({
    success: true,
    mentor: {
      _id: mentor._id,
      name: mentor.name,
      phone: mentor.phone || '',
      email: mentor.email || '',
      avatar: mentor.avatar || '',
      mentorProfile: mentor.mentorProfile || {},
    },
  });
});

// @desc    Get mentors list
// @route   GET /api/users/mentors
// @access  Private
exports.getMentors = asyncHandler(async (req, res, next) => {
  const { q, limit = 50, minRating, location, serviceCategory } = req.query;
  // Only show active and available mentors to farmers/sellers
  const query = { 
    role: 'mentor', 
    isActive: true,
    'mentorProfile.isAvailable': true,
  };

  if (q) {
    const regex = new RegExp(q, 'i');
    query.$or = [
      { name: regex },
      { 'mentorProfile.serviceCategory': regex },
      { 'mentorProfile.expertise': regex },
      { 'mentorProfile.location': regex },
    ];
  }

  if (location) {
    query['mentorProfile.location'] = new RegExp(location, 'i');
  }

  if (serviceCategory) {
    query['mentorProfile.serviceCategory'] = new RegExp(serviceCategory, 'i');
  }

  if (minRating) {
    query['mentorProfile.rating'] = { $gte: Number(minRating) };
  }

  const mentors = await User.find(query)
    .select('name avatar mentorProfile')
    .limit(Number(limit))
    .lean();

  const data = mentors.map((mentor) => ({
    _id: mentor._id,
    name: mentor.name,
    avatar: mentor.avatar,
    specialty:
      mentor.mentorProfile?.serviceCategory ||
      mentor.mentorProfile?.expertise?.[0] ||
      'Agriculture Expert',
    bio: mentor.mentorProfile?.bio || '',
    rating: mentor.mentorProfile?.rating || 0,
    reviews: mentor.mentorProfile?.ratingCount || 0,
    location: mentor.mentorProfile?.location || '',
  }));

  res.status(200).json({
    success: true,
    mentors: data,
  });
});

// @desc    Rate a mentor
// @route   POST /api/users/mentors/:id/rating
// @access  Private
exports.rateMentor = asyncHandler(async (req, res, next) => {
  const { rating } = req.body;
  const value = Number(rating);

  if (!value || value < 1 || value > 5) {
    return next(new ErrorResponse('Rating must be between 1 and 5', 400));
  }

  const mentor = await User.findById(req.params.id);
  if (!mentor || mentor.role !== 'mentor') {
    return next(new ErrorResponse('Mentor not found', 404));
  }

  const existingProfile = mentor.mentorProfile?.toObject?.() || mentor.mentorProfile || {};
  const currentCount = existingProfile.ratingCount || 0;
  const currentSum = existingProfile.ratingSum || 0;
  const nextCount = currentCount + 1;
  const nextSum = currentSum + value;
  const nextRating = Number((nextSum / nextCount).toFixed(2));

  mentor.mentorProfile = {
    ...existingProfile,
    ratingCount: nextCount,
    ratingSum: nextSum,
    rating: nextRating,
  };

  await mentor.save();

  res.status(200).json({
    success: true,
    message: 'Rating submitted successfully',
    rating: mentor.mentorProfile.rating,
    ratingCount: mentor.mentorProfile.ratingCount,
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
