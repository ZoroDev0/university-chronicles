const Menu = require('../models/Menu');
const Restaurant = require('../models/Restaurant');
const { successResponse, errorResponse } = require('../utils/response');

const getMenus = async (req, res, next) => {
  try {
    const page = parseInt(req.query.page, 10) || 1;
    const limit = parseInt(req.query.limit, 10) || 20;
    const skip = (page - 1) * limit;

    const filter = {};

    if (req.query.restaurant) {
      filter.restaurant = req.query.restaurant;
    }
    if (req.query.category) {
      filter.category = new RegExp(req.query.category, 'i');
    }
    if (req.query.isVeg !== undefined) {
      filter.isVeg = req.query.isVeg === 'true';
    }
    if (req.query.isAvailable !== undefined) {
      filter.isAvailable = req.query.isAvailable === 'true';
    }
    if (req.query.minPrice || req.query.maxPrice) {
      filter.price = {};
      if (req.query.minPrice) filter.price.$gte = parseFloat(req.query.minPrice);
      if (req.query.maxPrice) filter.price.$lte = parseFloat(req.query.maxPrice);
    }
    if (req.query.search) {
      filter.name = { $regex: req.query.search, $options: 'i' };
    }

    const [menus, total] = await Promise.all([
      Menu.find(filter)
        .populate('restaurant', 'name cuisine isOpen')
        .skip(skip)
        .limit(limit)
        .sort({ category: 1, name: 1 }),
      Menu.countDocuments(filter)
    ]);

    const totalPages = Math.ceil(total / limit);

    return successResponse(res, 200, 'Menus retrieved successfully', menus, {
      page,
      limit,
      total,
      totalPages
    });
  } catch (error) {
    next(error);
  }
};

const getMenuById = async (req, res, next) => {
  try {
    const menu = await Menu.findById(req.params.id).populate('restaurant', 'name address isOpen');
    if (!menu) {
      return errorResponse(res, 404, 'Menu item not found');
    }

    return successResponse(res, 200, 'Menu item retrieved successfully', menu);
  } catch (error) {
    next(error);
  }
};

const createMenu = async (req, res, next) => {
  try {
    const { restaurant: restaurantId } = req.body;
    const restaurant = await Restaurant.findById(restaurantId);
    if (!restaurant) {
      return errorResponse(res, 404, 'Associated restaurant not found');
    }

    // Role check: Only owner or admin can add items
    if (req.user.role !== 'admin' && restaurant.owner.toString() !== req.user._id.toString()) {
      return errorResponse(res, 403, 'Forbidden: You do not own this restaurant');
    }

    const menuItem = await Menu.create(req.body);
    return successResponse(res, 201, 'Menu item created successfully', menuItem);
  } catch (error) {
    next(error);
  }
};

const updateMenu = async (req, res, next) => {
  try {
    const menuItem = await Menu.findById(req.params.id).populate('restaurant');
    if (!menuItem) {
      return errorResponse(res, 404, 'Menu item not found');
    }

    if (req.user.role !== 'admin' && menuItem.restaurant.owner.toString() !== req.user._id.toString()) {
      return errorResponse(res, 403, 'Forbidden: You do not own the restaurant for this menu item');
    }

    const updated = await Menu.findByIdAndUpdate(req.params.id, req.body, {
      new: true,
      runValidators: true
    });

    return successResponse(res, 200, 'Menu item updated successfully', updated);
  } catch (error) {
    next(error);
  }
};

const deleteMenu = async (req, res, next) => {
  try {
    const menuItem = await Menu.findById(req.params.id).populate('restaurant');
    if (!menuItem) {
      return errorResponse(res, 404, 'Menu item not found');
    }

    if (req.user.role !== 'admin' && menuItem.restaurant.owner.toString() !== req.user._id.toString()) {
      return errorResponse(res, 403, 'Forbidden: You do not own the restaurant for this menu item');
    }

    await Menu.findByIdAndDelete(req.params.id);
    return successResponse(res, 200, 'Menu item deleted successfully');
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getMenus,
  getMenuById,
  createMenu,
  updateMenu,
  deleteMenu
};
