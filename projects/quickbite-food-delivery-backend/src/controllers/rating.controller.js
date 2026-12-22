const Rating = require('../models/Rating');
const { Order, ORDER_STATUS } = require('../models/Order');
const { Delivery } = require('../models/Delivery');
const Restaurant = require('../models/Restaurant');
const { successResponse, errorResponse } = require('../utils/response');

const createRating = async (req, res, next) => {
  try {
    const { orderId, rating, comment } = req.body;

    const order = await Order.findById(orderId);
    if (!order) {
      return errorResponse(res, 404, 'Order not found');
    }

    // Must be the customer who placed the order
    if (order.customer.toString() !== req.user._id.toString()) {
      return errorResponse(res, 403, 'Forbidden: You can only rate your own orders');
    }

    // Only allow rating DELIVERED orders
    if (order.orderStatus !== ORDER_STATUS.DELIVERED) {
      return errorResponse(
        res,
        400,
        `Only completed orders can be rated. Current order status: ${order.orderStatus}`
      );
    }

    // Prevent duplicate ratings for same order
    const existing = await Rating.findOne({ order: orderId });
    if (existing) {
      return errorResponse(res, 409, 'This order has already been rated');
    }

    // Find assigned rider from delivery if exists
    const delivery = await Delivery.findOne({ order: orderId });
    const riderId = delivery && delivery.rider ? delivery.rider : null;

    const newRating = await Rating.create({
      customer: req.user._id,
      order: orderId,
      restaurant: order.restaurant,
      rider: riderId,
      rating,
      comment: comment || ''
    });

    // Recalculate restaurant average rating
    const aggregateRatings = await Rating.aggregate([
      { $match: { restaurant: order.restaurant } },
      {
        $group: {
          _id: '$restaurant',
          avgRating: { $avg: '$rating' },
          count: { $sum: 1 }
        }
      }
    ]);

    if (aggregateRatings.length > 0) {
      await Restaurant.findByIdAndUpdate(order.restaurant, {
        rating: Math.round(aggregateRatings[0].avgRating * 10) / 10,
        totalRatings: aggregateRatings[0].count
      });
    }

    return successResponse(res, 201, 'Rating submitted successfully', newRating);
  } catch (error) {
    next(error);
  }
};

const getRestaurantRatings = async (req, res, next) => {
  try {
    const { restaurantId } = req.params;
    const page = parseInt(req.query.page, 10) || 1;
    const limit = parseInt(req.query.limit, 10) || 10;
    const skip = (page - 1) * limit;

    const [ratings, total] = await Promise.all([
      Rating.find({ restaurant: restaurantId })
        .populate('customer', 'name profileImage')
        .skip(skip)
        .limit(limit)
        .sort({ createdAt: -1 }),
      Rating.countDocuments({ restaurant: restaurantId })
    ]);

    const totalPages = Math.ceil(total / limit);

    return successResponse(res, 200, 'Restaurant ratings retrieved', ratings, {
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
  createRating,
  getRestaurantRatings
};
