const User = require('../models/User');
const asyncHandler = require('../utils/asyncHandler');
const ErrorResponse = require('../utils/ErrorResponse');
const crypto = require('crypto');

// @desc    Register user
// @route   POST /api/auth/register
// @access  Public
exports.register = asyncHandler(async (req, res, next) => {
  const { name, email, password, phone, gender, role, securityQuestion, ...profileData } = req.body;

  // Check if user exists
  const existingUser = await User.findByEmail(email);
  if (existingUser) {
    return next(new ErrorResponse('User already exists with this email', 400));
  }

  // Validate security question
  if (!securityQuestion || !securityQuestion.questionId || !securityQuestion.answer) {
    return next(new ErrorResponse('Security question and answer are required', 400));
  }

  // Create user
  const userData = {
    name,
    email,
    password,
    phone,
    gender,
    role,
    securityQuestion: {
      questionId: securityQuestion.questionId,
      answer: securityQuestion.answer.toLowerCase().trim() // Store lowercase for case-insensitive comparison
    }
  };

  // Prevent public registration as admin
  if (role === 'admin') {
    return next(new ErrorResponse('Admin accounts cannot be registered from the app', 400));
  }

  // Add role-specific profile
  if (role === 'farmer' && profileData.farmerProfile) {
    userData.farmerProfile = profileData.farmerProfile;
  } else if (role === 'seller' && profileData.sellerProfile) {
    userData.sellerProfile = profileData.sellerProfile;
  } else if (role === 'mentor' && profileData.mentorProfile) {
    userData.mentorProfile = profileData.mentorProfile;
  }

  const user = await User.create(userData);

  // Generate token
  const token = user.generateAuthToken();

  res.status(201).json({
    success: true,
    user: user.toJSON(),
    token
  });
});

// @desc    Login user
// @route   POST /api/auth/login
// @access  Public
exports.login = asyncHandler(async (req, res, next) => {
  const { email, password } = req.body;

  console.log(email, password);
  

  // Validate email & password
  if (!email || !password) {
    return next(new ErrorResponse('Please provide email and password', 400));
  }

  // Check for user
  const user = await User.findByEmail(email).select('+password');

  if (!user) {
    return next(new ErrorResponse('Invalid credentials', 401));
  }

  // Check if user is active
  if (!user.isActive) {
    return next(new ErrorResponse('Your account has been blocked. Please contact support.', 401));
  }

  // Check if password matches
  const isMatch = await user.comparePassword(password);

  if (!isMatch) {
    return next(new ErrorResponse('Invalid credentials', 401));
  }

  // Update last login
  user.lastLogin = Date.now();
  await user.save();

  // Generate token
  const token = user.generateAuthToken();
  const refreshToken = user.generateRefreshToken();

  // Save refresh token
  user.refreshToken = refreshToken;
  await user.save({ validateBeforeSave: false });

  res.status(200).json({
    success: true,
    user: user.toJSON(),
    token,
    refreshToken
  });
});

// @desc    Logout user
// @route   POST /api/auth/logout
// @access  Private
exports.logout = asyncHandler(async (req, res, next) => {
  req.user.refreshToken = undefined;
  await req.user.save({ validateBeforeSave: false });

  res.status(200).json({
    success: true,
    message: 'Logged out successfully'
  });
});

// @desc    Get current logged in user
// @route   GET /api/auth/me
// @access  Private
exports.getMe = asyncHandler(async (req, res, next) => {
  const user = await User.findById(req.user._id);

  res.status(200).json({
    success: true,
    user: user.toJSON()
  });
});

