const { Server } = require('socket.io');
const jwt = require('jsonwebtoken');
const User = require('../models/User');
const { Order } = require('../models/Order');
const { Delivery } = require('../models/Delivery');
const Restaurant = require('../models/Restaurant');
const logger = require('../utils/logger');

let io = null;

const initSocket = (server) => {
  io = new Server(server, {
    cors: {
      origin: process.env.CORS_ORIGIN || '*',
      methods: ['GET', 'POST']
    }
  });

  // Socket Authentication Middleware
  io.use(async (socket, next) => {
    try {
      const token = socket.handshake.auth.token || socket.handshake.headers.authorization?.replace('Bearer ', '');
      if (!token) {
        return next(new Error('Authentication error: Token required'));
      }

      const decoded = jwt.verify(token, process.env.JWT_SECRET);
      const user = await User.findById(decoded.userId).select('-passwordHash');
      if (!user || !user.isActive) {
        return next(new Error('Authentication error: User not found or inactive'));
      }

      socket.user = user;
      next();
    } catch (err) {
      logger.error('Socket authentication error:', err.message);
      next(new Error('Authentication error: Invalid or expired token'));
    }
  });

  io.on('connection', (socket) => {
    logger.info(`Socket connected: ${socket.id} (User: ${socket.user.name}, Role: ${socket.user.role})`);

    // User personal room for direct events
    socket.join(`user:${socket.user._id.toString()}`);

    // Role-specific rooms
    socket.join(`role:${socket.user.role}`);

    // Join order room with authorization check
    socket.on('join:order', async ({ orderId }) => {
      try {
        if (!orderId) {
          return socket.emit('error', { message: 'orderId is required' });
        }

        const order = await Order.findById(orderId);
        if (!order) {
          return socket.emit('error', { message: 'Order not found' });
        }

        let isAuthorized = false;

        if (socket.user.role === 'admin') {
          isAuthorized = true;
        } else if (socket.user.role === 'customer' && order.customer.toString() === socket.user._id.toString()) {
          isAuthorized = true;
        } else if (socket.user.role === 'restaurant') {
          const restaurant = await Restaurant.findById(order.restaurant);
          if (restaurant && restaurant.owner.toString() === socket.user._id.toString()) {
            isAuthorized = true;
          }
        } else if (socket.user.role === 'rider') {
          const delivery = await Delivery.findOne({ order: orderId });
          if (delivery && delivery.rider && delivery.rider.toString() === socket.user._id.toString()) {
            isAuthorized = true;
          }
        }

        if (isAuthorized) {
          socket.join(`order:${orderId}`);
          logger.info(`Socket ${socket.id} joined room order:${orderId}`);
          socket.emit('joined:order', { orderId, success: true });
        } else {
          socket.emit('error', { message: 'Unauthorized to track this order' });
        }
      } catch (err) {
        logger.error('Error in join:order handler:', err);
        socket.emit('error', { message: 'Server error processing order room join' });
      }
    });

    // Leave order room
    socket.on('leave:order', ({ orderId }) => {
      if (orderId) {
        socket.leave(`order:${orderId}`);
        logger.info(`Socket ${socket.id} left room order:${orderId}`);
      }
    });

    // Rider Real-time Location Updates
    socket.on('delivery:location', async (payload) => {
      try {
        if (socket.user.role !== 'rider') {
          return socket.emit('error', { message: 'Only assigned riders can send location updates' });
        }

        const { deliveryId, latitude, longitude } = payload || {};
        if (!deliveryId || typeof latitude !== 'number' || typeof longitude !== 'number') {
          return socket.emit('error', { message: 'Invalid location payload: deliveryId, latitude, and longitude required' });
        }

        if (latitude < -90 || latitude > 90 || longitude < -180 || longitude > 180) {
          return socket.emit('error', { message: 'Coordinates out of valid geographical bounds' });
        }

        const delivery = await Delivery.findById(deliveryId);
        if (!delivery) {
          return socket.emit('error', { message: 'Delivery record not found' });
        }

        if (!delivery.rider || delivery.rider.toString() !== socket.user._id.toString()) {
          return socket.emit('error', { message: 'You are not the assigned rider for this delivery' });
        }

        const now = new Date();
        delivery.currentLocation = { latitude, longitude, updatedAt: now };
        await delivery.save();

        // Also update rider's user document
        await User.findByIdAndUpdate(socket.user._id, {
          currentLocation: { latitude, longitude, updatedAt: now }
        });

        // Broadcast to clients in order room
        io.to(`order:${delivery.order.toString()}`).emit('delivery:location', {
          deliveryId: delivery._id,
          orderId: delivery.order,
          latitude,
          longitude,
          updatedAt: now
        });
      } catch (err) {
        logger.error('Error handling delivery:location event:', err);
        socket.emit('error', { message: 'Failed to process location update' });
      }
    });

    socket.on('disconnect', () => {
      logger.info(`Socket disconnected: ${socket.id}`);
    });
  });

  return io;
};

const getIO = () => {
  return io;
};

module.exports = {
  initSocket,
  getIO
};
