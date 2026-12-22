-- ============================================================================
-- CASE STUDY 13: Handloom Weaver Cooperative Order Book Database
-- File: queries.sql
-- Description: Comprehensive SQL Business Queries, Aggregations, Analytics,
--              and Execution Plan Inspection (EXPLAIN ANALYZE)
-- Target RDBMS: PostgreSQL 14+
-- ============================================================================

\echo '========================================================================'
\echo 'QUERY 1: Primary Business Query 1 — Yarn Issued and Fabric Received Per Weaver'
\echo 'Business Question: How much yarn was issued and how much fabric was received'
\echo '                   for each weaver enrolled in the cooperative?'
\echo 'SQL Concepts: CTEs (Common Table Expressions), LEFT JOIN, Pre-aggregation,'
\echo '              COALESCE, GROUP BY, Prevention of Cartesian Product'
\echo 'Design Rationale: Aggregating yarn_issues and fabric_receipts in isolated CTEs'
\echo '                  before joining prevents Cartesian fanout (double-counting sums)'
\echo '                  caused by independent 1-to-many child relationships.'
\echo '========================================================================'
WITH yarn_summary AS (
    SELECT 
        member_id, 
        ROUND(SUM(quantity_kg), 2) AS total_yarn_kg
    FROM yarn_issues
    GROUP BY member_id
),
fabric_summary AS (
    SELECT 
        member_id, 
        ROUND(SUM(quantity_metres), 2) AS total_fabric_m
    FROM fabric_receipts
    GROUP BY member_id
)
SELECT 
    m.member_code,
    m.full_name AS weaver_name,
    m.status AS membership_status,
    COALESCE(ys.total_yarn_kg, 0.00) AS total_yarn_issued_kg,
    COALESCE(fs.total_fabric_m, 0.00) AS total_fabric_received_m
FROM members m
LEFT JOIN yarn_summary ys ON m.member_id = ys.member_id
LEFT JOIN fabric_summary fs ON m.member_id = fs.member_id
ORDER BY total_fabric_received_m DESC, m.member_code;

\echo ''
\echo '========================================================================'
\echo 'QUERY 2: Primary Business Query 2 — Orders Past Their Due Date'
\echo 'Business Question: Which orders are currently past their contract due date,'
\echo '                   and how many days are they overdue?'
\echo 'SQL Concepts: Date Arithmetic (CURRENT_DATE - due_date), Filtering (WHERE),'
\echo '              INNER JOIN, Sorting (ORDER BY DESC)'
\echo 'Design Rationale: Evaluates delivery SLA compliance by excluding completed and'
\echo '                  cancelled orders, prioritising most critically delayed orders.'
\echo '========================================================================'
SELECT 
    o.order_number,
    c.customer_name,
    o.order_date,
    o.due_date,
    o.status AS order_status,
    (CURRENT_DATE - o.due_date) AS days_overdue,
    o.total_amount
FROM orders o
JOIN customers c ON o.customer_id = c.customer_id
WHERE o.due_date < CURRENT_DATE 
  AND o.status NOT IN ('COMPLETED', 'CANCELLED')
ORDER BY days_overdue DESC, o.order_number;

