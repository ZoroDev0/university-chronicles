const express = require('express');
const router = express.Router();
const riderController = require('../controllers/rider.controller');
const authenticate = require('../middleware/auth.middleware');
const authorizeRoles = require('../middleware/role.middleware');
const validate = require('../middleware/validation.middleware');
const { updateRiderStatusValidator } = require('../validators/delivery.validator');

router.use(authenticate);

// Online riders available for assignment
router.get('/available', riderController.getAvailableRiders);

// List riders (admin)
router.get('/', authorizeRoles('admin'), riderController.getRiders);

// Update rider availability status (ONLINE, OFFLINE, BUSY)
router.put(
  '/:id/status',
  authorizeRoles('rider', 'admin'),
  updateRiderStatusValidator,
  validate,
  riderController.updateRiderStatus
);

module.exports = router;
