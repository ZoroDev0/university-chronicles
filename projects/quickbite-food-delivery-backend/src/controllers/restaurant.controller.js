const Restaurant = require('../models/Restaurant');
const { successResponse, errorResponse } = require('../utils/response');

const getRestaurants = async (req, res, next) => {
  try {
    const page = parseInt(req.query.page, 10) || 1;
    const limit = parseInt(req.query.limit, 10) || 10;
    const skip = (page - 1) * limit;

    const filter = { isActive: true };

    if (req.query.cuisine) {
      filter.cuisine = { $in: [new RegExp(req.query.cuisine, 'i')] };
    }
    if (req.query.rating) {
      filter.rating = { $gte: parseFloat(req.query.rating) };
    }
    if (req.query.isOpen !== undefined) {
      filter.isOpen = req.query.isOpen === 'true';
    }
    if (req.query.search) {
      filter.$or = [
        { name: { $regex: req.query.search, $options: 'i' } },
        { description: { $regex: req.query.search, $options: 'i' } }
      ];
    }

    const [restaurants, total] = await Promise.all([
      Restaurant.find(filter)
        .populate('owner', 'name email phone')
        .skip(skip)
        .limit(limit)
        .sort({ rating: -1, createdAt: -1 }),
      Restaurant.countDocuments(filter)
    ]);

    const totalPages = Math.ceil(total / limit);

    return successResponse(res, 200, 'Restaurants retrieved successfully', restaurants, {
      page,
      limit,
      total,
      totalPages
    });
  } catch (error) {
    next(error);
  }
};

const getRestaurantById = async (req, res, next) => {
  try {
    const restaurant = await Restaurant.findById(req.params.id).populate('owner', 'name email phone');
    if (!restaurant) {
      return errorResponse(res, 404, 'Restaurant not found');
    }

    return successResponse(res, 200, 'Restaurant retrieved successfully', restaurant);
  } catch (error) {
    next(error);
  }
};

const createRestaurant = async (req, res, next) => {
  try {
    // If restaurant user, assign owner to themselves. Admin can specify owner.
    const ownerId = req.user.role === 'admin' && req.body.owner ? req.body.owner : req.user._id;

    const restaurant = await Restaurant.create({
      ...req.body,
      owner: ownerId
    });

    return successResponse(res, 201, 'Restaurant created successfully', restaurant);
  } catch (error) {
    next(error);
  }
};

const updateRestaurant = async (req, res, next) => {
  try {
    const restaurant = await Restaurant.findById(req.params.id);
    if (!restaurant) {
      return errorResponse(res, 404, 'Restaurant not found');
    }

    // Role check: Only owner or admin can update
    if (req.user.role !== 'admin' && restaurant.owner.toString() !== req.user._id.toString()) {
      return errorResponse(res, 403, 'Forbidden: You do not own this restaurant');
    }

    const updated = await Restaurant.findByIdAndUpdate(req.params.id, req.body, {
      new: true,
      runValidators: true
    });

    return successResponse(res, 200, 'Restaurant updated successfully', updated);
  } catch (error) {
    next(error);
  }
};

const deleteRestaurant = async (req, res, next) => {
  try {
    const restaurant = await Restaurant.findById(req.params.id);
    if (!restaurant) {
      return errorResponse(res, 404, 'Restaurant not found');
    }

    if (req.user.role !== 'admin' && restaurant.owner.toString() !== req.user._id.toString()) {
      return errorResponse(res, 403, 'Forbidden: You do not own this restaurant');
    }

    restaurant.isActive = false;
    await restaurant.save();

    return successResponse(res, 200, 'Restaurant deleted successfully');
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getRestaurants,
  getRestaurantById,
  createRestaurant,
  updateRestaurant,
  deleteRestaurant
};
