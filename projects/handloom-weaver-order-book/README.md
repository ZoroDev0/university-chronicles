# Handloom Weaver Cooperative Order Book Database Using SQL

<!-- uc-header:start -->

<p align="center">
  <img src="https://img.shields.io/badge/College%20project-15131a?style=flat-square" alt="College project">
  <img src="https://img.shields.io/badge/Status-Runs%20locally-5b5650?style=flat-square" alt="Status: Runs locally">
  <img src="https://img.shields.io/badge/PostgreSQL-30363d?style=flat-square" alt="PostgreSQL">
  <img src="https://img.shields.io/badge/SQL-30363d?style=flat-square" alt="SQL">
</p>

<p align="center"><a href="Handloom_Weaver_Cooperative_DBMS_Report.pdf">Report</a> · <a href="../README.md">All projects</a></p>

<!-- uc-header:end -->

<p align="center"><a href="https://chronicles-demos.vercel.app/handloom-weaver-order-book/"><b>▶ Watch the demo video</b></a></p>


A comprehensive, normalized PostgreSQL database implementation and command-line management system designed for a **Handloom Weavers' Cooperative Society**. Built for B.Tech Computer Science & Engineering (Semester III) — **Database Management Systems (DBMS)** Case Study.

---

## 1. Problem Statement

Handloom weaving cooperatives form the economic backbone of traditional Indian textile artisan clusters (e.g., Sambalpuri, Pochampally, Chanderi, Kanchipuram, Banarasi). A handloom cooperative operates on a collective production model:
1. **Bulk Orders:** Apex government bodies (e.g., Co-optex, Boyanika, CCIC) and commercial design houses (e.g., Fabindia, Raw Mango) place bulk contracts for handwoven fabrics.
2. **Material Distribution:** The cooperative maintains a centralized raw material depot from which yarn (cotton, mulberry silk, tussar silk, zari) is weighed and distributed to member weavers against specific order quotas.
3. **Decentralized Weaving & Job Allocation:** Individual master artisans weave fabric on their pit looms or frame looms according to job-card specifications.
4. **Intake Inspection & Depot Quality Checks:** Finished fabric is returned to the depot, checked for defects (reed marks, pick variation, staining), and graded (ACCEPTED, PARTIAL, REJECTED).
5. **Wage Disbursements:** Weavers are paid conversion wages per metre woven, while advances and pending dues must be balanced against approved yardage.

Without an ACID-compliant relational database management system, paper order books and manual ledgers suffer from severe operational bottlenecks:
- Inability to trace raw yarn inventory disbursed against yardage received (material leakage).
- Untracked overdue delivery deadlines leading to contractual penalties from institutional buyers.
- Double-counting errors and payment discrepancies between depot clerks and weaver passbooks.
- Inequitable workload distribution where certain member weavers receive no job allocations in a given month.

---

## 2. Objectives

The primary objective is to implement a robust, normalized relational database in PostgreSQL that enforces cooperative business rules at the schema level and provides instantaneous terminal-driven decision support for the Cooperative Secretary:

1. **Material Traceability:** Calculate exact yarn issued (kg) and finished fabric received (metres) per weaver.
2. **Delivery SLA Monitoring:** Automatically detect and flag orders past their contract due dates with overdue day counts.
3. **Payroll & Wage Ledger:** Compute total wages earned, funds disbursed, and outstanding pending liabilities per member without join duplication anomalies.
4. **Workload Equity:** Identify active member weavers who received zero job allocations in the current calendar month.
5. **Production Yield Analysis:** Determine weaving efficiency (fabric metres produced per kilogram of yarn) by order and handle mathematical division-by-zero safely.
6. **Schema-Level Integrity:** Guarantee that business rules (positive measurements, non-negative amounts, date chronology, status domains) are enforced via PostgreSQL declarative constraints rather than client-side code.
7. **Role-Based Security:** Implement distinct PostgreSQL database roles (`manager` vs `clerk`) with strict Principle of Least Privilege via `GRANT` and `REVOKE`.

---

## 3. Technologies

- **Database Management System:** PostgreSQL 14+ (Demonstrated on PostgreSQL 18.4)
- **Data Definition & Query Language:** SQL (PostgreSQL dialect: POSIX Regex, GENERATED ALWAYS AS, IDENTITY columns, CTEs, Window Aggregations)
- **Terminal Client:** `psql` command-line interactive shell
- **Access Control:** PostgreSQL Role-Based Access Control (`CREATE ROLE`, `GRANT`, `REVOKE`, `SET ROLE`)
- **Query Optimization:** PostgreSQL `EXPLAIN ANALYZE` for buffer inspection and execution plan profiling
- **Diagramming & Architecture:** Python Matplotlib / PIL (PNG & Vector PDF), Mermaid (`er_diagram.mmd`), PlantUML (`er_diagram.puml`)

---

## 4. System Requirements

- **Operating System:** macOS, Linux (Ubuntu/Debian/RHEL), or Windows (WSL2/Native)
- **Database Server:** PostgreSQL 14.0 or higher
- **Command Line Utilities:** `psql` (installed and added to system `$PATH`), `python3` with `matplotlib` (for diagram generation)
- **Storage & Memory:** Minimal (< 50 MB disk, 512 MB RAM sufficient for local cluster)

---

## 5. Database Design

The schema follows a fully normalized relational structure (Third Normal Form / Boyce-Codd Normal Form) partitioned across **9 core entities**:
- **Master Registries:** `members`, `customers`, `yarn_types`
- **Commercial Agreements:** `orders`, `order_items`
- **Shop-Floor Operations:** `allocations`, `yarn_issues`, `fabric_receipts`
- **Financial Disbursements:** `payments`

### Relational Design Decisions:
1. **Surrogate Primary Keys with Natural Candidate Keys:** Every table utilizes an auto-incrementing `INTEGER GENERATED ALWAYS AS IDENTITY` surrogate key for join efficiency, paired with a mandatory, non-null `UNIQUE` natural candidate business key (e.g., `member_code`, `order_number`, `yarn_code`, `issue_reference`).
2. **Decoupled Allocation and Material Ledgers:** Work assignments (`allocations`) track weaver job cards. Physical raw material disbursement vouchers (`yarn_issues`) reference both the order and weaver directly, while maintaining a foreign key to `allocations` with `ON DELETE SET NULL`. This ensures the legal inventory store ledger is preserved even if a shop-floor job card is restructured.
3. **Composite Foreign Key for Physical Accountability:** In `fabric_receipts`, the composite foreign key `(allocation_id, member_id)` references `allocations(allocation_id, member_id)`. This structurally prevents a clerk from crediting finished cloth to a weaver different from the artisan assigned to that work order.

---

## 6. ER Diagram

The ER diagram illustrates the complete relational model, primary keys, candidate keys, foreign keys, and cardinalities.

