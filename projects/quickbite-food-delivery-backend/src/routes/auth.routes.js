const express = require('express');
const router = express.Router();
const authController = require('../controllers/auth.controller');
const authenticate = require('../middleware/auth.middleware');
const validate = require('../middleware/validation.middleware');
const { registerValidator, loginValidator, fcmTokenValidator } = require('../validators/auth.validator');

// Public routes
router.post('/register', registerValidator, validate, authController.register);
router.post('/login', loginValidator, validate, authController.login);
router.post('/firebase-login', authController.firebaseLogin);

// Protected routes
router.get('/profile', authenticate, authController.getProfile);
router.put('/fcm-token', authenticate, fcmTokenValidator, validate, authController.updateFcmToken);

module.exports = router;
