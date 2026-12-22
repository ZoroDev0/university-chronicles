const User = require('../models/User');
const Restaurant = require('../models/Restaurant');
const { Order, ORDER_STATUS } = require('../models/Order');
const { Delivery } = require('../models/Delivery');
const { successResponse } = require('../utils/response');

const getAdminOrders = async (req, res, next) => {
  try {
    const page = parseInt(req.query.page, 10) || 1;
    const limit = parseInt(req.query.limit, 10) || 10;
    const skip = (page - 1) * limit;

    const filter = {};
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

    return successResponse(res, 200, 'Admin orders retrieved', orders, {
      page,
      limit,
      total,
      totalPages
    });
  } catch (error) {
    next(error);
  }
};

const getAdminReports = async (req, res, next) => {
  try {
    // 1. User aggregations by role
    const userCounts = await User.aggregate([
      {
        $group: {
          _id: '$role',
          total: { $sum: 1 },
          active: { $sum: { $cond: ['$isActive', 1, 0] } }
        }
      }
    ]);

    let registeredCustomers = 0;
    let activeRiders = 0;

    userCounts.forEach(item => {
      if (item._id === 'customer') registeredCustomers = item.total;
      if (item._id === 'rider') activeRiders = item.active;
    });

    // 2. Active restaurants
    const activeRestaurants = await Restaurant.countDocuments({ isActive: true });

    // 3. Order aggregations: totals, status counts, revenue, average order value
    const orderStats = await Order.aggregate([
      {
        $group: {
          _id: null,
          totalOrders: { $sum: 1 },
          completedOrders: {
            $sum: { $cond: [{ $eq: ['$orderStatus', ORDER_STATUS.DELIVERED] }, 1, 0] }
          },
          cancelledOrders: {
            $sum: { $cond: [{ $eq: ['$orderStatus', ORDER_STATUS.CANCELLED] }, 1, 0] }
          },
          totalRevenue: {
            $sum: {
              $cond: [{ $eq: ['$orderStatus', ORDER_STATUS.DELIVERED] }, '$totalAmount', 0]
            }
          },
          avgOrderValue: {
            $avg: {
              $cond: [{ $eq: ['$orderStatus', ORDER_STATUS.DELIVERED] }, '$totalAmount', null]
            }
          }
        }
      }
    ]);

    const stats = orderStats[0] || {
      totalOrders: 0,
      completedOrders: 0,
      cancelledOrders: 0,
      totalRevenue: 0,
      avgOrderValue: 0
    };

    const report = {
      totalOrders: stats.totalOrders,
      completedOrders: stats.completedOrders,
      cancelledOrders: stats.cancelledOrders,
      totalRevenue: Math.round(stats.totalRevenue * 100) / 100,
      averageOrderValue: Math.round((stats.avgOrderValue || 0) * 100) / 100,
      activeRestaurants,
      activeRiders,
      registeredCustomers
    };

    return successResponse(res, 200, 'Admin platform analytics and reports generated', report);
  } catch (error) {
    next(error);
  }
};

const getAdminUsers = async (req, res, next) => {
  try {
    const page = parseInt(req.query.page, 10) || 1;
    const limit = parseInt(req.query.limit, 10) || 20;
    const skip = (page - 1) * limit;

    const filter = {};
    if (req.query.role) filter.role = req.query.role;

    const [users, total] = await Promise.all([
      User.find(filter).select('-passwordHash').skip(skip).limit(limit).sort({ createdAt: -1 }),
      User.countDocuments(filter)
    ]);

    const totalPages = Math.ceil(total / limit);

    return successResponse(res, 200, 'Users retrieved successfully', users, {
      page,
      limit,
      total,
      totalPages
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getAdminOrders,
  getAdminReports,
  getAdminUsers
};
