const { neon } = require('@neondatabase/serverless');

const connectionString = process.env.DATABASE_URL;

if (!connectionString) {
  console.error('Error: DATABASE_URL environment variable is missing.');
  process.exit(1);
}

const sql = neon(connectionString);

async function migrate() {
  console.log('--- Migrating FurniRoute Schema to Neon PostgreSQL ---');

  try {
    // 1. Users table
    await sql`
      CREATE TABLE IF NOT EXISTS users (
        id VARCHAR(64) PRIMARY KEY,
        name VARCHAR(255) NOT NULL,
        username VARCHAR(100) UNIQUE,
        email VARCHAR(255) UNIQUE NOT NULL,
        password_hash VARCHAR(255),
        role VARCHAR(32) NOT NULL,
        shop_id VARCHAR(64),
        avatar_url TEXT,
        phone VARCHAR(64) NOT NULL,
        is_active BOOLEAN DEFAULT TRUE,
        last_login_at TIMESTAMPTZ,
        created_at TIMESTAMPTZ DEFAULT NOW(),
        updated_at TIMESTAMPTZ DEFAULT NOW()
      );
    `;

    // 2. Sessions table
    await sql`
      CREATE TABLE IF NOT EXISTS sessions (
        id VARCHAR(64) PRIMARY KEY,
        user_id VARCHAR(64) REFERENCES users(id) ON DELETE CASCADE,
        token VARCHAR(255) UNIQUE NOT NULL,
        expires_at TIMESTAMPTZ NOT NULL,
        created_at TIMESTAMPTZ DEFAULT NOW()
      );
    `;

    // 3. Shops table
    await sql`
      CREATE TABLE IF NOT EXISTS shops (
        id VARCHAR(64) PRIMARY KEY,
        name VARCHAR(255) NOT NULL,
        cluster VARCHAR(128) NOT NULL,
        address TEXT NOT NULL,
        phone VARCHAR(64) NOT NULL,
        email VARCHAR(255) NOT NULL,
        status VARCHAR(32) DEFAULT 'ACTIVE',
        active_deliveries_count INT DEFAULT 0,
        total_monthly_spend NUMERIC DEFAULT 0,
        created_at TIMESTAMPTZ DEFAULT NOW()
      );
    `;
    await sql`ALTER TABLE shops ADD COLUMN IF NOT EXISTS status VARCHAR(32) DEFAULT 'ACTIVE';`;

    // 4. Vehicles table
    await sql`
      CREATE TABLE IF NOT EXISTS vehicles (
        id VARCHAR(64) PRIMARY KEY,
        plate_number VARCHAR(64) NOT NULL,
        type VARCHAR(64) DEFAULT '14ft_container',
        capacity_orders INT DEFAULT 8,
        status VARCHAR(32) DEFAULT 'AVAILABLE',
        current_hub VARCHAR(128) DEFAULT 'Turbhe MIDC Hub',
        fixed_daily_cost NUMERIC DEFAULT 3200,
        current_driver_id VARCHAR(64)
      );
    `;

    // 5. Drivers table
    await sql`
      CREATE TABLE IF NOT EXISTS drivers (
        id VARCHAR(64) PRIMARY KEY,
        name VARCHAR(255) NOT NULL,
        phone VARCHAR(64) NOT NULL,
        license_number VARCHAR(128) NOT NULL,
        status VARCHAR(32) DEFAULT 'AVAILABLE',
        assigned_vehicle_id VARCHAR(64),
        rating NUMERIC DEFAULT 4.9,
        total_completed_routes INT DEFAULT 142
      );
    `;

    // 6. Orders table
    await sql`
      CREATE TABLE IF NOT EXISTS orders (
        id VARCHAR(64) PRIMARY KEY,
        tracking_code VARCHAR(64) UNIQUE NOT NULL,
        shop_id VARCHAR(64) REFERENCES shops(id),
        shop_name VARCHAR(255) NOT NULL,
        customer_name VARCHAR(255) NOT NULL,
        customer_phone VARCHAR(64) NOT NULL,
        delivery_address TEXT NOT NULL,
        corridor VARCHAR(128) NOT NULL,
        destination_zone VARCHAR(128) NOT NULL,
        items JSONB NOT NULL DEFAULT '[]'::jsonb,
        total_units INT DEFAULT 1,
        status VARCHAR(32) DEFAULT 'READY_FOR_POOL',
        delivery_window VARCHAR(64) DEFAULT 'FLEXIBLE',
        preferred_delivery_date DATE,
        assigned_route_id VARCHAR(64),
        delivery_fee NUMERIC DEFAULT 650,
        shop_savings NUMERIC DEFAULT 550,
        notes TEXT,
        created_at TIMESTAMPTZ DEFAULT NOW(),
        updated_at TIMESTAMPTZ DEFAULT NOW()
      );
    `;

    // 7. Routes table
    await sql`
      CREATE TABLE IF NOT EXISTS routes (
        id VARCHAR(64) PRIMARY KEY,
        route_code VARCHAR(64) UNIQUE NOT NULL,
        name VARCHAR(255) NOT NULL,
        corridor VARCHAR(128) NOT NULL,
        vehicle_id VARCHAR(64) REFERENCES vehicles(id),
        driver_id VARCHAR(64) REFERENCES drivers(id),
        date DATE NOT NULL,
        status VARCHAR(32) DEFAULT 'PLANNING',
        order_ids JSONB NOT NULL DEFAULT '[]'::jsonb,
        stops JSONB NOT NULL DEFAULT '[]'::jsonb,
        capacity_utilization NUMERIC DEFAULT 0,
        total_orders INT DEFAULT 0,
        fixed_cost NUMERIC DEFAULT 3200,
        cost_per_order NUMERIC DEFAULT 400,
        total_revenue NUMERIC DEFAULT 0,
        estimated_distance_km NUMERIC DEFAULT 0,
        estimated_duration_mins INT DEFAULT 0,
        started_at TIMESTAMPTZ,
        completed_at TIMESTAMPTZ
      );
    `;

    // 8. Proof of deliveries
    await sql`
      CREATE TABLE IF NOT EXISTS proof_of_deliveries (
        id VARCHAR(64) PRIMARY KEY,
        order_id VARCHAR(64) REFERENCES orders(id),
        tracking_code VARCHAR(64) NOT NULL,
        receiver_name VARCHAR(255) NOT NULL,
        timestamp TIMESTAMPTZ DEFAULT NOW(),
        signature_data TEXT NOT NULL,
        photo_url TEXT NOT NULL,
        condition_verified BOOLEAN DEFAULT TRUE,
        notes TEXT,
        driver_id VARCHAR(64) REFERENCES drivers(id)
      );
    `;

    // 9. Invoices
    await sql`
      CREATE TABLE IF NOT EXISTS invoices (
        id VARCHAR(64) PRIMARY KEY,
        invoice_number VARCHAR(64) UNIQUE,
        shop_id VARCHAR(64) REFERENCES shops(id),
        shop_name VARCHAR(255) NOT NULL,
        billing_period VARCHAR(64) NOT NULL,
        total_orders INT NOT NULL,
        subtotal NUMERIC NOT NULL,
        savings_generated NUMERIC NOT NULL,
        status VARCHAR(32) DEFAULT 'DUE',
        due_date DATE,
        created_at TIMESTAMPTZ DEFAULT NOW()
      );
    `;

    // 10. Notifications
    await sql`
      CREATE TABLE IF NOT EXISTS notifications (
        id VARCHAR(64) PRIMARY KEY,
        user_id VARCHAR(64),
        type VARCHAR(32) NOT NULL,
        title VARCHAR(255) NOT NULL,
        message TEXT NOT NULL,
        entity_type VARCHAR(64),
        entity_id VARCHAR(64),
        is_read BOOLEAN DEFAULT FALSE,
        read BOOLEAN DEFAULT FALSE,
        target_role VARCHAR(32),
        created_at TIMESTAMPTZ DEFAULT NOW(),
        read_at TIMESTAMPTZ
      );
    `;
    await sql`ALTER TABLE notifications ADD COLUMN IF NOT EXISTS user_id VARCHAR(64);`;
    await sql`ALTER TABLE notifications ADD COLUMN IF NOT EXISTS entity_type VARCHAR(64);`;
    await sql`ALTER TABLE notifications ADD COLUMN IF NOT EXISTS entity_id VARCHAR(64);`;
    await sql`ALTER TABLE notifications ADD COLUMN IF NOT EXISTS is_read BOOLEAN DEFAULT FALSE;`;
    await sql`ALTER TABLE notifications ADD COLUMN IF NOT EXISTS read_at TIMESTAMPTZ;`;
    await sql`UPDATE notifications SET is_read = read WHERE is_read IS FALSE AND read IS TRUE;`;

    // 11. Audit Logs
    await sql`
      CREATE TABLE IF NOT EXISTS audit_logs (
        id VARCHAR(64) PRIMARY KEY,
        user_name VARCHAR(255),
        user_role VARCHAR(32),
        actor_name VARCHAR(255),
        actor_role VARCHAR(32),
        action VARCHAR(128) NOT NULL,
        entity VARCHAR(64) NOT NULL,
        entity_id VARCHAR(64) NOT NULL,
        timestamp TIMESTAMPTZ DEFAULT NOW(),
        metadata JSONB
      );
    `;

    // 12. NEW: Pricing Rules
    await sql`
      CREATE TABLE IF NOT EXISTS pricing_rules (
        id VARCHAR(64) PRIMARY KEY,
        corridor VARCHAR(128) NOT NULL,
        standard_flat_rate NUMERIC DEFAULT 650,
        fixed_truck_daily_cost NUMERIC DEFAULT 3200,
        break_even_units INT DEFAULT 5,
        max_capacity_units INT DEFAULT 8,
        is_active BOOLEAN DEFAULT TRUE,
        created_at TIMESTAMPTZ DEFAULT NOW(),
        updated_at TIMESTAMPTZ DEFAULT NOW()
      );
    `;

    // 13. NEW: Driver Attendance
    await sql`
      CREATE TABLE IF NOT EXISTS driver_attendance (
        id VARCHAR(64) PRIMARY KEY,
        driver_id VARCHAR(64) REFERENCES drivers(id),
        driver_name VARCHAR(255) NOT NULL,
        date DATE NOT NULL,
        status VARCHAR(32) NOT NULL DEFAULT 'PRESENT',
        check_in_time TIMESTAMPTZ,
        check_out_time TIMESTAMPTZ,
        shift VARCHAR(32) DEFAULT 'DAY',
        vehicle_id VARCHAR(64) REFERENCES vehicles(id),
        notes TEXT,
        created_at TIMESTAMPTZ DEFAULT NOW()
      );
    `;

    // 14. NEW: Subscriptions
    await sql`
      CREATE TABLE IF NOT EXISTS subscriptions (
        id VARCHAR(64) PRIMARY KEY,
        shop_id VARCHAR(64) REFERENCES shops(id),
        shop_name VARCHAR(255) NOT NULL,
        plan_name VARCHAR(128) NOT NULL,
        tier VARCHAR(32) NOT NULL DEFAULT 'GROWTH',
        base_fee NUMERIC DEFAULT 0,
        rate_per_delivery NUMERIC DEFAULT 650,
        monthly_committed_volume INT DEFAULT 20,
        discount_percentage NUMERIC DEFAULT 0,
        status VARCHAR(32) DEFAULT 'ACTIVE',
        billing_cycle VARCHAR(32) DEFAULT 'MONTHLY',
        start_date DATE DEFAULT CURRENT_DATE,
        renewal_date DATE DEFAULT (CURRENT_DATE + 30),
        created_at TIMESTAMPTZ DEFAULT NOW()
      );
    `;

    // 15. NEW: Payments
    await sql`
      CREATE TABLE IF NOT EXISTS payments (
        id VARCHAR(64) PRIMARY KEY,
        transaction_ref VARCHAR(128) UNIQUE NOT NULL,
        invoice_id VARCHAR(64) REFERENCES invoices(id),
        shop_id VARCHAR(64) REFERENCES shops(id),
        shop_name VARCHAR(255) NOT NULL,
        amount NUMERIC NOT NULL,
        payment_method VARCHAR(64) NOT NULL DEFAULT 'NEFT',
        status VARCHAR(32) DEFAULT 'SETTLED',
        paid_at TIMESTAMPTZ DEFAULT NOW(),
        notes TEXT,
        created_at TIMESTAMPTZ DEFAULT NOW()
      );
    `;

    console.log('✓ All 15 Neon DB tables and extensions verified successfully');
  } catch (error) {
    console.error('Migration failed:', error);
    process.exit(1);
  }
}

migrate();
