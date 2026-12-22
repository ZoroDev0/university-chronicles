const { Order, ORDER_STATUS, ORDER_TRANSITIONS } = require('../models/Order');
const { Delivery, DELIVERY_STATUS } = require('../models/Delivery');
const Menu = require('../models/Menu');
const Restaurant = require('../models/Restaurant');
const SocketService = require('./socket.service');
const NotificationService = require('./notification.service');

class OrderService {
  static async createOrder(customerId, orderData) {
    const { restaurant: restaurantId, items, deliveryAddress, specialInstructions } = orderData;

    // Verify restaurant exists and is open
    const restaurant = await Restaurant.findById(restaurantId);
    if (!restaurant) {
      const err = new Error('Restaurant not found');
      err.statusCode = 404;
      throw err;
    }
    if (!restaurant.isOpen) {
      const err = new Error('Restaurant is currently closed and not accepting orders');
      err.statusCode = 400;
      throw err;
    }

    // Validate menu items & calculate subtotal from DB prices
    let calculatedSubtotal = 0;
    const populatedItems = [];

    for (const item of items) {
      const menuItem = await Menu.findById(item.menuItem);
      if (!menuItem) {
        const err = new Error(`Menu item with ID ${item.menuItem} not found`);
        err.statusCode = 404;
        throw err;
      }
      if (menuItem.restaurant.toString() !== restaurantId.toString()) {
        const err = new Error(`Menu item "${menuItem.name}" does not belong to the selected restaurant`);
        err.statusCode = 400;
        throw err;
      }
      if (!menuItem.isAvailable) {
        const err = new Error(`Menu item "${menuItem.name}" is currently unavailable`);
        err.statusCode = 400;
        throw err;
      }

      const itemSubtotal = menuItem.price * item.quantity;
      calculatedSubtotal += itemSubtotal;

      populatedItems.push({
        menuItem: menuItem._id,
        name: menuItem.name,
        quantity: item.quantity,
        price: menuItem.price,
        subtotal: itemSubtotal
      });
    }

    const deliveryFee = calculatedSubtotal >= 500 ? 0 : 40; // Free delivery for ₹500 and above
    const discount = 0;
    const totalAmount = calculatedSubtotal + deliveryFee - discount;

    // Create Order
    const order = await Order.create({
      customer: customerId,
      restaurant: restaurantId,
      items: populatedItems,
      subtotal: calculatedSubtotal,
      deliveryFee,
      discount,
      totalAmount,
      deliveryAddress,
      specialInstructions: specialInstructions || '',
      orderStatus: ORDER_STATUS.PLACED
    });

    // Create corresponding Delivery record
    const delivery = await Delivery.create({
      order: order._id,
      pickupLocation: restaurant.address,
      deliveryLocation: deliveryAddress,
      status: DELIVERY_STATUS.AVAILABLE
    });

    // Notify Restaurant Owner via Socket.io and FCM
    SocketService.emitOrderCreated(order, restaurant.owner);
    NotificationService.notifyOrderCreated(order, restaurant.owner).catch(() => {});

    return { order, delivery };
  }

  static async updateOrderStatus(orderId, newStatus, user) {
    const order = await Order.findById(orderId).populate('restaurant');
    if (!order) {
      const err = new Error('Order not found');
      err.statusCode = 404;
      throw err;
    }

    // Role-based authorization on order
    if (user.role === 'customer') {
      if (order.customer.toString() !== user._id.toString()) {
        const err = new Error('Access denied to this order');
        err.statusCode = 403;
        throw err;
      }
      if (newStatus !== ORDER_STATUS.CANCELLED) {
        const err = new Error('Customers can only cancel eligible orders');
        err.statusCode = 403;
        throw err;
      }
    } else if (user.role === 'restaurant') {
      if (order.restaurant.owner.toString() !== user._id.toString()) {
        const err = new Error('Access denied: You do not own this restaurant');
        err.statusCode = 403;
        throw err;
      }
    }

    // Validate state machine transition
    const allowedNextStatuses = ORDER_TRANSITIONS[order.orderStatus] || [];
    if (!allowedNextStatuses.includes(newStatus)) {
      const err = new Error(
        `Invalid status transition from "${order.orderStatus}" to "${newStatus}". Allowed transitions: [${allowedNextStatuses.join(', ')}]`
      );
      err.statusCode = 400;
      throw err;
    }

    order.orderStatus = newStatus;
    await order.save();

    // Notify customer and tracking room via Socket.io
    SocketService.emitOrderStatus(order);
    NotificationService.notifyOrderStatusChanged(order, order.customer).catch(() => {});

    // If order is READY_FOR_PICKUP, broadcast to available riders
    if (newStatus === ORDER_STATUS.READY_FOR_PICKUP) {
      const delivery = await Delivery.findOne({ order: order._id });
      if (delivery && delivery.status === DELIVERY_STATUS.AVAILABLE) {
        SocketService.emitDeliveryAvailable(delivery, order);
        NotificationService.notifyDeliveryAvailable(order).catch(() => {});
      }
    }

    return order;
  }
}

module.exports = OrderService;
