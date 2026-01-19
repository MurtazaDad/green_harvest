# User Model Documentation

## Overview
User model sabse important model hai jo system ke sabhi users (Farmers, Sellers, aur Mentors) ko represent karta hai. Har user ki apni unique identity, authentication details, aur role-based profile information hoti hai.

## MongoDB Schema

```javascript
{
  _id: ObjectId,                    // MongoDB auto-generated ID
  email: String,                    // Unique email address (required, indexed)
  password: String,                 // Hashed password using bcrypt (required)
  role: String,                     // 'farmer' | 'seller' | 'mentor' (required, indexed)
  name: String,                     // Full name (required)
  phone: String,                    // Phone number (required, unique)
  gender: String,                   // 'Male' | 'Female' | 'Other'
  avatar: String,                   // Profile image URL
  isActive: Boolean,                // Account status (default: true)
  isVerified: Boolean,              // Email/Phone verification status (default: false)
  createdAt: Date,                 // Account creation timestamp
  updatedAt: Date,                  // Last update timestamp
  
  // Farmer-specific fields
  farmerProfile: {
    farmName: String,               // Name of the farm
    location: String,               // Full address
    landSize: String,               // e.g., "7.5 acres"
    experienceYears: Number,        // Years of farming experience
    irrigation: String,             // Irrigation method (e.g., "Drip + Canal")
    orderContact: String,           // Contact number for orders
    crops: [String],                // Array of crop names
    certifications: [String],       // e.g., ["FPO Member", "Soil Health Card"]
    specialties: [String],          // e.g., ["Residue-free vegetables", "Graded packing"]
    bio: String                     // Farmer bio/description
  },
  
  // Seller-specific fields
  sellerProfile: {
    shopName: String,               // Shop/Business name
    location: String,               // Shop address
    businessType: String,           // Type of business
    gstNumber: String,              // GST registration number (optional)
    bankDetails: {                  // Payment details
      accountNumber: String,
      ifscCode: String,
      bankName: String
    }
  },
  
  // Mentor-specific fields
  mentorProfile: {
    expertise: [String],            // Areas of expertise
    experience: Number,             // Years of experience
    rating: Number,                 // Average rating (0-5)
    totalCalls: Number,             // Total consultation calls conducted
    availability: {                 // Availability schedule
      days: [String],               // e.g., ["Monday", "Wednesday", "Friday"]
      timeSlots: [String]           // e.g., ["09:00-12:00", "14:00-17:00"]
    },
    bio: String,                    // Mentor bio
    certifications: [String]        // Professional certifications
  },
  
  // Common fields
  addresses: [{                     // Multiple addresses support
    type: String,                   // 'home' | 'work' | 'other'
    addressLine1: String,
    addressLine2: String,
    city: String,
    state: String,
    pincode: String,
    isDefault: Boolean
  }],
  
  // Authentication & Security
  refreshToken: String,             // JWT refresh token
  resetPasswordToken: String,        // Password reset token
  resetPasswordExpires: Date,        // Token expiration
  verificationToken: String,         // Email verification token
  lastLogin: Date                   // Last login timestamp
}
```

## Indexes

```javascript
// Required indexes for performance
db.users.createIndex({ email: 1 }, { unique: true })
db.users.createIndex({ phone: 1 }, { unique: true })
db.users.createIndex({ role: 1 })
db.users.createIndex({ isActive: 1 })
db.users.createIndex({ createdAt: -1 })
```

## Model Methods (Mongoose)

### Static Methods

#### `findByEmail(email)`
```javascript
// Find user by email
User.findByEmail('farmer@example.com')
```

#### `findByRole(role)`
```javascript
// Find all users by role
User.findByRole('farmer')
```

#### `findActiveUsers()`
```javascript
// Find all active users
User.findActiveUsers()
```

### Instance Methods

#### `hashPassword()`
```javascript
// Hash password before saving
user.hashPassword()
```

#### `comparePassword(candidatePassword)`
```javascript
// Compare password for login
const isMatch = await user.comparePassword('password123')
```

#### `generateAuthToken()`
```javascript
// Generate JWT token
const token = user.generateAuthToken()
```

#### `toJSON()`
```javascript
// Remove sensitive data when converting to JSON
const safeUser = user.toJSON() // Excludes password, tokens
```

## API Endpoints

### Authentication Endpoints

#### `POST /api/auth/register`
**Request Body:**
```json
{
  "name": "Ramesh Kumar",
  "email": "ramesh@example.com",
  "password": "securePassword123",
  "phone": "+92 300 0000000",
  "gender": "Male",
  "role": "farmer",
  "farmerProfile": {
    "farmName": "Green Harvest Farm",
    "location": "Shivapur, Nashik, Maharashtra",
    "landSize": "7.5 acres",
    "experienceYears": 8
  }
}
```

**Response:**
```json
{
  "success": true,
  "user": {
    "_id": "507f1f77bcf86cd799439011",
    "email": "ramesh@example.com",
    "name": "Ramesh Kumar",
    "role": "farmer",
    "isVerified": false
  },
  "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
}
```

#### `POST /api/auth/login`
**Request Body:**
```json
{
  "email": "ramesh@example.com",
  "password": "securePassword123"
}
```