\echo ''
\echo '========================================================================'
\echo 'QUERY 3: Primary Business Query 3 — Pending Payment Per Member'
\echo 'Business Question: How much payment is earned, disbursed, and pending for each weaver?'
\echo 'SQL Concepts: Dual CTE Pre-aggregation, Mathematical subtraction, COALESCE,'
\echo '              HAVING / WHERE filtering for pending liabilities'
\echo 'Design Rationale: In our cooperative accounting model, weavers earn conversion wages'
\echo '                  based on approved yardage produced (target metered wage). Payments'
\echo '                  track disbursed funds. The pending balance is calculated cleanly'
\echo '                  without Cartesian multiplication.'
\echo '========================================================================'
WITH weaver_earnings AS (
    -- Total weaving wages earned from approved fabric receipts
    SELECT 
        fr.member_id,
        ROUND(SUM(fr.quantity_metres * 220.00), 2) AS total_earned -- Standard base wage rate ₹220/metre
    FROM fabric_receipts fr
    WHERE fr.quality_status IN ('ACCEPTED', 'PARTIAL')
    GROUP BY fr.member_id
),
weaver_disbursed AS (
    -- Total wages already disbursed via payments table
    SELECT 
        p.member_id,
        ROUND(SUM(p.amount), 2) AS total_paid
    FROM payments p
    WHERE p.payment_status = 'PAID'
    GROUP BY p.member_id
)
SELECT 
    m.member_code,
    m.full_name AS weaver_name,
    m.bank_account_no,
    COALESCE(we.total_earned, 0.00) AS total_earned_inr,
    COALESCE(wd.total_paid, 0.00) AS total_paid_inr,
    ROUND(COALESCE(we.total_earned, 0.00) - COALESCE(wd.total_paid, 0.00), 2) AS pending_balance_inr
FROM members m
LEFT JOIN weaver_earnings we ON m.member_id = we.member_id
LEFT JOIN weaver_disbursed wd ON m.member_id = wd.member_id
WHERE m.status = 'ACTIVE'
ORDER BY pending_balance_inr DESC, m.member_code;

\echo ''
\echo '========================================================================'
\echo 'QUERY 4: Primary Business Query 4 — Weavers With No Allocation This Month'
\echo 'Business Question: Which active weavers received no work allocation during'
\echo '                   the current calendar month?'
\echo 'SQL Concepts: NOT EXISTS, Correlated Subquery, Date Truncation (DATE_TRUNC)'
\echo 'Design Rationale: The cooperative secretary uses this query at monthly planning'
\echo '                  meetings to identify underutilized artisans and distribute work'
\echo '                  equitably. NOT EXISTS performs efficiently with an anti-semi-join.'
\echo '========================================================================'
SELECT 
    m.member_id,
    m.member_code,
    m.full_name AS weaver_name,
    m.phone,
    m.status,
    m.join_date
FROM members m
WHERE m.status = 'ACTIVE'
  AND NOT EXISTS (
      SELECT 1 
      FROM allocations a
      WHERE a.member_id = m.member_id
        AND DATE_TRUNC('month', a.allocation_date) = DATE_TRUNC('month', CURRENT_DATE)
  )
ORDER BY m.member_code;

\echo ''
\echo '========================================================================'
\echo 'QUERY 5: Primary Business Query 5 — Fabric Metres Produced per Kilogram of Yarn by Order'
\echo 'Business Question: How many metres of fabric were produced per kilogram of yarn, by order?'
\echo 'SQL Concepts: CTEs, Safe Division with NULLIF, ROUND, INNER JOIN'
\echo 'Design Rationale: Measuring metres/kg assesses loom efficiency and material wastage.'
\echo '                  NULLIF prevents fatal division-by-zero errors when yarn issues are 0.'
\echo '========================================================================'
WITH order_yarn AS (
    SELECT 
        order_id, 
        ROUND(SUM(quantity_kg), 2) AS total_yarn_kg
    FROM yarn_issues
    GROUP BY order_id
),
order_fabric AS (
    SELECT 
        a.order_id, 
        ROUND(SUM(fr.quantity_metres), 2) AS total_fabric_m
    FROM fabric_receipts fr
    JOIN allocations a ON fr.allocation_id = a.allocation_id
    GROUP BY a.order_id
)
SELECT 
    o.order_number,
    c.customer_name,
    COALESCE(oy.total_yarn_kg, 0.00) AS yarn_issued_kg,
    COALESCE(ofb.total_fabric_m, 0.00) AS fabric_received_m,
    ROUND(COALESCE(ofb.total_fabric_m, 0.00) / NULLIF(oy.total_yarn_kg, 0), 2) AS metres_per_kg
