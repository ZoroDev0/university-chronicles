# QuickBite — Food Delivery Backend Development System

<!-- uc-header:start -->

<p align="center">
  <img src="https://img.shields.io/badge/College%20project-15131a?style=flat-square" alt="College project">
  <img src="https://img.shields.io/badge/Status-Ready%20to%20host-b7791f?style=flat-square" alt="Status: Ready to host">
  <img src="https://img.shields.io/badge/Express-30363d?style=flat-square" alt="Express">
  <img src="https://img.shields.io/badge/MongoDB-30363d?style=flat-square" alt="MongoDB">
  <img src="https://img.shields.io/badge/Socket.io-30363d?style=flat-square" alt="Socket.io">
  <img src="https://img.shields.io/badge/Firebase-30363d?style=flat-square" alt="Firebase">
</p>

<p align="center"><a href="docs">API docs</a> · <a href="../README.md">All projects</a> · Hosting: Railway, needs MongoDB and Firebase</p>

<!-- uc-header:end -->


**QuickBite** is a production-grade, modular backend API for a multi-role food delivery platform. Developed as a **B.Tech CSE Backend Development Case Study**, it implements clean MVC architecture, Role-Based Access Control (RBAC), JWT authentication, Firebase Authentication & Cloud Messaging (FCM) integration, real-time WebSocket order tracking via Socket.io, and MongoDB aggregation analytics.

---

