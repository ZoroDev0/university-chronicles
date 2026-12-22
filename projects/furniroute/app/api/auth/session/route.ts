import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import { sql } from '../../../../lib/db/neon';

export async function GET() {
  try {
    const cookieStore = await cookies();
    const token = cookieStore.get('furniroute_session')?.value;

    if (!token) {
      return NextResponse.json({ authenticated: false, user: null });
    }

    const sessionRows = await sql`
      SELECT s.token, s.expires_at, u.id, u.name, u.username, u.email, u.role, u.shop_id, u.phone
      FROM sessions s
      JOIN users u ON s.user_id = u.id
      WHERE s.token = ${token} AND s.expires_at > NOW()
      LIMIT 1;
    `;

    if (!sessionRows || sessionRows.length === 0) {
      return NextResponse.json({ authenticated: false, user: null });
    }

    const u = sessionRows[0];
    return NextResponse.json({
      authenticated: true,
      user: {
        id: u.id,
        name: u.name,
        username: u.username,
        email: u.email,
        role: u.role,
        shopId: u.shop_id,
        phone: u.phone,
      },
    });
  } catch (error: any) {
    console.error('Session retrieval error:', error);
    return NextResponse.json({ authenticated: false, user: null, error: error.message });
  }
}