FROM orders o
JOIN customers c ON o.customer_id = c.customer_id
LEFT JOIN order_yarn oy ON o.order_id = oy.order_id
LEFT JOIN order_fabric ofb ON o.order_id = ofb.order_id
WHERE oy.total_yarn_kg IS NOT NULL OR ofb.total_fabric_m IS NOT NULL
ORDER BY metres_per_kg DESC NULLS LAST, o.order_number;

\echo ''
\echo '========================================================================'
\echo 'QUERY 6: Total Order Revenue and Line Item Count Per Customer'
\echo 'Business Question: What is the total volume and value of orders per customer?'
\echo 'SQL Concepts: Multiple Table INNER JOIN, Aggregation (COUNT, SUM, AVG), GROUP BY'
\echo '========================================================================'
SELECT 
    c.customer_code,
    c.customer_name,
    COUNT(DISTINCT o.order_id) AS total_orders_placed,
    COUNT(oi.order_item_id) AS total_fabric_lines,
    SUM(o.total_amount) AS total_order_value_inr,
    ROUND(AVG(o.total_amount), 2) AS average_order_value_inr
FROM customers c
JOIN orders o ON c.customer_id = o.customer_id
LEFT JOIN order_items oi ON o.order_id = oi.order_id
GROUP BY c.customer_code, c.customer_name
ORDER BY total_order_value_inr DESC;

\echo ''
\echo '========================================================================'
\echo 'QUERY 7: High-Volume Raw Yarn Consumption by Yarn Variety'
\echo 'Business Question: Which raw yarn types have the highest consumption and total cost?'
\echo 'SQL Concepts: Aggregation (SUM, COUNT), Arithmetic multiplication, GROUP BY'
\echo '========================================================================'
SELECT 
    yt.yarn_code,
    yt.yarn_name,
    yt.cost_per_kg,
    COUNT(yi.yarn_issue_id) AS issue_vouchers_count,
    ROUND(SUM(yi.quantity_kg), 2) AS total_quantity_issued_kg,
    ROUND(SUM(yi.quantity_kg * yt.cost_per_kg), 2) AS total_material_value_inr
FROM yarn_types yt
JOIN yarn_issues yi ON yt.yarn_type_id = yi.yarn_type_id
GROUP BY yt.yarn_code, yt.yarn_name, yt.cost_per_kg
ORDER BY total_material_value_inr DESC;

\echo ''
\echo '========================================================================'
\echo 'QUERY 8: Weaver Production Capacity Ranking with HAVING Filter'
\echo 'Business Question: Which master weavers have been allocated more than 200 metres?'
\echo 'SQL Concepts: GROUP BY, HAVING clause with Aggregate condition, SUM, COUNT'
\echo '========================================================================'
SELECT 
    m.member_code,
    m.full_name AS weaver_name,
    COUNT(a.allocation_id) AS active_allocations_count,
    ROUND(SUM(a.target_metres), 2) AS total_allocated_metres
FROM members m
JOIN allocations a ON m.member_id = a.member_id
GROUP BY m.member_code, m.full_name
HAVING SUM(a.target_metres) >= 200.00
ORDER BY total_allocated_metres DESC;

\echo ''
\echo '========================================================================'
\echo 'QUERY 9: Order Status Tracking with Dynamic Operational Health Flags'
\echo 'Business Question: Categorise every active contract into health brackets.'
\echo 'SQL Concepts: CASE Expression, Date functions, Conditional logic'
\echo '========================================================================'
SELECT 
    o.order_number,
    c.customer_name,
    o.order_date,
    o.due_date,
    o.status,
    CASE 
        WHEN o.status = 'COMPLETED' THEN 'FULFILLED'
        WHEN o.status = 'CANCELLED' THEN 'VOID'
        WHEN o.due_date < CURRENT_DATE THEN 'OVERDUE (CRITICAL)'
        WHEN o.due_date <= CURRENT_DATE + INTERVAL '15 days' THEN 'DUE SOON (ATTENTION)'
        ELSE 'ON TRACK'
    END AS operational_health_flag
