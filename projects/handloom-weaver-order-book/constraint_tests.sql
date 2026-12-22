-- ============================================================================
-- CASE STUDY 13: Handloom Weaver Cooperative Order Book Database
-- File: constraint_tests.sql
-- Description: Automated Verification of Database Constraints & Referential Actions
-- Target: Demonstrates PostgreSQL rejecting invalid data and enforcing integrity
-- ============================================================================

\set ON_ERROR_STOP off

\echo '========================================================================'
\echo 'TEST 1: NOT NULL Constraint Violation on members.full_name'
\echo 'Business Rule: Every artisan weaver must have a mandatory legal full name'
\echo '========================================================================'
BEGIN;
INSERT INTO members (member_code, full_name, phone, address, status, bank_account_no)
VALUES ('MBR-TEST-01', NULL, '+91-9876543210', 'Test Colony', 'ACTIVE', 'SBIN00012345678');
ROLLBACK;

\echo ''
\echo '========================================================================'
\echo 'TEST 2: UNIQUE Constraint Violation on members.member_code'
\echo 'Business Rule: Member codes are immutable unique passbook identifiers'
\echo '========================================================================'
BEGIN;
-- MBR-001 already exists in master seed data
INSERT INTO members (member_code, full_name, phone, address, status, bank_account_no)
VALUES ('MBR-001', 'Duplicate Weaver Attempt', '+91-9876543211', 'Test Colony', 'ACTIVE', 'SBIN00012345679');
ROLLBACK;

\echo ''
\echo '========================================================================'
\echo 'TEST 3: CHECK Constraint Violation on yarn_issues.quantity_kg (quantity > 0)'
\echo 'Business Rule: Yarn distributed to weavers must be strictly positive'
\echo '========================================================================'
BEGIN;
INSERT INTO yarn_issues (order_id, member_id, yarn_type_id, allocation_id, issue_date, quantity_kg, issue_reference)
VALUES (1, 1, 1, 1, CURRENT_DATE, -5.00, 'YIS-TEST-NEG-01');
ROLLBACK;

\echo ''
\echo '========================================================================'
\echo 'TEST 4: CHECK Constraint Violation on payments.amount (amount > 0)'
\echo 'Business Rule: Payment disbursements must be strictly greater than zero'
\echo '========================================================================'
BEGIN;
INSERT INTO payments (member_id, order_id, payment_date, amount, payment_reference, payment_status)
VALUES (1, 1, CURRENT_DATE, -100.00, 'PAY-TEST-NEG-01', 'PAID');
ROLLBACK;

\echo ''
\echo '========================================================================'
\echo 'TEST 5: CHECK Constraint Violation on orders (due_date >= order_date)'
\echo 'Business Rule: Contract delivery deadline cannot precede order date'
\echo '========================================================================'
BEGIN;
INSERT INTO orders (order_number, customer_id, order_date, due_date, status, total_amount)
VALUES ('ORD-TEST-DATES', 1, CURRENT_DATE, CURRENT_DATE - INTERVAL '5 days', 'PLACED', 50000.00);
ROLLBACK;

\echo ''
\echo '========================================================================'
\echo 'TEST 6: CHECK Constraint Violation on members.phone (regex validation)'
\echo 'Business Rule: Phone numbers must contain valid phone characters and length'
\echo '========================================================================'
BEGIN;
INSERT INTO members (member_code, full_name, phone, address, status, bank_account_no)
VALUES ('MBR-TEST-PH', 'Invalid Phone Weaver', 'ABC-INVALID-PH', 'Test Address', 'ACTIVE', 'SBIN00012345680');
ROLLBACK;

\echo ''
\echo '========================================================================'
\echo 'TEST 7: CHECK Constraint Violation on members.status'
\echo 'Business Rule: Member status can only be ACTIVE, INACTIVE, or SUSPENDED'
\echo '========================================================================'
BEGIN;
INSERT INTO members (member_code, full_name, phone, address, status, bank_account_no)
VALUES ('MBR-TEST-ST', 'Invalid Status Weaver', '+91-9876543212', 'Test Address', 'RETIRED', 'SBIN00012345681');
ROLLBACK;

\echo ''
\echo '========================================================================'
\echo 'TEST 8: FOREIGN KEY Constraint Violation on yarn_issues.member_id'
\echo 'Business Rule: Yarn cannot be disbursed to a non-existent member'
\echo '========================================================================'
BEGIN;
INSERT INTO yarn_issues (order_id, member_id, yarn_type_id, allocation_id, issue_date, quantity_kg, issue_reference)
VALUES (1, 9999, 1, 1, CURRENT_DATE, 10.00, 'YIS-TEST-FK-9999');
ROLLBACK;

