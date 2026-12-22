const jwt = require('jsonwebtoken');
const User = require('../models/User');
const { getFirebaseAdmin, isConfigured } = require('../config/firebase');
const { errorResponse } = require('../utils/response');
const logger = require('../utils/logger');

/**
 * Authentication middleware supporting both application JWT and Firebase Auth ID tokens.
 */
const authenticate = async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;
    const firebaseHeader = req.headers['x-firebase-token'];

    // 1. Check for Firebase ID Token if provided
    if (firebaseHeader && isConfigured()) {
      try {
        const admin = getFirebaseAdmin();
        const decodedFirebaseToken = await admin.auth().verifyIdToken(firebaseHeader);
        let user = await User.findOne({ firebaseUid: decodedFirebaseToken.uid });

        if (!user && decodedFirebaseToken.email) {
          user = await User.findOne({ email: decodedFirebaseToken.email });
          if (user && !user.firebaseUid) {
            user.firebaseUid = decodedFirebaseToken.uid;
            await user.save();
          }
        }

        if (!user) {
          return errorResponse(res, 401, 'Firebase user not registered in QuickBite. Please register first.');
        }

        if (!user.isActive) {
          return errorResponse(res, 403, 'Your account has been deactivated.');
        }

        req.user = user;
        req.authType = 'FIREBASE';
        return next();
      } catch (fbErr) {
        logger.warn('Firebase ID token verification failed:', fbErr.message);
        return errorResponse(res, 401, 'Invalid Firebase ID token');
      }
    }

    // 2. Standard JWT Authentication
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return errorResponse(res, 401, 'Access denied. No authentication token provided.');
    }

    const token = authHeader.split(' ')[1];
    let decoded;
    try {
      decoded = jwt.verify(token, process.env.JWT_SECRET);
    } catch (err) {
      if (err.name === 'TokenExpiredError') {
        return errorResponse(res, 401, 'Token has expired. Please login again.');
      }
      return errorResponse(res, 401, 'Invalid token.');
    }

    const user = await User.findById(decoded.userId).select('-passwordHash');
    if (!user) {
      return errorResponse(res, 401, 'User associated with this token no longer exists.');
    }

    if (!user.isActive) {
      return errorResponse(res, 403, 'Your account has been deactivated.');
    }

    req.user = user;
    req.authType = 'JWT';
    next();
  } catch (error) {
    logger.error('Authentication middleware error:', error);
    return errorResponse(res, 500, 'Authentication error occurred');
  }
};

module.exports = authenticate;
