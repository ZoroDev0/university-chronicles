const express = require('express');
const router = express.Router();
const restaurantController = require('../controllers/restaurant.controller');
const authenticate = require('../middleware/auth.middleware');
const authorizeRoles = require('../middleware/role.middleware');
const validate = require('../middleware/validation.middleware');
const { createRestaurantValidator, updateRestaurantValidator } = require('../validators/restaurant.validator');

// Public
router.get('/', restaurantController.getRestaurants);
router.get('/:id', restaurantController.getRestaurantById);

// Protected (Restaurant owners & Admin)
router.post(
  '/',
  authenticate,
  authorizeRoles('restaurant', 'admin'),
  createRestaurantValidator,
  validate,
  restaurantController.createRestaurant
);

router.put(
  '/:id',
  authenticate,
  authorizeRoles('restaurant', 'admin'),
  updateRestaurantValidator,
  validate,
  restaurantController.updateRestaurant
);

router.delete(
  '/:id',
  authenticate,
  authorizeRoles('restaurant', 'admin'),
  restaurantController.deleteRestaurant
);

module.exports = router;
