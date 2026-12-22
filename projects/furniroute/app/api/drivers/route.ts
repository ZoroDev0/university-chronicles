import { NextResponse } from 'next/server';
import { sql } from '../../../lib/db/neon';
import { getServerAuth } from '../../../lib/auth/serverAuth';

export async function GET() {
  try {
    const auth = await getServerAuth();
    if (!auth.authenticated) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const drivers = await sql`
      SELECT 
        d.id, d.name, d.phone, d.license_number as "licenseNumber",
        d.status, d.assigned_vehicle_id as "assignedVehicleId",
        d.rating, d.total_completed_routes as "totalCompletedRoutes",
        v.plate_number as "assignedVehicleCode"
      FROM drivers d
      LEFT JOIN vehicles v ON d.assigned_vehicle_id = v.id
      ORDER BY d.name ASC;
    `;

    return NextResponse.json({ drivers });
  } catch (error: any) {
    console.error('Error fetching drivers:', error);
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
    const { id, status, assignedVehicleId } = body;

    if (!id) {
      return NextResponse.json({ error: 'Driver ID required' }, { status: 400 });
    }

    const updated = await sql`
      UPDATE drivers
      SET 
        status = COALESCE(${status}, status),
        assigned_vehicle_id = COALESCE(${assignedVehicleId}, assigned_vehicle_id)
      WHERE id = ${id}
      RETURNING *;
    `;

    return NextResponse.json({ success: true, driver: updated[0] });
  } catch (error: any) {
    console.error('Error updating driver:', error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