FROM orders o
JOIN customers c ON o.customer_id = c.customer_id
ORDER BY o.due_date ASC;

\echo ''
\echo '========================================================================'
\echo 'QUERY 10: Inspection Quality Analysis: Defect Rate and Acceptance Ratio by Weaver'
\echo 'Business Question: What is the quality acceptance vs rejection percentage for each weaver?'
\echo 'SQL Concepts: CASE inside SUM (conditional aggregation), Division, Percentage formatting'
\echo '========================================================================'
SELECT 
    m.member_code,
    m.full_name AS weaver_name,
    COUNT(fr.fabric_receipt_id) AS total_inspection_batches,
    ROUND(SUM(CASE WHEN fr.quality_status = 'ACCEPTED' THEN fr.quantity_metres ELSE 0 END), 2) AS accepted_metres,
    ROUND(SUM(CASE WHEN fr.quality_status = 'PARTIAL' THEN fr.quantity_metres ELSE 0 END), 2) AS partial_metres,
    ROUND(SUM(CASE WHEN fr.quality_status = 'REJECTED' THEN fr.quantity_metres ELSE 0 END), 2) AS rejected_metres,
    ROUND(
        (SUM(CASE WHEN fr.quality_status = 'ACCEPTED' THEN fr.quantity_metres ELSE 0 END) * 100.0) / 
        NULLIF(SUM(fr.quantity_metres), 0), 1
    ) AS acceptance_rate_pct
FROM members m
JOIN fabric_receipts fr ON m.member_id = fr.member_id
GROUP BY m.member_code, m.full_name
ORDER BY acceptance_rate_pct ASC NULLS LAST;

\echo ''
\echo '========================================================================'
\echo 'QUERY 11: Top 5 Highest-Valued Orders with Fabric Variety Breakdown'
\echo 'Business Question: Which 5 orders represent the largest monetary commitments?'
\echo 'SQL Concepts: Derived Table (Subquery in FROM clause), INNER JOIN, LIMIT'
\echo '========================================================================'
SELECT 
    top_orders.order_number,
    top_orders.customer_name,
    top_orders.total_amount,
    oi.fabric_type,
    oi.required_metres,
    oi.rate_per_metre,
    oi.line_total
FROM (
    SELECT o.order_id, o.order_number, c.customer_name, o.total_amount
    FROM orders o
    JOIN customers c ON o.customer_id = c.customer_id
    ORDER BY o.total_amount DESC
    LIMIT 5
) top_orders
JOIN order_items oi ON top_orders.order_id = oi.order_id
ORDER BY top_orders.total_amount DESC, oi.line_total DESC;

\echo ''
\echo '========================================================================'
\echo 'QUERY 12: Orders Exceeding Average Cooperative Order Value'
\echo 'Business Question: Which orders have total value above the overall cooperative average?'
\echo 'SQL Concepts: Scalar Subquery in WHERE clause, Aggregate AVG'
\echo '========================================================================'
SELECT 
    o.order_number,
    c.customer_name,
    o.status,
    o.total_amount,
    ROUND((SELECT AVG(total_amount) FROM orders), 2) AS benchmark_avg_order_value
FROM orders o
JOIN customers c ON o.customer_id = c.customer_id
WHERE o.total_amount > (SELECT AVG(total_amount) FROM orders)
ORDER BY o.total_amount DESC;

\echo ''
\echo '========================================================================'
\echo 'QUERY 13: Weavers Who Produced More Fabric Than Cooperative Average'
\echo 'Business Question: Which weavers have returned cloth yardage exceeding the peer average?'
\echo 'SQL Concepts: Subquery in HAVING clause, Aggregation'
\echo '========================================================================'
SELECT 
    m.member_code,
    m.full_name AS weaver_name,
    ROUND(SUM(fr.quantity_metres), 2) AS total_fabric_woven_m
