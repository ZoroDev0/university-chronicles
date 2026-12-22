const express = require('express');
const router = express.Router();
const ratingController = require('../controllers/rating.controller');
const authenticate = require('../middleware/auth.middleware');
const authorizeRoles = require('../middleware/role.middleware');
const validate = require('../middleware/validation.middleware');
const { createRatingValidator } = require('../validators/rating.validator');

// View restaurant ratings (public)
router.get('/restaurant/:restaurantId', ratingController.getRestaurantRatings);

// Submit rating (customer only)
router.post(
  '/',
  authenticate,
  authorizeRoles('customer'),
  createRatingValidator,
  validate,
  ratingController.createRating
);

module.exports = router;
