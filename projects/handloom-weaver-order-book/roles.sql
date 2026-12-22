-- ============================================================================
-- CASE STUDY 13: Handloom Weaver Cooperative Order Book Database
-- File: roles.sql
-- Description: Role-Based Access Control (RBAC), Privilege Assignment & Testing
-- Roles:
--   1. manager : Comprehensive administrative and operational privileges (CRUD)
--   2. clerk   : Restricted operational privileges (Read-all, Entry on issues/receipts)
-- ============================================================================

-- Clean up existing roles if previously created
DO $$
BEGIN
    IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'manager') THEN
        EXECUTE 'REVOKE ALL ON SCHEMA public FROM manager';
        EXECUTE 'REVOKE CONNECT ON DATABASE handloom_cooperative FROM manager';
        EXECUTE 'DROP OWNED BY manager';
        EXECUTE 'DROP ROLE manager';
    END IF;
    IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'clerk') THEN
        EXECUTE 'REVOKE ALL ON SCHEMA public FROM clerk';
        EXECUTE 'REVOKE CONNECT ON DATABASE handloom_cooperative FROM clerk';
        EXECUTE 'DROP OWNED BY clerk';
        EXECUTE 'DROP ROLE clerk';
    END IF;
END $$;

-- ----------------------------------------------------------------------------
-- 1. ROLE DEFINITIONS
-- ----------------------------------------------------------------------------
CREATE ROLE manager WITH LOGIN PASSWORD 'Manager@2026';
CREATE ROLE clerk   WITH LOGIN PASSWORD 'Clerk@2026';

-- Allow database connection
GRANT CONNECT ON DATABASE handloom_cooperative TO manager, clerk;
GRANT USAGE ON SCHEMA public TO manager, clerk;

-- ----------------------------------------------------------------------------
-- 2. MANAGER PRIVILEGES (Cooperative Secretary / Production Head)
-- Full operational CRUD access on all master tables and transactional logs
-- ----------------------------------------------------------------------------
GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA public TO manager;
GRANT USAGE, SELECT ON ALL SEQUENCES IN SCHEMA public TO manager;

-- ----------------------------------------------------------------------------
-- 3. CLERK PRIVILEGES (Depot / Store Entry Clerk)
-- Day-to-day material issue and fabric receipt recording.
-- Strictly prohibited from altering orders, weaver masters, wages, or deleting logs.
-- ----------------------------------------------------------------------------
-- Clerk can inspect master records (weavers, orders, yarn types, items)
GRANT SELECT ON ALL TABLES IN SCHEMA public TO clerk;

-- Clerk can create and update operational store vouchers
GRANT INSERT, UPDATE ON yarn_issues, fabric_receipts, allocations TO clerk;
GRANT USAGE, SELECT ON SEQUENCE yarn_issues_yarn_issue_id_seq, 
                                fabric_receipts_fabric_receipt_id_seq, 
                                allocations_allocation_id_seq TO clerk;

-- Explicit demonstration of REVOKE to lock down sensitive tables
REVOKE DELETE ON ALL TABLES IN SCHEMA public FROM clerk;
REVOKE INSERT, UPDATE, DELETE ON members, customers, orders, order_items, yarn_types, payments FROM clerk;

-- ----------------------------------------------------------------------------
-- 4. RBAC VERIFICATION & DEMONSTRATION TESTS
-- ----------------------------------------------------------------------------

\echo '========================================================================'
\echo 'DEMONSTRATION 1: Verifying Privileges assigned in system catalogs'
\echo '========================================================================'
SELECT grantee, table_name, privilege_type 
FROM information_schema.role_table_grants 
WHERE grantee IN ('manager', 'clerk') AND table_schema = 'public'
ORDER BY grantee, table_name, privilege_type;

\echo ''
\echo '========================================================================'
\echo 'DEMONSTRATION 2: Testing MANAGER Role (Permitted: Insert order & select)'
\echo '========================================================================'
SET ROLE manager;
SELECT current_user AS active_role;

-- Manager successfully selects data
SELECT count(*) AS total_members_visible_to_manager FROM members;

-- Manager successfully creates and deletes an order item in transaction
BEGIN;
INSERT INTO order_items (order_id, fabric_type, required_metres, rate_per_metre)
VALUES (1, 'Manager Test Silk Swatch', 25.00, 750.00);
SELECT order_item_id, order_id, fabric_type, required_metres, rate_per_metre, line_total 
FROM order_items WHERE fabric_type = 'Manager Test Silk Swatch';
ROLLBACK;

RESET ROLE;

\echo ''
\echo '========================================================================'
\echo 'DEMONSTRATION 3: Testing CLERK Role (Permitted: Record Yarn Issue Voucher)'
\echo '========================================================================'
SET ROLE clerk;
SELECT current_user AS active_role;

-- Clerk can read master weaver records
SELECT member_code, full_name, status FROM members LIMIT 3;

-- Clerk can insert a yarn issue entry
BEGIN;
INSERT INTO yarn_issues (order_id, member_id, yarn_type_id, allocation_id, issue_date, quantity_kg, issue_reference)
VALUES (1, 1, 1, 1, CURRENT_DATE, 5.00, 'YIS-CLERK-TEST-01');

SELECT yarn_issue_id, issue_reference, quantity_kg FROM yarn_issues WHERE issue_reference = 'YIS-CLERK-TEST-01';
ROLLBACK;

\echo ''
\echo '========================================================================'
\echo 'DEMONSTRATION 4: Testing CLERK Security Boundary (Restricted: Delete Order)'
\echo '========================================================================'
-- Clerk attempts unauthorized DELETE on orders table - Expected: ERROR 42501 (permission denied)
BEGIN;
DELETE FROM orders WHERE order_id = 1;
ROLLBACK;

\echo ''
\echo '========================================================================'
\echo 'DEMONSTRATION 5: Testing CLERK Security Boundary (Restricted: Insert Payment)'
\echo '========================================================================'
-- Clerk attempts unauthorized INSERT on payments table - Expected: ERROR 42501 (permission denied)
BEGIN;
INSERT INTO payments (member_id, order_id, amount, payment_reference, payment_status)
VALUES (1, 1, 5000.00, 'PAY-CLERK-ILLEGAL', 'PAID');
ROLLBACK;

RESET ROLE;
\echo 'Role configuration, privileges, and boundary tests completed successfully.'
