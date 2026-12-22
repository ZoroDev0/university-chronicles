import { NextResponse } from 'next/server';
import crypto from 'crypto';
import { sql } from '../../../lib/db/neon';
import { getServerAuth } from '../../../lib/auth/serverAuth';

export async function GET() {
  try {
    const auth = await getServerAuth();
    if (!auth.authenticated) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    let rows;
    if (auth.role === 'SHOP_ADMIN' || auth.role === 'SHOP_STAFF') {
      const shopId = auth.user?.shopId;
      rows = await sql`
        SELECT 
          id, shop_id as "shopId", shop_name as "shopName",
          plan_name as "planName", tier, base_fee as "baseFee",
          rate_per_delivery as "ratePerDelivery",
          monthly_committed_volume as "monthlyCommittedVolume",
          discount_percentage as "discountPercentage",
          status, billing_cycle as "billingCycle",
          start_date as "startDate", renewal_date as "renewalDate"
        FROM subscriptions
        WHERE shop_id = ${shopId || ''}
        ORDER BY created_at DESC;
      `;
    } else {
      rows = await sql`
        SELECT 
          id, shop_id as "shopId", shop_name as "shopName",
          plan_name as "planName", tier, base_fee as "baseFee",
          rate_per_delivery as "ratePerDelivery",
          monthly_committed_volume as "monthlyCommittedVolume",
          discount_percentage as "discountPercentage",
          status, billing_cycle as "billingCycle",
          start_date as "startDate", renewal_date as "renewalDate"
        FROM subscriptions
        ORDER BY shop_name ASC;
      `;
    }

    return NextResponse.json({ subscriptions: rows });
  } catch (error: any) {
    console.error('Error fetching subscriptions:', error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

export async function PATCH(req: Request) {
  try {
    const auth = await getServerAuth();
    if (!auth.authenticated || !['OWNER', 'OPERATIONS', 'FINANCE'].includes(auth.role || '')) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    const body = await req.json();
    const { id, tier, planName, status, monthlyCommittedVolume, discountPercentage } = body;

    if (!id) {
      return NextResponse.json({ error: 'Subscription ID required' }, { status: 400 });
    }

    const updated = await sql`
      UPDATE subscriptions
      SET 
        tier = COALESCE(${tier}, tier),
        plan_name = COALESCE(${planName}, plan_name),
        status = COALESCE(${status}, status),
        monthly_committed_volume = COALESCE(${monthlyCommittedVolume}, monthly_committed_volume),
        discount_percentage = COALESCE(${discountPercentage}, discount_percentage)
      WHERE id = ${id}
      RETURNING *;
    `;

    return NextResponse.json({ success: true, subscription: updated[0] });
  } catch (error: any) {
    console.error('Error updating subscription:', error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
