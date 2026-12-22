const { Delivery, DELIVERY_STATUS } = require('../models/Delivery');
const DeliveryService = require('../services/delivery.service');
const { successResponse, errorResponse } = require('../utils/response');

const getAvailableDeliveries = async (req, res, next) => {
  try {
    const page = parseInt(req.query.page, 10) || 1;
    const limit = parseInt(req.query.limit, 10) || 10;
    const skip = (page - 1) * limit;

    const filter = {
      status: DELIVERY_STATUS.AVAILABLE,
      rider: null
    };

    const [deliveries, total] = await Promise.all([
      Delivery.find(filter)
        .populate({
          path: 'order',
          populate: { path: 'restaurant', select: 'name phone address' }
        })
        .skip(skip)
        .limit(limit)
        .sort({ createdAt: -1 }),
      Delivery.countDocuments(filter)
    ]);

    const totalPages = Math.ceil(total / limit);

    return successResponse(res, 200, 'Available deliveries retrieved successfully', deliveries, {
      page,
      limit,
      total,
      totalPages
    });
  } catch (error) {
    next(error);
  }
};

const acceptDelivery = async (req, res, next) => {
  try {
    const { orderId } = req.body;
    const delivery = await DeliveryService.acceptDelivery(orderId, req.user._id);
    return successResponse(res, 200, 'Delivery accepted successfully', delivery);
  } catch (error) {
    next(error);
  }
};

const updateDeliveryStatus = async (req, res, next) => {
  try {
    const { status } = req.body;
    const delivery = await DeliveryService.updateDeliveryStatus(req.params.id, status, req.user);
    return successResponse(res, 200, `Delivery status updated to ${status}`, delivery);
  } catch (error) {
    next(error);
  }
};

const updateDeliveryLocation = async (req, res, next) => {
  try {
    const { latitude, longitude } = req.body;
    const delivery = await Delivery.findById(req.params.id);
    if (!delivery) {
      return errorResponse(res, 404, 'Delivery not found');
    }

    if (req.user.role === 'rider' && (!delivery.rider || delivery.rider.toString() !== req.user._id.toString())) {
      return errorResponse(res, 403, 'Forbidden: You are not assigned to this delivery');
    }

    const now = new Date();
    delivery.currentLocation = { latitude, longitude, updatedAt: now };
    await delivery.save();

    return successResponse(res, 200, 'Delivery location updated', delivery.currentLocation);
  } catch (error) {
    next(error);
  }
};

const getDeliveryById = async (req, res, next) => {
  try {
    const delivery = await Delivery.findById(req.params.id)
      .populate('order')
      .populate('rider', 'name phone riderStatus currentLocation');

    if (!delivery) {
      return errorResponse(res, 404, 'Delivery not found');
    }

    return successResponse(res, 200, 'Delivery retrieved successfully', delivery);
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getAvailableDeliveries,
  acceptDelivery,
  updateDeliveryStatus,
  updateDeliveryLocation,
  getDeliveryById
};
