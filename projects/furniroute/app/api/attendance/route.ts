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

    const { searchParams } = new URL(req.url);
    const date = searchParams.get('date');

    let rows;
    if (date) {
      rows = await sql`
        SELECT 
          id, driver_id as "driverId", driver_name as "driverName",
          date, status, check_in_time as "checkInTime",
          check_out_time as "checkOutTime", shift, vehicle_id as "vehicleId", notes
        FROM driver_attendance
        WHERE date = ${date}::date
        ORDER BY driver_name ASC;
      `;
    } else {
      rows = await sql`
        SELECT 
          id, driver_id as "driverId", driver_name as "driverName",
          date, status, check_in_time as "checkInTime",
          check_out_time as "checkOutTime", shift, vehicle_id as "vehicleId", notes
        FROM driver_attendance
        WHERE date = CURRENT_DATE
        ORDER BY driver_name ASC;
      `;
    }

    return NextResponse.json({ attendance: rows });
  } catch (error: any) {
    console.error('Error fetching driver attendance:', error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const auth = await getServerAuth();
    if (!auth.authenticated || !['OWNER', 'OPERATIONS', 'DRIVER'].includes(auth.role || '')) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    const body = await req.json();
    const { driverId, driverName, status, shift, vehicleId, notes } = body;

    if (!driverId || !status) {
      return NextResponse.json({ error: 'Driver ID and status required' }, { status: 400 });
    }

    const id = 'att_' + crypto.randomUUID().slice(0, 8);

    const inserted = await sql`
      INSERT INTO driver_attendance (id, driver_id, driver_name, date, status, check_in_time, shift, vehicle_id, notes)
      VALUES (${id}, ${driverId}, ${driverName || 'Driver'}, CURRENT_DATE, ${status}, NOW(), ${shift || 'DAY'}, ${vehicleId || null}, ${notes || null})
      ON CONFLICT (id) DO UPDATE SET
        status = EXCLUDED.status,
        notes = EXCLUDED.notes
      RETURNING *;
    `;

    return NextResponse.json({ success: true, attendance: inserted[0] });
  } catch (error: any) {
    console.error('Error recording attendance:', error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
