import { Order, OrderStatus } from '../db/schema';
import { sql } from '../db/neon';

export interface OrderPoolFilters {
  corridor?: string;
  destinationArea?: string;
  deliveryWindow?: string;
  shopId?: string;
  searchQuery?: string;
}

export function isOrderEligibleForPool(order: Order): boolean {
  const disqualifiedStatuses: OrderStatus[] = [
    'ROUTE_ASSIGNED',
    'DISPATCHED',
    'OUT_FOR_DELIVERY',
    'DELIVERED',
    'CANCELLED',
    'FAILED',
    'RESCHEDULED',
    'RETURNED',
    'DRAFT',
  ];

  if (disqualifiedStatuses.includes(order.status as OrderStatus)) {
    return false;
  }

  if (order.assignedRouteId || order.routeId) {
    return false;
  }

  const eligibleStatuses: OrderStatus[] = ['READY_FOR_POOL', 'POOLED', 'CONFIRMED', 'SUBMITTED'];
  return eligibleStatuses.includes(order.status as OrderStatus);
}

export async function fetchOrdersFromDB(filters?: {
  shopId?: string;
  status?: string;
  destination?: string;
  searchQuery?: string;
}): Promise<Order[]> {
  try {
    let rows;
    if (filters?.shopId && filters.shopId !== 'ALL') {
      rows = await sql`
        SELECT 
          id, tracking_code as "trackingCode", shop_id as "shopId", shop_name as "shopName",
          customer_name as "customerName", customer_phone as "customerPhone",
          delivery_address as "deliveryAddress", corridor, destination_zone as "destinationArea",
          items, total_units as "totalUnits", status, delivery_window as "deliveryWindow",
          preferred_delivery_date as "preferredDeliveryDate", assigned_route_id as "assignedRouteId",
          delivery_fee as "deliveryFee", shop_savings as "shopSavings", notes,
          created_at as "createdAt", updated_at as "updatedAt"
        FROM orders
        WHERE shop_id = ${filters.shopId}
        ORDER BY created_at DESC;
      `;
    } else {
      rows = await sql`
        SELECT 
          id, tracking_code as "trackingCode", shop_id as "shopId", shop_name as "shopName",
          customer_name as "customerName", customer_phone as "customerPhone",
          delivery_address as "deliveryAddress", corridor, destination_zone as "destinationArea",
          items, total_units as "totalUnits", status, delivery_window as "deliveryWindow",
          preferred_delivery_date as "preferredDeliveryDate", assigned_route_id as "assignedRouteId",
          delivery_fee as "deliveryFee", shop_savings as "shopSavings", notes,
          created_at as "createdAt", updated_at as "updatedAt"
        FROM orders
        ORDER BY created_at DESC;
      `;
    }

    let orders: Order[] = (rows as any[]).map((r) => ({
      ...r,
      items: typeof r.items === 'string' ? JSON.parse(r.items) : (r.items || []),
      deliveryFee: Number(r.deliveryFee || 650),
      shopSavings: Number(r.shopSavings || 550),
      totalUnits: Number(r.totalUnits || 1),
    }));

    if (filters?.status && filters.status !== 'ALL') {
      orders = orders.filter((o) => o.status === filters.status);
    }
    if (filters?.destination && filters.destination !== 'ALL') {
      orders = orders.filter((o) => o.destinationArea?.toLowerCase() === filters.destination?.toLowerCase());
    }
    if (filters?.searchQuery && filters.searchQuery.trim()) {
      const q = filters.searchQuery.toLowerCase();
      orders = orders.filter(
        (o) =>
          o.trackingCode?.toLowerCase().includes(q) ||
          o.customerName?.toLowerCase().includes(q) ||
          o.shopName?.toLowerCase().includes(q)
      );
    }

    return orders;
  } catch (err) {
    console.error('Error fetching orders from database:', err);
    return [];
  }
}
