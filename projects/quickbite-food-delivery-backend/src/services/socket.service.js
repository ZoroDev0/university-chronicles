const { getIO } = require('../config/socket');
const logger = require('../utils/logger');

class SocketService {
  static emitToRoom(room, event, data) {
    const io = getIO();
    if (!io) return;
    io.to(room).emit(event, data);
    logger.debug(`Socket event emitted to [${room}] -> ${event}`);
  }

  static emitToUser(userId, event, data) {
    this.emitToRoom(`user:${userId.toString()}`, event, data);
  }

  static emitToRole(role, event, data) {
    this.emitToRoom(`role:${role}`, event, data);
  }

  static emitOrderCreated(order, restaurantOwnerId) {
    this.emitToUser(restaurantOwnerId, 'order:created', {
      orderId: order._id,
      order
    });
  }

  static emitOrderStatus(order) {
    this.emitToRoom(`order:${order._id.toString()}`, 'order:status', {
      orderId: order._id,
      orderStatus: order.orderStatus,
      updatedAt: order.updatedAt
    });

    if (order.orderStatus === 'DELIVERED') {
      this.emitToRoom(`order:${order._id.toString()}`, 'order:delivered', {
        orderId: order._id,
        deliveredAt: order.updatedAt
      });
    }
  }

  static emitDeliveryAssigned(delivery, order) {
    this.emitToRoom(`order:${order._id.toString()}`, 'delivery:assigned', {
      deliveryId: delivery._id,
      orderId: order._id,
      rider: delivery.rider,
      status: delivery.status
    });
  }

  static emitDeliveryStatus(delivery) {
    this.emitToRoom(`order:${delivery.order.toString()}`, 'delivery:status', {
      deliveryId: delivery._id,
      orderId: delivery.order,
      status: delivery.status,
      updatedAt: delivery.updatedAt
    });
  }

  static emitDeliveryAvailable(delivery, order) {
    this.emitToRole('rider', 'delivery:available', {
      deliveryId: delivery._id,
      orderId: order._id,
      pickupLocation: delivery.pickupLocation,
      deliveryLocation: delivery.deliveryLocation
    });
  }
}

module.exports = SocketService;
