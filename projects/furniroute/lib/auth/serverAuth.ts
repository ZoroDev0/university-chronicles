import { cookies } from 'next/headers';
import { sql } from '../db/neon';
import { User, UserRole } from '../db/schema';

export interface AuthSession {
  authenticated: boolean;
  user: User | null;
  role: UserRole | null;
}

export async function getServerAuth(): Promise<AuthSession> {
  try {
    const cookieStore = await cookies();
    const token = cookieStore.get('furniroute_session')?.value;

    if (!token) {
      return { authenticated: false, user: null, role: null };
    }

    const rows = await sql`
      SELECT 
        s.token, s.expires_at,
        u.id, u.name, u.username, u.email, u.role, u.shop_id as "shopId",
        u.phone, u.avatar_url as "avatarUrl", u.is_active as "isActive"
      FROM sessions s
      JOIN users u ON s.user_id = u.id
      WHERE s.token = ${token} AND s.expires_at > NOW()
      LIMIT 1;
    `;

    if (!rows || rows.length === 0) {
      return { authenticated: false, user: null, role: null };
    }

    const u = rows[0];
    const user: User = {
      id: u.id,
      name: u.name,
      username: u.username,
      email: u.email,
      role: u.role as UserRole,
      shopId: u.shopId || undefined,
      phone: u.phone,
      avatarUrl: u.avatarUrl || undefined,
      isActive: Boolean(u.isActive),
    };

    return {
      authenticated: true,
      user,
      role: user.role,
    };
  } catch (error) {
    console.error('Server auth exception:', error);
    return { authenticated: false, user: null, role: null };
  }
}

export function isAuthorized(role: UserRole | null | undefined, allowedRoles: UserRole[]): boolean {
  if (!role) return false;
  if (role === 'OWNER') return true; // Owner has super-admin access
  return allowedRoles.includes(role);
}
