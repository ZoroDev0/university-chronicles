import { NextResponse } from 'next/server';
import crypto from 'crypto';
import { sql } from '../../../../lib/db/neon';
import { getServerAuth } from '../../../../lib/auth/serverAuth';

export async function GET() {
  try {
    const auth = await getServerAuth();
    if (!auth.authenticated) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }
    const isShop = auth.role === 'SHOP_ADMIN' || auth.role === 'SHOP_STAFF';
    const shopId = auth.user?.shopId || '';
    const pods = await sql`
      SELECT
        p.id, p.order_id as "orderId", p.tracking_code as "orderNumber",
        p.receiver_name as "recipientName", p.timestamp as "deliveredAt",
        p.photo_url as "photoEvidenceUrl", p.notes as "itemConditionNotes",
        COALESCE(d.name, 'Driver') as "verifiedByDriverName"
      FROM proof_of_deliveries p
      LEFT JOIN orders o ON p.order_id = o.id
      LEFT JOIN drivers d ON p.driver_id = d.id
      WHERE ${!isShop} OR o.shop_id = ${shopId}
      ORDER BY p.timestamp DESC
      LIMIT 20;
    `;
    return NextResponse.json({ pods });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const auth = await getServerAuth();
    if (!auth.authenticated || !['DRIVER', 'OPERATIONS', 'OWNER'].includes(auth.role || '')) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    const body = await req.json();
    const { orderId, trackingCode, receiverName, signatureData, photoUrl, notes, driverId } = body;

    if (!orderId || !receiverName || !signatureData) {
      return NextResponse.json(
        { error: 'Order ID, receiver name, and signature are required for POD verification.' },
        { status: 400 }
      );
    }

    const podId = 'pod_' + crypto.randomUUID().slice(0, 8);

    // 1. Insert Proof of Delivery record
    const pod = await sql`
      INSERT INTO proof_of_deliveries (
        id, order_id, tracking_code, receiver_name, signature_data,
        photo_url, condition_verified, notes, driver_id
      ) VALUES (
        ${podId},
        ${orderId},
        ${trackingCode || 'TRK-UNKNOWN'},
        ${receiverName},
        ${signatureData},
        ${photoUrl || 'https://images.unsplash.com/photo-1555041469-a586c61ea9bc?w=600&auto=format&fit=crop&q=80'},
        true,
        ${notes || 'Unboxed in living room, customer confirmed zero scuffs or defects.'},
        ${driverId || 'drv_1'}
      )
      RETURNING *;
    `;

    // 2. Mark order as DELIVERED
    await sql`
      UPDATE orders
      SET status = 'DELIVERED', updated_at = NOW()
      WHERE id = ${orderId} OR tracking_code = ${trackingCode};
    `;

    // 3. Record Audit Log
    await sql`
      INSERT INTO audit_logs (id, user_name, user_role, actor_name, actor_role, action, entity, entity_id, metadata)
      VALUES (
        ${'aud_' + crypto.randomUUID().slice(0, 8)},
        'Sanjay Yadav (Driver)',
        'DRIVER',
        'Sanjay Yadav (Driver)',
        'DRIVER',
        'POD_RECORDED',
        'Order',
        ${orderId},
        ${JSON.stringify({ receiverName, podId })}::jsonb
      );
    `;

    // 4. Record Notification
    await sql`
      INSERT INTO notifications (id, title, message, type, target_role)
      VALUES (
        ${'notif_' + crypto.randomUUID().slice(0, 8)},
        'Delivery Completed & POD Verified',
        ${'Order ' + (trackingCode || orderId) + ' was safely delivered to ' + receiverName + '.'},
        'POD',
        'SHOP_ADMIN'
      );
    `;

    return NextResponse.json({ success: true, pod: pod[0] });
  } catch (error: any) {
    console.error('POD submission error:', error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
