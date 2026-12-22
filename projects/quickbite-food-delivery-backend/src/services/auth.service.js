const bcrypt = require('bcryptjs');
const User = require('../models/User');
const { generateToken } = require('../utils/jwt');
const { getFirebaseAdmin, isConfigured } = require('../config/firebase');

class AuthService {
  static async register({ name, email, password, phone, role = 'customer', address }) {
    // Check if user already exists
    const existing = await User.findOne({ email });
    if (existing) {
      const err = new Error('User already registered with this email');
      err.statusCode = 409;
      throw err;
    }

    // Hash password
    const salt = await bcrypt.genSalt(10);
    const passwordHash = await bcrypt.hash(password, salt);

    const user = await User.create({
      name,
      email,
      phone,
      passwordHash,
      role: role === 'admin' ? 'customer' : role, // Prevent self-registering as admin
      address: address || {}
    });

    const token = generateToken({
      userId: user._id.toString(),
      role: user.role
    });

    return {
      user,
      token
    };
  }

  static async login({ email, password }) {
    const user = await User.findOne({ email });
    if (!user) {
      const err = new Error('Invalid email or password');
      err.statusCode = 401;
      throw err;
    }

    if (!user.isActive) {
      const err = new Error('Account is deactivated. Please contact support.');
      err.statusCode = 403;
      throw err;
    }

    const isMatch = await user.comparePassword(password);
    if (!isMatch) {
      const err = new Error('Invalid email or password');
      err.statusCode = 401;
      throw err;
    }

    const token = generateToken({
      userId: user._id.toString(),
      role: user.role
    });

    return {
      user,
      token
    };
  }

  static async firebaseLogin(idToken, role = 'customer') {
    if (!isConfigured()) {
      const err = new Error('Firebase Authentication is not configured on this server.');
      err.statusCode = 503;
      throw err;
    }

    const admin = getFirebaseAdmin();
    const decodedToken = await admin.auth().verifyIdToken(idToken);
    const { uid, email, name, picture } = decodedToken;

    let user = await User.findOne({ firebaseUid: uid });
    if (!user && email) {
      user = await User.findOne({ email });
      if (user) {
        user.firebaseUid = uid;
        if (!user.profileImage && picture) user.profileImage = picture;
        await user.save();
      }
    }

    if (!user) {
      // Create new user from Firebase Auth identity
      user = await User.create({
        name: name || email.split('@')[0],
        email,
        phone: '0000000000',
        firebaseUid: uid,
        profileImage: picture || '',
        role: role === 'admin' ? 'customer' : role
      });
    }

    const token = generateToken({
      userId: user._id.toString(),
      role: user.role
    });

    return {
      user,
      token,
      firebaseUid: uid
    };
  }

  static async updateFcmToken(userId, fcmToken) {
    const user = await User.findById(userId);
    if (!user) {
      const err = new Error('User not found');
      err.statusCode = 404;
      throw err;
    }

    if (!user.fcmTokens.includes(fcmToken)) {
      user.fcmTokens.push(fcmToken);
      await user.save();
    }

    return user;
  }
}

module.exports = AuthService;
