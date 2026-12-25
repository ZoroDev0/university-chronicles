import { NextResponse } from 'next/server';
import { sql } from '../../../lib/db/neon';
import { getServerAuth } from '../../../lib/auth/serverAuth';

export async function GET() {
  try {
    const auth = await getServerAuth();
    if (!auth.authenticated || !['OWNER', 'OPERATIONS'].includes(auth.role || '')) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }
    const auditLogs = await sql`
      SELECT
        id, action, entity, entity_id as "entityId",
        COALESCE(user_name, actor_name, 'System') as "userName",
        timestamp
      FROM audit_logs
      ORDER BY timestamp DESC
      LIMIT 20;
    `;
    return NextResponse.json({ auditLogs });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
