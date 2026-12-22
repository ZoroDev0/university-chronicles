const express = require('express');
const router = express.Router();
const adminController = require('../controllers/admin.controller');
const authenticate = require('../middleware/auth.middleware');
const authorizeRoles = require('../middleware/role.middleware');

router.use(authenticate);
router.use(authorizeRoles('admin'));

router.get('/orders', adminController.getAdminOrders);
router.get('/reports', adminController.getAdminReports);
router.get('/users', adminController.getAdminUsers);

module.exports = router;
