import { NextResponse } from 'next/server';
import { sql } from '../../../../lib/db/neon';

export async function GET(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const rows = await sql`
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
    `;

    if (!rows || rows.length === 0) {
      return NextResponse.json({ error: 'Order not found' }, { status: 404 });
    }

    const o = rows[0];
    const order = {
      ...o,
      items: typeof o.items === 'string' ? JSON.parse(o.items) : (o.items || []),
      deliveryFee: Number(o.deliveryFee || 650),
      shopSavings: Number(o.shopSavings || 550),
      totalUnits: Number(o.totalUnits || 1),
    };

    return NextResponse.json({ order });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

export async function PATCH(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const body = await req.json();
    const { status, assignedRouteId } = body;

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
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
