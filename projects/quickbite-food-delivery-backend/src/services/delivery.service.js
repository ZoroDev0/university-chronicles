const { Delivery, DELIVERY_STATUS, DELIVERY_TRANSITIONS } = require('../models/Delivery');
const { Order, ORDER_STATUS } = require('../models/Order');
const User = require('../models/User');
const SocketService = require('./socket.service');
const NotificationService = require('./notification.service');

class DeliveryService {
  /**
   * Atomic acceptance of an available delivery by a rider
   */
  static async acceptDelivery(orderId, riderId) {
    // 1. Verify rider is ONLINE and not BUSY
    const rider = await User.findById(riderId);
    if (!rider || rider.role !== 'rider') {
      const err = new Error('Only registered riders can accept deliveries');
      err.statusCode = 403;
      throw err;
    }

    if (rider.riderStatus === 'BUSY') {
      const err = new Error('You cannot accept a new delivery while marked BUSY');
      err.statusCode = 400;
      throw err;
    }

    // 2. Atomic findOneAndUpdate ensuring status is still AVAILABLE
    const now = new Date();
    const delivery = await Delivery.findOneAndUpdate(
      {
        order: orderId,
        status: DELIVERY_STATUS.AVAILABLE,
        rider: null
      },
      {
        $set: {
          rider: riderId,
          status: DELIVERY_STATUS.ASSIGNED,
          acceptedAt: now
        }
      },
      { new: true }
    );

    if (!delivery) {
      const err = new Error('This delivery is no longer available or has already been accepted by another rider');
      err.statusCode = 409;
      throw err;
    }

    // Update rider status to BUSY
    rider.riderStatus = 'BUSY';
    await rider.save();

    // Fetch order to notify customer
    const order = await Order.findById(orderId);

    // Socket.io & Notification alerts
    SocketService.emitDeliveryAssigned(delivery, order);
    SocketService.emitDeliveryStatus(delivery);
    NotificationService.notifyRiderAssigned(order, order.customer, rider.name).catch(() => {});

    return delivery;
  }

  /**
   * Update delivery progress (PICKED_UP -> OUT_FOR_DELIVERY -> DELIVERED)
   */
  static async updateDeliveryStatus(deliveryId, newStatus, user) {
    const delivery = await Delivery.findById(deliveryId);
    if (!delivery) {
      const err = new Error('Delivery record not found');
      err.statusCode = 404;
      throw err;
    }

    // Verify rider ownership unless admin
    if (user.role === 'rider' && (!delivery.rider || delivery.rider.toString() !== user._id.toString())) {
      const err = new Error('You are not assigned to this delivery');
      err.statusCode = 403;
      throw err;
    }

    // Validate transition
    const allowedTransitions = DELIVERY_TRANSITIONS[delivery.status] || [];
    if (!allowedTransitions.includes(newStatus)) {
      const err = new Error(
        `Invalid status transition from "${delivery.status}" to "${newStatus}". Allowed: [${allowedTransitions.join(', ')}]`
      );
      err.statusCode = 400;
      throw err;
    }

    const now = new Date();
    delivery.status = newStatus;

    if (newStatus === DELIVERY_STATUS.PICKED_UP) {
      delivery.pickedUpAt = now;
      // Sync Order status
      await Order.findByIdAndUpdate(delivery.order, { orderStatus: ORDER_STATUS.PICKED_UP });
    } else if (newStatus === DELIVERY_STATUS.OUT_FOR_DELIVERY) {
      // Sync Order status
      await Order.findByIdAndUpdate(delivery.order, { orderStatus: ORDER_STATUS.OUT_FOR_DELIVERY });
    } else if (newStatus === DELIVERY_STATUS.DELIVERED) {
      delivery.deliveredAt = now;
      // Sync Order status
      await Order.findByIdAndUpdate(delivery.order, {
        orderStatus: ORDER_STATUS.DELIVERED,
        paymentStatus: 'PAID'
      });

      // Free up rider back to ONLINE
      if (delivery.rider) {
        await User.findByIdAndUpdate(delivery.rider, { riderStatus: 'ONLINE' });
      }
    }

    await delivery.save();

    // Broadcast socket event
    const order = await Order.findById(delivery.order);
    SocketService.emitDeliveryStatus(delivery);
    SocketService.emitOrderStatus(order);
    NotificationService.notifyOrderStatusChanged(order, order.customer).catch(() => {});

    return delivery;
  }
}

module.exports = DeliveryService;
