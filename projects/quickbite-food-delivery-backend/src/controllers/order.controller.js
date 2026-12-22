const { Order } = require('../models/Order');
const Restaurant = require('../models/Restaurant');
const { Delivery } = require('../models/Delivery');
const OrderService = require('../services/order.service');
const { successResponse, errorResponse } = require('../utils/response');

const createOrder = async (req, res, next) => {
  try {
    const result = await OrderService.createOrder(req.user._id, req.body);
    return successResponse(res, 201, 'Order placed successfully', result);
  } catch (error) {
    next(error);
  }
};

const getOrders = async (req, res, next) => {
  try {
    const page = parseInt(req.query.page, 10) || 1;
    const limit = parseInt(req.query.limit, 10) || 10;
    const skip = (page - 1) * limit;

    const filter = {};

    if (req.user.role === 'customer') {
      filter.customer = req.user._id;
    } else if (req.user.role === 'restaurant') {
      // Find restaurants owned by this user
      const ownedRestaurants = await Restaurant.find({ owner: req.user._id }).select('_id');
      const restaurantIds = ownedRestaurants.map(r => r._id);
      filter.restaurant = { $in: restaurantIds };
    } else if (req.user.role === 'rider') {
      const assignedDeliveries = await Delivery.find({ rider: req.user._id }).select('order');
      const orderIds = assignedDeliveries.map(d => d.order);
      filter._id = { $in: orderIds };
    }
    // Admin sees all without extra filter

    if (req.query.status) {
      filter.orderStatus = req.query.status;
    }

    const [orders, total] = await Promise.all([
      Order.find(filter)
        .populate('customer', 'name email phone')
        .populate('restaurant', 'name phone address')
        .skip(skip)
        .limit(limit)
        .sort({ createdAt: -1 }),
      Order.countDocuments(filter)
    ]);

    const totalPages = Math.ceil(total / limit);

    return successResponse(res, 200, 'Orders retrieved successfully', orders, {
      page,
      limit,
      total,
      totalPages
    });
  } catch (error) {
    next(error);
  }
};

const getOrderById = async (req, res, next) => {
  try {
    const order = await Order.findById(req.params.id)
      .populate('customer', 'name email phone')
      .populate('restaurant', 'name phone address owner')
      .populate('items.menuItem', 'name price image');

    if (!order) {
      return errorResponse(res, 404, 'Order not found');
    }

    // Role-based visibility check
    if (req.user.role === 'customer' && order.customer._id.toString() !== req.user._id.toString()) {
      return errorResponse(res, 403, 'Forbidden: You cannot view orders of other customers');
    }
    if (req.user.role === 'restaurant' && order.restaurant.owner.toString() !== req.user._id.toString()) {
      return errorResponse(res, 403, 'Forbidden: You cannot view orders of another restaurant');
    }

    const delivery = await Delivery.findOne({ order: order._id }).populate('rider', 'name phone currentLocation');

    return successResponse(res, 200, 'Order details retrieved successfully', {
      order,
      delivery
    });
  } catch (error) {
    next(error);
  }
};

const updateOrderStatus = async (req, res, next) => {
  try {
    const { orderStatus } = req.body;
    const updatedOrder = await OrderService.updateOrderStatus(req.params.id, orderStatus, req.user);
    return successResponse(res, 200, `Order status updated to ${orderStatus}`, updatedOrder);
  } catch (error) {
    next(error);
  }
};

module.exports = {
  createOrder,
  getOrders,
  getOrderById,
  updateOrderStatus
};