## Table of Contents
1. [Overview & Architecture](#overview--architecture)
2. [Technology Stack](#technology-stack)
3. [Project Directory Structure](#project-directory-structure)
4. [Role-Based Access Control (RBAC)](#role-based-access-control-rbac)
5. [Database Models](#database-models)
6. [Authentication Workflow](#authentication-workflow)
7. [Socket.io Real-Time Tracking](#socketio-real-time-tracking)
8. [Firebase Integration & Setup](#firebase-integration--setup)
9. [How to Run Locally](#how-to-run-locally)
10. [Database Seeding](#database-seeding)
11. [Running Tests](#running-tests)
12. [API Documentation (Swagger)](#api-documentation-swagger)
13. [Postman Collection](#postman-collection)
14. [Deployment](#deployment)

---

## 1. Overview & Architecture

QuickBite connects four distinct user personas through an event-driven food ordering and fulfillment lifecycle:

```text
Customer Places Order
        ↓
Restaurant Receives & Prepares Order (Socket + Push Notification)
        ↓
Order Ready For Pickup → Broadcast to Available Online Riders
        ↓
Rider Atomically Accepts Delivery
        ↓
Rider Emits Live GPS Location Updates
        ↓
Customer Receives Real-Time Tracking via Socket.io Room
        ↓
Order Delivered → Customer Submits Rating (1-5 Stars)
```

The system employs a layered **MVC Architecture**:
- **Routes Layer**: URL mapping, input validation, and middleware invocation.
- **Middleware Layer**: JWT decoding, Firebase token verification, RBAC permissions, and centralized error handling.
- **Controller Layer**: Request validation and response orchestration.
- **Service Layer**: Business logic, database queries, atomic updates, and event broadcasts.
- **Model Layer**: Mongoose schemas with validation and lifecycle hooks.

---

## 2. Technology Stack

- **Runtime**: Node.js (v18+)
- **Framework**: Express.js
- **Database**: MongoDB & Mongoose ODM
- **Authentication**: JSON Web Tokens (JWT) & Firebase Authentication
- **Push Notifications**: Firebase Cloud Messaging (FCM) / Firebase Admin SDK
- **WebSockets**: Socket.io (with room isolation & JWT handshake auth)
- **Security**: Helmet, CORS, bcryptjs, Express-Validator
- **Documentation**: Swagger / OpenAPI 3.0 & Postman Collection
- **Testing**: Jest, Supertest, MongoDB-Memory-Server

---

## 3. Project Directory Structure

```text
quickbite-backend/
│
├── src/
│   ├── config/
│   │   ├── database.js          # Mongoose connection manager
│   │   ├── firebase.js          # Firebase Admin SDK initialization
│   │   └── socket.js            # Socket.io server & event listeners
│   │
│   ├── controllers/
│   │   ├── auth.controller.js
│   │   ├── menu.controller.js
│   │   ├── order.controller.js
│   │   ├── delivery.controller.js
│   │   ├── restaurant.controller.js
│   │   ├── rider.controller.js
│   │   ├── admin.controller.js
│   │   └── rating.controller.js
│   │
│   ├── models/
│   │   ├── User.js              # Multi-role user model
│   │   ├── Restaurant.js        # Restaurant profiles & ratings
│   │   ├── Menu.js              # Menu items & categories
│   │   ├── Order.js             # Order state machine & line items
│   │   ├── Delivery.js          # Delivery tracking & atomic assignment
│   │   └── Rating.js            # Customer ratings & reviews
│   │
│   ├── routes/
│   │   ├── auth.routes.js
│   │   ├── menu.routes.js
│   │   ├── order.routes.js
│   │   ├── delivery.routes.js
│   │   ├── restaurant.routes.js
│   │   ├── rider.routes.js
│   │   ├── admin.routes.js
│   │   ├── rating.routes.js
│   │   └── index.js             # Route aggregator & /api/health
│   │
│   ├── middleware/
│   │   ├── auth.middleware.js   # JWT & Firebase ID Token verification
│   │   ├── role.middleware.js   # RBAC authorization
│   │   ├── validation.middleware.js # Express-validator result parser
│   │   ├── error.middleware.js  # Centralized error handler
│   │   └── notFound.middleware.js # 404 route handler
│   │
│   ├── services/
│   │   ├── auth.service.js
│   │   ├── notification.service.js # Reusable FCM push notification service
│   │   ├── order.service.js
│   │   ├── delivery.service.js
│   │   └── socket.service.js    # Domain event broadcaster
│   │
│   ├── validators/              # Express-validator schemas
│   │   ├── auth.validator.js
│   │   ├── menu.validator.js
│   │   ├── order.validator.js
│   │   ├── delivery.validator.js
│   │   └── rating.validator.js
│   │
│   ├── utils/
│   │   ├── jwt.js               # Sign & verify JWTs
│   │   ├── response.js          # Standardized JSON response envelope
│   │   ├── logger.js            # Credential-redacting logger
│   │   └── seed.js              # Development database seed script
│   │
│   ├── app.js                   # Express app configuration
│   └── server.js                # Server entry point
│
├── tests/
│   ├── setup.js                 # In-memory MongoDB testing environment
│   └── api.test.js              # End-to-end integration test suite
│
├── docs/
│   ├── swagger.yaml             # OpenAPI 3.0 specification
│   └── quickbite_postman_collection.json # Postman API collection
│
├── .env.example
├── .gitignore
├── package.json
└── README.md
```

---

## 4. Role-Based Access Control (RBAC)

QuickBite enforces strict role-based authorization across four roles:

| Role | Permissions |
| :--- | :--- |
| **Customer** | Browse restaurants & menus, create orders, track own orders, rate completed orders. |
| **Restaurant** | Manage own restaurant profile, manage menu items, view incoming orders, update prep status. |
| **Rider** | Toggle online/offline status, view available deliveries, accept deliveries, update live GPS location. |
| **Admin** | Full platform access, view all users/orders/restaurants, view aggregation business analytics. |

---

## 5. Database Models

### User Model (`User.js`)
- `name`, `email` (unique), `phone`, `passwordHash`, `role` (customer | restaurant | rider | admin)
- `firebaseUid` (sparse unique), `fcmTokens` (array of device registration tokens)
- `riderStatus` (ONLINE | OFFLINE | BUSY), `currentLocation` (latitude, longitude)

### Restaurant Model (`Restaurant.js`)
- `name`, `description`, `owner` (ref User), `phone`, `email`, `cuisine`, `address`, `rating`, `totalRatings`, `isOpen`

### Menu Model (`Menu.js`)
- `restaurant` (ref Restaurant), `name`, `description`, `category`, `price`, `isVeg`, `isAvailable`, `preparationTime`

### Order Model (`Order.js`)
- `customer` (ref User), `restaurant` (ref Restaurant), `items` (array with menuItem, name, quantity, price, subtotal)
- `subtotal`, `deliveryFee`, `totalAmount`, `paymentStatus` (PENDING | PAID | FAILED | REFUNDED)
- `orderStatus`:
  ```text
  PLACED → CONFIRMED → PREPARING → READY_FOR_PICKUP → PICKED_UP → OUT_FOR_DELIVERY → DELIVERED
  (Or CANCELLED)
  ```

### Delivery Model (`Delivery.js`)
- `order` (ref Order, unique), `rider` (ref User), `pickupLocation`, `deliveryLocation`
- `status`: `AVAILABLE` → `ASSIGNED` → `PICKED_UP` → `OUT_FOR_DELIVERY` → `DELIVERED`
- `currentLocation` (latitude, longitude, updatedAt)

### Rating Model (`Rating.js`)
- `customer` (ref User), `order` (ref Order, unique), `restaurant` (ref Restaurant), `rider` (ref User)
- `rating` (1–5), `comment`

---

## 6. Authentication Workflow

QuickBite supports a dual authentication architecture:
1. **Application JWT Authentication**:
   - `POST /api/auth/register` (hashes password with bcrypt)
   - `POST /api/auth/login` (validates password, issues JWT containing `{ userId, role }`)
   - Protected routes use `Authorization: Bearer <token>`
2. **Firebase Authentication (Federated)**:
   - Client authenticates with Firebase SDK (Google, Email, Phone) and receives a Firebase ID Token.
   - Client sends token to `POST /api/auth/firebase-login` or in the `x-firebase-token` header.
   - Backend verifies ID Token via Firebase Admin SDK, provisions/links user in MongoDB, and issues an application JWT.

---

## 7. Socket.io Real-Time Tracking

- **Handshake Authentication**: Clients pass JWT in `auth.token` or `Authorization` header.
- **Room Isolation**:
  - `user:<userId>`: Direct events to a specific user.
  - `role:<role>`: Broadcasts to specific roles (e.g., notifying online riders of new deliveries).
  - `order:<orderId>`: Secure room joined via `join:order`. Only the customer, restaurant owner, assigned rider, or admin can enter.
- **Real-Time Events**:
  - `order:created`: Restaurant receives instant order notification.
  - `order:status`: Emitted to order room on status changes.
  - `delivery:assigned`: Emitted when a rider accepts.
  - `delivery:location`: Rider emits live GPS coordinates (`{ deliveryId, latitude, longitude }`), broadcasted live to the customer.
  - `order:delivered`: Order completed alert.

---

## 8. Firebase Integration & Setup

The codebase strictly adheres to non-fabricated credentials. If Firebase environment variables are not supplied, Firebase features pause gracefully while allowing the rest of the REST APIs and Socket.io to run seamlessly.

To enable Firebase Admin SDK & FCM:
1. Go to [Firebase Console](https://console.firebase.google.com/) → **Project Settings** → **Service accounts**.
2. Click **Generate new private key** to download the JSON credentials.
3. Open `.env` and set:
   ```env
   FIREBASE_PROJECT_ID="your-project-id"
   FIREBASE_CLIENT_EMAIL="firebase-adminsdk-xxx@your-project-id.iam.gserviceaccount.com"
   FIREBASE_PRIVATE_KEY="-----BEGIN PRIVATE KEY-----\n...\n-----END PRIVATE KEY-----\n"
   ```

---

## 9. How to Run Locally

### Prerequisites
- Node.js (v18+)
- MongoDB running locally or a MongoDB Atlas URI

### Step 1: Clone & Configure Environment
```bash
cp .env.example .env
```
Open `.env` and configure:
```env
PORT=5000
NODE_ENV=development
MONGODB_URI=mongodb://localhost:27017/quickbite
JWT_SECRET=super_secret_jwt_key_quickbite_2026
JWT_EXPIRES_IN=7d
CORS_ORIGIN=http://localhost:3000
```

### Step 2: Install Dependencies
```bash
npm install
```

### Step 3: Seed Database (Demo Data)
```bash
npm run seed
```
This populates sample restaurants (Spice Villa, Pizza Paradiso), menus, riders, customers, and an admin.

### Step 4: Start the Server
For development with hot-reload:
```bash
npm run dev
```
For production:
```bash
npm start
```

The server will be available at:
- **API Base URL**: `http://localhost:5000/api`
- **Health Check**: `http://localhost:5000/api/health`
- **Interactive Swagger Docs**: `http://localhost:5000/api-docs`

---

## 10. Database Seeding & Demo Credentials

When running `npm run seed`, the following test accounts are generated (all with password `Password@123`):

| Role | Email | Description |
| :--- | :--- | :--- |
| **Admin** | `admin@quickbite.com` | Full platform control & analytics |
| **Restaurant** | `sanjeev@spicevilla.com` | Owner of "Spice Villa" |
| **Restaurant** | `marco@pizzaparadiso.com` | Owner of "Pizza Paradiso" |
| **Customer** | `customer@quickbite.com` | Primary test customer |
| **Customer** | `priya@quickbite.com` | Secondary test customer |
| **Rider** | `rider@quickbite.com` | Available online delivery rider |
| **Rider** | `rahul.rider@quickbite.com` | Available online delivery rider |

---

## 11. Running Tests

QuickBite includes a comprehensive integration test suite using **Jest** and an isolated **in-memory MongoDB database**:
```bash
npm test
```
The test suite validates:
- User registration, login, duplicate email prevention, and password hashing.
- Role-based authorization barriers across all 4 roles.
- Menu CRUD and restaurant owner permissions.
- Order creation, price calculation, and state machine transition validation.
- Atomic delivery acceptance and double-acceptance conflict prevention.
- Delivery ratings and restaurant score aggregation.

---

## 12. API Documentation (Swagger)

Open your browser and visit:
```text
http://localhost:5000/api-docs
```
Explore, test, and view schemas for all endpoints with interactive request payloads and response models.

---

## 13. Postman Collection

Import `docs/quickbite_postman_collection.json` into Postman.
The collection is structured into 8 folders:
- **Auth**: Register, Login (auto-sets `{{token}}` variable), Profile
- **Restaurants**: List restaurants, view details
- **Menus**: List menus with filters
- **Orders**: Place order, list orders, update status
- **Deliveries**: Available deliveries, atomic accept, update status
- **Riders**: View online riders, update availability
- **Admin**: Aggregation reports & analytics
- **Ratings**: Submit rating for completed order

---

## 14. Deployment

### Render / Railway / Heroku
The server automatically detects the port assigned by host environments:
```javascript
const PORT = process.env.PORT || 5000;
```

**Steps to Deploy:**
1. Connect repository to your cloud provider (Render / Railway).
2. Set Build Command: `npm install`
3. Set Start Command: `npm start`
4. Add Environment Variables in provider dashboard:
   - `NODE_ENV=production`
   - `MONGODB_URI=<your-mongodb-atlas-uri>`
   - `JWT_SECRET=<your-strong-secret>`
   - `FIREBASE_PROJECT_ID=...`
   - `FIREBASE_CLIENT_EMAIL=...`
   - `FIREBASE_PRIVATE_KEY=...`

<!-- uc-footer:start -->

---

<p align="center"><a href="../README.md">← All projects</a> · <a href="../../README.md">University Chronicles</a> · Made by <a href="https://github.com/ZoroDev0">Zoro</a></p>

<!-- uc-footer:end -->
