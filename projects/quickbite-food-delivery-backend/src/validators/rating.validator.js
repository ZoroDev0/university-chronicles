const { body, param } = require('express-validator');

const createRatingValidator = [
  body('orderId')
    .isMongoId()
    .withMessage('Valid orderId is required'),
  body('rating')
    .isInt({ min: 1, max: 5 })
    .withMessage('Rating must be an integer between 1 and 5'),
  body('comment')
    .optional()
    .trim()
    .isLength({ max: 500 })
    .withMessage('Comment cannot exceed 500 characters')
];

module.exports = {
  createRatingValidator
};
