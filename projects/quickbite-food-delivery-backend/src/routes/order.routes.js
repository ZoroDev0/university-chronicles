const express = require('express');
const router = express.Router();
const orderController = require('../controllers/order.controller');
const authenticate = require('../middleware/auth.middleware');
const authorizeRoles = require('../middleware/role.middleware');
const validate = require('../middleware/validation.middleware');
const { createOrderValidator, updateOrderStatusValidator } = require('../validators/order.validator');

// All order routes require authentication
router.use(authenticate);

router.post(
  '/',
  authorizeRoles('customer', 'admin'),
  createOrderValidator,
  validate,
  orderController.createOrder
);

router.get('/', orderController.getOrders);
router.get('/:id', orderController.getOrderById);

router.put(
  '/:id/status',
  authorizeRoles('restaurant', 'admin', 'customer'),
  updateOrderStatusValidator,
  validate,
  orderController.updateOrderStatus
);

module.exports = router;