**Response:**
```json
{
  "success": true,
  "user": {
    "_id": "507f1f77bcf86cd799439011",
    "email": "ramesh@example.com",
    "name": "Ramesh Kumar",
    "role": "farmer"
  },
  "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
  "refreshToken": "refresh_token_here"
}
```

#### `POST /api/auth/logout`
**Headers:** `Authorization: Bearer <token>`

**Response:**
```json
{
  "success": true,
  "message": "Logged out successfully"
}
```

### User Profile Endpoints

#### `GET /api/users/profile`
**Headers:** `Authorization: Bearer <token>`

**Response:**
```json
{
  "success": true,
  "user": {
    "_id": "507f1f77bcf86cd799439011",
    "name": "Ramesh Kumar",
    "email": "ramesh@example.com",
    "phone": "+92 300 0000000",
    "role": "farmer",
    "farmerProfile": {
      "farmName": "Green Harvest Farm",
      "location": "Shivapur, Nashik, Maharashtra",
      "landSize": "7.5 acres",
      "experienceYears": 8,
      "crops": ["Tomato", "Onion", "Spinach", "Wheat"]
    }
  }
}
```

#### `PUT /api/users/profile`
**Headers:** `Authorization: Bearer <token>`

**Request Body:**
```json
{
  "name": "Ramesh Kumar Updated",
  "phone": "+92 300 1111111",
  "farmerProfile": {
    "farmName": "Updated Farm Name",
    "orderContact": "+92 300 2222222"
  }
}
```

**Response:**
```json
{
  "success": true,
  "message": "Profile updated successfully",
  "user": { /* updated user object */ }
}
```

#### `PUT /api/users/avatar`
**Headers:** `Authorization: Bearer <token>`
**Content-Type:** `multipart/form-data`

**Request:** Form data with `avatar` file

**Response:**
```json
{
  "success": true,
  "avatar": "https://storage.example.com/avatars/user123.jpg"
}
```

## Validation Rules

### Required Fields
- `email`: Must be valid email format, unique
- `password`: Minimum 8 characters, must contain letters and numbers
- `name`: Minimum 2 characters, maximum 100 characters
- `phone`: Valid phone number format, unique
- `role`: Must be one of: 'farmer', 'seller', 'mentor'

### Optional Fields
- `gender`: Must be one of: 'Male', 'Female', 'Other'
- `avatar`: Valid URL or file path
- `farmerProfile`, `sellerProfile`, `mentorProfile`: Based on role

## Business Logic

### Registration Flow
1. User submits registration form with role selection
2. Validate all required fields
3. Check if email/phone already exists
4. Hash password using bcrypt (10 rounds)
5. Create user document with default values
6. Generate verification token
7. Send verification email/SMS
8. Return user object (without password) and JWT token

### Login Flow
1. User submits email and password
2. Find user by email
3. Check if account is active
4. Compare password hash
5. Generate JWT token (expires in 24 hours)
6. Generate refresh token (expires in 7 days)
7. Update lastLogin timestamp
8. Return user object, access token, and refresh token

### Profile Update Flow
1. Authenticate user via JWT token
2. Validate update data
3. If password is being updated, hash new password
4. Update user document
5. Return updated user object

## Security Considerations

1. **Password Hashing**: Always use bcrypt with salt rounds (minimum 10)
2. **JWT Tokens**: Store in httpOnly cookies or secure storage
3. **Password Reset**: Generate secure random tokens with expiration
4. **Email Verification**: Required before allowing full access
5. **Rate Limiting**: Implement on login/register endpoints
6. **Input Validation**: Sanitize all user inputs
7. **SQL Injection**: Use parameterized queries (Mongoose handles this)

## Example Usage (Node.js/Express)

```javascript
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');

const userSchema = new mongoose.Schema({
  email: { type: String, required: true, unique: true },
  password: { type: String, required: true },
  role: { type: String, required: true, enum: ['farmer', 'seller', 'mentor'] },
  name: { type: String, required: true },
  phone: { type: String, required: true, unique: true },
  gender: { type: String, enum: ['Male', 'Female', 'Other'] },
  avatar: String,
  isActive: { type: Boolean, default: true },
  isVerified: { type: Boolean, default: false },
  farmerProfile: { /* schema definition */ },
  sellerProfile: { /* schema definition */ },
  mentorProfile: { /* schema definition */ },
  createdAt: { type: Date, default: Date.now },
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
    { expiresIn: '24h' }
  );
};

// Remove sensitive data
userSchema.methods.toJSON = function() {
  const user = this.toObject();
  delete user.password;
  delete user.refreshToken;
  delete user.resetPasswordToken;
  return user;
};

const User = mongoose.model('User', userSchema);
module.exports = User;
```

## Database Relationships

- **User → Orders**: One-to-Many (User can have multiple orders)
- **User → Products**: One-to-Many (Seller can have multiple products)
- **User → Reviews**: One-to-Many (User can write multiple reviews)
- **User → Messages**: One-to-Many (User can have multiple conversations)

## Notes

- Har user ka ek hi role ho sakta hai (farmer, seller, ya mentor)
- Role-based profile fields conditionally populate hote hain
- Password reset tokens 1 hour ke liye valid hote hain
- Email verification tokens 24 hours ke liye valid hote hain
- Soft delete implement karna recommended hai (isActive flag use karke)

