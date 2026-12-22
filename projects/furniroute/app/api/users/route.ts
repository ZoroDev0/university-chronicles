import { NextResponse } from 'next/server';
import crypto from 'crypto';
import bcrypt from 'bcryptjs';
import { sql } from '../../../lib/db/neon';
import { getServerAuth } from '../../../lib/auth/serverAuth';

export async function GET() {
  try {
    const auth = await getServerAuth();
    if (!auth.authenticated || !['OWNER', 'OPERATIONS'].includes(auth.role || '')) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    const rows = await sql`
      SELECT 
        u.id, u.name, u.username, u.email, u.role,
        u.shop_id as "shopId", u.phone, u.avatar_url as "avatarUrl",
        u.is_active as "isActive", u.last_login_at as "lastLoginAt",
        u.created_at as "createdAt",
        s.name as "shopName"
      FROM users u
      LEFT JOIN shops s ON u.shop_id = s.id
      ORDER BY u.created_at ASC;
    `;

    return NextResponse.json({ users: rows });
  } catch (error: any) {
    console.error('Error fetching users:', error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const auth = await getServerAuth();
    if (!auth.authenticated || auth.role !== 'OWNER') {
      return NextResponse.json({ error: 'Only owners can create users' }, { status: 403 });
    }

    const body = await req.json();
    const { name, username, email, password, role, shopId, phone } = body;

    if (!name || !email || !password || !role) {
      return NextResponse.json({ error: 'Missing required user parameters' }, { status: 400 });
    }

    const userId = 'usr_' + crypto.randomUUID().slice(0, 8);
    const hash = bcrypt.hashSync(password, 10);

    const inserted = await sql`
      INSERT INTO users (id, name, username, email, password_hash, role, shop_id, phone, is_active)
      VALUES (${userId}, ${name}, ${username || email.split('@')[0]}, ${email}, ${hash}, ${role}, ${shopId || null}, ${phone || '+91 98200 00000'}, true)
      RETURNING id, name, username, email, role, shop_id, phone, is_active, created_at;
    `;

    return NextResponse.json({ success: true, user: inserted[0] });
  } catch (error: any) {
    console.error('Error creating user:', error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

export async function PATCH(req: Request) {
  try {
    const auth = await getServerAuth();
    if (!auth.authenticated || auth.role !== 'OWNER') {
      return NextResponse.json({ error: 'Only owners can modify users' }, { status: 403 });
    }

    const body = await req.json();
    const { id, isActive, role, shopId } = body;

    if (!id) {
      return NextResponse.json({ error: 'User ID is required' }, { status: 400 });
    }

    const updated = await sql`
      UPDATE users
      SET 
        is_active = COALESCE(${isActive}, is_active),
        role = COALESCE(${role}, role),
        shop_id = COALESCE(${shopId}, shop_id),
        updated_at = NOW()
      WHERE id = ${id}
      RETURNING id, name, username, email, role, shop_id, phone, is_active;
    `;

    return NextResponse.json({ success: true, user: updated[0] });
  } catch (error: any) {
    console.error('Error updating user:', error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
