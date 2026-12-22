const { body, param, query } = require('express-validator');

const createMenuValidator = [
  body('restaurant')
    .isMongoId()
    .withMessage('Valid restaurant ID is required'),
  body('name')
    .trim()
    .notEmpty()
    .withMessage('Menu item name is required'),
  body('category')
    .trim()
    .notEmpty()
    .withMessage('Category is required'),
  body('price')
    .isFloat({ min: 0 })
    .withMessage('Price must be a positive number'),
  body('isVeg')
    .optional()
    .isBoolean()
    .withMessage('isVeg must be a boolean'),
  body('isAvailable')
    .optional()
    .isBoolean()
    .withMessage('isAvailable must be a boolean'),
  body('preparationTime')
    .optional()
    .isInt({ min: 1 })
    .withMessage('Preparation time must be at least 1 minute')
];

const updateMenuValidator = [
  param('id')
    .isMongoId()
    .withMessage('Invalid menu item ID format'),
  body('price')
    .optional()
    .isFloat({ min: 0 })
    .withMessage('Price must be a positive number'),
  body('isVeg')
    .optional()
    .isBoolean()
    .withMessage('isVeg must be a boolean'),
  body('isAvailable')
    .optional()
    .isBoolean()
    .withMessage('isAvailable must be a boolean')
];

module.exports = {
  createMenuValidator,
  updateMenuValidator
};