- **High-Resolution PNG:** [`er_diagram.png`](file://./er_diagram.png)
- **Vector PDF:** [`er_diagram.pdf`](file://./er_diagram.pdf)
- **Mermaid Source:** [`er_diagram.mmd`](file://./er_diagram.mmd)
- **PlantUML Source:** [`er_diagram.puml`](file://./er_diagram.puml)

### Entity-Relationship Architecture (Mermaid)

```mermaid
erDiagram
    CUSTOMERS ||--o{ ORDERS : "places (1:N)"
    ORDERS ||--|{ ORDER_ITEMS : "contains (1:N, CASCADE)"
    ORDERS ||--o{ ALLOCATIONS : "allocates (1:N, RESTRICT)"
    MEMBERS ||--o{ ALLOCATIONS : "assigned_to (1:N, RESTRICT)"
    ORDER_ITEMS ||--o{ ALLOCATIONS : "fulfills (1:N, SET NULL)"
    ORDERS ||--o{ YARN_ISSUES : "material_for (1:N, RESTRICT)"
    MEMBERS ||--o{ YARN_ISSUES : "distributed_to (1:N, RESTRICT)"
    YARN_TYPES ||--o{ YARN_ISSUES : "specifies (1:N, RESTRICT)"
    ALLOCATIONS ||--o{ YARN_ISSUES : "job_card (1:N, SET NULL)"
    ALLOCATIONS ||--o{ FABRIC_RECEIPTS : "intake_from (1:N, RESTRICT)"
    MEMBERS ||--o{ PAYMENTS : "paid_to (1:N, RESTRICT)"
    ORDERS ||--o{ PAYMENTS : "settles (1:N, SET NULL)"
```

---

## 7. Tables

### 1. `members`
Stores artisan handloom weavers enrolled in the cooperative society.
- `member_id` (INT, PK, IDENTITY)
- `member_code` (VARCHAR(20), UNIQUE, NOT NULL) — e.g., 'MBR-001'
- `full_name` (VARCHAR(100), NOT NULL)
- `phone` (VARCHAR(20), NOT NULL, CHECK regex)
- `email` (VARCHAR(100), UNIQUE)
- `address` (TEXT, NOT NULL)
- `join_date` (DATE, NOT NULL, DEFAULT CURRENT_DATE)
- `status` (VARCHAR(20), NOT NULL, DEFAULT 'ACTIVE', CHECK domain)
- `bank_account_no` (VARCHAR(30), NOT NULL)
- `created_at` (TIMESTAMP, NOT NULL, DEFAULT CURRENT_TIMESTAMP)

### 2. `customers`
Stores wholesale buyers, state apex cooperative federations, and retail chains.
- `customer_id` (INT, PK, IDENTITY)
- `customer_code` (VARCHAR(20), UNIQUE, NOT NULL) — e.g., 'CUST-001'
- `customer_name` (VARCHAR(100), NOT NULL)
- `phone` (VARCHAR(20), NOT NULL)
- `email` (VARCHAR(100), UNIQUE)
- `address` (TEXT, NOT NULL)
- `created_at` (TIMESTAMP, NOT NULL, DEFAULT CURRENT_TIMESTAMP)

### 3. `orders`
Stores master commercial contract orders placed by customers.
- `order_id` (INT, PK, IDENTITY)
- `order_number` (VARCHAR(30), UNIQUE, NOT NULL) — e.g., 'ORD-2026-001'
- `customer_id` (INT, NOT NULL, FK -> customers)
- `order_date` (DATE, NOT NULL, DEFAULT CURRENT_DATE)
- `due_date` (DATE, NOT NULL)
- `status` (VARCHAR(20), NOT NULL, DEFAULT 'PLACED', CHECK domain)
- `total_amount` (NUMERIC(12,2), NOT NULL, DEFAULT 0.00, CHECK >= 0)
- `notes` (TEXT)
- `created_at` (TIMESTAMP, NOT NULL, DEFAULT CURRENT_TIMESTAMP)

### 4. `order_items`
Stores the detailed bill of fabric varieties and yardage per contract.
- `order_item_id` (INT, PK, IDENTITY)
- `order_id` (INT, NOT NULL, FK -> orders ON DELETE CASCADE)
- `fabric_type` (VARCHAR(50), NOT NULL)
- `required_metres` (NUMERIC(10,2), NOT NULL, CHECK > 0)
- `rate_per_metre` (NUMERIC(10,2), NOT NULL, CHECK >= 0)
- `line_total` (NUMERIC(12,2), GENERATED ALWAYS AS (required_metres * rate_per_metre) STORED)

### 5. `yarn_types`
Stores standardized specifications and procurement costs of raw yarn.
- `yarn_type_id` (INT, PK, IDENTITY)
- `yarn_code` (VARCHAR(20), UNIQUE, NOT NULL) — e.g., 'YRN-COT-60'
- `yarn_name` (VARCHAR(100), NOT NULL)
- `unit` (VARCHAR(10), NOT NULL, DEFAULT 'kg', CHECK = 'kg')
- `cost_per_kg` (NUMERIC(10,2), NOT NULL, CHECK >= 0)
- `description` (TEXT)

### 6. `allocations`
Stores production work orders (job cards) assigned to member weavers.
- `allocation_id` (INT, PK, IDENTITY)
- `order_id` (INT, NOT NULL, FK -> orders ON DELETE RESTRICT)
- `member_id` (INT, NOT NULL, FK -> members ON DELETE RESTRICT)
- `order_item_id` (INT, FK -> order_items ON DELETE SET NULL)
- `allocation_date` (DATE, NOT NULL, DEFAULT CURRENT_DATE)
- `target_metres` (NUMERIC(10,2), NOT NULL, CHECK > 0)
- `status` (VARCHAR(20), NOT NULL, DEFAULT 'ALLOCATED', CHECK domain)
- `created_at` (TIMESTAMP, NOT NULL, DEFAULT CURRENT_TIMESTAMP)

### 7. `yarn_issues`
Stores raw yarn store issue vouchers distributed to weavers.
- `yarn_issue_id` (INT, PK, IDENTITY)
- `order_id` (INT, NOT NULL, FK -> orders ON DELETE RESTRICT)
- `member_id` (INT, NOT NULL, FK -> members ON DELETE RESTRICT)
- `yarn_type_id` (INT, NOT NULL, FK -> yarn_types ON DELETE RESTRICT)
- `allocation_id` (INT, FK -> allocations ON DELETE SET NULL)
- `issue_date` (DATE, NOT NULL, DEFAULT CURRENT_DATE)
- `quantity_kg` (NUMERIC(10,2), NOT NULL, CHECK > 0)
- `issue_reference` (VARCHAR(30), UNIQUE, NOT NULL) — e.g., 'YIS-2026-001'
- `created_at` (TIMESTAMP, NOT NULL, DEFAULT CURRENT_TIMESTAMP)

### 8. `fabric_receipts`
Stores quality inspection intake records of cloth returned by weavers.
- `fabric_receipt_id` (INT, PK, IDENTITY)
- `allocation_id` (INT, NOT NULL)
- `member_id` (INT, NOT NULL)
- `receipt_date` (DATE, NOT NULL, DEFAULT CURRENT_DATE)
- `quantity_metres` (NUMERIC(10,2), NOT NULL, CHECK > 0)
- `quality_status` (VARCHAR(20), NOT NULL, DEFAULT 'ACCEPTED', CHECK domain)
- `receipt_reference` (VARCHAR(30), UNIQUE, NOT NULL) — e.g., 'FRC-2026-001'
- `remarks` (TEXT)
- `created_at` (TIMESTAMP, NOT NULL, DEFAULT CURRENT_TIMESTAMP)

### 9. `payments`
Stores weaving conversion wages and advances disbursed into weaver bank accounts.
- `payment_id` (INT, PK, IDENTITY)
- `member_id` (INT, NOT NULL, FK -> members ON DELETE RESTRICT)
- `order_id` (INT, FK -> orders ON DELETE SET NULL)
- `payment_date` (DATE, NOT NULL, DEFAULT CURRENT_DATE)
- `amount` (NUMERIC(10,2), NOT NULL, CHECK > 0)
- `payment_reference` (VARCHAR(30), UNIQUE, NOT NULL) — e.g., 'PAY-2026-001'
- `payment_status` (VARCHAR(20), NOT NULL, DEFAULT 'PAID', CHECK domain)
- `payment_mode` (VARCHAR(20), DEFAULT 'BANK_TRANSFER', CHECK domain)
- `created_at` (TIMESTAMP, NOT NULL, DEFAULT CURRENT_TIMESTAMP)

---

## 8. Keys

### Key Design Decisions Table

| Table | Primary Key | Candidate Key(s) | Composite Key(s) | Foreign Keys | Academic Justification |
|---|---|---|---|---|---|
| `members` | `member_id` | `member_code`, `email` | None | None | Surrogate integer key ensures fast foreign key indexing; `member_code` acts as natural business identifier. |
| `customers` | `customer_id` | `customer_code`, `email` | None | None | `customer_code` identifies institutional buyers without exposing internal surrogate sequences. |
| `orders` | `order_id` | `order_number` | None | `customer_id` -> `customers` | Restricts customer deletion if active historical orders exist. |
| `order_items` | `order_item_id` | None | `(order_id, fabric_type)` | `order_id` -> `orders` | Composite unique key prevents duplicate fabric lines inside the same contract order. |
| `yarn_types` | `yarn_type_id` | `yarn_code` | None | None | Standard inventory SKU ensures yarn varieties (count, ply, fiber) are uniquely cataloged. |
| `allocations` | `allocation_id` | None | `(allocation_id, member_id)` | `order_id` -> `orders`, `member_id` -> `members`, `order_item_id` -> `order_items` | Composite unique key enables composite foreign key enforcement in downstream intake receipts. |
| `yarn_issues` | `yarn_issue_id` | `issue_reference` | None | `order_id` -> `orders`, `member_id` -> `members`, `yarn_type_id` -> `yarn_types`, `allocation_id` -> `allocations` | Multiple foreign keys maintain material ledger integrity across orders, artisans, and inventory stock. |
| `fabric_receipts` | `fabric_receipt_id` | `receipt_reference` | None | `(allocation_id, member_id)` -> `allocations(allocation_id, member_id)` | Composite foreign key mathematically prevents assigning cloth intake to a member not on that job allocation. |
| `payments` | `payment_id` | `payment_reference` | None | `member_id` -> `members`, `order_id` -> `orders` | Statutory financial disbursements remain tied to member even if parent order is purged (`ON DELETE SET NULL`). |

---

## 9. Constraints

All business rules are enforced declaratively in the schema:

1. **NOT NULL Constraints:** Applied to all essential business attributes (`full_name`, `phone`, `order_number`, `order_date`, `due_date`, `quantity_kg`, `quantity_metres`, `amount`).
2. **UNIQUE Constraints:** Applied to natural keys (`member_code`, `customer_code`, `order_number`, `yarn_code`, `issue_reference`, `receipt_reference`, `payment_reference`).
3. **CHECK Constraints:**
   - Positive quantities: `CHECK (quantity_kg > 0)`, `CHECK (quantity_metres > 0)`, `CHECK (target_metres > 0)`.
   - Non-negative financial rates: `CHECK (amount > 0)`, `CHECK (total_amount >= 0)`, `CHECK (cost_per_kg >= 0)`, `CHECK (rate_per_metre >= 0)`.
   - Date validation: `CONSTRAINT chk_orders_due_date CHECK (due_date >= order_date)` guarantees contract delivery cannot precede placement.
   - Status domain validation:
     - `members.status IN ('ACTIVE', 'INACTIVE', 'SUSPENDED')`
     - `orders.status IN ('PLACED', 'IN_PROGRESS', 'COMPLETED', 'CANCELLED')`
     - `allocations.status IN ('ALLOCATED', 'IN_PROGRESS', 'COMPLETED', 'CANCELLED')`
     - `fabric_receipts.quality_status IN ('ACCEPTED', 'PARTIAL', 'REJECTED')`
     - `payments.payment_status IN ('PENDING', 'PARTIAL', 'PAID')`
   - Phone format validation: `CHECK (phone ~ '^[0-9+ -]{10,20}$')` ensures valid international phone strings.
4. **DEFAULT Constraints:** Automatic timestamps (`created_at DEFAULT CURRENT_TIMESTAMP`), dates (`DEFAULT CURRENT_DATE`), and default states (`'ACTIVE'`, `'PLACED'`, `'ALLOCATED'`, `'ACCEPTED'`, `'PAID'`).

---

## 10. Referential Actions

The database demonstrates all three required referential actions based on real cooperative business semantics:

### 1. `ON DELETE CASCADE`
- **Relationship:** `orders` $\rightarrow$ `order_items`
- **Rationale:** An order line item has no independent business or physical existence apart from its parent contract order. If an order agreement is purged from the database, all its constituent fabric requirement lines must be automatically removed to prevent orphaned line records.

### 2. `ON DELETE RESTRICT`
- **Relationship:** `members` $\rightarrow$ `allocations`, `members` $\rightarrow$ `yarn_issues`, `customers` $\rightarrow$ `orders`
- **Rationale:** An artisan weaver who has been issued cooperative yarn, assigned an open production allocation, or paid wages represents active legal and financial liability. PostgreSQL prevents deleting the parent member record while dependent transactional rows exist, preventing catastrophic audit loss.

### 3. `ON DELETE SET NULL`
- **Relationship:** `allocations` $\rightarrow$ `yarn_issues.allocation_id`, `orders` $\rightarrow$ `payments.order_id`, `order_items` $\rightarrow$ `allocations.order_item_id`
- **Rationale:** A physical raw yarn voucher (`yarn_issues`) represents material physically disbursed from cooperative stores. If a shop-floor job allocation is restructured or cancelled, the physical inventory voucher must never be deleted; instead, `allocation_id` is set to `NULL`, preserving the material stock ledger and financial audit trail. Similarly, bank wage disbursements (`payments`) must permanently remain on the financial ledger even if the customer order reference is expunged.

---

## 11. Normalization

The schema has been formally normalized through First Normal Form (1NF), Second Normal Form (2NF), and Third Normal Form (3NF).

### First Normal Form (1NF)
- **Requirement:** Atomic attributes (no repeating groups, comma-separated lists, or multi-valued fields); every column contains single scalar values; unique primary key on each table.
- **Implementation:** Customer addresses, weaver phone numbers, and fabric items are decomposed into atomic attributes. Rather than storing a comma-separated list of fabric varieties inside an order row, the 1-to-many relationship is extracted into atomic rows in `order_items`.

### Second Normal Form (2NF)
- **Requirement:** Satisfies 1NF and contains no partial functional dependencies (no non-prime attribute may functionally depend on a proper subset of any candidate key).
- **Implementation:** In composite candidate keys such as `order_items (order_id, fabric_type)`, attributes like `required_metres` and `rate_per_metre` depend on the *entire* combination of `(order_id, fabric_type)`, not solely on `order_id`. Customer contact details depend strictly on `customer_id` and are separated into `customers`, preventing partial dependencies within `orders`.

### Third Normal Form (3NF)
- **Requirement:** Satisfies 2NF and contains no transitive functional dependencies (no non-prime attribute may functionally depend on another non-prime attribute: $X \rightarrow Y$ where $Y \rightarrow Z$).
- **Implementation:** 
  - Customer addresses and names are not stored in `orders`. If stored in `orders`, there would exist a transitive dependency: `order_id -> customer_id -> customer_name`.
  - Raw yarn costs and descriptions are not stored in `yarn_issues`. They depend strictly on `yarn_type_id` in `yarn_types`.
  - All non-key attributes depend directly, solely, and completely on the primary key: *"The key, the whole key, and nothing but the key, so help me Codd."*

---

## 12. Roles and Permissions

PostgreSQL Role-Based Access Control (RBAC) is implemented in [`roles.sql`](file://./roles.sql) to enforce the Principle of Least Privilege:

### Role 1: `manager` (Cooperative Secretary / Production Head)
- **Scope:** Full administrative and operational supervision across the society.
- **Granted Privileges:** `SELECT`, `INSERT`, `UPDATE`, `DELETE` on all tables in `public` schema; `USAGE, SELECT` on all identity sequences.
- **Authorized Operations:** Creates contracts, modifies weaver masters, authorizes wage disbursements, deletes test records, and compiles analytical reports.

### Role 2: `clerk` (Store & Depot Intake Clerk)
- **Scope:** Day-to-day warehouse data entry for material distribution and cloth inspection.
- **Granted Privileges:** `SELECT` on all catalog tables (`members`, `customers`, `orders`, `yarn_types`, `payments`); `INSERT, UPDATE` on operational vouchers (`yarn_issues`, `fabric_receipts`, `allocations`).
- **Strictly Revoked / Prohibited Privileges:** `DELETE` on **all tables**; `INSERT, UPDATE` on sensitive master tables (`members`, `customers`, `orders`, `order_items`, `yarn_types`, `payments`).
- **Security Boundary:** A clerk attempting an unauthorized `DELETE FROM orders` or `INSERT INTO payments` is blocked by the PostgreSQL engine with `ERROR 42501 (permission denied)`.

---

## 13. Seed Data

The database is seeded with substantial, realistic operational data reflecting authentic Indian handloom clusters (Sambalpur, Pochampally, Chanderi, Kanchipuram, Varanasi, Nuapatna, Ilkal, Dhaniakhali, Sualkuchi).

### Volume Metrics:
- **Members (Weavers):** 35 rows (30 Active, 3 Inactive, 2 Suspended)
- **Customers:** 18 rows (Apex co-ops: Boyanika, Co-optex, Hantex, APCO; Retailers: Fabindia, Raw Mango, Good Earth)
- **Yarn Types:** 10 varieties (Organic Cotton 60s/80s/100s, Mulberry Silk, Tussar Wild Silk, Eri Silk, Merino Wool, 24K Zari)
- **Orders:** 28 bulk contracts
- **Order Items:** 43 fabric specification line items
- **Allocations:** 46 work assignment job cards
- **Yarn Issues:** 58 store disbursement records
- **Fabric Receipts:** 56 cloth inspection intake vouchers
- **Payments:** 46 wage payment and advance ledger rows

### Seed Scenarios Verified:
- **Scenario 1:** 10 Completed Orders with fulfilled quotas.
- **Scenario 2:** 8 In-Progress Orders on track.
- **Scenario 3:** 6 Orders past due date (overdue) requiring immediate management intervention.
- **Scenario 4:** Master weavers with multiple yarn issues across projects.
- **Scenario 5:** Weavers with progressive, multiple fabric receipts on the same allocation.
- **Scenario 6:** Weavers with pending and partial payment balances.
- **Scenario 7:** Weavers with fully cleared accounts.
- **Scenario 8:** Active weavers (MBR-025 to MBR-030) deliberately given **no allocation in the current calendar month**.
- **Scenario 9:** Large orders distributed across multiple collaborative weavers.
- **Scenario 10:** Multi-yarn orders combining silk warp and metallic zari weft.

---

## 14. SQL Queries

All 22 analytical queries are contained in [`queries.sql`](file://./queries.sql). Each query is documented with its business question, SQL concepts demonstrated, and design rationale.

### Summary of Queries:
1. **Query 1 (Primary 1):** Total Yarn Issued and Fabric Received Per Weaver (`CTE`, `LEFT JOIN`, `COALESCE`, prevents Cartesian product).
2. **Query 2 (Primary 2):** Orders Past Their Due Date with Overdue Day Count (Date arithmetic `CURRENT_DATE - due_date`, `WHERE`, `ORDER BY DESC`).
3. **Query 3 (Primary 3):** Weaver Payment & Pending Wage Ledger (Dual pre-aggregated CTEs for earned vs disbursed funds).
4. **Query 4 (Primary 4):** Active Weavers with Zero Allocations in Current Calendar Month (`NOT EXISTS` correlated subquery, `DATE_TRUNC`).
5. **Query 5 (Primary 5):** Weaving Yield Efficiency: Fabric Metres Produced per Kilogram of Yarn by Order (Safe division using `NULLIF`).
6. **Query 6:** Customer Revenue Contribution and Line Item Aggregations (`COUNT`, `SUM`, `AVG`, `GROUP BY`).
7. **Query 7:** High-Volume Raw Yarn Consumption by Yarn Variety (Inventory cost analysis).
8. **Query 8:** Master Weaver Capacity Ranking with `HAVING` Filter (`HAVING SUM(target_metres) >= 200`).
9. **Query 9:** Dynamic Contract Operational Health Brackets (`CASE` expressions: `OVERDUE (CRITICAL)`, `DUE SOON`, `ON TRACK`).
10. **Query 10:** Inspection Quality Analysis: Defect Rate and Acceptance Ratio by Weaver (Conditional `SUM(CASE ...)`).
11. **Query 11:** Top 5 Highest-Valued Orders with Fabric Breakdown (Derived table subquery in `FROM`, `LIMIT`).
12. **Query 12:** Orders Exceeding Average Cooperative Contract Value (Scalar subquery with `AVG`).
13. **Query 13:** Weavers Exceeding Peer Average Fabric Production (Subquery in `HAVING`).
14. **Query 14:** Unallocated Order Lines with Pending Capacity (`LEFT JOIN`, `IS NULL` difference).
15. **Query 15:** Monthly Raw Material Distribution Trend (`DATE_TRUNC`, `TO_CHAR`).
16. **Query 16:** Multi-Weaver Collaborative Orders Analysis (`COUNT(DISTINCT member_id) > 1`).
17. **Query 17:** Weavers Receiving Luxury Raw Materials (Mulberry Silk or Zari) (`IN` subquery).
18. **Query 18:** Payment Mode Distribution and Clearance Status (`GROUP BY` multiple columns).
19. **Query 19:** Comprehensive Cooperative Order Book Master Report (5-table join, `STRING_AGG`).
20. **Query 20:** Weaver Seniority and Longevity Analysis (`AGE()`, `CURRENT_DATE`).
21. **Query 21:** Performance Verification: Execution Plan for Overdue Orders (`EXPLAIN ANALYZE`).
22. **Query 22:** Performance Verification: Hash Left Join and Aggregate Costs for Production Yield (`EXPLAIN ANALYZE`).

---

## 15. Query Results

Real query outputs generated directly from `psql` are saved in [`query_outputs.txt`](file://./query_outputs.txt). Below are representative terminal outputs for the 5 primary business questions:

### Output 1: Yarn Issued and Fabric Received Per Weaver
```text
 member_code |     weaver_name      | membership_status | total_yarn_issued_kg | total_fabric_received_m 
-------------+----------------------+-------------------+----------------------+-------------------------
 MBR-001     | Arjun Meher          | ACTIVE            |               108.50 |                  375.00
 MBR-003     | Padmanabh Das        | ACTIVE            |                64.50 |                  303.00
 MBR-007     | Gaddam Narayana      | ACTIVE            |                52.50 |                  262.00
 MBR-005     | Venkat Ramanaiah     | ACTIVE            |                55.50 |                  250.00
 MBR-002     | Laxmi Priya Meher    | ACTIVE            |                83.50 |                  245.00
 MBR-015     | Subhas Basak         | ACTIVE            |                73.00 |                  220.00
 MBR-010     | Anand Ansari         | ACTIVE            |                53.00 |                  210.00
 MBR-012     | Muthukumar Swami     | ACTIVE            |                59.00 |                  178.00
 MBR-008     | Ramesh Devangan      | ACTIVE            |                48.50 |                  170.00
 MBR-016     | Balaram Sarkar       | ACTIVE            |                20.00 |                  140.00
 MBR-018     | Mahadev Shettar      | ACTIVE            |                44.00 |                  135.00
 MBR-004     | Kalyani Sahoo        | ACTIVE            |                30.00 |                  100.00
 MBR-025     | Jitendra Vankar      | ACTIVE            |                 0.00 |                    0.00
```

### Output 2: Orders Past Their Due Date
```text
 order_number |              customer_name               | order_date |  due_date  | order_status | days_overdue | total_amount 
--------------+------------------------------------------+------------+------------+--------------+--------------+--------------
 ORD-2026-011 | Fabindia Overseas Pvt Ltd                | 2026-08-08 | 2026-09-12 | IN_PROGRESS  |           20 |    165000.00
 ORD-2026-012 | TRIFED (Ministry of Tribal Affairs)      | 2026-08-13 | 2026-09-17 | IN_PROGRESS  |           15 |    210000.00
 ORD-2026-013 | Dastkar Crafts Society                   | 2026-08-18 | 2026-09-22 | IN_PROGRESS  |           10 |     94000.00
 ORD-2026-014 | Jaypore (Aditya Birla Fashion & Retail)  | 2026-08-23 | 2026-09-25 | IN_PROGRESS  |            7 |    178000.00
 ORD-2026-015 | Reliance Trends Swadesh Handloom         | 2026-08-25 | 2026-09-27 | IN_PROGRESS  |            5 |    310000.00
 ORD-2026-016 | Mother Earth Retail Pvt Ltd              | 2026-08-28 | 2026-09-30 | IN_PROGRESS  |            2 |    125000.00
```

### Output 3: Pending Payment Per Member
```text
 member_code |     weaver_name     | bank_account_no | total_earned_inr | total_paid_inr | pending_balance_inr 
-------------+---------------------+-----------------+------------------+----------------+---------------------
 MBR-001     | Arjun Meher         | SBIN00014238910 |         79200.00 |       63500.00 |            15700.00
 MBR-010     | Anand Ansari        | BARB0VARANA451  |         46200.00 |       33000.00 |            13200.00
 MBR-002     | Laxmi Priya Meher   | SBIN00014238911 |         53900.00 |       42400.00 |            11500.00
 MBR-015     | Subhas Basak        | UBIN0543210987  |         48400.00 |       37000.00 |            11400.00
 MBR-003     | Padmanabh Das       | PUNB01928001245 |         66660.00 |       57500.00 |             9160.00
 MBR-018     | Mahadev Shettar     | CNRB0001122334  |         29700.00 |       20500.00 |             9200.00
 MBR-011     | Tahir Hussain       | BARB0VARANA452  |         17600.00 |        8500.00 |             9100.00
 MBR-005     | Venkat Ramanaiah    | ANDB00004128901 |         55000.00 |       46000.00 |             9000.00
```

### Output 4: Active Weavers With No Allocation This Month
```text
 member_id | member_code |     weaver_name      |     phone      | status | join_date  
-----------+-------------+----------------------+----------------+--------+------------
         3 | MBR-003     | Padmanabh Das        | +91-9845012303 | ACTIVE | 2024-01-26
         4 | MBR-004     | Kalyani Sahoo        | +91-9845012304 | ACTIVE | 2024-04-15
         7 | MBR-007     | Gaddam Narayana      | +91-9440192307 | ACTIVE | 2024-09-02
         9 | MBR-009     | Munna Lal Koli       | +91-9755012309 | ACTIVE | 2024-11-01
        10 | MBR-010     | Anand Ansari         | +91-9415012310 | ACTIVE | 2024-12-21
        11 | MBR-011     | Tahir Hussain        | +91-9415012311 | ACTIVE | 2025-01-20
        14 | MBR-014     | Shanmugam Pillai     | +91-9443012314 | ACTIVE | 2025-03-31
        16 | MBR-016     | Balaram Sarkar       | +91-9831012316 | ACTIVE | 2025-05-20
        17 | MBR-017     | Pranab Debnath       | +91-9831012317 | ACTIVE | 2025-06-19
        18 | MBR-018     | Mahadev Shettar      | +91-9844012318 | ACTIVE | 2025-07-19
        19 | MBR-019     | Gangavva Pattar      | +91-9844012319 | ACTIVE | 2025-08-18
        20 | MBR-020     | Chandrappa Somappa   | +91-9844012320 | ACTIVE | 2025-09-17
        21 | MBR-021     | Rukmini Bai Kasat    | +91-9822012321 | ACTIVE | 2025-10-17
        22 | MBR-022     | Eknath Shinde-Patil  | +91-9822012322 | ACTIVE | 2025-11-16
        23 | MBR-023     | Dhaneshwar Kalita    | +91-9435012323 | ACTIVE | 2025-12-06
        24 | MBR-024     | Dipali Boro          | +91-9435012324 | ACTIVE | 2025-12-26
        25 | MBR-025     | Jitendra Vankar      | +91-9879012325 | ACTIVE | 2026-01-25
        26 | MBR-026     | Meghji Premji Vankar | +91-9879012326 | ACTIVE | 2026-02-24
        27 | MBR-027     | Bhimji Shamji Vankar | +91-9879012327 | ACTIVE | 2026-03-16
        28 | MBR-028     | Dinesh Ansari        | +91-9415012328 | ACTIVE | 2026-04-05
        29 | MBR-029     | Kavita Rathore       | +91-9415012329 | ACTIVE | 2026-04-25
        30 | MBR-030     | Kishore Salvi        | +91-9879012330 | ACTIVE | 2026-05-15
```

### Output 5: Fabric Metres Produced per Kilogram of Yarn by Order
```text
 order_number |              customer_name               | yarn_issued_kg | fabric_received_m | metres_per_kg 
--------------+------------------------------------------+----------------+-------------------+---------------
 ORD-2026-005 | Anokhi Heritage Textiles                 |          37.50 |            200.00 |          5.33
 ORD-2026-004 | Co-optex (Tamil Nadu Handloom Weavers)   |          51.50 |            248.00 |          4.82
 ORD-2026-003 | Boyanika (Odisha State Co-op Society)    |          21.00 |            100.00 |          4.76
 ORD-2026-010 | Khadi and Village Industries Commission  |          63.00 |            300.00 |          4.76
 ORD-2026-007 | Raw Mango Luxury Handlooms               |          62.50 |            270.00 |          4.32
 ORD-2026-001 | Fabindia Overseas Pvt Ltd                |          90.50 |            340.00 |          3.76
 ORD-2026-002 | Central Cottage Industries Corp of India |          54.50 |            205.00 |          3.76
 ORD-2026-008 | APCO (Andhra Pradesh Weavers Co-op)      |          68.50 |            262.00 |          3.82
 ORD-2026-006 | Good Earth Design Studio                 |          63.00 |            278.00 |          4.41
 ORD-2026-009 | Antaran Artisan Craft (Tata Trusts)      |          34.00 |            155.00 |          4.56
```

---

## 16. Constraint Testing

The test suite in [`constraint_tests.sql`](file://./constraint_tests.sql) verifies that invalid operations are intercepted by PostgreSQL. All tests run inside transactions (`BEGIN; ... ROLLBACK;`) to preserve seed data. The real output log is in [`constraint_test_log.txt`](file://./constraint_test_log.txt).

### Constraint Test Summary Table:

| Test # | Constraint Type | Target Table & Column | Attempted Invalid Value | Expected Error | Actual PostgreSQL Error Code / Output | Status |
|---|---|---|---|---|---|---|
| **Test 1** | `NOT NULL` | `members.full_name` | `NULL` full name | Violation of NOT NULL | `ERROR: null value in column "full_name" violates not-null constraint` | **PASS** |
| **Test 2** | `UNIQUE` | `members.member_code` | Duplicate `'MBR-001'` | Violation of unique key | `ERROR: duplicate key value violates unique constraint "uq_members_code"` | **PASS** |
| **Test 3** | `CHECK` | `yarn_issues.quantity_kg` | `-5.00` kg | Negative quantity rejection | `ERROR: new row violates check constraint "chk_yarn_issues_qty"` | **PASS** |
| **Test 4** | `CHECK` | `payments.amount` | `-100.00` INR | Negative payment rejection | `ERROR: new row violates check constraint "chk_payments_amount"` | **PASS** |
| **Test 5** | `CHECK` | `orders (due_date >= order_date)` | `due_date < order_date` | Chronology violation | `ERROR: new row violates check constraint "chk_orders_due_date"` | **PASS** |
| **Test 6** | `CHECK` (Regex) | `members.phone` | `'ABC-INVALID-PH'` | Regex format violation | `ERROR: new row violates check constraint "chk_members_phone"` | **PASS** |
| **Test 7** | `CHECK` (Domain) | `members.status` | `'RETIRED'` | Non-domain status | `ERROR: new row violates check constraint "chk_members_status"` | **PASS** |
| **Test 8** | `FOREIGN KEY` | `yarn_issues.member_id` | Non-existent `member_id = 9999` | Orphaned foreign key | `ERROR: insert or update violates foreign key constraint "yarn_issues_member_id_fkey"` | **PASS** |
| **Test 9** | `COMPOSITE FK` | `fabric_receipts (allocation_id, member_id)` | Allocation 1 credited to Member 2 | Mismatched weaver-allocation | `ERROR: insert or update violates foreign key constraint "fk_fabric_receipts_allocation"` | **PASS** |
| **Test 10** | `CASCADE` | `orders` $\rightarrow$ `order_items` | Delete parent test order | Child items deleted automatically | `BEFORE: 2 rows -> DELETE -> AFTER: 0 rows` | **PASS** |
| **Test 11** | `RESTRICT` | `members` $\rightarrow$ `allocations` | Delete active member `member_id = 1` | Block parent deletion | `ERROR: update or delete on table "members" violates RESTRICT setting of foreign key constraint` | **PASS** |
| **Test 12** | `SET NULL` | `allocations` $\rightarrow$ `yarn_issues` | Delete parent test allocation | Yarn issue kept, FK set to NULL | `BEFORE: allocation_id=47 -> DELETE -> AFTER: NULL (Successfully Set Null)` | **PASS** |

---

## 17. Design Alternatives

During architecture planning, multiple schema designs were evaluated. The table below outlines rejected alternatives, rationales, and academic trade-offs:

| # | Chosen Design | Evaluated Alternative | Why Alternative Was Rejected | Academic Trade-off |
|---|---|---|---|---|
| **A** | **Normalized `customers` master table referenced by foreign key in `orders`.** | Store customer contact details (`name`, `phone`, `address`) directly inside each `orders` row. | Causes severe data redundancy and update anomalies. If a buyer relocates, every past order row would require updates; if a customer has no orders, their contact info cannot exist. | Requires a `JOIN` during order lookups, but guarantees 3NF compliance and zero update anomalies. |
| **B** | **Dedicated domain tables for `yarn_issues` (kg) and `fabric_receipts` (metres).** | Unified polymorphic `transactions` table with an `item_type` discriminator column. | Material issuance and fabric intake have fundamentally different units (kg vs metres), workflows (store disbursement vs quality grading), and foreign keys (yarn type vs allocation job card). A unified table requires nullable columns and complex conditional checks. | Slight increase in table count, but provides type safety, precise check constraints, and clean indexing. |
| **C** | **Database-enforced CHECK constraints and status domains.** | Store status as arbitrary `TEXT` and rely exclusively on frontend/application validation. | Bypassing database validation allows corrupt rows if scripts, terminal clients, or external data pipelines insert invalid records (e.g. `'COMPLETD'`, `'OVERDUE'`). | Minor schema rigidity during new status rollouts, but guarantees 100% data integrity at the storage engine level. |
| **D** | **Separate `allocations` job-card table bridging `orders` and `members`.** | Issue yarn and receive fabric directly against `orders` with no intermediate allocation entity. | Large institutional orders (e.g. 500m of cloth) are split across 3–5 weavers working simultaneously on different looms. Direct order-member linkage cannot model multi-weaver collaboration without duplicating order records. | Introduces an extra associative entity, but mirrors actual handloom cluster shop-floor practice. |
| **E** | **`NUMERIC(10,2)` and `NUMERIC(12,2)` for financial and physical measurements.** | Use `FLOAT` or `DOUBLE PRECISION` for currency and fabric measurements. | Floating-point types use binary IEEE-754 approximations resulting in rounding errors (e.g. `0.1 + 0.2 = 0.30000000000000004`), which is unacceptable in statutory accounting and material audits. | Slight computational overhead compared to native CPU floating point, but guarantees exact decimal representation. |

---

## 18. Indexing

To guarantee sub-millisecond response times across high-cardinality foreign keys and frequent reporting filters, the following B-tree indexes were created in [`schema.sql`](file://./schema.sql):

| Table | Index Name | Indexed Columns | Index Purpose & Justification |
|---|---|---|---|
| `members` | `idx_members_status` | `status` | Speeds up filtering for active artisans during monthly allocation scheduling. |
| `customers` | `idx_customers_code` | `customer_code` | Enables $O(\log N)$ lookups during customer invoice generation. |
| `orders` | `idx_orders_customer_id` | `customer_id` | Accelerates primary customer-to-order `JOIN` operations. |
| `orders` | `idx_orders_due_date` | `due_date` | Optimizes Query 2 for past-due contract identification (`due_date < CURRENT_DATE`). |
| `orders` | `idx_orders_status` | `status` | Accelerates filtering for open vs completed contracts. |
| `order_items` | `idx_order_items_order_id` | `order_id` | Speeds up cascade deletions and contract bill of materials lookups. |
| `allocations` | `idx_allocations_order_id` | `order_id` | Accelerates job-card aggregation per customer contract. |
| `allocations` | `idx_allocations_member_id` | `member_id` | Speeds up weaver workload tracking and Query 4 anti-semi-joins. |
| `yarn_issues` | `idx_yarn_issues_order_id` | `order_id` | Optimizes Query 5 yield efficiency aggregation per order. |
| `yarn_issues` | `idx_yarn_issues_member_id` | `member_id` | Speeds up Query 1 material issuance summaries per weaver. |
| `fabric_receipts` | `idx_fabric_receipts_allocation_id` | `allocation_id` | Accelerates intake progress verification against target quotas. |
| `fabric_receipts` | `idx_fabric_receipts_member_id` | `member_id` | Speeds up weaver wage calculation and quality grading summaries. |
| `payments` | `idx_payments_member_id` | `member_id` | Accelerates Query 3 financial ledger aggregations per member. |

---

## 19. Query Cost Discussion

PostgreSQL execution plans were verified using `EXPLAIN ANALYZE` (Queries 21 & 22) against the live database:

### Analysis 1: Overdue Orders Query (Query 21)
```sql
EXPLAIN ANALYZE
SELECT o.order_number, c.customer_name, o.order_date, o.due_date, o.status, (CURRENT_DATE - o.due_date) AS days_overdue
FROM orders o JOIN customers c ON o.customer_id = c.customer_id
WHERE o.due_date < CURRENT_DATE AND o.status NOT IN ('COMPLETED', 'CANCELLED');
```

#### Execution Plan Output:
- **Algorithm:** Hash Join (`Hash Cond: (o.customer_id = c.customer_id)`)
- **Cost:** `12.93..29.74 rows=112 width=366`
- **Actual Execution Time:** **0.051 ms** (Planning Time: 0.100 ms)
- **Buffer Activity:** `shared hit=2` (100% cache hit ratio, zero disk I/O)
- **Cost Walkthrough:** 
  The planner builds an in-memory hash table of `customers` (18 rows, 10 kB memory). It then performs a sequential scan of `orders` filtered by the compound predicate `due_date < CURRENT_DATE AND status NOT IN (...)`. For small seed tables (< 100 pages), the query planner deliberately selects sequential scan because the cost of reading contiguous pages sequentially is lower than non-contiguous index random access. As table cardinality expands to $> 100,000$ rows, the planner switches to an Index Scan on `idx_orders_due_date` combined with a Bitmap Index Scan on `idx_orders_customer_id`.

### Analysis 2: Production Yield Aggregation (Query 22)
```sql
EXPLAIN ANALYZE
WITH yarn_agg AS (SELECT member_id, SUM(quantity_kg) AS total_yarn FROM yarn_issues GROUP BY member_id),
     fabric_agg AS (SELECT member_id, SUM(quantity_metres) AS total_fabric FROM fabric_receipts GROUP BY member_id)
SELECT m.member_code, m.full_name, ya.total_yarn, fa.total_fabric
FROM members m
LEFT JOIN yarn_agg ya ON m.member_id = ya.member_id
LEFT JOIN fabric_agg fa ON m.member_id = fa.member_id;
```

#### Execution Plan Output:
- **Algorithm:** Cascaded Hash Left Joins on HashAggregates (`HashAggregate Batches: 1 Memory Usage: 32kB`)
- **Cost:** `5.32..16.87 rows=100 width=340`
- **Actual Execution Time:** **0.178 ms** (Planning Time: 0.276 ms)
- **Buffer Activity:** `shared hit=3`
- **Cost Walkthrough:**
  By pre-aggregating `yarn_issues` (58 rows) into 23 distinct weaver groups and `fabric_receipts` (56 rows) into 23 groups, the planner avoids an $N \times M$ Cartesian join explosion. A naive 3-table join (`members JOIN yarn_issues JOIN fabric_receipts`) would generate $58 \times 56 = 3,248$ intermediate tuples, multiplying wage and material totals by a factor of 50. The CTE-based HashAggregate reduces intermediate tuples to 23, resulting in linear $O(N)$ execution.

---

## 20. Terminal Setup

Follow these exact terminal steps to configure the database environment:

### Step 1: Open Terminal & Connect as PostgreSQL Superuser
```bash
psql -U postgres
```
*(If on macOS Homebrew where default user matches system username, run `psql -d postgres`)*

### Step 2: Create the Database
```sql
CREATE DATABASE handloom_cooperative;
```

### Step 3: Exit Initial Session
```sql
\q
```

### Step 4: Verify Connection to the Cooperative Database
```bash
psql -U postgres -d handloom_cooperative
```

---

## 21. How to Run

Execute the SQL scripts in strict dependency order directly from your terminal:

```bash
# 1. Navigate to the project directory
cd handloom-weaver-cooperative

# 2. Build Schema, Tables, Constraints & Indexes
psql -U postgres -d handloom_cooperative -f schema.sql

# 3. Populate Realistic Seed Dataset (35 weavers, 28 orders, 58 yarn issues, etc.)
psql -U postgres -d handloom_cooperative -f seed.sql

# 4. Configure RBAC Roles & Demonstrate Security Boundaries
psql -U postgres -d handloom_cooperative -f roles.sql

# 5. Execute Automated Constraint & Referential Integrity Tests
psql -U postgres -d handloom_cooperative -f constraint_tests.sql

# 6. Run All 22 Analytical Business Queries & Generate Reports
psql -U postgres -d handloom_cooperative -f queries.sql

# 7. (Optional) Re-generate ER Diagram PNG and PDF via Python
python3 generate_er_diagram.py
```

---

## 22. Demonstration Flow

Follow this structured 11-step demonstration during your DBMS practical viva:

1. **Connect to Database:**
   ```bash
   psql -U postgres -d handloom_cooperative
   ```
2. **Display Tables:**
   ```sql
   \dt
   ```
3. **Inspect Schema Integrity & Constraints:**
   ```sql
   \d members
   \d orders
   \d fabric_receipts
   ```
4. **Verify Data Volume:**
   ```sql
   SELECT 'members' AS tbl, count(*) FROM members UNION ALL
   SELECT 'orders', count(*) FROM orders UNION ALL
   SELECT 'allocations', count(*) FROM allocations UNION ALL
   SELECT 'yarn_issues', count(*) FROM yarn_issues UNION ALL
   SELECT 'fabric_receipts', count(*) FROM fabric_receipts UNION ALL
   SELECT 'payments', count(*) FROM payments;
   ```
5. **Execute Core Business Reports (Queries 1 to 5):**
   Demonstrate Yarn vs Fabric tracking, Overdue Orders, Pending Wages, Idle Weavers, and Fabric Yield.
6. **Demonstrate Constraint Enforcement (Negative Tests):**
   Show PostgreSQL rejecting negative yarn (`quantity_kg = -5`), duplicate member codes, and illegal due dates.
7. **Demonstrate Referential Actions:**
   Show CASCADE deleting child items on order deletion, RESTRICT blocking member deletion, and SET NULL preserving yarn issues.
8. **Demonstrate Roles and RBAC:**
   Show roles in `\du`. Switch to `clerk` using `SET ROLE clerk;`, demonstrate permitted store vouchers, then demonstrate permission denied on `DELETE FROM orders`. Reset via `RESET ROLE;`.
9. **Demonstrate Advanced SQL:**
   Show CTEs, Window aggregation, `HAVING` filters, Correlated Subqueries, and `CASE` expressions.
10. **Explain Normalization:**
    Walk the examiner through 1NF, 2NF, and 3NF justifications using the ER diagram.
11. **Demonstrate Query Optimization:**
    Run `EXPLAIN ANALYZE` on Query 21 and explain Hash Join, buffers, and execution costs.

---

## 23. Conclusion

The **Handloom Weaver Cooperative Order Book Database** demonstrates that enterprise-grade operational tracking and business integrity can be achieved natively within PostgreSQL using pure SQL and declarative schema engineering. By eliminating external frameworks and middle-tier ORMs, this project achieves:
- **Guaranteed Consistency:** Invariant business rules (material positivity, SLA chronology, artisan passbook uniqueness) are guarded directly by the database engine.
- **Accurate Financials:** Multi-table accounting ledgers cleanly prevent Cartesian multiplication anomalies through isolated CTE pre-aggregations.
- **Auditable Accountability:** Full traceability from raw yarn warehouse disbursement through loom job cards to depot quality inspection and bank wage settlement.

---

## 24. Viva Questions

Here are **35 comprehensive viva questions and technically precise answers** covering all aspects of relational database theory, SQL, and PostgreSQL architecture:

### 1. What is a Primary Key?
**Answer:** A Primary Key is a minimal set of one or more columns that uniquely and non-redundantly identifies every row in a table. It strictly enforces `UNIQUE` and `NOT NULL` constraints and automatically creates an underlying unique B-tree index in PostgreSQL.

### 2. What is a Candidate Key?
**Answer:** A Candidate Key is any superkey that possesses the property of minimality (no proper subset is a superkey). It is a column or combination of columns capable of uniquely identifying a record. One candidate key is chosen as the Primary Key; the remaining candidate keys become Alternate Keys (enforced via `UNIQUE NOT NULL`).

### 3. What is an Alternate Key?
**Answer:** An Alternate Key is a candidate key that was not chosen as the Primary Key. For example, in the `members` table, `member_id` is the Primary Key, while `member_code` and `email` serve as Alternate Keys enforced with `UNIQUE` constraints.

### 4. What is a Composite Key?
**Answer:** A Composite Key is a key composed of two or more attributes that together uniquely identify a record. For example, in `order_items`, `(order_id, fabric_type)` forms a composite unique key ensuring an order cannot list duplicate lines for the same fabric variety.

### 5. What is a Foreign Key?
**Answer:** A Foreign Key is an attribute or collection of attributes in a child table that references the Primary Key or a Candidate Key of a parent table, establishing a referential integrity link and preventing orphaned records.

### 6. What is the difference between UNIQUE and PRIMARY KEY?
**Answer:** A table can have only **one** Primary Key, and its columns can **never** accept `NULL` values. A table can have **multiple** `UNIQUE` constraints, and depending on SQL standards, `UNIQUE` columns may accept one or more `NULL` values (unless explicitly marked `NOT NULL`).

### 7. What is the purpose of the NOT NULL constraint?
**Answer:** `NOT NULL` prevents missing or unknown values from being stored in a column, guaranteeing that an attribute must be explicitly provided on every `INSERT` or `UPDATE`.

### 8. What is a CHECK constraint?
**Answer:** A `CHECK` constraint specifies a boolean condition that every row in the table must satisfy. If an `INSERT` or `UPDATE` evaluates the predicate to `FALSE`, the database engine throws an error and aborts the operation (e.g., `CHECK (quantity_kg > 0)`).

### 9. What is the DEFAULT constraint?
**Answer:** `DEFAULT` specifies an automatic fallback value inserted into a column if no explicit value is supplied in the `INSERT` statement (e.g., `join_date DATE DEFAULT CURRENT_DATE`).

### 10. Explain the referential action ON DELETE CASCADE.
**Answer:** When a referenced row in the parent table is deleted, PostgreSQL automatically and recursively deletes all matching rows in the child table. Used when the child has no independent existence (e.g., deleting an `order` cascades to its `order_items`).

### 11. Explain the referential action ON DELETE RESTRICT.
**Answer:** PostgreSQL checks for dependent rows in the child table before permitting a deletion in the parent. If any child row references the parent key, the deletion is rejected with an error code (e.g., preventing deletion of a `member` who has open `allocations`).

### 12. Explain the referential action ON DELETE SET NULL.
**Answer:** When the referenced parent row is deleted, the foreign key column in all matching child rows is automatically set to `NULL`. Used when child records must be retained for historical/audit reasons (e.g., retaining a `yarn_issues` warehouse voucher even if an `allocation` is deleted).

### 13. What is Database Normalization?
**Answer:** Normalization is the systematic formal process of decomposing tables to minimize data redundancy, eliminate update, insertion, and deletion anomalies, and ensure that data dependencies make logical sense.

### 14. What are the conditions for First Normal Form (1NF)?
**Answer:** 
1. Every attribute must contain only atomic (indivisible) scalar values.
2. There must be no repeating groups or arrays.
3. Each record must be uniquely identifiable by a primary key.

### 15. What are the conditions for Second Normal Form (2NF)?
**Answer:** 
1. The table must already satisfy 1NF.
2. It must have no partial functional dependencies; all non-prime attributes must depend on the *entire* candidate key, not on a subset of a composite key.

### 16. What are the conditions for Third Normal Form (3NF)?
**Answer:** 
1. The table must satisfy 2NF.
2. It must contain no transitive dependencies; non-prime attributes must not depend on other non-prime attributes ($X \rightarrow Y$ and $Y \rightarrow Z$). Non-prime attributes must depend *only* on candidate keys.

### 17. Why is NUMERIC preferred over FLOAT/DOUBLE PRECISION for money and quantities?
**Answer:** `FLOAT` and `DOUBLE PRECISION` are variable-precision binary floating-point types implemented according to IEEE-754. They cannot represent fractional decimal values (like 0.10 or 0.05) exactly, causing rounding errors over repeated summations. `NUMERIC` is an arbitrary-precision exact decimal type where numbers are stored exactly as declared.

### 18. Why should Orders and Order Items be split into two separate tables?
**Answer:** A customer order often contains multiple fabric varieties. Storing multiple varieties in one `orders` row violates 1NF (repeating groups) or causes severe update anomalies and column sprawl (`fabric_1`, `fabric_2`). Splitting into `orders` (1) and `order_items` (N) normalizes the design to 3NF.

### 19. What is an INNER JOIN?
**Answer:** An `INNER JOIN` evaluates a join predicate between two tables and returns only the rows that satisfy the match condition in both tables. Unmatched rows from either table are discarded.

### 20. What is a LEFT OUTER JOIN?
**Answer:** A `LEFT JOIN` returns all rows from the left table regardless of whether a match exists in the right table. Where no match is found, the columns from the right table are populated with `NULL`.

### 21. What is the difference between WHERE and HAVING?
**Answer:** `WHERE` filters individual rows *before* aggregation and grouping occur. `HAVING` filters aggregated group rows *after* the `GROUP BY` clause has been computed.

### 22. What is a Common Table Expression (CTE)?
**Answer:** A CTE is a temporary named result set defined within the execution scope of a single `SELECT`, `INSERT`, `UPDATE`, or `DELETE` statement using the `WITH` keyword. It improves modularity, readability, and allows independent pre-aggregation.

### 23. What is a Subquery?
**Answer:** A subquery is an inner `SELECT` query nested inside an outer SQL statement (within `WHERE`, `FROM`, `HAVING`, or `SELECT`). It computes intermediate scalar values, lists, or derived tables for the outer query.

### 24. What is a Correlated Subquery?
**Answer:** A correlated subquery is an inner query that references columns from the outer query table. Unlike independent subqueries which evaluate once, a correlated subquery conceptually evaluates once for each candidate row considered by the outer query.

### 25. How does NOT EXISTS work and why is it efficient?
**Answer:** `NOT EXISTS` checks whether an inner subquery returns any rows. In PostgreSQL, the optimizer implements `NOT EXISTS` as an **Anti-Semi-Join**. As soon as the executor finds a single matching row, it short-circuits evaluation without scanning the remainder of the table.

### 26. What causes a Cartesian product (fanout) bug during multi-table joins?
**Answer:** When two independent 1-to-many child tables (e.g., `orders` $\rightarrow$ `yarn_issues` and `orders` $\rightarrow$ `fabric_receipts`) are joined directly to the parent in the same `FROM` clause, SQL matches every row of child A with every row of child B, resulting in $N \times M$ rows and causing `SUM()` to multiply totals erroneously.

### 27. How did you prevent the Cartesian product bug in Query 1 and Query 3?
**Answer:** By pre-aggregating each child table independently within separate Common Table Expressions (`WITH yarn_summary AS (...)`, `fabric_summary AS (...)`) grouped by `member_id` before performing `LEFT JOIN` with `members`.

### 28. What is a Database Index and how does a B-tree index work?
**Answer:** An index is an auxiliary data structure that accelerates data retrieval at the cost of additional storage and write overhead. PostgreSQL defaults to self-balancing B-tree indexes, which maintain sorted keys allowing search, range queries, and sequential traversals in $O(\log N)$ time.

### 29. What are the ACID properties of database transactions?
**Answer:**
- **Atomicity:** All statements inside a transaction succeed or all fail together (`COMMIT` or `ROLLBACK`).
- **Consistency:** Transactions transition the database from one valid state to another, strictly obeying all constraints.
- **Isolation:** Concurrent transactions execute without interfering with one another.
- **Durability:** Once committed, changes are permanently written to write-ahead logging (WAL) and persist across power failures.

### 30. What is the difference between a Role and a User in PostgreSQL?
**Answer:** In PostgreSQL, `USER` and `ROLE` are virtually synonymous under the unified role system. A user is simply a role that has the `LOGIN` privilege enabled (`CREATE ROLE name WITH LOGIN`).

### 31. Explain the Principle of Least Privilege in the context of GRANT and REVOKE.
**Answer:** The Principle of Least Privilege dictates that any user or system role must possess only the bare minimum set of permissions necessary to execute its legitimate business function. In our system, the `clerk` is granted `INSERT` on shop-floor vouchers, but `DELETE` and master table edits are strictly `REVOKE`d.

### 32. What is EXPLAIN ANALYZE?
**Answer:** `EXPLAIN` displays the query execution plan generated by the PostgreSQL cost-based optimizer without executing the query. `EXPLAIN ANALYZE` actually executes the query, recording real execution times, buffer hits, and actual tuple counts at every node of the plan tree.

### 33. What is a Hash Join?
**Answer:** A Hash Join is an efficient join algorithm where PostgreSQL builds an in-memory hash table on the join key of the smaller relation, then scans the larger relation, probing the hash table for instant matches in $O(M + N)$ time.

### 34. What is a STORED GENERATED column?
**Answer:** A column defined with `GENERATED ALWAYS AS (expression) STORED` is physically calculated and stored on disk whenever a row is inserted or updated. In `order_items`, `line_total` is computed automatically from `required_metres * rate_per_metre`.

### 35. How does PostgreSQL enforce composite foreign keys?
**Answer:** A composite foreign key links multiple columns in a child table to a composite unique/primary key in a parent table (e.g., `fabric_receipts(allocation_id, member_id)` referencing `allocations(allocation_id, member_id)`). PostgreSQL guarantees that all composite columns match an existing parent row simultaneously, preventing cross-assignment discrepancies.

---

## Authors & Academic Integrity

- **Project Title:** Handloom Weaver Cooperative Order Book Database Using SQL
- **Academic Course:** B.Tech Computer Science & Engineering — Semester III
- **Subject:** Database Management Systems (DBMS) Case Study
- **Deliverables:** `schema.sql`, `seed.sql`, `roles.sql`, `constraint_tests.sql`, `queries.sql`, `er_diagram.png`, `er_diagram.pdf`, `query_outputs.txt`, `constraint_test_log.txt`, `README.md`.

<!-- uc-footer:start -->

---

<p align="center"><a href="../README.md">← All projects</a> · <a href="../../README.md">University Chronicles</a> · Made by <a href="https://github.com/ZoroDev0">Zoro</a></p>

<!-- uc-footer:end -->
