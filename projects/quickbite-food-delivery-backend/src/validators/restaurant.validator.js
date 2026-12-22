const { body, param, query } = require('express-validator');

const createRestaurantValidator = [
  body('name')
    .trim()
    .notEmpty()
    .withMessage('Restaurant name is required'),
  body('phone')
    .trim()
    .notEmpty()
    .withMessage('Restaurant phone number is required'),
  body('cuisine')
    .optional()
    .isArray()
    .withMessage('Cuisine must be an array of strings'),
  body('address')
    .optional()
    .isObject()
    .withMessage('Address must be an object')
];

const updateRestaurantValidator = [
  param('id')
    .isMongoId()
    .withMessage('Invalid restaurant ID format'),
  body('name')
    .optional()
    .trim()
    .notEmpty()
    .withMessage('Restaurant name cannot be empty'),
  body('phone')
    .optional()
    .trim()
    .notEmpty()
    .withMessage('Phone cannot be empty'),
  body('isOpen')
    .optional()
    .isBoolean()
    .withMessage('isOpen must be a boolean')
];

module.exports = {
  createRestaurantValidator,
  updateRestaurantValidator
};