// @desc    Forgot password - Get security question
// @route   POST /api/auth/forgot-password
// @access  Public
exports.forgotPassword = asyncHandler(async (req, res, next) => {
  const { email } = req.body;

  if (!email) {
    return next(new ErrorResponse('Please provide email address', 400));
  }

  const user = await User.findByEmail(email).select('+securityQuestion.answer');

  if (!user) {
    return next(new ErrorResponse('Wrong email address', 404));
  }

  if (!user.securityQuestion || !user.securityQuestion.questionId) {
    return next(new ErrorResponse('Security question not set for this account', 400));
  }

  // Get question text based on questionId
  const questionMap = {
    nickname: 'What is your nickname?',
    bestFriend: 'What is your best friend’s name?',
    oldSchool: 'What is the name of your old (previous) school?',
    birthPlace: 'Where were you born?',
    favoriteFood: 'What is your favorite food?',
    petName: 'What is your pet’s name? (if you have one)',
  };

  const questionText = questionMap[user.securityQuestion.questionId] || 'Security question';

  res.status(200).json({
    success: true,
    message: 'Security question retrieved',
    securityQuestion: {
      id: user.securityQuestion.questionId,
      question: questionText
    }
  });
});

// @desc    Verify security answer
// @route   POST /api/auth/verify-security-answer
// @access  Public
exports.verifySecurityAnswer = asyncHandler(async (req, res, next) => {
  const { email, questionId, answer } = req.body;

  if (!email || !questionId || !answer) {
    return next(new ErrorResponse('Please provide email, question ID, and answer', 400));
  }

  const user = await User.findByEmail(email).select('+securityQuestion.answer');

  if (!user) {
    return next(new ErrorResponse('Invalid email', 400));
  }

  if (!user.securityQuestion || user.securityQuestion.questionId !== questionId) {
    return next(new ErrorResponse('Invalid security question', 400));
  }

  // Compare answers (case-insensitive)
  const providedAnswer = answer.toLowerCase().trim();
  const storedAnswer = user.securityQuestion.answer.toLowerCase().trim();

  if (providedAnswer !== storedAnswer) {
    return next(new ErrorResponse('Incorrect answer', 400));
  }

  // Generate reset token
  const resetToken = crypto.randomBytes(32).toString('hex');
  const resetPasswordToken = crypto
    .createHash('sha256')
    .update(resetToken)
    .digest('hex');

  user.resetPasswordToken = resetPasswordToken;
  user.resetPasswordExpires = Date.now() + 30 * 60 * 1000; // 30 minutes

  await user.save({ validateBeforeSave: false });

  res.status(200).json({
    success: true,
    message: 'Security answer verified successfully',
    resetToken: resetToken
  });
});

// @desc    Reset password
// @route   POST /api/auth/reset-password
// @access  Public
exports.resetPassword = asyncHandler(async (req, res, next) => {
  const { email, questionId, answer, newPassword } = req.body;

  if (!email || !questionId || !answer || !newPassword) {
    return next(new ErrorResponse('Please provide email, question ID, answer, and new password', 400));
  }

  if (newPassword.length < 8) {
    return next(new ErrorResponse('Password must be at least 8 characters long', 400));
  }

  const user = await User.findByEmail(email).select('+password +securityQuestion.answer');

  if (!user) {
    return next(new ErrorResponse('Invalid email', 400));
  }

  // Verify security answer again
  if (!user.securityQuestion || user.securityQuestion.questionId !== questionId) {
    return next(new ErrorResponse('Invalid security question', 400));
  }

  const providedAnswer = answer.toLowerCase().trim();
  const storedAnswer = user.securityQuestion.answer.toLowerCase().trim();

  if (providedAnswer !== storedAnswer) {
    return next(new ErrorResponse('Incorrect security answer', 400));
  }

  // Check if reset token exists and is valid (if provided)
  if (req.body.resetToken) {
    const resetPasswordToken = crypto
      .createHash('sha256')
      .update(req.body.resetToken)
      .digest('hex');

    if (user.resetPasswordToken !== resetPasswordToken) {
      return next(new ErrorResponse('Invalid or expired reset token', 400));
    }

    if (user.resetPasswordExpires < Date.now()) {
      return next(new ErrorResponse('Reset token has expired', 400));
    }
  }

  // Set new password
  user.password = newPassword;
  user.resetPasswordToken = undefined;
  user.resetPasswordExpires = undefined;

  await user.save();

  res.status(200).json({
    success: true,
    message: 'Password reset successfully'
  });
});

