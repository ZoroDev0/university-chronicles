const { getFirebaseAdmin, isConfigured } = require('../config/firebase');
const User = require('../models/User');
const logger = require('../utils/logger');

/**
 * Reusable push notification service via Firebase Cloud Messaging (FCM).
 */
class NotificationService {
  /**
   * Send notification to a specific user by userId
   */
  static async sendToUser(userId, title, body, data = {}) {
    try {
      if (!isConfigured()) {
        logger.info(`[FCM Mock/Disabled] Notification to user ${userId}: "${title} - ${body}"`);
        return { success: false, reason: 'Firebase not configured' };
      }

      const user = await User.findById(userId).select('fcmTokens');
      if (!user || !user.fcmTokens || user.fcmTokens.length === 0) {
        logger.info(`User ${userId} has no registered FCM tokens.`);
        return { success: false, reason: 'No FCM tokens found' };
      }

      const admin = getFirebaseAdmin();
      const message = {
        notification: {
          title,
          body
        },
        data: Object.fromEntries(
          Object.entries(data).map(([k, v]) => [k, String(v)])
        ),
        tokens: user.fcmTokens
      };

      const response = await admin.messaging().sendEachForMulticast(message);
      logger.info(`FCM multicast sent to user ${userId}. Success count: ${response.successCount}, Failure count: ${response.failureCount}`);
      return { success: true, response };
    } catch (error) {
      logger.error(`Error sending push notification to user ${userId}:`, error);
      return { success: false, error: error.message };
    }
  }

  /**
   * Send notification to all available online riders
   */
  static async notifyAvailableRiders(title, body, data = {}) {
    try {
      const riders = await User.find({
        role: 'rider',
        riderStatus: 'ONLINE',
        isActive: true,
        fcmTokens: { $exists: true, $not: { $size: 0 } }
      }).select('fcmTokens');

      const allTokens = riders.flatMap(r => r.fcmTokens);
      if (allTokens.length === 0) {
        logger.info(`[FCM] No online riders with tokens to notify.`);
        return { success: false, reason: 'No online rider tokens' };
      }

      if (!isConfigured()) {
        logger.info(`[FCM Mock/Disabled] Notification to ${allTokens.length} online riders: "${title} - ${body}"`);
        return { success: false, reason: 'Firebase not configured' };
      }

      const admin = getFirebaseAdmin();
      const message = {
        notification: { title, body },
        data: Object.fromEntries(
          Object.entries(data).map(([k, v]) => [k, String(v)])
        ),
        tokens: allTokens
      };

      const response = await admin.messaging().sendEachForMulticast(message);
      return { success: true, response };
    } catch (error) {
      logger.error('Error broadcasting notification to available riders:', error);
      return { success: false, error: error.message };
    }
  }

  // Domain Event Notification Helpers
  static async notifyOrderCreated(order, restaurantOwnerId) {
    return this.sendToUser(
      restaurantOwnerId,
      'New Order Received! 🍽️',
      `Order #${order._id.toString().slice(-6)} has been placed for ₹${order.totalAmount}.`,
      { orderId: order._id.toString(), type: 'ORDER_CREATED' }
    );
  }

  static async notifyOrderStatusChanged(order, customerId) {
    const statusMessages = {
      CONFIRMED: 'Your order has been confirmed by the restaurant! 👍',
      PREPARING: 'The restaurant is now preparing your delicious food! 👨‍🍳',
      READY_FOR_PICKUP: 'Your order is ready and waiting for rider pickup. 📦',
      PICKED_UP: 'Your order has been picked up by the delivery rider! 🛵',
      OUT_FOR_DELIVERY: 'Your order is out for delivery! Track it live! 🚀',
      DELIVERED: 'Your order has been delivered! Enjoy your meal! 🎉',
      CANCELLED: 'Your order has been cancelled. ❌'
    };

    const message = statusMessages[order.orderStatus] || `Your order status is now: ${order.orderStatus}`;

    return this.sendToUser(
      customerId,
      `Order Update: ${order.orderStatus}`,
      message,
      { orderId: order._id.toString(), status: order.orderStatus, type: 'ORDER_STATUS' }
    );
  }

  static async notifyRiderAssigned(order, customerId, riderName) {
    return this.sendToUser(
      customerId,
      'Rider Assigned! 🛵',
      `${riderName} has been assigned to deliver your order.`,
      { orderId: order._id.toString(), type: 'RIDER_ASSIGNED' }
    );
  }

  static async notifyDeliveryAvailable(order) {
    return this.notifyAvailableRiders(
      'New Delivery Available! 📦',
      `A new delivery order is ready for pickup.`,
      { orderId: order._id.toString(), type: 'DELIVERY_AVAILABLE' }
    );
  }
}

module.exports = NotificationService;
