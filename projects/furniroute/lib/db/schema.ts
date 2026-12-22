import { z } from 'zod';

/**
 * ============================================================================
 * FURNIROUTE RELATIONAL DATABASE SCHEMA DEFINITIONS
 * Compatible with Neon PostgreSQL and Drizzle ORM
 * ============================================================================
 */

// User Roles in the system
export const UserRoleEnum = z.enum([
  'OWNER',
  'OPERATIONS',
  'SHOP_ADMIN',
  'SHOP_STAFF',
  'DRIVER',
  'FINANCE',
]);
export type UserRole = z.infer<typeof UserRoleEnum>;

// Order Status Enum
export const OrderStatusEnum = z.enum([
  'DRAFT',
  'SUBMITTED',
  'CONFIRMED',
  'READY_FOR_POOL',
  'POOLED',
  'ROUTE_ASSIGNED',
  'DISPATCHED',
  'OUT_FOR_DELIVERY',
  'DELIVERED',
  'CANCELLED',
  'FAILED',
  'RESCHEDULED',
  'RETURNED',
]);
export type OrderStatus = z.infer<typeof OrderStatusEnum>;

// Route Status Enum
export const RouteStatusEnum = z.enum([
  'DRAFT',
  'PLANNING',
  'READY',
  'DISPATCHED',
  'IN_PROGRESS',
  'COMPLETED',
  'DELAYED',
  'CANCELLED',
]);
export type RouteStatus = z.infer<typeof RouteStatusEnum>;

// Furniture Size Category
export const FurnitureSizeEnum = z.enum(['SMALL', 'MEDIUM', 'LARGE', 'OVERSIZED']);
export type FurnitureSize = z.infer<typeof FurnitureSizeEnum>;

// Delivery Time Window
export const DeliveryWindowEnum = z.enum([
  'MORNING_9_1',   // 9:00 AM – 1:00 PM
  'AFTERNOON_2_6', // 2:00 PM – 6:00 PM
  'FLEXIBLE',
]);
export type DeliveryWindow = z.infer<typeof DeliveryWindowEnum>;

// Zod Validation Schemas for Core Entities
export const UserSchema = z.object({
  id: z.string(),
  name: z.string().min(2),
  username: z.string().optional(),
  email: z.string().email(),
  role: UserRoleEnum,
  shopId: z.string().optional().nullable(),
  phone: z.string(),
  avatarUrl: z.string().optional().nullable(),
  isActive: z.boolean().default(true),
  lastLoginAt: z.string().optional().nullable(),
  createdAt: z.string().optional(),
});
export type User = z.infer<typeof UserSchema>;

export const ShopSchema = z.object({
  id: z.string(),
  name: z.string(),
  cluster: z.string(), // e.g. Turbhe MIDC, Vashi Sector 17
  address: z.string(),
  phone: z.string(),
  email: z.string().email(),
  status: z.enum(['ACTIVE', 'PAUSED', 'SUSPENDED']).default('ACTIVE'),
  activeDeliveriesCount: z.number().default(0),
  totalMonthlySpend: z.number().default(0),
  createdAt: z.string().optional(),
});
export type Shop = z.infer<typeof ShopSchema>;

export const OrderItemSchema = z.object({
  id: z.string().optional(),
  name: z.string(),
  size: FurnitureSizeEnum.default('MEDIUM'),
  units: z.number().default(1), // In 14-ft capacity units (Medium = 1, Large/Oversized = 2)
  fragile: z.boolean().default(false),
  declaredValue: z.number().optional().default(0),
});
export type OrderItem = z.infer<typeof OrderItemSchema>;

export const OrderSchema = z.object({
  id: z.string(),
  orderNumber: z.string().optional(), // e.g. FR-10482
  trackingCode: z.string(), // e.g. TRK-84920
  shopId: z.string(),
  shopName: z.string(),
  customerName: z.string(),
  customerPhone: z.string(),
  destinationArea: z.string().optional(), // Kharghar, Belapur, Seawoods, Nerul, etc.
  destinationZone: z.string().optional(),
  corridor: z.string().default('Sion-Panvel Highway'),
  deliveryAddress: z.string(),
  deliveryWindow: DeliveryWindowEnum.default('FLEXIBLE'),
  preferredDeliveryDate: z.string().optional().nullable(),
  status: OrderStatusEnum.default('READY_FOR_POOL'),
  items: z.array(OrderItemSchema).default([]),
  totalUnits: z.number().default(1),
  deliveryFee: z.number().default(650), // Standard flat merchant rate ₹650
  shopSavings: z.number().default(550), // ₹1200 spot rate - ₹650 = ₹550 saved
  assignedRouteId: z.string().optional().nullable(),
  routeId: z.string().optional().nullable(),
  notes: z.string().optional().nullable(),
  createdAt: z.string().optional(),
  updatedAt: z.string().optional(),
});
export type Order = z.infer<typeof OrderSchema>;

