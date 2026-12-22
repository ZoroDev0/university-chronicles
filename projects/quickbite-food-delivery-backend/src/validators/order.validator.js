const { body, param } = require('express-validator');
const { ORDER_STATUS } = require('../models/Order');

const createOrderValidator = [
  body('restaurant')
    .isMongoId()
    .withMessage('Valid restaurant ID is required'),
  body('items')
    .isArray({ min: 1 })
    .withMessage('Order must contain an array with at least one item'),
  body('items.*.menuItem')
    .isMongoId()
    .withMessage('Each item must specify a valid menuItem ID'),
  body('items.*.quantity')
    .isInt({ min: 1 })
    .withMessage('Quantity must be an integer of at least 1'),
  body('deliveryAddress')
    .isObject()
    .withMessage('Delivery address is required'),
  body('deliveryAddress.street')
    .trim()
    .notEmpty()
    .withMessage('Delivery street address is required'),
  body('deliveryAddress.city')
    .trim()
    .notEmpty()
    .withMessage('Delivery city is required'),
  body('deliveryAddress.zipCode')
    .trim()
    .notEmpty()
    .withMessage('Delivery zip code is required')
];

const updateOrderStatusValidator = [
  param('id')
    .isMongoId()
    .withMessage('Invalid order ID format'),
  body('orderStatus')
    .isIn(Object.values(ORDER_STATUS))
    .withMessage(`orderStatus must be one of: ${Object.values(ORDER_STATUS).join(', ')}`)
];

module.exports = {
  createOrderValidator,
  updateOrderStatusValidator
};
