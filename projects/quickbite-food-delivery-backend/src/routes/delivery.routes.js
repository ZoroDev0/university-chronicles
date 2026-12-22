const express = require('express');
const router = express.Router();
const deliveryController = require('../controllers/delivery.controller');
const authenticate = require('../middleware/auth.middleware');
const authorizeRoles = require('../middleware/role.middleware');
const validate = require('../middleware/validation.middleware');
const {
  acceptDeliveryValidator,
  updateDeliveryStatusValidator,
  updateDeliveryLocationValidator
} = require('../validators/delivery.validator');

router.use(authenticate);

// Available deliveries list for riders
router.get(
  '/available',
  authorizeRoles('rider', 'admin'),
  deliveryController.getAvailableDeliveries
);

// Rider accepts delivery
router.post(
  '/accept',
  authorizeRoles('rider', 'admin'),
  acceptDeliveryValidator,
  validate,
  deliveryController.acceptDelivery
);

// Update delivery status
router.put(
  '/:id/status',
  authorizeRoles('rider', 'admin'),
  updateDeliveryStatusValidator,
  validate,
  deliveryController.updateDeliveryStatus
);

// Update delivery GPS location
router.put(
  '/:id/location',
  authorizeRoles('rider', 'admin'),
  updateDeliveryLocationValidator,
  validate,
  deliveryController.updateDeliveryLocation
);

// View specific delivery
router.get('/:id', deliveryController.getDeliveryById);

module.exports = router;
