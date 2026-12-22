import { sql } from '../db/neon';
import { Notification, UserRole } from '../db/schema';

export async function getScopedNotifications(
  userId?: string,
  role?: UserRole,
  shopId?: string
): Promise<Notification[]> {
  try {
    let rows;
    if (userId) {
      rows = await sql`
        SELECT id, user_id as "userId", title, message, type,
               entity_type as "entityType", entity_id as "entityId",
               COALESCE(is_read, read, false) as "isRead",
               target_role as "targetRole", created_at as "createdAt", read_at as "readAt"
        FROM notifications
        WHERE user_id = ${userId} OR target_role = ${role || ''} OR target_role IS NULL
        ORDER BY created_at DESC
        LIMIT 30;
      `;
    } else if (role) {
      rows = await sql`
        SELECT id, user_id as "userId", title, message, type,
               entity_type as "entityType", entity_id as "entityId",
               COALESCE(is_read, read, false) as "isRead",
               target_role as "targetRole", created_at as "createdAt", read_at as "readAt"
        FROM notifications
        WHERE target_role = ${role} OR target_role IS NULL
        ORDER BY created_at DESC
        LIMIT 30;
      `;
    } else {
      rows = await sql`
        SELECT id, user_id as "userId", title, message, type,
               entity_type as "entityType", entity_id as "entityId",
               COALESCE(is_read, read, false) as "isRead",
               target_role as "targetRole", created_at as "createdAt", read_at as "readAt"
        FROM notifications
        ORDER BY created_at DESC
        LIMIT 30;
      `;
    }

    return (rows as any[]).map((r) => ({
      ...r,
      read: r.isRead,
    }));
  } catch (err) {
    console.error('Error fetching notifications:', err);
    return [];
  }
}

export async function markNotificationAsRead(id: string): Promise<boolean> {
  try {
    await sql`
      UPDATE notifications
      SET is_read = true, read = true, read_at = NOW()
      WHERE id = ${id};
    `;
    return true;
  } catch (err) {
    console.error('Error marking notification read:', err);
    return false;
  }
}

export async function markAllNotificationsAsRead(userId?: string, role?: UserRole): Promise<boolean> {
  try {
    if (userId) {
      await sql`
        UPDATE notifications
        SET is_read = true, read = true, read_at = NOW()
        WHERE user_id = ${userId} OR target_role = ${role || ''};
      `;
    } else if (role) {
      await sql`
        UPDATE notifications
        SET is_read = true, read = true, read_at = NOW()
        WHERE target_role = ${role};
      `;
    } else {
      await sql`
        UPDATE notifications
        SET is_read = true, read = true, read_at = NOW();
      `;
    }
    return true;
  } catch (err) {
    console.error('Error marking all notifications read:', err);
    return false;
  }
}
