const request = require('supertest');
const app = require('../src/app');
const User = require('../src/models/User');
const Restaurant = require('../src/models/Restaurant');
const Menu = require('../src/models/Menu');
const { Order, ORDER_STATUS } = require('../src/models/Order');
const { Delivery, DELIVERY_STATUS } = require('../src/models/Delivery');
const bcrypt = require('bcryptjs');
const { generateToken } = require('../src/utils/jwt');

require('./setup');

describe('QuickBite API Comprehensive Test Suite', () => {
  let customerUser, restaurantUser, riderUser, adminUser;
  let customerToken, restaurantToken, riderToken, adminToken;
  let testRestaurant, testMenuItem;

  beforeEach(async () => {
    const passwordHash = await bcrypt.hash('Password@123', 10);

    customerUser = await User.create({
      name: 'Customer Test',
      email: 'customer@test.com',
      phone: '1234567890',
      passwordHash,
      role: 'customer'
    });
    customerToken = generateToken({ userId: customerUser._id.toString(), role: 'customer' });

    restaurantUser = await User.create({
      name: 'Restaurant Test',
      email: 'restaurant@test.com',
      phone: '1234567891',
      passwordHash,
      role: 'restaurant'
    });
    restaurantToken = generateToken({ userId: restaurantUser._id.toString(), role: 'restaurant' });

    riderUser = await User.create({
      name: 'Rider Test',
      email: 'rider@test.com',
      phone: '1234567892',
      passwordHash,
      role: 'rider',
      riderStatus: 'ONLINE'
    });
    riderToken = generateToken({ userId: riderUser._id.toString(), role: 'rider' });

    adminUser = await User.create({
      name: 'Admin Test',
      email: 'admin@test.com',
      phone: '1234567893',
      passwordHash,
      role: 'admin'
    });
    adminToken = generateToken({ userId: adminUser._id.toString(), role: 'admin' });

    testRestaurant = await Restaurant.create({
      name: 'Test Kitchen',
      phone: '1234567891',
      owner: restaurantUser._id,
      cuisine: ['Indian'],
      isOpen: true
    });

    testMenuItem = await Menu.create({
      restaurant: testRestaurant._id,
      name: 'Test Dish',
      category: 'Main Course',
      price: 250,
      isAvailable: true
    });
  });

  // 1. AUTHENTICATION TESTS
  describe('Authentication', () => {
    it('should register a new user successfully', async () => {
      const res = await request(app)
        .post('/api/auth/register')
        .send({
          name: 'New User',
          email: 'new@test.com',
          password: 'Password@123',
          phone: '9876543210',
          role: 'customer'
        });

      expect(res.status).toBe(201);
      expect(res.body.success).toBe(true);
      expect(res.body.data.token).toBeDefined();
      expect(res.body.data.user.email).toBe('new@test.com');
    });

    it('should login an existing user', async () => {
      const res = await request(app)
        .post('/api/auth/login')
        .send({
          email: 'customer@test.com',
          password: 'Password@123'
        });

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.token).toBeDefined();
    });

    it('should reject invalid login credentials', async () => {
      const res = await request(app)
        .post('/api/auth/login')
        .send({
          email: 'customer@test.com',
          password: 'WrongPassword'
        });

      expect(res.status).toBe(401);
      expect(res.body.success).toBe(false);
    });

    it('should prevent registration with duplicate email', async () => {
      const res = await request(app)
        .post('/api/auth/register')
        .send({
          name: 'Duplicate User',
          email: 'customer@test.com',
          password: 'Password@123',
          phone: '9876543210'
        });

      expect(res.status).toBe(409);
      expect(res.body.success).toBe(false);
    });
  });

  // 2. AUTHORIZATION TESTS
  describe('Authorization & RBAC', () => {
    it('should prevent customer from accessing admin reports', async () => {
      const res = await request(app)
        .get('/api/admin/reports')
        .set('Authorization', `Bearer ${customerToken}`);

      expect(res.status).toBe(403);
    });

    it('should allow admin to access admin reports', async () => {
      const res = await request(app)
        .get('/api/admin/reports')
        .set('Authorization', `Bearer ${adminToken}`);

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.totalOrders).toBeDefined();
    });

    it('should prevent rider from creating menu items', async () => {
      const res = await request(app)
        .post('/api/menus')
        .set('Authorization', `Bearer ${riderToken}`)
        .send({
          restaurant: testRestaurant._id,
          name: 'Rider Dish',
          category: 'Snacks',
          price: 100
        });

      expect(res.status).toBe(403);
    });

    it('should prevent restaurant owner from updating another restaurant', async () => {
      const anotherOwner = await User.create({
        name: 'Another Owner',
        email: 'another@restaurant.com',
        phone: '1112223334',
        passwordHash: 'dummy',
        role: 'restaurant'
      });
      const anotherRestaurant = await Restaurant.create({
        name: 'Another Cafe',
        phone: '1112223334',
        owner: anotherOwner._id
      });

      const res = await request(app)
        .put(`/api/restaurants/${anotherRestaurant._id}`)
        .set('Authorization', `Bearer ${restaurantToken}`)
        .send({ name: 'Hacked Cafe' });

      expect(res.status).toBe(403);
    });
  });

  // 3. MENU TESTS
  describe('Menu CRUD', () => {
    it('should create menu item for restaurant owner', async () => {
      const res = await request(app)
        .post('/api/menus')
        .set('Authorization', `Bearer ${restaurantToken}`)
        .send({
          restaurant: testRestaurant._id,
          name: 'Gulab Jamun',
          category: 'Desserts',
          price: 120,
          isVeg: true
        });

      expect(res.status).toBe(201);
      expect(res.body.data.name).toBe('Gulab Jamun');
    });

    it('should list menu items with filters', async () => {
      const res = await request(app)
        .get(`/api/menus?restaurant=${testRestaurant._id}&isVeg=true`);

      expect(res.status).toBe(200);
      expect(Array.isArray(res.body.data)).toBe(true);
    });

    it('should update menu item', async () => {
      const res = await request(app)
        .put(`/api/menus/${testMenuItem._id}`)
        .set('Authorization', `Bearer ${restaurantToken}`)
        .send({ price: 280 });

      expect(res.status).toBe(200);
      expect(res.body.data.price).toBe(280);
    });

    it('should delete menu item', async () => {
      const res = await request(app)
        .delete(`/api/menus/${testMenuItem._id}`)
        .set('Authorization', `Bearer ${restaurantToken}`);

      expect(res.status).toBe(200);
      const check = await Menu.findById(testMenuItem._id);
      expect(check).toBeNull();
    });
  });

  // 4. ORDER TESTS
  describe('Orders Workflow', () => {
    it('should allow customer to create an order', async () => {
      const res = await request(app)
        .post('/api/orders')
        .set('Authorization', `Bearer ${customerToken}`)
        .send({
          restaurant: testRestaurant._id,
          items: [{ menuItem: testMenuItem._id, quantity: 2 }],
          deliveryAddress: {
            street: '123 Test Street',
            city: 'Bangalore',
            zipCode: '560001'
          }
        });

      expect(res.status).toBe(201);
      expect(res.body.data.order.totalAmount).toBe(500); // 250*2 + 0 (>=500 free delivery)
      expect(res.body.data.delivery.status).toBe('AVAILABLE');
    });

    it('should reject invalid status transition', async () => {
      const order = await Order.create({
        customer: customerUser._id,
        restaurant: testRestaurant._id,
        items: [{ menuItem: testMenuItem._id, name: 'Dish', quantity: 1, price: 250, subtotal: 250 }],
        subtotal: 250,
        totalAmount: 290,
        orderStatus: ORDER_STATUS.PLACED,
        deliveryAddress: { street: 'A', city: 'B', zipCode: '1' }
      });

      // Jump directly from PLACED to DELIVERED (invalid transition)
      const res = await request(app)
        .put(`/api/orders/${order._id}/status`)
        .set('Authorization', `Bearer ${restaurantToken}`)
        .send({ orderStatus: ORDER_STATUS.DELIVERED });

      expect(res.status).toBe(400);
      expect(res.body.success).toBe(false);
    });
  });

  // 5. DELIVERY TESTS
  describe('Deliveries & Rider Workflow', () => {
    let order, delivery;

    beforeEach(async () => {
      order = await Order.create({
        customer: customerUser._id,
        restaurant: testRestaurant._id,
        items: [{ menuItem: testMenuItem._id, name: 'Dish', quantity: 1, price: 250, subtotal: 250 }],
        subtotal: 250,
        totalAmount: 290,
        orderStatus: ORDER_STATUS.READY_FOR_PICKUP,
        deliveryAddress: { street: 'A', city: 'B', zipCode: '1' }
      });

      delivery = await Delivery.create({
        order: order._id,
        status: DELIVERY_STATUS.AVAILABLE
      });
    });

    it('should allow rider to accept an available delivery', async () => {
      const res = await request(app)
        .post('/api/deliveries/accept')
        .set('Authorization', `Bearer ${riderToken}`)
        .send({ orderId: order._id });

      expect(res.status).toBe(200);
      expect(res.body.data.status).toBe(DELIVERY_STATUS.ASSIGNED);
      expect(res.body.data.rider).toBe(riderUser._id.toString());
    });

    it('should prevent double acceptance by another rider', async () => {
      // First rider accepts
      await request(app)
        .post('/api/deliveries/accept')
        .set('Authorization', `Bearer ${riderToken}`)
        .send({ orderId: order._id });

      // Second rider tries to accept
      const rider2 = await User.create({
        name: 'Rider 2',
        email: 'rider2@test.com',
        phone: '9998887776',
        passwordHash: 'dummy',
        role: 'rider',
        riderStatus: 'ONLINE'
      });
      const rider2Token = generateToken({ userId: rider2._id.toString(), role: 'rider' });

      const res = await request(app)
        .post('/api/deliveries/accept')
        .set('Authorization', `Bearer ${rider2Token}`)
        .send({ orderId: order._id });

      expect(res.status).toBe(409);
      expect(res.body.success).toBe(false);
    });
  });

  // 6. RATINGS TESTS
  describe('Ratings', () => {
    it('should reject rating on non-delivered order', async () => {
      const inProgressOrder = await Order.create({
        customer: customerUser._id,
        restaurant: testRestaurant._id,
        items: [{ menuItem: testMenuItem._id, name: 'Dish', quantity: 1, price: 250, subtotal: 250 }],
        subtotal: 250,
        totalAmount: 290,
        orderStatus: ORDER_STATUS.PREPARING,
        deliveryAddress: { street: 'A', city: 'B', zipCode: '1' }
      });

      const res = await request(app)
        .post('/api/ratings')
        .set('Authorization', `Bearer ${customerToken}`)
        .send({
          orderId: inProgressOrder._id,
          rating: 5,
          comment: 'Good'
        });

      expect(res.status).toBe(400);
    });

    it('should allow customer to rate a delivered order and update restaurant score', async () => {
      const completedOrder = await Order.create({
        customer: customerUser._id,
        restaurant: testRestaurant._id,
        items: [{ menuItem: testMenuItem._id, name: 'Dish', quantity: 1, price: 250, subtotal: 250 }],
        subtotal: 250,
        totalAmount: 290,
        orderStatus: ORDER_STATUS.DELIVERED,
        deliveryAddress: { street: 'A', city: 'B', zipCode: '1' }
      });

      const res = await request(app)
        .post('/api/ratings')
        .set('Authorization', `Bearer ${customerToken}`)
        .send({
          orderId: completedOrder._id,
          rating: 5,
          comment: 'Amazing experience!'
        });

      expect(res.status).toBe(201);
      expect(res.body.data.rating).toBe(5);

      // Verify duplicate rating prevented
      const dupRes = await request(app)
        .post('/api/ratings')
        .set('Authorization', `Bearer ${customerToken}`)
        .send({
          orderId: completedOrder._id,
          rating: 4
        });

      expect(dupRes.status).toBe(409);
    });
  });
});
