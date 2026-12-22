const express = require('express');
const router = express.Router();
const menuController = require('../controllers/menu.controller');
const authenticate = require('../middleware/auth.middleware');
const authorizeRoles = require('../middleware/role.middleware');
const validate = require('../middleware/validation.middleware');
const { createMenuValidator, updateMenuValidator } = require('../validators/menu.validator');

// Public endpoints
router.get('/', menuController.getMenus);
router.get('/:id', menuController.getMenuById);

// Restaurant and Admin endpoints
router.post(
  '/',
  authenticate,
  authorizeRoles('restaurant', 'admin'),
  createMenuValidator,
  validate,
  menuController.createMenu
);

router.put(
  '/:id',
  authenticate,
  authorizeRoles('restaurant', 'admin'),
  updateMenuValidator,
  validate,
  menuController.updateMenu
);

router.delete(
  '/:id',
  authenticate,
  authorizeRoles('restaurant', 'admin'),
  menuController.deleteMenu
);

module.exports = router;