FROM members m
JOIN fabric_receipts fr ON m.member_id = fr.member_id
GROUP BY m.member_code, m.full_name
HAVING SUM(fr.quantity_metres) > (
    SELECT AVG(weaver_total)
    FROM (
        SELECT SUM(quantity_metres) AS weaver_total
        FROM fabric_receipts
        GROUP BY member_id
    ) avg_sub
)
ORDER BY total_fabric_woven_m DESC;

\echo ''
\echo '========================================================================'
\echo 'QUERY 14: Unallocated Orders or Order Lines with Pending Production Capacity'
\echo 'Business Question: Are there order line items that have not yet been fully allocated?'
\echo 'SQL Concepts: LEFT JOIN, IS NULL / Difference filter, Aggregate SUM'
\echo '========================================================================'
SELECT 
    o.order_number,
    oi.fabric_type,
    oi.required_metres,
    COALESCE(SUM(a.target_metres), 0.00) AS allocated_metres,
    ROUND(oi.required_metres - COALESCE(SUM(a.target_metres), 0.00), 2) AS unallocated_balance_m
FROM orders o
JOIN order_items oi ON o.order_id = oi.order_id
LEFT JOIN allocations a ON oi.order_item_id = a.order_item_id
WHERE o.status NOT IN ('COMPLETED', 'CANCELLED')
GROUP BY o.order_number, oi.fabric_type, oi.required_metres
HAVING oi.required_metres > COALESCE(SUM(a.target_metres), 0.00)
ORDER BY unallocated_balance_m DESC;

\echo ''
\echo '========================================================================'
\echo 'QUERY 15: Monthly Raw Material Distribution Trend'
\echo 'Business Question: How much yarn in kilograms has been disbursed per month?'
\echo 'SQL Concepts: Date Functions (DATE_TRUNC, TO_CHAR), GROUP BY, SUM'
\echo '========================================================================'
SELECT 
    TO_CHAR(DATE_TRUNC('month', issue_date), 'YYYY-Mon') AS distribution_month,
    COUNT(yarn_issue_id) AS total_vouchers_issued,
    ROUND(SUM(quantity_kg), 2) AS total_yarn_weight_kg
FROM yarn_issues
GROUP BY DATE_TRUNC('month', issue_date)
ORDER BY DATE_TRUNC('month', issue_date) DESC;

\echo ''
\echo '========================================================================'
\echo 'QUERY 16: Multi-Weaver Collaborative Orders Analysis'
\echo 'Business Question: Which orders require multiple weavers working concurrently?'
\echo 'SQL Concepts: Multiple Table JOIN, COUNT(DISTINCT ...), HAVING'
\echo '========================================================================'
SELECT 
    o.order_number,
    c.customer_name,
    COUNT(DISTINCT a.member_id) AS concurrent_weavers_assigned,
    ROUND(SUM(a.target_metres), 2) AS total_order_allocated_m
FROM orders o
JOIN customers c ON o.customer_id = c.customer_id
JOIN allocations a ON o.order_id = a.order_id
GROUP BY o.order_number, c.customer_name
HAVING COUNT(DISTINCT a.member_id) > 1
ORDER BY concurrent_weavers_assigned DESC, o.order_number;

\echo ''
\echo '========================================================================'
\echo 'QUERY 17: Weavers Receiving Luxury Raw Materials (Mulberry Silk or Zari)'
\echo 'Business Question: Which weavers have handled expensive silk or gold zari raw materials?'
\echo 'SQL Concepts: Subquery with IN predicate, Distinct weaver selection'
\echo '========================================================================'
SELECT DISTINCT 
    m.member_code,
    m.full_name AS master_artisan,
    m.phone,
    m.address
FROM members m
WHERE m.member_id IN (
    SELECT DISTINCT yi.member_id
    FROM yarn_issues yi
    JOIN yarn_types yt ON yi.yarn_type_id = yt.yarn_type_id
    WHERE yt.yarn_code IN ('YRN-SLK-MUL', 'YRN-ZRI-GLD')
)
ORDER BY m.member_code;

