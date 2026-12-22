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

    const { user, role } = auth;
    let notifications;

    if (role === 'OWNER') {
      // Owner sees all platform notifications except driver-specific turn-by-turn alerts
      notifications = await sql`
        SELECT 
          id, user_id as "userId", title, message, type,
          entity_type as "entityType", entity_id as "entityId",
          COALESCE(is_read, read, false) as "isRead",
          COALESCE(is_read, read, false) as read,
          target_role as "targetRole", created_at as "createdAt", read_at as "readAt"
        FROM notifications
        WHERE target_role != 'DRIVER' OR user_id = ${user?.id || ''} OR target_role IS NULL
        ORDER BY created_at DESC
        LIMIT 40;
      `;
    } else if (role === 'SHOP_ADMIN' || role === 'SHOP_STAFF') {
      // Shop user sees shop specific notifications and shop admin notifications
      notifications = await sql`
        SELECT 
          id, user_id as "userId", title, message, type,
          entity_type as "entityType", entity_id as "entityId",
          COALESCE(is_read, read, false) as "isRead",
          COALESCE(is_read, read, false) as read,
          target_role as "targetRole", created_at as "createdAt", read_at as "readAt"
        FROM notifications
        WHERE user_id = ${user?.id || ''} 
           OR target_role = 'SHOP_ADMIN' 
           OR (entity_type = 'Shop' AND entity_id = ${user?.shopId || ''})
        ORDER BY created_at DESC
        LIMIT 40;
      `;
    } else if (role === 'DRIVER') {
      // Driver sees driver notifications
      notifications = await sql`
        SELECT 
          id, user_id as "userId", title, message, type,
          entity_type as "entityType", entity_id as "entityId",
          COALESCE(is_read, read, false) as "isRead",
          COALESCE(is_read, read, false) as read,
          target_role as "targetRole", created_at as "createdAt", read_at as "readAt"
        FROM notifications
        WHERE user_id = ${user?.id || ''} OR target_role = 'DRIVER'
        ORDER BY created_at DESC
        LIMIT 40;
      `;
    } else if (role === 'FINANCE') {
      // Finance sees invoice and payment notifications
      notifications = await sql`
        SELECT 
          id, user_id as "userId", title, message, type,
          entity_type as "entityType", entity_id as "entityId",
          COALESCE(is_read, read, false) as "isRead",
          COALESCE(is_read, read, false) as read,
          target_role as "targetRole", created_at as "createdAt", read_at as "readAt"
        FROM notifications
        WHERE user_id = ${user?.id || ''} OR target_role = 'FINANCE' OR type IN ('PAYMENT', 'INVOICE')
        ORDER BY created_at DESC
        LIMIT 40;
      `;
    } else {
      // Operations: pool, dispatch, delivery, route notifications
      notifications = await sql`
        SELECT 
          id, user_id as "userId", title, message, type,
          entity_type as "entityType", entity_id as "entityId",
          COALESCE(is_read, read, false) as "isRead",
          COALESCE(is_read, read, false) as read,
          target_role as "targetRole", created_at as "createdAt", read_at as "readAt"
        FROM notifications
        WHERE user_id = ${user?.id || ''} OR target_role = 'OPERATIONS' OR target_role IS NULL
        ORDER BY created_at DESC
        LIMIT 40;
      `;
    }

    const unreadCount = (notifications as any[]).filter((n) => !n.isRead).length;

    return NextResponse.json({ notifications, unreadCount });
  } catch (error: any) {
    console.error('Error in GET /api/notifications:', error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

export async function PATCH(req: Request) {
  try {
    const auth = await getServerAuth();
    if (!auth.authenticated) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const body = await req.json().catch(() => ({}));
    const { id, all } = body;

    if (id) {
      // Mark single notification read
      await sql`
        UPDATE notifications
        SET is_read = true, read = true, read_at = NOW()
        WHERE id = ${id};
      `;
      return NextResponse.json({ success: true, updated: id });
    }

    if (all) {
      // Mark all scoped to current user/role read
      if (auth.user?.id) {
        await sql`
          UPDATE notifications
          SET is_read = true, read = true, read_at = NOW()
          WHERE user_id = ${auth.user.id} OR target_role = ${auth.role || ''};
        `;
      } else {
        await sql`
          UPDATE notifications
          SET is_read = true, read = true, read_at = NOW();
        `;
      }
      return NextResponse.json({ success: true, all: true });
    }

    return NextResponse.json({ success: true });
  } catch (error: any) {
    console.error('Error in PATCH /api/notifications:', error);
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
    const { userId, type, title, message, entityType, entityId, targetRole } = body;

    if (!title || !message) {
      return NextResponse.json({ error: 'Title and message required' }, { status: 400 });
    }

    const notifId = 'notif_' + crypto.randomUUID().slice(0, 8);

    const inserted = await sql`
      INSERT INTO notifications (id, user_id, type, title, message, entity_type, entity_id, target_role, is_read, read, created_at)
      VALUES (
        ${notifId}, ${userId || null}, ${type || 'SYSTEM'}, ${title}, ${message},
        ${entityType || null}, ${entityId || null}, ${targetRole || null},
        false, false, NOW()
      )
      RETURNING *;
    `;

    return NextResponse.json({ success: true, notification: inserted[0] });
  } catch (error: any) {
    console.error('Error creating notification:', error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
