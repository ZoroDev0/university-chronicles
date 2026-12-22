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
    const id = searchParams.get('id');

    // If shop user, scope to their shop only
    if (auth.role === 'SHOP_ADMIN' || auth.role === 'SHOP_STAFF') {
      const shopId = auth.user?.shopId;
      if (!shopId) {
        return NextResponse.json({ shops: [] });
      }
      const shops = await sql`
        SELECT 
          id, name, cluster, address, phone, email,
          status, active_deliveries_count as "activeDeliveriesCount",
          total_monthly_spend as "totalMonthlySpend",
          created_at as "createdAt"
        FROM shops
        WHERE id = ${shopId};
      `;
      return NextResponse.json({ shops });
    }

    if (id) {
      const shops = await sql`
        SELECT 
          id, name, cluster, address, phone, email,
          status, active_deliveries_count as "activeDeliveriesCount",
          total_monthly_spend as "totalMonthlySpend",
          created_at as "createdAt"
        FROM shops
        WHERE id = ${id}
        LIMIT 1;
      `;
      return NextResponse.json({ shop: shops[0] || null });
    }

    const shops = await sql`
      SELECT 
        id, name, cluster, address, phone, email,
        status, active_deliveries_count as "activeDeliveriesCount",
        total_monthly_spend as "totalMonthlySpend",
        created_at as "createdAt"
      FROM shops
      ORDER BY name ASC;
    `;

    return NextResponse.json({ shops });
  } catch (error: any) {
    console.error('Error fetching shops:', error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const auth = await getServerAuth();
    if (!auth.authenticated || !['OWNER', 'OPERATIONS'].includes(auth.role || '')) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    const body = await req.json();
    const { name, cluster, address, phone, email, status } = body;

    if (!name || !cluster || !address) {
      return NextResponse.json({ error: 'Missing required shop fields' }, { status: 400 });
    }

    const shopId = body.id || 'shp_' + crypto.randomUUID().slice(0, 8);

    const inserted = await sql`
      INSERT INTO shops (id, name, cluster, address, phone, email, status)
      VALUES (${shopId}, ${name}, ${cluster}, ${address}, ${phone || ''}, ${email || ''}, ${status || 'ACTIVE'})
      ON CONFLICT (id) DO UPDATE SET
        name = EXCLUDED.name,
        cluster = EXCLUDED.cluster,
        address = EXCLUDED.address,
        phone = EXCLUDED.phone,
        email = EXCLUDED.email,
        status = EXCLUDED.status
      RETURNING *;
    `;

    return NextResponse.json({ success: true, shop: inserted[0] });
  } catch (error: any) {
    console.error('Error mutating shop:', error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