\echo ''
\echo '========================================================================'
\echo 'QUERY 18: Payment Mode Distribution and Financial Clearance Rate'
\echo 'Business Question: How are member payments split across payment methods and statuses?'
\echo 'SQL Concepts: GROUP BY multiple dimensions, Aggregation (SUM, COUNT)'
\echo '========================================================================'
SELECT 
    payment_mode,
    payment_status,
    COUNT(payment_id) AS transaction_count,
    ROUND(SUM(amount), 2) AS total_amount_inr,
    ROUND(AVG(amount), 2) AS average_transaction_inr
FROM payments
GROUP BY payment_mode, payment_status
ORDER BY payment_mode, payment_status;

\echo ''
\echo '========================================================================'
\echo 'QUERY 19: Comprehensive Cooperative Order Book Master Report'
\echo 'Business Question: Full operational overview linking orders, customers, allocations,'
\echo '                   weavers, and fabric items.'
\echo 'SQL Concepts: 5-Table INNER & LEFT JOIN, String Aggregation (STRING_AGG)'
\echo '========================================================================'
SELECT 
    o.order_number,
    c.customer_name,
    o.status AS order_status,
    o.due_date,
    STRING_AGG(DISTINCT m.full_name, ', ') AS assigned_weavers,
    COUNT(DISTINCT a.allocation_id) AS total_job_cards,
    ROUND(SUM(a.target_metres), 2) AS total_target_metres
FROM orders o
JOIN customers c ON o.customer_id = c.customer_id
LEFT JOIN allocations a ON o.order_id = a.order_id
LEFT JOIN members m ON a.member_id = m.member_id
GROUP BY o.order_number, c.customer_name, o.status, o.due_date
ORDER BY o.due_date ASC
LIMIT 12;

\echo ''
\echo '========================================================================'
\echo 'QUERY 20: Weaver Seniority and Longevity Analysis'
\echo 'Business Question: How long have active weavers been with the cooperative?'
\echo 'SQL Concepts: AGE(), CURRENT_DATE, Date formatting, Sorting'
\echo '========================================================================'
SELECT 
    member_code,
    full_name,
    join_date,
    AGE(CURRENT_DATE, join_date) AS membership_duration,
    status
FROM members
WHERE status = 'ACTIVE'
ORDER BY join_date ASC
LIMIT 10;

\echo ''
\echo '========================================================================'
\echo 'QUERY 21: Query Cost & Execution Plan Inspection: Overdue Orders'
\echo 'SQL Concept: EXPLAIN ANALYZE for Performance Verification'
\echo '========================================================================'
EXPLAIN ANALYZE
SELECT 
    o.order_number,
    c.customer_name,
    o.order_date,
    o.due_date,
    o.status,
    (CURRENT_DATE - o.due_date) AS days_overdue
FROM orders o
JOIN customers c ON o.customer_id = c.customer_id
WHERE o.due_date < CURRENT_DATE 
  AND o.status NOT IN ('COMPLETED', 'CANCELLED');

\echo ''
\echo '========================================================================'
\echo 'QUERY 22: Query Cost & Execution Plan Inspection: Weaver Production Yield'
\echo 'SQL Concept: EXPLAIN ANALYZE for CTEs and Hash Join'
\echo '========================================================================'
EXPLAIN ANALYZE
WITH yarn_agg AS (
    SELECT member_id, SUM(quantity_kg) AS total_yarn 
    FROM yarn_issues GROUP BY member_id
),
fabric_agg AS (
    SELECT member_id, SUM(quantity_metres) AS total_fabric 
    FROM fabric_receipts GROUP BY member_id
)
SELECT m.member_code, m.full_name, ya.total_yarn, fa.total_fabric
FROM members m
LEFT JOIN yarn_agg ya ON m.member_id = ya.member_id
LEFT JOIN fabric_agg fa ON m.member_id = fa.member_id;
