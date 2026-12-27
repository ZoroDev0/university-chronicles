import { NextResponse } from 'next/server';
import { sql } from '../../../../lib/db/neon';
import { getServerAuth } from '../../../../lib/auth/serverAuth';
import { OrderStatusEnum } from '../../../../lib/db/schema';

// Shortens a customer's name for the public tracking page: "Rahul Sharma" -> "Rahul S."
function publicName(name: unknown): string {
  const parts = String(name || '').trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'Customer';
  return parts.length === 1 ? parts[0] : `${parts[0]} ${parts[parts.length - 1][0]}.`;
}

export async function GET(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const auth = await getServerAuth();

    // Visitors without a session may only look an order up by its tracking code
    // (the public tracking page). Internal ids are for signed-in staff.
    const rows = auth.authenticated
      ? await sql`
      SELECT 
        id, tracking_code as "trackingCode", shop_id as "shopId", shop_name as "shopName",
        customer_name as "customerName", customer_phone as "customerPhone",
        delivery_address as "deliveryAddress", corridor, destination_zone as "destinationArea",
        items, total_units as "totalUnits", status, delivery_window as "deliveryWindow",
        preferred_delivery_date as "preferredDeliveryDate", assigned_route_id as "assignedRouteId",
        delivery_fee as "deliveryFee", shop_savings as "shopSavings", notes,
        created_at as "createdAt", updated_at as "updatedAt"
      FROM orders
      WHERE id = ${id} OR tracking_code = ${id}
      LIMIT 1;
    `
      : await sql`
      SELECT 
        tracking_code as "trackingCode", shop_name as "shopName",
        customer_name as "customerName", corridor, destination_zone as "destinationArea",
        items, total_units as "totalUnits", status, delivery_window as "deliveryWindow",
        preferred_delivery_date as "preferredDeliveryDate", created_at as "createdAt", updated_at as "updatedAt"
      FROM orders
      WHERE tracking_code = ${id}
      LIMIT 1;
    `;

    if (!rows || rows.length === 0) {
      return NextResponse.json({ error: 'Order not found' }, { status: 404 });
    }

    const o = rows[0];

    // Shop accounts only see their own shop's orders.
    if (
      auth.authenticated &&
      (auth.role === 'SHOP_ADMIN' || auth.role === 'SHOP_STAFF') &&
      o.shopId !== auth.user?.shopId
    ) {
      return NextResponse.json({ error: 'Order not found' }, { status: 404 });
    }

    const items = typeof o.items === 'string' ? JSON.parse(o.items) : (o.items || []);

    if (!auth.authenticated) {
      // Public view: no phone number, no street address, no prices or internal notes.
      const area = [o.destinationArea, o.corridor].filter(Boolean).join(', ');
      return NextResponse.json({
        order: {
          trackingCode: o.trackingCode,
          shopName: o.shopName,
          customerName: publicName(o.customerName),
          deliveryAddress: area || 'Delivery area on file',
          destinationArea: o.destinationArea,
          corridor: o.corridor,
          items,
          totalUnits: Number(o.totalUnits || 1),
          status: o.status,
          deliveryWindow: o.deliveryWindow,
          preferredDeliveryDate: o.preferredDeliveryDate,
          createdAt: o.createdAt,
          updatedAt: o.updatedAt,
        },
      });
    }

    const order = {
      ...o,
      items,
      deliveryFee: Number(o.deliveryFee || 650),
      shopSavings: Number(o.shopSavings || 550),
      totalUnits: Number(o.totalUnits || 1),
    };

    return NextResponse.json({ order });
  } catch (error: any) {
    console.error('Error fetching order:', error);
    return NextResponse.json({ error: 'Could not load the order' }, { status: 500 });
  }
}

export async function PATCH(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const auth = await getServerAuth();
    if (!auth.authenticated || !['OWNER', 'OPERATIONS'].includes(auth.role || '')) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    const { id } = await params;
    const body = await req.json();
    const status = body?.status ?? null;
    const assignedRouteId = body?.assignedRouteId ?? null;

    if (status !== null && !OrderStatusEnum.safeParse(status).success) {
      return NextResponse.json({ error: 'Unknown order status' }, { status: 400 });
    }
    if (assignedRouteId !== null && typeof assignedRouteId !== 'string') {
      return NextResponse.json({ error: 'assignedRouteId must be a string' }, { status: 400 });
    }

    const result = await sql`
      UPDATE orders
      SET 
        status = COALESCE(${status}, status),
        assigned_route_id = COALESCE(${assignedRouteId}, assigned_route_id),
        updated_at = NOW()
      WHERE id = ${id} OR tracking_code = ${id}
      RETURNING *;
    `;

    if (!result || result.length === 0) {
      return NextResponse.json({ error: 'Order not found' }, { status: 404 });
    }

    return NextResponse.json({ success: true, order: result[0] });
  } catch (error: any) {
    console.error('Error updating order:', error);
    return NextResponse.json({ error: 'Could not update the order' }, { status: 500 });
  }
}
