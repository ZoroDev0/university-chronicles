const { body, param } = require('express-validator');
const { DELIVERY_STATUS } = require('../models/Delivery');

const acceptDeliveryValidator = [
  body('orderId')
    .isMongoId()
    .withMessage('Valid orderId is required to accept delivery')
];

const updateDeliveryStatusValidator = [
  param('id')
    .isMongoId()
    .withMessage('Invalid delivery ID format'),
  body('status')
    .isIn(Object.values(DELIVERY_STATUS))
    .withMessage(`status must be one of: ${Object.values(DELIVERY_STATUS).join(', ')}`)
];

const updateDeliveryLocationValidator = [
  param('id')
    .isMongoId()
    .withMessage('Invalid delivery ID format'),
  body('latitude')
    .isFloat({ min: -90, max: 90 })
    .withMessage('Latitude must be between -90 and 90'),
  body('longitude')
    .isFloat({ min: -180, max: 180 })
    .withMessage('Longitude must be between -180 and 180')
];

const updateRiderStatusValidator = [
  param('id')
    .isMongoId()
    .withMessage('Invalid rider ID format'),
  body('status')
    .isIn(['ONLINE', 'OFFLINE', 'BUSY'])
    .withMessage('Rider status must be ONLINE, OFFLINE, or BUSY')
];

module.exports = {
  acceptDeliveryValidator,
  updateDeliveryStatusValidator,
  updateDeliveryLocationValidator,
  updateRiderStatusValidator
};
