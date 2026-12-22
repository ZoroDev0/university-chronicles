const User = require('../models/User');
const { successResponse, errorResponse } = require('../utils/response');

const getRiders = async (req, res, next) => {
  try {
    const page = parseInt(req.query.page, 10) || 1;
    const limit = parseInt(req.query.limit, 10) || 10;
    const skip = (page - 1) * limit;

    const filter = { role: 'rider', isActive: true };
    if (req.query.status) {
      filter.riderStatus = req.query.status;
    }

    const [riders, total] = await Promise.all([
      User.find(filter)
        .select('-passwordHash')
        .skip(skip)
        .limit(limit)
        .sort({ updatedAt: -1 }),
      User.countDocuments(filter)
    ]);

    const totalPages = Math.ceil(total / limit);

    return successResponse(res, 200, 'Riders retrieved successfully', riders, {
      page,
      limit,
      total,
      totalPages
    });
  } catch (error) {
    next(error);
  }
};

const getAvailableRiders = async (req, res, next) => {
  try {
    const availableRiders = await User.find({
      role: 'rider',
      riderStatus: 'ONLINE',
      isActive: true
    }).select('name phone currentLocation riderStatus');

    return successResponse(res, 200, 'Available online riders retrieved', availableRiders);
  } catch (error) {
    next(error);
  }
};

const updateRiderStatus = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { status } = req.body;

    // Riders can only update their own status; admins can update any
    if (req.user.role === 'rider' && req.user._id.toString() !== id) {
      return errorResponse(res, 403, 'Forbidden: You can only update your own rider status');
    }

    const rider = await User.findById(id);
    if (!rider || rider.role !== 'rider') {
      return errorResponse(res, 404, 'Rider not found');
    }

    rider.riderStatus = status;
    await rider.save();

    return successResponse(res, 200, `Rider status updated to ${status}`, {
      riderId: rider._id,
      riderStatus: rider.riderStatus
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getRiders,
  getAvailableRiders,
  updateRiderStatus
};
