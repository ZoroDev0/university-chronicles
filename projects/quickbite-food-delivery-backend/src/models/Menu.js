const mongoose = require('mongoose');

const menuSchema = new mongoose.Schema(
  {
    restaurant: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Restaurant',
      required: [true, 'Restaurant reference is required'],
      index: true
    },
    name: {
      type: String,
      required: [true, 'Menu item name is required'],
      trim: true
    },
    description: {
      type: String,
      default: '',
      trim: true
    },
    category: {
      type: String,
      required: [true, 'Category is required'],
      trim: true,
      index: true
    },
    price: {
      type: Number,
      required: [true, 'Price is required'],
      min: [0, 'Price must be positive']
    },
    image: {
      type: String,
      default: ''
    },
    isAvailable: {
      type: Boolean,
      default: true,
      index: true
    },
    isVeg: {
      type: Boolean,
      default: false,
      index: true
    },
    preparationTime: {
      type: Number,
      default: 20, // in minutes
      min: [1, 'Preparation time must be at least 1 minute']
    }
  },
  {
    timestamps: true
  }
);

menuSchema.index({ restaurant: 1, category: 1 });

module.exports = mongoose.model('Menu', menuSchema);
