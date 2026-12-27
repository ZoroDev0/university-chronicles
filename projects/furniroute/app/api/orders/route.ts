import { NextResponse } from 'next/server';
import crypto from 'crypto';
import { sql } from '../../../lib/db/neon';
import { getServerAuth } from '../../../lib/auth/serverAuth';

export async function GET(req: Request) {
  try {
    const auth = await getServerAuth();
    if (!auth.authenticated) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { searchParams } = new URL(req.url);
    const status = searchParams.get('status');
    const paramShopId = searchParams.get('shopId');
    const search = searchParams.get('search');

    let effectiveShopId: string | null = null;

    // Tenant isolation: Shop users can NEVER see other shops' orders
    if (auth.role === 'SHOP_ADMIN' || auth.role === 'SHOP_STAFF') {
      effectiveShopId = auth.user?.shopId || 'NONE';
    } else if (paramShopId && paramShopId !== 'ALL') {
      effectiveShopId = paramShopId;
    }

    let rows;
    if (effectiveShopId) {
      if (status && status !== 'ALL') {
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
          WHERE shop_id = ${effectiveShopId} AND status = ${status}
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
          WHERE shop_id = ${effectiveShopId}
          ORDER BY created_at DESC;
        `;
      }
    } else {
      if (status && status !== 'ALL') {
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
          WHERE status = ${status}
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
    }

    let orders = (rows as any[]).map((r) => ({
      ...r,
      items: typeof r.items === 'string' ? JSON.parse(r.items) : (r.items || []),
      deliveryFee: Number(r.deliveryFee || 650),
      shopSavings: Number(r.shopSavings || 550),
      totalUnits: Number(r.totalUnits || 1),
    }));

    if (search && search.trim()) {
      const q = search.toLowerCase();
      orders = orders.filter(
        (o) =>
          o.trackingCode?.toLowerCase().includes(q) ||
          o.customerName?.toLowerCase().includes(q) ||
          o.shopName?.toLowerCase().includes(q) ||
          o.destinationArea?.toLowerCase().includes(q)
      );
    }

    return NextResponse.json({ orders });
  } catch (error: any) {
    console.error('Error in GET /api/orders:', error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const auth = await getServerAuth();
    if (!auth.authenticated) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const body = await req.json();
    const {
      customerName,
      customerPhone,
      deliveryAddress,
      destinationArea,
      corridor,
      deliveryWindow,
      items,
      totalUnits,
      notes,
    } = body;

    let shopId = body.shopId;
    let shopName = body.shopName;

    if (auth.role === 'SHOP_ADMIN' || auth.role === 'SHOP_STAFF') {
      shopId = auth.user?.shopId;
      const shopRow = await sql`SELECT name FROM shops WHERE id = ${shopId} LIMIT 1;`;
      shopName = shopRow[0]?.name || 'Retail Shop';
    }

    if (!customerName || !customerPhone || !deliveryAddress) {
      return NextResponse.json({ error: 'Missing mandatory customer or address details' }, { status: 400 });
    }

    const orderId = 'ord_' + crypto.randomUUID().slice(0, 8);
    // 8 random characters (no 0/O/1/I) so codes cannot be guessed to read other customers' orders.
    const CODE_CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
    const trackingCode = 'TRK-' + Array.from(crypto.randomBytes(8), (b) => CODE_CHARS[b % CODE_CHARS.length]).join('');
    const area = destinationArea || 'Kharghar';
    const corridorVal = corridor || 'Sion-Panvel Highway';
    const windowVal = deliveryWindow || 'FLEXIBLE';
    const units = totalUnits || 1;
    const fee = 650;
    const savings = 550;
    const itemsJson = JSON.stringify(items || [{ name: 'Furniture Item', size: 'MEDIUM', units: 1, fragile: false }]);

    const inserted = await sql`
      INSERT INTO orders (
        id, tracking_code, shop_id, shop_name, customer_name, customer_phone,
        delivery_address, corridor, destination_zone, items, total_units,
        status, delivery_window, delivery_fee, shop_savings, notes
      ) VALUES (
        ${orderId}, ${trackingCode}, ${shopId || 'shp_royal'}, ${shopName || 'Retailer'},
        ${customerName}, ${customerPhone}, ${deliveryAddress}, ${corridorVal},
        ${area}, ${itemsJson}::jsonb, ${units}, 'READY_FOR_POOL', ${windowVal},
        ${fee}, ${savings}, ${notes || null}
      )
      RETURNING *;
    `;

    // Log audit & create notification
    await sql`
      INSERT INTO audit_logs (id, user_name, user_role, actor_name, actor_role, action, entity, entity_id, metadata)
      VALUES (
        ${'aud_' + crypto.randomUUID().slice(0, 8)},
        ${auth.user?.name || 'System'}, ${auth.role || 'USER'},
        ${auth.user?.name || 'System'}, ${auth.role || 'USER'},
        'ORDER_CREATED', 'Order', ${orderId},
        ${JSON.stringify({ trackingCode, customerName, shopId })}::jsonb
      );
    `;

    await sql`
      INSERT INTO notifications (id, user_id, title, message, type, entity_type, entity_id, target_role)
      VALUES (
        ${'notif_' + crypto.randomUUID().slice(0, 8)},
        null, 'New Pooled Delivery Booked',
        ${'Order ' + trackingCode + ' for ' + customerName + ' added to pool by ' + (shopName || 'Retailer') + '.'},
        'POOL', 'Order', ${orderId}, 'OPERATIONS'
      );
    `;

    return NextResponse.json({ success: true, order: inserted[0] });
  } catch (error: any) {
    console.error('Error creating order:', error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
