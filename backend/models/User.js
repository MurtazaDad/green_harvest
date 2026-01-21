const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');

const addressSchema = new mongoose.Schema({
  type: { type: String, enum: ['home', 'work', 'other'] },
  addressLine1: String,
  addressLine2: String,
  city: String,
  state: String,
  pincode: String,
  isDefault: { type: Boolean, default: false }
});

const userSchema = new mongoose.Schema({
  email: {
    type: String,
    required: [true, 'Email is required'],
    unique: true,
    lowercase: true,
    trim: true,
    match: [/^\S+@\S+\.\S+$/, 'Please provide a valid email']
  },
  password: {
    type: String,
    required: [true, 'Password is required'],
    minlength: [8, 'Password must be at least 8 characters'],
    select: false
  },
  role: {
    type: String,
    required: [true, 'Role is required'],
    enum: ['farmer', 'seller', 'mentor', 'admin'],
    index: true
  },
  name: {
    type: String,
    required: [true, 'Name is required'],
    trim: true,
    maxlength: [100, 'Name cannot exceed 100 characters']
  },
  phone: {
    type: String,
    required: [true, 'Phone is required'],
    unique: true,
    trim: true
  },
  gender: {
    type: String,
    enum: ['Male', 'Female', 'Other']
  },
  avatar: String,
  isActive: {
    type: Boolean,
    default: true,
    index: true
  },
  isVerified: {
    type: Boolean,
    default: false
  },
  
  // Farmer-specific fields
  farmerProfile: {
    farmName: String,
    location: String,
    landSize: String,
    experienceYears: Number,
    irrigation: String,
    orderContact: String,
    crops: [String],
    certifications: [String],
    specialties: [String],
    bio: String
  },
  
  // Seller-specific fields
  sellerProfile: {
    shopName: String,
    location: String,
    businessType: String,
    gstNumber: String,
    bankDetails: {
      accountNumber: String,
      ifscCode: String,
      bankName: String
    }
  },
  
  // Mentor-specific fields
  mentorProfile: {
    expertise: [String],
    experience: Number,
    rating: { type: Number, default: 0, min: 0, max: 5 },
    ratingCount: { type: Number, default: 0 },
    ratingSum: { type: Number, default: 0 },
    totalCalls: { type: Number, default: 0 },
    availability: {
      days: [String],
      timeSlots: [String]
    },
    bio: String,
    whatsapp: String,
    location: String,
    serviceCategory: String,
    isAvailable: { type: Boolean, default: true },
    certifications: [String]
  },
  
  // Common fields
  addresses: [addressSchema],
  
  // Security Question for password recovery
  securityQuestion: {
    questionId: {
      type: String,
      enum: ['nickname', 'bestFriend', 'oldSchool', 'birthPlace', 'favoriteFood', 'petName']
    },
    answer: {
      type: String,
      select: false // Don't include in default queries for security
    }
  },
  
  // Authentication & Security
  refreshToken: String,
  resetPasswordToken: String,
  resetPasswordExpires: Date,
  verificationToken: String,
  lastLogin: Date,
  
  createdAt: { type: Date, default: Date.now, index: true },
  updatedAt: { type: Date, default: Date.now }
});

// Hash password before saving
userSchema.pre('save', async function(next) {
  if (!this.isModified('password')) return next();
  this.password = await bcrypt.hash(this.password, 10);
  next();
});

// Compare password method
userSchema.methods.comparePassword = async function(candidatePassword) {
  return await bcrypt.compare(candidatePassword, this.password);
};

// Generate JWT token
userSchema.methods.generateAuthToken = function() {
  return jwt.sign(
    { userId: this._id, role: this.role },
    process.env.JWT_SECRET,
    { expiresIn: process.env.JWT_EXPIRE || '24h' }
  );
};

// Generate refresh token
userSchema.methods.generateRefreshToken = function() {
  return jwt.sign(
    { userId: this._id },
    process.env.JWT_REFRESH_SECRET || process.env.JWT_SECRET,
    { expiresIn: process.env.JWT_REFRESH_EXPIRE || '7d' }
  );
};

// Remove sensitive data
userSchema.methods.toJSON = function() {
  const user = this.toObject();
  delete user.password;
  delete user.refreshToken;
  delete user.resetPasswordToken;
  delete user.verificationToken;
  // Don't expose security answer
  if (user.securityQuestion) {
    delete user.securityQuestion.answer;
  }
  return user;
};

// Static method: Find by email
userSchema.statics.findByEmail = function(email) {
  return this.findOne({ email: email.toLowerCase() });
};

// Static method: Find by role
userSchema.statics.findByRole = function(role) {
  return this.find({ role, isActive: true });
};

// Static method: Find active users
userSchema.statics.findActiveUsers = function() {
  return this.find({ isActive: true });
};

module.exports = mongoose.model('User', userSchema);

