const { neon } = require('@neondatabase/serverless');
const bcrypt = require('bcryptjs');

const connectionString = process.env.DATABASE_URL;

if (!connectionString) {
  console.error('DATABASE_URL environment variable is missing.');
  process.exit(1);
}

const sql = neon(connectionString);

async function main() {
  console.log('===> Hardening & Seeding FurniRoute Production Tables in Neon PostgreSQL...');

  try {
    // 1. SEED USERS WITH HASHED PASSWORDS
    console.log('1. Seeding demo accounts with bcrypt password hashes...');
    const demoUsers = [
      {
        id: 'usr_owner_1',
        name: 'Vikram Singhania',
        username: 'owner',
        email: 'owner@furniroute.local',
        password: 'Furni@2026Owner',
        role: 'OWNER',
        phone: '+91 98200 11001',
      },
      {
        id: 'usr_ops_1',
        name: 'Priya Deshmukh',
        username: 'operations',
        email: 'ops@furniroute.local',
        password: 'Furni@2026Ops',
        role: 'OPERATIONS',
        phone: '+91 98200 22002',
      },
      {
        id: 'usr_shop_1',
        name: 'Rajesh Sharma',
        username: 'shopadmin',
        email: 'shop@furniroute.local',
        password: 'Furni@2026Shop',
        role: 'SHOP_ADMIN',
        shop_id: 'shp_royal',
        phone: '+91 98200 33003',
      },
      {
        id: 'usr_driver_1',
        name: 'Sanjay Yadav',
        username: 'driver',
        email: 'driver@furniroute.local',
        password: 'Furni@2026Driver',
        role: 'DRIVER',
        phone: '+91 98201 11223',
      },
      {
        id: 'usr_fin_1',
        name: 'Ananya Mehta',
        username: 'finance',
        email: 'finance@furniroute.local',
        password: 'Furni@2026Finance',
        role: 'FINANCE',
        phone: '+91 98200 55005',
      },
    ];

    for (const u of demoUsers) {
      const hash = bcrypt.hashSync(u.password, 10);
      await sql`
        INSERT INTO users (id, name, username, email, password_hash, role, shop_id, phone, is_active)
        VALUES (${u.id}, ${u.name}, ${u.username}, ${u.email}, ${hash}, ${u.role}, ${u.shop_id || null}, ${u.phone}, true)
        ON CONFLICT (email) DO UPDATE 
        SET password_hash = ${hash}, role = ${u.role}, username = ${u.username}, name = ${u.name}, updated_at = NOW();
      `;
      console.log(`  ✓ User ready: ${u.username} (${u.role}) -> ${u.email}`);
    }

    // 2. SEED SHOPS
    console.log('2. Seeding shops...');
    await sql`
      INSERT INTO shops (id, name, cluster, address, phone, email, status, active_deliveries_count, total_monthly_spend)
      VALUES 
        ('shp_royal', 'Royal Furniture Gallery', 'Turbhe MIDC', 'Plot 44, MIDC Commercial Zone, Turbhe, Navi Mumbai', '+91 98200 44001', 'orders@royalfurniture.com', 'ACTIVE', 4, 38400),
        ('shp_urban', 'Urban Living Concepts', 'Vashi Sector 17', 'Shop 12-14, Galleria Plaza, Sector 17, Vashi', '+91 98200 44002', 'logistics@urbanliving.in', 'ACTIVE', 3, 26000),
        ('shp_teak', 'HomeCraft Teak Studio', 'Nerul West', 'Opp. Seawoods Grand Central, Sector 20, Nerul', '+91 98200 44003', 'support@homecraftteak.com', 'ACTIVE', 2, 18200),
        ('shp_wood', 'Wood & Co. Artisans', 'Kharghar Sector 12', 'Shop 5, Crystal Court, Kharghar', '+91 98200 44004', 'hello@woodandco.in', 'ACTIVE', 1, 13000)
      ON CONFLICT (id) DO UPDATE SET name = EXCLUDED.name, cluster = EXCLUDED.cluster, status = EXCLUDED.status;
    `;

    // 3. SEED VEHICLES
    console.log('3. Seeding vehicles...');
    await sql`
      INSERT INTO vehicles (id, plate_number, type, capacity_orders, status, current_hub, fixed_daily_cost, current_driver_id)
      VALUES
        ('veh_14ft_1', 'MH-43-BP-8812', '14ft_container', 8, 'EN_ROUTE', 'Turbhe MIDC Hub', 3200, 'drv_1'),
        ('veh_14ft_2', 'MH-43-BP-8814', '14ft_container', 8, 'LOADING', 'Turbhe MIDC Hub', 3200, 'drv_2'),
        ('veh_14ft_3', 'MH-43-BP-9022', '14ft_container', 8, 'AVAILABLE', 'Turbhe MIDC Hub', 3200, 'drv_3')
      ON CONFLICT (id) DO UPDATE SET plate_number = EXCLUDED.plate_number, status = EXCLUDED.status;
    `;

    // 4. SEED DRIVERS
    console.log('4. Seeding drivers...');
    await sql`
      INSERT INTO drivers (id, name, phone, license_number, status, assigned_vehicle_id, rating, total_completed_routes)
      VALUES
        ('drv_1', 'Sanjay Yadav', '+91 98201 11223', 'MH-43-2018-009941', 'ON_DELIVERY', 'veh_14ft_1', 4.9, 142),
        ('drv_2', 'Ramesh Powar', '+91 98201 22334', 'MH-43-2019-011244', 'LOADING', 'veh_14ft_2', 4.8, 98),
        ('drv_3', 'Imran Khan', '+91 98201 33445', 'MH-43-2021-004812', 'AVAILABLE', 'veh_14ft_3', 4.95, 176)
      ON CONFLICT (id) DO UPDATE SET name = EXCLUDED.name, status = EXCLUDED.status;
    `;

    // 5. SEED DRIVER ATTENDANCE
    console.log('5. Seeding driver attendance...');
    await sql`
      INSERT INTO driver_attendance (id, driver_id, driver_name, date, status, check_in_time, shift, vehicle_id)
      VALUES
        ('att_01', 'drv_1', 'Sanjay Yadav', CURRENT_DATE, 'ON_ROUTE', NOW() - INTERVAL '3 hours', 'DAY', 'veh_14ft_1'),
        ('att_02', 'drv_2', 'Ramesh Powar', CURRENT_DATE, 'PRESENT', NOW() - INTERVAL '2 hours', 'DAY', 'veh_14ft_2'),
        ('att_03', 'drv_3', 'Imran Khan', CURRENT_DATE, 'PRESENT', NOW() - INTERVAL '1 hour', 'DAY', 'veh_14ft_3')
      ON CONFLICT (id) DO UPDATE SET status = EXCLUDED.status;
    `;

    // 6. SEED PRICING RULES
    console.log('6. Seeding pricing rules...');
    await sql`
      INSERT INTO pricing_rules (id, corridor, standard_flat_rate, fixed_truck_daily_cost, break_even_units, max_capacity_units, is_active)
      VALUES
        ('pr_sion_panvel', 'Sion-Panvel Highway', 650, 3200, 5, 8, true),
        ('pr_extended_panvel', 'Extended Panvel', 750, 3500, 5, 8, true),
        ('pr_suburban', 'Central Suburban Spine', 700, 3400, 5, 8, true)
      ON CONFLICT (id) DO UPDATE SET standard_flat_rate = EXCLUDED.standard_flat_rate, fixed_truck_daily_cost = EXCLUDED.fixed_truck_daily_cost;
    `;

    // 7. SEED SUBSCRIPTIONS
    console.log('7. Seeding subscriptions...');
    await sql`
      INSERT INTO subscriptions (id, shop_id, shop_name, plan_name, tier, base_fee, rate_per_delivery, monthly_committed_volume, discount_percentage, status, billing_cycle)
      VALUES
        ('sub_01', 'shp_royal', 'Royal Furniture Gallery', 'Sion-Panvel High-Volume Tier', 'ENTERPRISE', 0, 650, 40, 10, 'ACTIVE', 'MONTHLY'),
        ('sub_02', 'shp_urban', 'Urban Living Concepts', 'Navi Mumbai Retail Partner', 'GROWTH', 0, 650, 25, 5, 'ACTIVE', 'MONTHLY'),
        ('sub_03', 'shp_teak', 'HomeCraft Teak Studio', 'Flexible Showroom Tier', 'GROWTH', 0, 650, 15, 0, 'ACTIVE', 'MONTHLY'),
        ('sub_04', 'shp_wood', 'Wood & Co. Artisans', 'Artisan Starter Tier', 'STARTER', 0, 650, 10, 0, 'ACTIVE', 'MONTHLY')
      ON CONFLICT (id) DO UPDATE SET plan_name = EXCLUDED.plan_name, status = EXCLUDED.status;
    `;

    // 8. SEED ORDERS
    console.log('8. Seeding orders...');
    const initialOrders = [
      {
        id: 'ord_101',
        tracking_code: 'TRK-84920',
        shop_id: 'shp_royal',
        shop_name: 'Royal Furniture Gallery',
        customer_name: 'Aditya Sen',
        customer_phone: '+91 98201 99101',
        delivery_address: 'Flat 1402, Highland Park, Sector 20, Kharghar, Navi Mumbai 410210',
        corridor: 'Sion-Panvel Highway',
        destination_zone: 'Kharghar',
        items: JSON.stringify([{ name: '3-Seater Fabric Sofa', size: 'MEDIUM', units: 1, fragile: true }]),
        total_units: 1,
        status: 'DISPATCHED',
        delivery_window: 'MORNING_9_1',
        assigned_route_id: 'rt_panvel_01',
      },
      {
        id: 'ord_102',
        tracking_code: 'TRK-84921',
        shop_id: 'shp_royal',
        shop_name: 'Royal Furniture Gallery',
        customer_name: 'Sunita Rao',
        customer_phone: '+91 98201 99102',
        delivery_address: 'Bungalow 4, Artist Village, Sector 8, CBD Belapur, Navi Mumbai 400614',
        corridor: 'Sion-Panvel Highway',
        destination_zone: 'Belapur',
        items: JSON.stringify([{ name: '6-Seater Solid Teak Dining Table + 6 Chairs', size: 'LARGE', units: 2, fragile: false }]),
        total_units: 2,
        status: 'DISPATCHED',
        delivery_window: 'MORNING_9_1',
        assigned_route_id: 'rt_panvel_01',
      },
      {
        id: 'ord_103',
        tracking_code: 'TRK-84922',
        shop_id: 'shp_urban',
        shop_name: 'Urban Living Concepts',
        customer_name: 'Manish Patil',
        customer_phone: '+91 98201 99103',
        delivery_address: 'Flat 904, Seawoods Palm Beach Residency, Sector 54, Nerul, Navi Mumbai 400706',
        corridor: 'Sion-Panvel Highway',
        destination_zone: 'Nerul',
        items: JSON.stringify([{ name: 'Queen Size Hydraulic Bed with Storage', size: 'LARGE', units: 2, fragile: false }]),
        total_units: 2,
        status: 'DISPATCHED',
        delivery_window: 'MORNING_9_1',
        assigned_route_id: 'rt_panvel_01',
      },
      {
        id: 'ord_104',
        tracking_code: 'TRK-84923',
        shop_id: 'shp_urban',
        shop_name: 'Urban Living Concepts',
        customer_name: 'Kavita Joshi',
        customer_phone: '+91 98201 99104',
        delivery_address: 'Flat 302, Sai Sansar, Sector 19, Seawoods, Navi Mumbai 400706',
        corridor: 'Sion-Panvel Highway',
        destination_zone: 'Seawoods',
        items: JSON.stringify([{ name: 'Ergonomic Desk & Executive Mesh Chair', size: 'MEDIUM', units: 1, fragile: true }]),
        total_units: 1,
        status: 'DISPATCHED',
        delivery_window: 'MORNING_9_1',
        assigned_route_id: 'rt_panvel_01',
      },
      {
        id: 'ord_105',
        tracking_code: 'TRK-84924',
        shop_id: 'shp_teak',
        shop_name: 'HomeCraft Teak Studio',
        customer_name: 'Rahul Deshmukh',
        customer_phone: '+91 98201 99105',
        delivery_address: 'B-701, Green Meadows, Sector 10, Kharghar',
        corridor: 'Sion-Panvel Highway',
        destination_zone: 'Kharghar',
        items: JSON.stringify([{ name: 'Sheesham Coffee Table', size: 'SMALL', units: 1, fragile: false }]),
        total_units: 1,
        status: 'READY_FOR_POOL',
        delivery_window: 'AFTERNOON_2_6',
      },
      {
        id: 'ord_106',
        tracking_code: 'TRK-84925',
        shop_id: 'shp_wood',
        shop_name: 'Wood & Co. Artisans',
        customer_name: 'Neha Kapoor',
        customer_phone: '+91 98201 99106',
        delivery_address: 'Rowhouse 12, NRI Complex, Seawoods',
        corridor: 'Sion-Panvel Highway',
        destination_zone: 'Seawoods',
        items: JSON.stringify([{ name: 'Console Table with Mirror', size: 'MEDIUM', units: 1, fragile: true }]),
        total_units: 1,
        status: 'READY_FOR_POOL',
        delivery_window: 'AFTERNOON_2_6',
      },
      {
        id: 'ord_107',
        tracking_code: 'TRK-84926',
        shop_id: 'shp_royal',
        shop_name: 'Royal Furniture Gallery',
        customer_name: 'Deepak Varma',
        customer_phone: '+91 98201 99107',
        delivery_address: 'A-404, Regency Park, Sector 4, Belapur',
        corridor: 'Sion-Panvel Highway',
        destination_zone: 'Belapur',
        items: JSON.stringify([{ name: 'L-Shaped Recliner Sofa', size: 'LARGE', units: 2, fragile: false }]),
        total_units: 2,
        status: 'READY_FOR_POOL',
        delivery_window: 'AFTERNOON_2_6',
      },
      {
        id: 'ord_108',
        tracking_code: 'TRK-84927',
        shop_id: 'shp_urban',
        shop_name: 'Urban Living Concepts',
        customer_name: 'Meera Nair',
        customer_phone: '+91 98201 99108',
        delivery_address: 'C-202, Palm Beach Towers, Vashi',
        corridor: 'Sion-Panvel Highway',
        destination_zone: 'Vashi',
        items: JSON.stringify([{ name: 'Accent Armchair & Ottoman', size: 'MEDIUM', units: 1, fragile: false }]),
        total_units: 1,
        status: 'READY_FOR_POOL',
        delivery_window: 'AFTERNOON_2_6',
      },
    ];

    for (const o of initialOrders) {
      await sql`
        INSERT INTO orders (
          id, tracking_code, shop_id, shop_name, customer_name, customer_phone,
          delivery_address, corridor, destination_zone, items, total_units, status,
          delivery_window, assigned_route_id, delivery_fee, shop_savings
        ) VALUES (
          ${o.id}, ${o.tracking_code}, ${o.shop_id}, ${o.shop_name}, ${o.customer_name}, ${o.customer_phone},
          ${o.delivery_address}, ${o.corridor}, ${o.destination_zone}, ${o.items}::jsonb, ${o.total_units}, ${o.status},
          ${o.delivery_window}, ${o.assigned_route_id || null}, 650, 550
        ) ON CONFLICT (id) DO UPDATE 
        SET status = EXCLUDED.status, tracking_code = EXCLUDED.tracking_code;
      `;
    }

    // 9. SEED ACTIVE ROUTE
    console.log('9. Seeding active route...');
    const stopsData = JSON.stringify([
      { stop_number: 1, order_id: 'ord_101', area: 'Kharghar', eta: '10:15 AM', status: 'COMPLETED' },
      { stop_number: 2, order_id: 'ord_102', area: 'Belapur', eta: '11:00 AM', status: 'IN_TRANSIT' },
      { stop_number: 3, order_id: 'ord_103', area: 'Nerul', eta: '11:45 AM', status: 'PENDING' },
      { stop_number: 4, order_id: 'ord_104', area: 'Seawoods', eta: '12:30 PM', status: 'PENDING' },
    ]);

    await sql`
      INSERT INTO routes (
        id, route_code, name, corridor, vehicle_id, driver_id, date, status,
        order_ids, stops, capacity_utilization, total_orders, fixed_cost, cost_per_order, total_revenue,
        estimated_distance_km, estimated_duration_mins, started_at
      ) VALUES (
        'rt_panvel_01', 'FR-RT-1024', 'Sion-Panvel South Express (Morning Run)', 'Sion-Panvel Highway',
        'veh_14ft_1', 'drv_1', CURRENT_DATE, 'IN_PROGRESS',
        '["ord_101", "ord_102", "ord_103", "ord_104"]'::jsonb,
        ${stopsData}::jsonb,
        87.5, 4, 3200, 800, 2600, 34.2, 180, NOW() - INTERVAL '2 hours'
      ) ON CONFLICT (id) DO UPDATE SET status = EXCLUDED.status, stops = EXCLUDED.stops;
    `;

    // 10. SEED PROOF OF DELIVERIES
    console.log('10. Seeding proof of deliveries...');
    await sql`
      INSERT INTO proof_of_deliveries (
        id, order_id, tracking_code, receiver_name, timestamp, signature_data, photo_url, condition_verified, notes, driver_id
      ) VALUES (
        'pod_101', 'ord_101', 'TRK-84920', 'Aditya Sen', NOW() - INTERVAL '1 hour',
        'data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg"><text y="20">Aditya Sen</text></svg>',
        '/images/sample-pod.jpg', true, 'Delivered and placed in 14th floor living room without damage.', 'drv_1'
      ) ON CONFLICT (id) DO UPDATE SET receiver_name = EXCLUDED.receiver_name;
    `;

    // 11. SEED INVOICES
    console.log('11. Seeding invoices...');
    await sql`
      INSERT INTO invoices (
        id, invoice_number, shop_id, shop_name, billing_period, total_orders,
        subtotal, savings_generated, status, due_date
      ) VALUES
        ('inv_01', 'FR-INV-2026-091', 'shp_royal', 'Royal Furniture Gallery', 'September 2026', 48, 31200, 26400, 'PAID', CURRENT_DATE - 5),
        ('inv_02', 'FR-INV-2026-102', 'shp_royal', 'Royal Furniture Gallery', 'October 2026 (MTD)', 24, 15600, 13200, 'DUE', CURRENT_DATE + 10),
        ('inv_03', 'FR-INV-2026-103', 'shp_urban', 'Urban Living Concepts', 'October 2026 (MTD)', 18, 11700, 9900, 'DUE', CURRENT_DATE + 12)
      ON CONFLICT (id) DO UPDATE SET subtotal = EXCLUDED.subtotal, status = EXCLUDED.status;
    `;

    // 12. SEED PAYMENTS
    console.log('12. Seeding payments...');
    await sql`
      INSERT INTO payments (
        id, transaction_ref, invoice_id, shop_id, shop_name, amount, payment_method, status, paid_at
      ) VALUES
        ('pay_01', 'CMS-NEFT-92817291', 'inv_01', 'shp_royal', 'Royal Furniture Gallery', 31200, 'NEFT', 'SETTLED', NOW() - INTERVAL '4 days'),
        ('pay_02', 'UPI-HDFC-88291033', 'inv_02', 'shp_royal', 'Royal Furniture Gallery', 5000, 'UPI', 'SETTLED', NOW() - INTERVAL '1 day')
      ON CONFLICT (id) DO UPDATE SET amount = EXCLUDED.amount, status = EXCLUDED.status;
    `;

    // 13. SEED NOTIFICATIONS (SCOPED)
    console.log('13. Seeding notifications...');
    await sql`
      INSERT INTO notifications (id, user_id, title, message, type, is_read, read, target_role, entity_type, entity_id, created_at)
      VALUES
        ('notif_1', 'usr_ops_1', 'Route FR-RT-1024 In Transit', 'Driver Sanjay Yadav has departed Turbhe MIDC Hub with pooled orders (87.5% capacity).', 'DISPATCH', false, false, 'OPERATIONS', 'Route', 'rt_panvel_01', NOW() - INTERVAL '2 hours'),
        ('notif_2', 'usr_ops_1', 'Consolidation Density Reached', 'Afternoon Sion-Panvel cluster has 4 orders ready for consolidation.', 'POOL', false, false, 'OPERATIONS', 'Pool', 'pool_panvel', NOW() - INTERVAL '1 hour'),
        ('notif_3', 'usr_shop_1', 'Digital POD Verified', 'Aditya Sen verified unboxed condition for 3-Seater Sofa in Kharghar with photo and signature.', 'POD', true, true, 'SHOP_ADMIN', 'Order', 'ord_101', NOW() - INTERVAL '45 mins'),
        ('notif_4', 'usr_driver_1', 'Run Sheet Assigned: FR-RT-1024', 'Your morning Sion-Panvel Highway corridor run is loaded and ready for departure.', 'ROUTE', false, false, 'DRIVER', 'Route', 'rt_panvel_01', NOW() - INTERVAL '3 hours'),
        ('notif_5', 'usr_fin_1', 'Payment Settled: ₹31,200', 'Royal Furniture Gallery settled invoice FR-INV-2026-091 via NEFT.', 'PAYMENT', false, false, 'FINANCE', 'Invoice', 'inv_01', NOW() - INTERVAL '4 days')
      ON CONFLICT (id) DO UPDATE SET title = EXCLUDED.title, message = EXCLUDED.message, is_read = EXCLUDED.is_read;
    `;

    // 14. SEED AUDIT LOGS
    console.log('14. Seeding audit logs...');
    await sql`
      INSERT INTO audit_logs (id, user_name, user_role, actor_name, actor_role, action, entity, entity_id, metadata)
      VALUES
        ('aud_1', 'Priya Deshmukh', 'OPERATIONS', 'Priya Deshmukh', 'OPERATIONS', 'ROUTE_DISPATCHED', 'Route', 'rt_panvel_01', '{"orders": 4, "vehicle": "MH-43-BP-8812"}'::jsonb),
        ('aud_2', 'Sanjay Yadav', 'DRIVER', 'Sanjay Yadav', 'DRIVER', 'POD_RECORDED', 'Order', 'ord_101', '{"receiver": "Aditya Sen", "photos": 1}'::jsonb),
        ('aud_3', 'Rajesh Sharma', 'SHOP_ADMIN', 'Rajesh Sharma', 'SHOP_ADMIN', 'ORDER_CREATED', 'Order', 'ord_107', '{"items": "L-Shaped Recliner Sofa", "fee": 650}'::jsonb)
      ON CONFLICT (id) DO UPDATE SET action = EXCLUDED.action;
    `;

    console.log('======================================================');
    console.log('FURNIROUTE PRODUCTION SEEDING COMPLETED SUCCESSFULLY');
    console.log('======================================================');
  } catch (err) {
    console.error('Fatal Database Seed Error:', err);
    process.exit(1);
  }
}

main();