export const VehicleSchema = z.object({
  id: z.string(),
  code: z.string().optional(), // e.g. FR-001, FR-002
  plateNumber: z.string(),
  type: z.string().default('14ft_container'),
  capacityOrders: z.number().default(8),
  fixedDailyCost: z.number().default(3200), // Fixed ₹3,200/day
  currentDriverId: z.string().optional().nullable(),
  status: z.enum(['AVAILABLE', 'LOADING', 'EN_ROUTE', 'IN_MAINTENANCE', 'ACTIVE', 'OFF_DUTY']).default('AVAILABLE'),
  currentHub: z.string().default('Turbhe MIDC Hub'),
});
export type Vehicle = z.infer<typeof VehicleSchema>;

export const DriverSchema = z.object({
  id: z.string(),
  name: z.string(),
  phone: z.string(),
  licenseNumber: z.string(),
  assignedVehicleId: z.string().optional().nullable(),
  assignedVehicleCode: z.string().optional().nullable(),
  status: z.enum(['AVAILABLE', 'LOADING', 'ON_DELIVERY', 'ON_DUTY', 'IN_TRANSIT', 'OFF_DUTY']).default('AVAILABLE'),
  activeRouteId: z.string().optional().nullable(),
  deliveriesCompletedCount: z.number().default(0),
  totalCompletedRoutes: z.number().default(0),
  rating: z.number().default(4.9),
});
export type Driver = z.infer<typeof DriverSchema>;

export const RouteStopSchema = z.object({
  stop_number: z.number().optional(),
  sequence: z.number().optional(),
  order_id: z.string().optional(),
  orderId: z.string().optional(),
  orderNumber: z.string().optional(),
  shopName: z.string().optional(),
  customerName: z.string().optional(),
  area: z.string().optional(),
  destinationArea: z.string().optional(),
  destinationAddress: z.string().optional(),
  eta: z.string().optional(),
  estimatedArrival: z.string().optional(),
  actualArrival: z.string().optional().nullable(),
  itemSummary: z.string().optional(),
  status: z.string().default('PENDING'),
});
export type RouteStop = z.infer<typeof RouteStopSchema>;

export const RouteSchema = z.object({
  id: z.string(),
  routeCode: z.string(), // e.g. FR-RT-1024
  name: z.string(),
  corridor: z.string().default('Sion-Panvel Highway'),
  vehicleId: z.string().optional().nullable(),
  driverId: z.string().optional().nullable(),
  date: z.string(),
  status: RouteStatusEnum.default('PLANNING'),
  orderIds: z.array(z.string()).default([]),
  stops: z.array(RouteStopSchema).default([]),
  capacityUtilization: z.number().default(0),
  totalOrders: z.number().default(0),
  fixedCost: z.number().default(3200),
  costPerOrder: z.number().default(400),
  totalRevenue: z.number().default(0),
  estimatedDistanceKm: z.number().default(0),
  estimatedDurationMins: z.number().default(0),
  startedAt: z.string().optional().nullable(),
  completedAt: z.string().optional().nullable(),
  createdAt: z.string().optional(),
});
export type Route = z.infer<typeof RouteSchema>;

export const ProofOfDeliverySchema = z.object({
  id: z.string(),
  orderId: z.string(),
  trackingCode: z.string(),
  receiverName: z.string(),
  timestamp: z.string().optional(),
  signatureData: z.string(),
  photoUrl: z.string().optional().default(''),
  conditionVerified: z.boolean().default(true),
  notes: z.string().optional().nullable(),
  driverId: z.string().optional().nullable(),
});
export type ProofOfDelivery = z.infer<typeof ProofOfDeliverySchema>;

