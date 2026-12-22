const express = require('express');
const router = express.Router();

const authRoutes = require('./auth.routes');
const restaurantRoutes = require('./restaurant.routes');
const menuRoutes = require('./menu.routes');
const orderRoutes = require('./order.routes');
const deliveryRoutes = require('./delivery.routes');
const riderRoutes = require('./rider.routes');
const adminRoutes = require('./admin.routes');
const ratingRoutes = require('./rating.routes');
const { isConfigured: isFirebaseConfigured } = require('../config/firebase');

// Health Check
router.get('/health', (req, res) => {
  res.status(200).json({
    status: 'OK',
    service: 'QuickBite API',
    timestamp: new Date().toISOString(),
    firebaseConfigured: isFirebaseConfigured()
  });
});

// Mount Routes
router.use('/auth', authRoutes);
router.use('/restaurants', restaurantRoutes);
router.use('/menus', menuRoutes);
router.use('/orders', orderRoutes);
router.use('/deliveries', deliveryRoutes);
router.use('/riders', riderRoutes);
router.use('/admin', adminRoutes);
router.use('/ratings', ratingRoutes);

module.exports = router;
