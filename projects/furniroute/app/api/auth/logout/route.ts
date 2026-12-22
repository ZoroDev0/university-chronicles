import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import { sql } from '../../../../lib/db/neon';

export async function POST() {
  try {
    const cookieStore = await cookies();
    const token = cookieStore.get('furniroute_session')?.value;

    if (token) {
      // Invalidate session in database
      await sql`DELETE FROM sessions WHERE token = ${token};`;
      cookieStore.delete('furniroute_session');
    }

    return NextResponse.json({ success: true });
  } catch (error: any) {
    console.error('Logout error:', error);
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
