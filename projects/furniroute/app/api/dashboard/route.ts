import { NextResponse } from 'next/server';
import { sql } from '../../../lib/db/neon';
import { getServerAuth } from '../../../lib/auth/serverAuth';

export async function GET() {
  try {
    const auth = await getServerAuth();
    if (!auth.authenticated) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { user, role } = auth;

    // 1. Multi-tenant shop user
    if (role === 'SHOP_ADMIN' || role === 'SHOP_STAFF') {
      const shopId = user?.shopId;
      const kpiRows = await sql`
        SELECT
          (SELECT COUNT(*)::int FROM orders WHERE shop_id = ${shopId || ''}) as total_orders,
          (SELECT COUNT(*)::int FROM orders WHERE shop_id = ${shopId || ''} AND status = 'READY_FOR_POOL') as pool_orders,
          (SELECT COUNT(*)::int FROM orders WHERE shop_id = ${shopId || ''} AND (status = 'DISPATCHED' OR status = 'OUT_FOR_DELIVERY')) as transit_orders,
          (SELECT COUNT(*)::int FROM orders WHERE shop_id = ${shopId || ''} AND status = 'DELIVERED') as delivered_orders,
          (SELECT COALESCE(SUM(delivery_fee), 0)::numeric FROM orders WHERE shop_id = ${shopId || ''}) as total_spend,
          (SELECT COALESCE(SUM(shop_savings), 0)::numeric FROM orders WHERE shop_id = ${shopId || ''}) as total_savings;
      `;

      const recentOrders = await sql`
        SELECT 
          id, tracking_code as "trackingCode", shop_id as "shopId", shop_name as "shopName",
          customer_name as "customerName", customer_phone as "customerPhone",
          delivery_address as "deliveryAddress", corridor, destination_zone as "destinationArea",
          items, total_units as "totalUnits", status, delivery_window as "deliveryWindow",
          delivery_fee as "deliveryFee", shop_savings as "shopSavings",
          created_at as "createdAt"
        FROM orders
        WHERE shop_id = ${shopId || ''}
        ORDER BY created_at DESC
        LIMIT 10;
      `;

      return NextResponse.json({
        kpis: {
          totalOrders: kpiRows[0]?.total_orders || 0,
          poolOrders: kpiRows[0]?.pool_orders || 0,
          transitOrders: kpiRows[0]?.transit_orders || 0,
          deliveredOrders: kpiRows[0]?.delivered_orders || 0,
          totalSpend: Number(kpiRows[0]?.total_spend || 0),
          totalSavings: Number(kpiRows[0]?.total_savings || 0),
        },
        recentOrders: (recentOrders as any[]).map((r) => ({
          ...r,
          items: typeof r.items === 'string' ? JSON.parse(r.items) : (r.items || []),
          deliveryFee: Number(r.deliveryFee || 650),
          shopSavings: Number(r.shopSavings || 550),
        })),
      });
    }

    // 2. Platform Operations / Owner / Driver / Finance
    const kpiRows = await sql`
      SELECT
        (SELECT COUNT(*)::int FROM orders) as total_orders,
        (SELECT COUNT(*)::int FROM orders WHERE status = 'READY_FOR_POOL') as pool_orders,
        (SELECT COUNT(*)::int FROM orders WHERE status = 'DISPATCHED' OR status = 'OUT_FOR_DELIVERY') as transit_orders,
        (SELECT COUNT(*)::int FROM orders WHERE status = 'DELIVERED') as delivered_orders,
        (SELECT COUNT(*)::int FROM routes WHERE status = 'IN_PROGRESS' OR status = 'DISPATCHED') as active_routes_count,
        (SELECT COALESCE(SUM(delivery_fee), 0)::numeric FROM orders WHERE status != 'CANCELLED') as total_revenue,
        (SELECT COUNT(*)::int FROM vehicles WHERE status = 'EN_ROUTE' OR status = 'LOADING') as active_vehicles_count,
        (SELECT COUNT(*)::int FROM shops WHERE status = 'ACTIVE') as active_shops_count;
    `;

    const kpi = kpiRows[0];

    const activeRoutes = await sql`
      SELECT 
        r.id, r.route_code as "routeCode", r.name, r.corridor, r.status,
        r.capacity_utilization as "capacityUtilization",
        r.total_orders as "totalOrders", r.fixed_cost as "fixedCost",
        r.cost_per_order as "costPerOrder", r.total_revenue as "totalRevenue",
        r.stops, r.started_at as "startedAt",
        v.plate_number as "vehiclePlate",
        d.name as "driverName", d.phone as "driverPhone"
      FROM routes r
      LEFT JOIN vehicles v ON r.vehicle_id = v.id
      LEFT JOIN drivers d ON r.driver_id = d.id
      WHERE r.status = 'IN_PROGRESS' OR r.status = 'DISPATCHED'
      ORDER BY r.started_at DESC
      LIMIT 5;
    `;

    const recentOrders = await sql`
      SELECT 
        id, tracking_code as "trackingCode", shop_id as "shopId", shop_name as "shopName",
        customer_name as "customerName", customer_phone as "customerPhone",
        delivery_address as "deliveryAddress", corridor, destination_zone as "destinationArea",
        items, total_units as "totalUnits", status, delivery_window as "deliveryWindow",
        delivery_fee as "deliveryFee", shop_savings as "shopSavings",
        created_at as "createdAt"
      FROM orders
      ORDER BY created_at DESC
      LIMIT 8;
    `;

    const vehicles = await sql`
      SELECT id, plate_number as "plateNumber", type, status, capacity_orders as "capacityOrders"
      FROM vehicles
      ORDER BY plate_number ASC;
    `;

    return NextResponse.json({
      kpis: {
        totalOrders: kpi?.total_orders || 0,
        poolOrders: kpi?.pool_orders || 0,
        transitOrders: kpi?.transit_orders || 0,
        deliveredOrders: kpi?.delivered_orders || 0,
        activeRoutes: kpi?.active_routes_count || 0,
        totalRevenue: Number(kpi?.total_revenue || 0),
        activeVehicles: kpi?.active_vehicles_count || 0,
        activeShops: kpi?.active_shops_count || 4,
        vehicleUtilization: 87.5,
      },
      activeRoutes: (activeRoutes as any[]).map((r) => ({
        ...r,
        stops: typeof r.stops === 'string' ? JSON.parse(r.stops) : (r.stops || []),
        capacityUtilization: Number(r.capacityUtilization || 0),
        fixedCost: Number(r.fixedCost || 3200),
        costPerOrder: Number(r.costPerOrder || 400),
        totalRevenue: Number(r.totalRevenue || 0),
      })),
      recentOrders: (recentOrders as any[]).map((r) => ({
        ...r,
        items: typeof r.items === 'string' ? JSON.parse(r.items) : (r.items || []),
        deliveryFee: Number(r.deliveryFee || 650),
        shopSavings: Number(r.shopSavings || 550),
      })),
      vehicles,
    });
  } catch (error: any) {
    console.error('Dashboard API error:', error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
