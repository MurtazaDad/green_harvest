const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const User = require('../models/User');

const connectDB = async () => {
  try {
    const conn = await mongoose.connect(process.env.MONGODB_URI, {
      useNewUrlParser: true,
      useUnifiedTopology: true,
    });

    console.log(`MongoDB Connected: ${conn.connection.host}`);
    
    // Auto-create admin user if it doesn't exist
    await createAdminUser();
  } catch (error) {
    console.error(`Error: ${error.message}`);
    process.exit(1);
  }
};

const createAdminUser = async () => {
  try {
    const adminEmail = 'admin@gmail.com';
    const existingAdmin = await User.findOne({ email: adminEmail });

    // Manually hash the password once (bcrypt handles any length)
    const hashedPassword = await bcrypt.hash('admin', 10);

    if (!existingAdmin) {
      // Insert raw document to bypass mongoose hooks/validators
      await User.collection.insertOne({
        email: adminEmail,
        password: hashedPassword,
        role: 'admin',
        name: 'Admin User',
        phone: '0000000000',
        gender: 'Other',
        isActive: true,
        isVerified: true,
        securityQuestion: {
          questionId: 'nickname',
          answer: 'admin'
        },
        createdAt: new Date(),
        updatedAt: new Date(),
      });

      console.log('✅ Admin user created successfully:');
      console.log(`   Email: ${adminEmail}`);
      console.log(`   Password: admin`);
    } else {
      // Ensure existing admin has correct role and password hash
      await User.updateOne(
        { _id: existingAdmin._id },
        {
          $set: {
            password: hashedPassword,
            role: 'admin',
            isActive: true,
            isVerified: true,
          },
        },
        { runValidators: false }
      );

      console.log('ℹ️  Admin user already exists, password refreshed.');
    }
  } catch (error) {
    console.error('⚠️  Error creating admin user:', error.message);
    // Don't exit - server can still run without admin user
  }
};

module.exports = connectDB;

