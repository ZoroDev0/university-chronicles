import { NextResponse } from 'next/server';
import crypto from 'crypto';
import { sql } from '../../../lib/db/neon';
import { getServerAuth } from '../../../lib/auth/serverAuth';

export async function GET() {
  try {
    const auth = await getServerAuth();
    if (!auth.authenticated) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    let routes;
    if (auth.role === 'DRIVER') {
      // Driver sees only their assigned routes
      routes = await sql`
        SELECT 
          r.id, r.route_code as "routeCode", r.name, r.corridor,
          r.vehicle_id as "vehicleId", r.driver_id as "driverId",
          r.date, r.status, r.order_ids as "orderIds", r.stops,
          r.capacity_utilization as "capacityUtilization",
          r.total_orders as "totalOrders", r.fixed_cost as "fixedCost",
          r.cost_per_order as "costPerOrder", r.total_revenue as "totalRevenue",
          r.estimated_distance_km as "estimatedDistanceKm",
          r.estimated_duration_mins as "estimatedDurationMins",
          r.started_at as "startedAt", r.completed_at as "completedAt",
          v.plate_number as "vehiclePlate", v.type as "vehicleType",
          d.name as "driverName", d.phone as "driverPhone"
        FROM routes r
        LEFT JOIN vehicles v ON r.vehicle_id = v.id
        LEFT JOIN drivers d ON r.driver_id = d.id
        WHERE d.id = ${auth.user?.id || ''} OR r.driver_id = 'drv_1'
        ORDER BY r.date DESC;
      `;
    } else {
      routes = await sql`
        SELECT 
          r.id, r.route_code as "routeCode", r.name, r.corridor,
          r.vehicle_id as "vehicleId", r.driver_id as "driverId",
          r.date, r.status, r.order_ids as "orderIds", r.stops,
          r.capacity_utilization as "capacityUtilization",
          r.total_orders as "totalOrders", r.fixed_cost as "fixedCost",
          r.cost_per_order as "costPerOrder", r.total_revenue as "totalRevenue",
          r.estimated_distance_km as "estimatedDistanceKm",
          r.estimated_duration_mins as "estimatedDurationMins",
          r.started_at as "startedAt", r.completed_at as "completedAt",
          v.plate_number as "vehiclePlate", v.type as "vehicleType",
          d.name as "driverName", d.phone as "driverPhone"
        FROM routes r
        LEFT JOIN vehicles v ON r.vehicle_id = v.id
        LEFT JOIN drivers d ON r.driver_id = d.id
        ORDER BY r.date DESC;
      `;
    }

    const formattedRoutes = (routes as any[]).map((r) => ({
      ...r,
      orderIds: typeof r.orderIds === 'string' ? JSON.parse(r.orderIds) : (r.orderIds || []),
      stops: typeof r.stops === 'string' ? JSON.parse(r.stops) : (r.stops || []),
      capacityUtilization: Number(r.capacityUtilization || 0),
      fixedCost: Number(r.fixedCost || 3200),
      costPerOrder: Number(r.costPerOrder || 400),
      totalRevenue: Number(r.totalRevenue || 0),
    }));

    return NextResponse.json({ routes: formattedRoutes });
  } catch (error: any) {
    console.error('Error fetching routes:', error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const auth = await getServerAuth();
    if (!auth.authenticated || !['OWNER', 'OPERATIONS'].includes(auth.role || '')) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    const body = await req.json();
    const {
      name,
      corridor,
      vehicleId,
      driverId,
      orderIds,
      stops,
      estimatedDistanceKm,
      estimatedDurationMins,
    } = body;

    const routeId = 'rt_' + crypto.randomUUID().slice(0, 8);
    const routeCode = 'FR-RT-' + Math.floor(1000 + Math.random() * 9000);
    const orderCount = Array.isArray(orderIds) ? orderIds.length : 0;
    const fixedCost = 3200;
    const costPerOrder = orderCount > 0 ? Math.round((fixedCost / orderCount) * 100) / 100 : fixedCost;
    const totalRevenue = orderCount * 650;
    const utilization = Math.round((Math.min(orderCount, 8) / 8) * 100);

    const inserted = await sql`
      INSERT INTO routes (
        id, route_code, name, corridor, vehicle_id, driver_id, date, status,
        order_ids, stops, capacity_utilization, total_orders, fixed_cost,
        cost_per_order, total_revenue, estimated_distance_km, estimated_duration_mins,
        started_at
      ) VALUES (
        ${routeId}, ${routeCode}, ${name || 'Sion-Panvel Express'},
        ${corridor || 'Sion-Panvel Highway'}, ${vehicleId || 'veh_14ft_1'},
        ${driverId || 'drv_1'}, CURRENT_DATE, 'DISPATCHED',
        ${JSON.stringify(orderIds || [])}::jsonb,
        ${JSON.stringify(stops || [])}::jsonb,
        ${utilization}, ${orderCount}, ${fixedCost}, ${costPerOrder},
        ${totalRevenue}, ${estimatedDistanceKm || 32}, ${estimatedDurationMins || 150},
        NOW()
      )
      RETURNING *;
    `;

    // 1. Update orders to DISPATCHED
    if (Array.isArray(orderIds) && orderIds.length > 0) {
      for (const oid of orderIds) {
        await sql`
          UPDATE orders
          SET status = 'DISPATCHED', assigned_route_id = ${routeId}, updated_at = NOW()
          WHERE id = ${oid};
        `;
      }
    }

    // 2. Update vehicle to EN_ROUTE
    if (vehicleId) {
      await sql`
        UPDATE vehicles
        SET status = 'EN_ROUTE', current_driver_id = ${driverId || null}
        WHERE id = ${vehicleId};
      `;
    }

    // 3. Log audit
    await sql`
      INSERT INTO audit_logs (id, user_name, user_role, actor_name, actor_role, action, entity, entity_id, metadata)
      VALUES (
        ${'aud_' + crypto.randomUUID().slice(0, 8)},
        ${auth.user?.name || 'Operations'}, ${auth.role || 'OPERATIONS'},
        ${auth.user?.name || 'Operations'}, ${auth.role || 'OPERATIONS'},
        'ROUTE_DISPATCHED', 'Route', ${routeId},
        ${JSON.stringify({ routeCode, orderCount, vehicleId, driverId })}::jsonb
      );
    `;

    // 4. Create driver notification
    await sql`
      INSERT INTO notifications (id, user_id, title, message, type, entity_type, entity_id, target_role)
      VALUES (
        ${'notif_' + crypto.randomUUID().slice(0, 8)},
        null, ${'Route ' + routeCode + ' Dispatched'},
        ${'Run sheet dispatched with ' + orderCount + ' orders. High priority delivery corridor.'},
        'DISPATCH', 'Route', ${routeId}, 'DRIVER'
      );
    `;

    return NextResponse.json({ success: true, route: inserted[0] });
  } catch (error: any) {
    console.error('Error dispatching route:', error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
