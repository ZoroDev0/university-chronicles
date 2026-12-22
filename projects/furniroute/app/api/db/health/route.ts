import { NextResponse } from 'next/server';
import { sql } from '../../../../lib/db/neon';

export async function GET() {
  try {
    const result = await sql`
      SELECT 
        NOW() as server_time,
        (SELECT COUNT(*)::int FROM shops) as shops_count,
        (SELECT COUNT(*)::int FROM vehicles) as vehicles_count,
        (SELECT COUNT(*)::int FROM drivers) as drivers_count,
        (SELECT COUNT(*)::int FROM orders) as orders_count;
    `;

    return NextResponse.json({
      status: 'connected',
      database: 'Neon PostgreSQL',
      endpoint: 'ep-wispy-haze-b4pwb28p-pooler',
      metrics: result[0],
    });
  } catch (error: any) {
    return NextResponse.json(
      {
        status: 'error',
        message: error.message,
      },
      { status: 500 }
    );
  }
}