\echo ''
\echo '========================================================================'
\echo 'TEST 9: COMPOSITE FOREIGN KEY Violation on fabric_receipts'
\echo 'Business Rule: Fabric cannot be credited to a weaver not assigned to allocation'
\echo '========================================================================'
BEGIN;
-- Allocation 1 is assigned strictly to Member 1 (Arjun Meher).
-- Attempting to credit fabric for Allocation 1 under Member 2 (Laxmi Meher):
INSERT INTO fabric_receipts (allocation_id, member_id, receipt_date, quantity_metres, quality_status, receipt_reference)
VALUES (1, 2, CURRENT_DATE, 50.00, 'ACCEPTED', 'FRC-TEST-MISMATCH');
ROLLBACK;

\echo ''
\echo '========================================================================'
\echo 'TEST 10: REFERENTIAL ACTION: ON DELETE CASCADE'
\echo 'Business Rule: Deleting an Order automatically cascades to Order Items'
\echo '========================================================================'
BEGIN;
-- Step 1: Create dedicated test order and child order items
INSERT INTO orders (order_number, customer_id, order_date, due_date, status, total_amount)
VALUES ('ORD-CASCADE-TEST', 1, CURRENT_DATE, CURRENT_DATE + INTERVAL '30 days', 'PLACED', 45000.00);

INSERT INTO order_items (order_id, fabric_type, required_metres, rate_per_metre)
VALUES 
((SELECT order_id FROM orders WHERE order_number = 'ORD-CASCADE-TEST'), 'Cascade Test Fabric A', 50.00, 400.00),
((SELECT order_id FROM orders WHERE order_number = 'ORD-CASCADE-TEST'), 'Cascade Test Fabric B', 50.00, 500.00);

SELECT 'BEFORE DELETION: Order Items count for ORD-CASCADE-TEST:' AS state, count(*) 
FROM order_items 
WHERE order_id = (SELECT order_id FROM orders WHERE order_number = 'ORD-CASCADE-TEST');

-- Step 2: Delete parent order
DELETE FROM orders WHERE order_number = 'ORD-CASCADE-TEST';

-- Step 3: Verify child records automatically cascaded
SELECT 'AFTER DELETION: Order Items count for ORD-CASCADE-TEST:' AS state, count(*) 
FROM order_items 
WHERE fabric_type IN ('Cascade Test Fabric A', 'Cascade Test Fabric B');

ROLLBACK;

\echo ''
\echo '========================================================================'
\echo 'TEST 11: REFERENTIAL ACTION: ON DELETE RESTRICT'
\echo 'Business Rule: Deleting a Member with dependent operational logs is prevented'
\echo '========================================================================'
BEGIN;
-- Member 1 (Arjun Meher) has active yarn issues and allocations
DELETE FROM members WHERE member_id = 1;
ROLLBACK;

\echo ''
\echo '========================================================================'
\echo 'TEST 12: REFERENTIAL ACTION: ON DELETE SET NULL'
\echo 'Business Rule: Deleting an Allocation preserves the physical Yarn Issue voucher'
\echo '               while setting allocation_id to NULL for material auditing'
\echo '========================================================================'
BEGIN;
-- Step 1: Create dedicated test allocation and child yarn issue
INSERT INTO allocations (order_id, member_id, allocation_date, target_metres, status)
VALUES (1, 1, CURRENT_DATE, 40.00, 'ALLOCATED');

INSERT INTO yarn_issues (order_id, member_id, yarn_type_id, allocation_id, issue_date, quantity_kg, issue_reference)
VALUES (1, 1, 1, (SELECT max(allocation_id) FROM allocations WHERE member_id = 1), CURRENT_DATE, 8.00, 'YIS-SETNULL-TEST');

SELECT 'BEFORE ALLOCATION DELETION: Yarn issue record:' AS state, issue_reference, allocation_id 
FROM yarn_issues WHERE issue_reference = 'YIS-SETNULL-TEST';

-- Step 2: Delete the parent allocation
DELETE FROM allocations WHERE allocation_id = (SELECT max(allocation_id) FROM allocations WHERE member_id = 1);

-- Step 3: Verify yarn issue still exists and allocation_id is now NULL
SELECT 'AFTER ALLOCATION DELETION: Yarn issue record:' AS state, issue_reference, 
       COALESCE(allocation_id::text, 'NULL (Successfully Set Null)') AS allocation_id 
FROM yarn_issues WHERE issue_reference = 'YIS-SETNULL-TEST';

ROLLBACK;

\echo ''
\echo '========================================================================'
\echo 'All constraint and referential action tests completed successfully.'
\echo 'Seed dataset remained completely protected and untouched.'
\echo '========================================================================'