export const InvoiceSchema = z.object({
  id: z.string(),
  invoiceNumber: z.string().optional(),
  shopId: z.string(),
  shopName: z.string(),
  billingPeriod: z.string(),
  totalOrders: z.number().default(0),
  subtotal: z.number().default(0),
  savingsGenerated: z.number().default(0),
  status: z.enum(['DRAFT', 'DUE', 'ISSUED', 'PAID', 'OVERDUE']).default('DUE'),
  dueDate: z.string().optional().nullable(),
  createdAt: z.string().optional(),
});
export type Invoice = z.infer<typeof InvoiceSchema>;

export const NotificationSchema = z.object({
  id: z.string(),
  userId: z.string().optional().nullable(),
  type: z.string(),
  title: z.string(),
  message: z.string(),
  entityType: z.string().optional().nullable(),
  entityId: z.string().optional().nullable(),
  isRead: z.boolean().default(false),
  read: z.boolean().default(false),
  targetRole: z.string().optional().nullable(),
  createdAt: z.string().optional(),
  readAt: z.string().optional().nullable(),
});
export type Notification = z.infer<typeof NotificationSchema>;

export const AuditLogSchema = z.object({
  id: z.string(),
  userName: z.string().optional().nullable(),
  userRole: z.string().optional().nullable(),
  actorName: z.string().optional().nullable(),
  actorRole: z.string().optional().nullable(),
  action: z.string(),
  entity: z.string(),
  entityId: z.string(),
  timestamp: z.string().optional(),
  metadata: z.record(z.string(), z.any()).optional().nullable(),
});
export type AuditLog = z.infer<typeof AuditLogSchema>;

// Pricing Rule Schema
export const PricingRuleSchema = z.object({
  id: z.string(),
  corridor: z.string(),
  standardFlatRate: z.number().default(650),
  fixedTruckDailyCost: z.number().default(3200),
  breakEvenUnits: z.number().default(5),
  maxCapacityUnits: z.number().default(8),
  isActive: z.boolean().default(true),
  createdAt: z.string().optional(),
  updatedAt: z.string().optional(),
});
export type PricingRule = z.infer<typeof PricingRuleSchema>;

// Driver Attendance Schema
export const DriverAttendanceSchema = z.object({
  id: z.string(),
  driverId: z.string(),
  driverName: z.string(),
  date: z.string(),
  status: z.enum(['PRESENT', 'ON_ROUTE', 'LEAVE', 'ABSENT']).default('PRESENT'),
  checkInTime: z.string().optional().nullable(),
  checkOutTime: z.string().optional().nullable(),
  shift: z.string().default('DAY'),
  vehicleId: z.string().optional().nullable(),
  notes: z.string().optional().nullable(),
  createdAt: z.string().optional(),
});
export type DriverAttendance = z.infer<typeof DriverAttendanceSchema>;

// Subscriptions Schema
export const SubscriptionSchema = z.object({
  id: z.string(),
  shopId: z.string(),
  shopName: z.string(),
  planName: z.string(),
  tier: z.enum(['STARTER', 'GROWTH', 'ENTERPRISE']).default('GROWTH'),
  baseFee: z.number().default(0),
  ratePerDelivery: z.number().default(650),
  monthlyCommittedVolume: z.number().default(20),
  discountPercentage: z.number().default(0),
  status: z.enum(['ACTIVE', 'PAUSED', 'EXPIRED']).default('ACTIVE'),
  billingCycle: z.enum(['MONTHLY', 'QUARTERLY', 'ANNUAL']).default('MONTHLY'),
  startDate: z.string().optional(),
  renewalDate: z.string().optional(),
  createdAt: z.string().optional(),
});
export type Subscription = z.infer<typeof SubscriptionSchema>;

// Payments Schema
export const PaymentSchema = z.object({
  id: z.string(),
  transactionRef: z.string(),
  invoiceId: z.string().optional().nullable(),
  shopId: z.string(),
  shopName: z.string(),
  amount: z.number(),
  paymentMethod: z.enum(['NEFT', 'RTGS', 'UPI', 'NET_BANKING', 'CHEQUE']).default('NEFT'),
  status: z.enum(['SETTLED', 'PROCESSING', 'FAILED']).default('SETTLED'),
  paidAt: z.string().optional(),
  notes: z.string().optional().nullable(),
  createdAt: z.string().optional(),
});
export type Payment = z.infer<typeof PaymentSchema>;
