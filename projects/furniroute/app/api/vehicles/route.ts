import { NextResponse } from 'next/server';
import { sql } from '../../../lib/db/neon';
import { getServerAuth } from '../../../lib/auth/serverAuth';

export async function GET() {
  try {
    const auth = await getServerAuth();
    if (!auth.authenticated) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const vehicles = await sql`
      SELECT 
        v.id, v.plate_number as "plateNumber", v.type,
        v.capacity_orders as "capacityOrders", v.status,
        v.current_hub as "currentHub", v.fixed_daily_cost as "fixedDailyCost",
        v.current_driver_id as "currentDriverId",
        d.name as "driverName", d.phone as "driverPhone"
      FROM vehicles v
      LEFT JOIN drivers d ON v.current_driver_id = d.id
      ORDER BY v.plate_number ASC;
    `;

    return NextResponse.json({ vehicles });
  } catch (error: any) {
    console.error('Error fetching vehicles:', error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

export async function PATCH(req: Request) {
  try {
    const auth = await getServerAuth();
    if (!auth.authenticated || !['OWNER', 'OPERATIONS'].includes(auth.role || '')) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    const body = await req.json();
    const { id, status, currentDriverId, currentHub } = body;

    if (!id) {
      return NextResponse.json({ error: 'Vehicle ID required' }, { status: 400 });
    }

    const updated = await sql`
      UPDATE vehicles
      SET 
        status = COALESCE(${status}, status),
        current_driver_id = COALESCE(${currentDriverId}, current_driver_id),
        current_hub = COALESCE(${currentHub}, current_hub)
      WHERE id = ${id}
      RETURNING *;
    `;

    return NextResponse.json({ success: true, vehicle: updated[0] });
  } catch (error: any) {
    console.error('Error updating vehicle:', error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
