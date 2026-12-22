-- ============================================================================
-- CASE STUDY 13: Handloom Weaver Cooperative Order Book Database
-- File: schema.sql
-- Description: Complete Relational Schema with Constraints, Keys, and Indexes
-- Target RDBMS: PostgreSQL 14+
-- ============================================================================

-- Drop tables in reverse order of foreign key dependencies for clean recreation
DROP TABLE IF EXISTS payments CASCADE;
DROP TABLE IF EXISTS fabric_receipts CASCADE;
DROP TABLE IF EXISTS yarn_issues CASCADE;
DROP TABLE IF EXISTS allocations CASCADE;
DROP TABLE IF EXISTS order_items CASCADE;
DROP TABLE IF EXISTS yarn_types CASCADE;
DROP TABLE IF EXISTS orders CASCADE;
DROP TABLE IF EXISTS customers CASCADE;
DROP TABLE IF EXISTS members CASCADE;

-- ----------------------------------------------------------------------------
-- 1. MEMBERS / WEAVERS
-- Represents master record of cooperative member weavers.
-- ----------------------------------------------------------------------------
CREATE TABLE members (
    member_id           INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    member_code         VARCHAR(20) NOT NULL CONSTRAINT uq_members_code UNIQUE,
    full_name           VARCHAR(100) NOT NULL,
    phone               VARCHAR(20) NOT NULL CONSTRAINT chk_members_phone CHECK (phone ~ '^[0-9+ -]{10,20}$'),
    email               VARCHAR(100) CONSTRAINT uq_members_email UNIQUE,
    address             TEXT NOT NULL,
    join_date           DATE NOT NULL DEFAULT CURRENT_DATE,
    status              VARCHAR(20) NOT NULL DEFAULT 'ACTIVE' 
                        CONSTRAINT chk_members_status CHECK (status IN ('ACTIVE', 'INACTIVE', 'SUSPENDED')),
    bank_account_no     VARCHAR(30) NOT NULL,
    created_at          TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

COMMENT ON TABLE members IS 'Master registry of artisan handloom weavers enrolled in the cooperative';
COMMENT ON COLUMN members.member_code IS 'Unique business identifier for weaver passbook and payroll (e.g., MBR-001)';
COMMENT ON COLUMN members.status IS 'Active working status: ACTIVE, INACTIVE, or SUSPENDED';

-- ----------------------------------------------------------------------------
-- 2. CUSTOMERS
-- Represents retail federations, textile wholesalers, and export buyers.
-- ----------------------------------------------------------------------------
CREATE TABLE customers (
    customer_id         INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    customer_code       VARCHAR(20) NOT NULL CONSTRAINT uq_customers_code UNIQUE,
    customer_name       VARCHAR(100) NOT NULL,
    phone               VARCHAR(20) NOT NULL,
    email               VARCHAR(100) CONSTRAINT uq_customers_email UNIQUE,
    address             TEXT NOT NULL,
    created_at          TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

COMMENT ON TABLE customers IS 'Commercial entities and apex cooperative bodies placing bulk textile orders';
COMMENT ON COLUMN customers.customer_code IS 'Unique customer account code (e.g., CUST-001)';

-- ----------------------------------------------------------------------------
-- 3. ORDERS
-- Represents master contract order agreements placed by customers.
-- ----------------------------------------------------------------------------
CREATE TABLE orders (
    order_id            INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    order_number        VARCHAR(30) NOT NULL CONSTRAINT uq_orders_number UNIQUE,
    customer_id         INTEGER NOT NULL REFERENCES customers(customer_id) ON DELETE RESTRICT,
    order_date          DATE NOT NULL DEFAULT CURRENT_DATE,
    due_date            DATE NOT NULL,
    status              VARCHAR(20) NOT NULL DEFAULT 'PLACED'
                        CONSTRAINT chk_orders_status CHECK (status IN ('PLACED', 'IN_PROGRESS', 'COMPLETED', 'CANCELLED')),
    total_amount        NUMERIC(12, 2) NOT NULL DEFAULT 0.00 CONSTRAINT chk_orders_total CHECK (total_amount >= 0),
    notes               TEXT,
    created_at          TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT chk_orders_due_date CHECK (due_date >= order_date)
);

COMMENT ON TABLE orders IS 'Bulk textile purchase orders placed with the cooperative';
COMMENT ON COLUMN orders.customer_id IS 'Foreign key referencing customers. Deletion restricted if orders exist.';
COMMENT ON CONSTRAINT chk_orders_due_date ON orders IS 'Enforces that delivery due date cannot precede contract order date.';

-- ----------------------------------------------------------------------------
-- 4. ORDER ITEMS
-- Line-item breakdown of specific fabric varieties requested in each order.
-- ----------------------------------------------------------------------------
CREATE TABLE order_items (
    order_item_id       INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    order_id            INTEGER NOT NULL REFERENCES orders(order_id) ON DELETE CASCADE,
    fabric_type         VARCHAR(50) NOT NULL,
    required_metres     NUMERIC(10, 2) NOT NULL CONSTRAINT chk_order_items_metres CHECK (required_metres > 0),
    rate_per_metre      NUMERIC(10, 2) NOT NULL CONSTRAINT chk_order_items_rate CHECK (rate_per_metre >= 0),
    line_total          NUMERIC(12, 2) GENERATED ALWAYS AS (required_metres * rate_per_metre) STORED,
    CONSTRAINT uq_order_fabric UNIQUE (order_id, fabric_type)
);

COMMENT ON TABLE order_items IS 'Fabric specifications and bill of quantities for each customer order';
COMMENT ON COLUMN order_items.order_id IS 'Foreign key referencing orders. ON DELETE CASCADE ensures items are removed if order is deleted.';
COMMENT ON CONSTRAINT uq_order_fabric ON order_items IS 'Composite candidate key: an order cannot have duplicate lines for the exact same fabric type.';

-- ----------------------------------------------------------------------------
-- 5. YARN TYPES
-- Catalog of standardized raw yarn inventory managed by cooperative stores.
-- ----------------------------------------------------------------------------
CREATE TABLE yarn_types (
    yarn_type_id        INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    yarn_code           VARCHAR(20) NOT NULL CONSTRAINT uq_yarn_types_code UNIQUE,
    yarn_name           VARCHAR(100) NOT NULL,
    unit                VARCHAR(10) NOT NULL DEFAULT 'kg' CONSTRAINT chk_yarn_types_unit CHECK (unit = 'kg'),
    cost_per_kg         NUMERIC(10, 2) NOT NULL CONSTRAINT chk_yarn_types_cost CHECK (cost_per_kg >= 0),
    description         TEXT
);

COMMENT ON TABLE yarn_types IS 'Raw yarn catalog specifying count, ply, composition, and standard procurement cost';
COMMENT ON COLUMN yarn_types.yarn_code IS 'Unique inventory stock-keeping unit (SKU) code (e.g., YRN-COT-60)';

-- ----------------------------------------------------------------------------
-- 6. ALLOCATIONS
-- Work assigned (job card) to an individual weaver for an order.
-- ----------------------------------------------------------------------------
CREATE TABLE allocations (
    allocation_id       INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    order_id            INTEGER NOT NULL REFERENCES orders(order_id) ON DELETE RESTRICT,
    member_id           INTEGER NOT NULL REFERENCES members(member_id) ON DELETE RESTRICT,
    order_item_id       INTEGER REFERENCES order_items(order_item_id) ON DELETE SET NULL,
    allocation_date     DATE NOT NULL DEFAULT CURRENT_DATE,
    target_metres       NUMERIC(10, 2) NOT NULL CONSTRAINT chk_allocations_metres CHECK (target_metres > 0),
    status              VARCHAR(20) NOT NULL DEFAULT 'ALLOCATED'
                        CONSTRAINT chk_allocations_status CHECK (status IN ('ALLOCATED', 'IN_PROGRESS', 'COMPLETED', 'CANCELLED')),
    created_at          TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT uq_allocations_id_member UNIQUE (allocation_id, member_id)
);

COMMENT ON TABLE allocations IS 'Production work orders allocated to specific weavers on pit looms or frame looms';
COMMENT ON COLUMN allocations.order_item_id IS 'References order_items. If line item is re-scoped/deleted, allocation historical record remains (ON DELETE SET NULL).';
COMMENT ON CONSTRAINT uq_allocations_id_member ON allocations IS 'Composite unique key allowing composite foreign key validation in fabric_receipts and yarn_issues.';

-- ----------------------------------------------------------------------------
-- 7. YARN ISSUES
-- Raw yarn disbursed from central store to a weaver for an order allocation.
-- ----------------------------------------------------------------------------
CREATE TABLE yarn_issues (
    yarn_issue_id       INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    order_id            INTEGER NOT NULL REFERENCES orders(order_id) ON DELETE RESTRICT,
    member_id           INTEGER NOT NULL REFERENCES members(member_id) ON DELETE RESTRICT,
    yarn_type_id        INTEGER NOT NULL REFERENCES yarn_types(yarn_type_id) ON DELETE RESTRICT,
    allocation_id       INTEGER,
    issue_date          DATE NOT NULL DEFAULT CURRENT_DATE,
    quantity_kg         NUMERIC(10, 2) NOT NULL CONSTRAINT chk_yarn_issues_qty CHECK (quantity_kg > 0),
    issue_reference     VARCHAR(30) NOT NULL CONSTRAINT uq_yarn_issues_ref UNIQUE,
    created_at          TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_yarn_issues_allocation FOREIGN KEY (allocation_id) 
        REFERENCES allocations(allocation_id) ON DELETE SET NULL
);

COMMENT ON TABLE yarn_issues IS 'Physical store issuance vouchers of raw yarn delivered to weavers';
COMMENT ON COLUMN yarn_issues.issue_reference IS 'Unique material store issue voucher number (e.g., YIS-2026-001)';
COMMENT ON CONSTRAINT fk_yarn_issues_allocation ON yarn_issues IS 'Validates yarn is issued to the same weaver as allocation. If allocation cancelled, material ledger stands (ON DELETE SET NULL).';

-- ----------------------------------------------------------------------------
-- 8. FABRIC RECEIPTS
-- Woven yardage returned by the weaver upon inspection at the cooperative depot.
-- ----------------------------------------------------------------------------
CREATE TABLE fabric_receipts (
    fabric_receipt_id   INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    allocation_id       INTEGER NOT NULL,
    member_id           INTEGER NOT NULL,
    receipt_date        DATE NOT NULL DEFAULT CURRENT_DATE,
    quantity_metres     NUMERIC(10, 2) NOT NULL CONSTRAINT chk_fabric_receipts_metres CHECK (quantity_metres > 0),
    quality_status      VARCHAR(20) NOT NULL DEFAULT 'ACCEPTED'
                        CONSTRAINT chk_fabric_receipts_quality CHECK (quality_status IN ('ACCEPTED', 'PARTIAL', 'REJECTED')),
    receipt_reference   VARCHAR(30) NOT NULL CONSTRAINT uq_fabric_receipts_ref UNIQUE,
    remarks             TEXT,
    created_at          TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_fabric_receipts_allocation FOREIGN KEY (allocation_id, member_id)
        REFERENCES allocations(allocation_id, member_id) ON DELETE RESTRICT
);

COMMENT ON TABLE fabric_receipts IS 'Quality inspection and intake vouchers for finished cloth returned by weavers';
COMMENT ON COLUMN fabric_receipts.receipt_reference IS 'Unique warehouse intake receipt number (e.g., FRC-2026-001)';
COMMENT ON CONSTRAINT fk_fabric_receipts_allocation ON fabric_receipts IS 'Composite foreign key ensuring cloth receipt strictly corresponds to assigned weaver on allocation. ON DELETE RESTRICT prevents deleting active production assignments.';

-- ----------------------------------------------------------------------------
-- 9. PAYMENTS
-- Weaving wages / conversion charges disbursed to cooperative weavers.
-- ----------------------------------------------------------------------------
CREATE TABLE payments (
    payment_id          INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    member_id           INTEGER NOT NULL REFERENCES members(member_id) ON DELETE RESTRICT,
    order_id            INTEGER REFERENCES orders(order_id) ON DELETE SET NULL,
    payment_date        DATE NOT NULL DEFAULT CURRENT_DATE,
    amount              NUMERIC(10, 2) NOT NULL CONSTRAINT chk_payments_amount CHECK (amount > 0),
    payment_reference   VARCHAR(30) NOT NULL CONSTRAINT uq_payments_ref UNIQUE,
    payment_status      VARCHAR(20) NOT NULL DEFAULT 'PAID'
                        CONSTRAINT chk_payments_status CHECK (payment_status IN ('PENDING', 'PARTIAL', 'PAID')),
    payment_mode        VARCHAR(20) DEFAULT 'BANK_TRANSFER'
                        CONSTRAINT chk_payments_mode CHECK (payment_mode IN ('BANK_TRANSFER', 'CHEQUE', 'CASH', 'UPI')),
    created_at          TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

COMMENT ON TABLE payments IS 'Disbursements and weaving wages paid into weaver bank accounts';
COMMENT ON COLUMN payments.order_id IS 'Optional order linkage. ON DELETE SET NULL preserves statutory financial disbursement ledger if parent order is archived.';
COMMENT ON COLUMN payments.payment_reference IS 'Unique bank transaction / voucher reference (e.g., PAY-2026-001)';

-- ----------------------------------------------------------------------------
-- PERFORMANCE INDEXES
-- Indexing high-cardinality foreign keys, search identifiers, and filter fields.
-- ----------------------------------------------------------------------------
CREATE INDEX idx_members_status ON members(status);
CREATE INDEX idx_customers_code ON customers(customer_code);
CREATE INDEX idx_orders_customer_id ON orders(customer_id);
CREATE INDEX idx_orders_due_date ON orders(due_date);
CREATE INDEX idx_orders_status ON orders(status);
CREATE INDEX idx_order_items_order_id ON order_items(order_id);
CREATE INDEX idx_allocations_order_id ON allocations(order_id);
CREATE INDEX idx_allocations_member_id ON allocations(member_id);
CREATE INDEX idx_allocations_status ON allocations(status);
CREATE INDEX idx_yarn_issues_order_id ON yarn_issues(order_id);
CREATE INDEX idx_yarn_issues_member_id ON yarn_issues(member_id);
CREATE INDEX idx_yarn_issues_yarn_type_id ON yarn_issues(yarn_type_id);
CREATE INDEX idx_yarn_issues_issue_date ON yarn_issues(issue_date);
CREATE INDEX idx_fabric_receipts_allocation_id ON fabric_receipts(allocation_id);
CREATE INDEX idx_fabric_receipts_member_id ON fabric_receipts(member_id);
CREATE INDEX idx_fabric_receipts_receipt_date ON fabric_receipts(receipt_date);
CREATE INDEX idx_payments_member_id ON payments(member_id);
CREATE INDEX idx_payments_order_id ON payments(order_id);
CREATE INDEX idx_payments_payment_date ON payments(payment_date);
