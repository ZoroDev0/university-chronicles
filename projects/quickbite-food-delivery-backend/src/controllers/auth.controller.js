const AuthService = require('../services/auth.service');
const { successResponse } = require('../utils/response');

const register = async (req, res, next) => {
  try {
    const { name, email, password, phone, role, address } = req.body;
    const result = await AuthService.register({ name, email, password, phone, role, address });
    return successResponse(res, 201, 'User registered successfully', result);
  } catch (error) {
    next(error);
  }
};

const login = async (req, res, next) => {
  try {
    const { email, password } = req.body;
    const result = await AuthService.login({ email, password });
    return successResponse(res, 200, 'Login successful', result);
  } catch (error) {
    next(error);
  }
};

const firebaseLogin = async (req, res, next) => {
  try {
    const { idToken, role } = req.body;
    if (!idToken) {
      return res.status(400).json({ success: false, message: 'Firebase idToken is required' });
    }
    const result = await AuthService.firebaseLogin(idToken, role);
    return successResponse(res, 200, 'Firebase authentication successful', result);
  } catch (error) {
    next(error);
  }
};

const getProfile = async (req, res, next) => {
  try {
    return successResponse(res, 200, 'Profile fetched successfully', { user: req.user });
  } catch (error) {
    next(error);
  }
};

const updateFcmToken = async (req, res, next) => {
  try {
    const { token } = req.body;
    const updatedUser = await AuthService.updateFcmToken(req.user._id, token);
    return successResponse(res, 200, 'FCM token registered successfully', {
      fcmTokens: updatedUser.fcmTokens
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  register,
  login,
  firebaseLogin,
  getProfile,
  updateFcmToken
};
