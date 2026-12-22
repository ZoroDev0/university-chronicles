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
          p.id, p.transaction_ref as "transactionRef",
          p.invoice_id as "invoiceId", p.shop_id as "shopId",
          p.shop_name as "shopName", p.amount,
          p.payment_method as "paymentMethod", p.status,
          p.paid_at as "paidAt", p.notes,
          i.invoice_number as "invoiceNumber"
        FROM payments p
        LEFT JOIN invoices i ON p.invoice_id = i.id
        WHERE p.shop_id = ${shopId || ''}
        ORDER BY p.paid_at DESC;
      `;
    } else {
      rows = await sql`
        SELECT 
          p.id, p.transaction_ref as "transactionRef",
          p.invoice_id as "invoiceId", p.shop_id as "shopId",
          p.shop_name as "shopName", p.amount,
          p.payment_method as "paymentMethod", p.status,
          p.paid_at as "paidAt", p.notes,
          i.invoice_number as "invoiceNumber"
        FROM payments p
        LEFT JOIN invoices i ON p.invoice_id = i.id
        ORDER BY p.paid_at DESC;
      `;
    }

    return NextResponse.json({ payments: rows });
  } catch (error: any) {
    console.error('Error fetching payments:', error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const auth = await getServerAuth();
    if (!auth.authenticated || !['OWNER', 'FINANCE', 'OPERATIONS'].includes(auth.role || '')) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    const body = await req.json();
    const { invoiceId, shopId, shopName, amount, paymentMethod, notes } = body;

    if (!amount || !shopId) {
      return NextResponse.json({ error: 'Amount and shop ID required' }, { status: 400 });
    }

    const payId = 'pay_' + crypto.randomUUID().slice(0, 8);
    const txnRef = 'CMS-' + (paymentMethod || 'NEFT') + '-' + Math.floor(10000000 + Math.random() * 90000000);

    const inserted = await sql`
      INSERT INTO payments (id, transaction_ref, invoice_id, shop_id, shop_name, amount, payment_method, status, paid_at, notes)
      VALUES (${payId}, ${txnRef}, ${invoiceId || null}, ${shopId}, ${shopName || 'Retailer'}, ${amount}, ${paymentMethod || 'NEFT'}, 'SETTLED', NOW(), ${notes || null})
      RETURNING *;
    `;

    if (invoiceId) {
      await sql`
        UPDATE invoices
        SET status = 'PAID'
        WHERE id = ${invoiceId};
      `;
    }

    return NextResponse.json({ success: true, payment: inserted[0] });
  } catch (error: any) {
    console.error('Error recording payment:', error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
