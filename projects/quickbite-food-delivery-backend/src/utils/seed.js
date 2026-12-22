require('dotenv').config();
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const User = require('../models/User');
const Restaurant = require('../models/Restaurant');
const Menu = require('../models/Menu');
const { Order, ORDER_STATUS } = require('../models/Order');
const { Delivery, DELIVERY_STATUS } = require('../models/Delivery');
const Rating = require('../models/Rating');
const logger = require('./logger');

const seedDatabase = async () => {
  try {
    const mongoUri = process.env.MONGODB_URI || 'mongodb://localhost:27017/quickbite';
    await mongoose.connect(mongoUri);
    logger.info('Connected to MongoDB for database seeding...');

    // Clear existing data
    await Promise.all([
      User.deleteMany({}),
      Restaurant.deleteMany({}),
      Menu.deleteMany({}),
      Order.deleteMany({}),
      Delivery.deleteMany({}),
      Rating.deleteMany({})
    ]);
    logger.info('Cleared existing collections.');

    // Common password hash for test accounts
    const defaultPassword = 'Password@123';
    const salt = await bcrypt.genSalt(10);
    const passwordHash = await bcrypt.hash(defaultPassword, salt);

    // 1. Create Users (Admin, Restaurant Owners, Customers, Riders)
    const admin = await User.create({
      name: 'System Admin',
      email: 'admin@quickbite.com',
      phone: '+919999900001',
      passwordHash,
      role: 'admin',
      address: { street: 'HQ Tower', city: 'Bangalore', state: 'Karnataka', zipCode: '560001' }
    });

    const owner1 = await User.create({
      name: 'Chef Sanjeev',
      email: 'sanjeev@spicevilla.com',
      phone: '+919999900002',
      passwordHash,
      role: 'restaurant',
      address: { street: '12 Indiranagar', city: 'Bangalore', state: 'Karnataka', zipCode: '560038' }
    });

    const owner2 = await User.create({
      name: 'Chef Marco',
      email: 'marco@pizzaparadiso.com',
      phone: '+919999900003',
      passwordHash,
      role: 'restaurant',
      address: { street: '45 Koramangala', city: 'Bangalore', state: 'Karnataka', zipCode: '560034' }
    });

    const customer1 = await User.create({
      name: 'Aarav Sharma',
      email: 'customer@quickbite.com',
      phone: '+919888800001',
      passwordHash,
      role: 'customer',
      address: {
        street: 'Flat 402, Green Glen',
        city: 'Bangalore',
        state: 'Karnataka',
        zipCode: '560103',
        latitude: 12.9279,
        longitude: 77.6271
      }
    });

    const customer2 = await User.create({
      name: 'Priya Patel',
      email: 'priya@quickbite.com',
      phone: '+919888800002',
      passwordHash,
      role: 'customer',
      address: {
        street: 'House 12, HSR Layout',
        city: 'Bangalore',
        state: 'Karnataka',
        zipCode: '560102',
        latitude: 12.9121,
        longitude: 77.6446
      }
    });

    const rider1 = await User.create({
      name: 'Vikram Singh',
      email: 'rider@quickbite.com',
      phone: '+919777700001',
      passwordHash,
      role: 'rider',
      riderStatus: 'ONLINE',
      currentLocation: { latitude: 12.9352, longitude: 77.6245, updatedAt: new Date() }
    });

    const rider2 = await User.create({
      name: 'Rahul Verma',
      email: 'rahul.rider@quickbite.com',
      phone: '+919777700002',
      passwordHash,
      role: 'rider',
      riderStatus: 'ONLINE',
      currentLocation: { latitude: 12.9300, longitude: 77.6200, updatedAt: new Date() }
    });

    logger.info('Created users for all 4 roles.');

    // 2. Create Restaurants
    const restaurant1 = await Restaurant.create({
      name: 'Spice Villa',
      description: 'Authentic Indian curries, aromatic biryanis and tandoor breads',
      owner: owner1._id,
      phone: '+918025251111',
      email: 'contact@spicevilla.com',
      cuisine: ['North Indian', 'Biryani', 'Mughlai'],
      address: {
        street: '12 100ft Road, Indiranagar',
        city: 'Bangalore',
        state: 'Karnataka',
        zipCode: '560038',
        latitude: 12.9784,
        longitude: 77.6408
      },
      rating: 4.6,
      totalRatings: 1,
      isOpen: true
    });

    const restaurant2 = await Restaurant.create({
      name: 'Pizza Paradiso',
      description: 'Artisanal wood-fired sourdough pizzas and homemade pastas',
      owner: owner2._id,
      phone: '+918025252222',
      email: 'contact@pizzaparadiso.com',
      cuisine: ['Italian', 'Pizza', 'Pasta'],
      address: {
        street: '45 80ft Road, Koramangala 4th Block',
        city: 'Bangalore',
        state: 'Karnataka',
        zipCode: '560034',
        latitude: 12.9352,
        longitude: 77.6245
      },
      rating: 4.8,
      totalRatings: 0,
      isOpen: true
    });

    logger.info('Created restaurants.');

    // 3. Create Menu Items
    const menuItems = await Menu.insertMany([
      {
        restaurant: restaurant1._id,
        name: 'Butter Chicken',
        description: 'Tender chicken simmered in a creamy tomato and cashew butter gravy',
        category: 'Main Course',
        price: 360,
        isVeg: false,
        isAvailable: true,
        preparationTime: 25
      },
      {
        restaurant: restaurant1._id,
        name: 'Paneer Tikka Masala',
        description: 'Charcoal-grilled cottage cheese cubes in spiced masala gravy',
        category: 'Main Course',
        price: 320,
        isVeg: true,
        isAvailable: true,
        preparationTime: 20
      },
      {
        restaurant: restaurant1._id,
        name: 'Hyderabadi Dum Biryani',
        description: 'Fragrant basmati rice layered with aromatic spices and saffron',
        category: 'Rice & Biryani',
        price: 290,
        isVeg: true,
        isAvailable: true,
        preparationTime: 20
      },
      {
        restaurant: restaurant1._id,
        name: 'Garlic Butter Naan',
        description: 'Traditional tandoor baked flatbread infused with roasted garlic',
        category: 'Breads',
        price: 60,
        isVeg: true,
        isAvailable: true,
        preparationTime: 10
      },
      {
        restaurant: restaurant2._id,
        name: 'Margherita Wood-Fired Pizza',
        description: 'San Marzano tomato sauce, fresh buffalo mozzarella, fresh basil',
        category: 'Pizza',
        price: 450,
        isVeg: true,
        isAvailable: true,
        preparationTime: 18
      },
      {
        restaurant: restaurant2._id,
        name: 'Truffle Mushroom Fettuccine',
        description: 'Fresh egg pasta tossed with wild mushrooms and truffle cream',
        category: 'Pasta',
        price: 490,
        isVeg: true,
        isAvailable: true,
        preparationTime: 20
      }
    ]);

    logger.info(`Created ${menuItems.length} menu items.`);

    // 4. Create Sample Orders & Deliveries
    const deliveredOrder = await Order.create({
      customer: customer1._id,
      restaurant: restaurant1._id,
      items: [
        {
          menuItem: menuItems[0]._id,
          name: menuItems[0].name,
          quantity: 1,
          price: menuItems[0].price,
          subtotal: 360
        },
        {
          menuItem: menuItems[3]._id,
          name: menuItems[3].name,
          quantity: 2,
          price: menuItems[3].price,
          subtotal: 120
        }
      ],
      subtotal: 480,
      deliveryFee: 40,
      discount: 0,
      totalAmount: 520,
      paymentStatus: 'PAID',
      orderStatus: ORDER_STATUS.DELIVERED,
      deliveryAddress: customer1.address
    });

    await Delivery.create({
      order: deliveredOrder._id,
      rider: rider1._id,
      pickupLocation: restaurant1.address,
      deliveryLocation: customer1.address,
      status: DELIVERY_STATUS.DELIVERED,
      acceptedAt: new Date(Date.now() - 3600000),
      pickedUpAt: new Date(Date.now() - 2400000),
      deliveredAt: new Date(Date.now() - 600000),
      currentLocation: customer1.address
    });

    await Rating.create({
      customer: customer1._id,
      order: deliveredOrder._id,
      restaurant: restaurant1._id,
      rider: rider1._id,
      rating: 5,
      comment: 'Super fast delivery and delicious butter chicken!'
    });

    // Create an active in-progress order
    const inProgressOrder = await Order.create({
      customer: customer2._id,
      restaurant: restaurant2._id,
      items: [
        {
          menuItem: menuItems[4]._id,
          name: menuItems[4].name,
          quantity: 1,
          price: menuItems[4].price,
          subtotal: 450
        }
      ],
      subtotal: 450,
      deliveryFee: 40,
      discount: 0,
      totalAmount: 490,
      paymentStatus: 'PAID',
      orderStatus: ORDER_STATUS.READY_FOR_PICKUP,
      deliveryAddress: customer2.address
    });

    await Delivery.create({
      order: inProgressOrder._id,
      pickupLocation: restaurant2.address,
      deliveryLocation: customer2.address,
      status: DELIVERY_STATUS.AVAILABLE
    });

    logger.info('Database seeding completed successfully! ✨');
    logger.info(`
===========================================================
  QUICKBITE TEST ACCOUNTS (Password: ${defaultPassword})
===========================================================
  Admin:       admin@quickbite.com
  Restaurant:  sanjeev@spicevilla.com (Spice Villa)
  Restaurant:  marco@pizzaparadiso.com (Pizza Paradiso)
  Customer:    customer@quickbite.com
  Customer:    priya@quickbite.com
  Rider:       rider@quickbite.com
  Rider:       rahul.rider@quickbite.com
===========================================================
    `);

    await mongoose.disconnect();
    process.exit(0);
  } catch (error) {
    logger.error('Error seeding database:', error);
    process.exit(1);
  }
};

seedDatabase();
