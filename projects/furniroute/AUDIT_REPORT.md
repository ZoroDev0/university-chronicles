# FurniRoute Full Codebase Audit & Architectural Remediation Report

**Date**: October 5, 2026  
**Auditor**: Antigravity Principal Systems Architect  
**Repository**: FurniRoute — The Operating System Behind Local Furniture Delivery Pooling  
**Target Architecture**: PostgreSQL (Neon Serverless) Single Source of Truth + Next.js App Router + Server-Enforced RBAC

---

## 1. Executive Summary

FurniRoute is designed to operate as a high-efficiency B2B logistics pooling system along Mumbai's Sion-Panvel Highway spine (Turbhe MIDC, Vashi, Nerul, Belapur, Kharghar, Panvel). The core unit economics rely on clustering showroom shipments into shared 14-ft container trucks to reduce single-order delivery costs from ₹1,200 (dedicated spot hire) down to ₹400–₹650 per pooled delivery, generating a 20–25% operational margin against a ₹3,200 fixed daily vehicle lease.

The initial codebase contained two conflicting layers:
1. **Legacy Prototype Layer**: In-memory React state, mock static arrays in `lib/mockData.ts`, in-browser localStorage persistence in `lib/db/store.ts`, and legacy pitch views (`components/DashboardView.tsx`, `GtmStrategyView.tsx`, etc.).
2. **Database-Backed OS Layer**: Neon PostgreSQL connector (`lib/db/neon.ts`), SQL schemas, API routes under `app/api/*`, and modern editorial dashboard views under `components/app/*`.

This audit catalogs all vulnerabilities, hardcoded mock fallbacks, broken flows, and missing tables across 29 specific operational categories, categorized by severity (CRITICAL, HIGH, MEDIUM, LOW), and defines the exact remediation roadmap executed in this refactoring pass.

---

## 2. Issues Inventory by Severity & Category

### CRITICAL SEVERITY

1. **SECURITY / CREDENTIAL LEAK (CRITICAL)**:
   - *Files*: `lib/db/neon.ts`, `scripts/migrate-neon.js`, `scripts/seed-database.js`
   - *Issue*: Hardcoded fallback database connection strings containing raw passwords (`postgresql://neondb_owner:npg_…(hidden)`).
   - *Fix*: Remove all plaintext credentials from source files. Strictly enforce `process.env.DATABASE_URL` and throw descriptive configuration exceptions when absent.

2. **AUTHENTICATION & RBAC BYPASS ON BACKEND APIS (CRITICAL)**:
   - *Files*: `app/api/orders/route.ts`, `app/api/routes/route.ts`, `app/api/finance/route.ts`, `app/api/notifications/route.ts`, `app/api/deliveries/pod/route.ts`
   - *Issue*: The API endpoints did not inspect `furniroute_session` cookies. Any anonymous client could retrieve sensitive retailer orders, trigger route dispatches, view commercial revenue figures, or alter proof-of-delivery records.
   - *Fix*: Implement `lib/auth/serverAuth.ts` with session token verification against the Neon `sessions` table and role-based policy enforcement (`requireRole`, `enforceShopScope`).

3. **CLIENT-SIDE STORAGE AS PSEUDO-BACKEND (CRITICAL)**:
   - *Files*: `components/app/UsersManagementView.tsx`, `ShopsManagementView.tsx`, `FleetView.tsx`, `SubscriptionsView.tsx`, `InvoicesView.tsx`, `PaymentsView.tsx`, `RoutesView.tsx`, `OrderPoolView.tsx`, `OrdersView.tsx`, `ShopPortalView.tsx`, `DriverMobileApp.tsx`, `app/track/[trackingCode]/page.tsx`
   - *Issue*: Components imported `db` from `lib/db/store.ts` directly on the client, binding UI state to browser `localStorage` instead of executing server-side SQL queries. Any refresh on a separate browser or device lost data consistency.
   - *Fix*: Replace all direct `lib/db/store.ts` imports with asynchronous client fetchers targeting authorized REST endpoints backed by Neon PostgreSQL.

4. **HARDCODED FINANCIAL & REVENUE METRICS (CRITICAL)**:
   - *Files*: `app/api/finance/route.ts`, `components/app/FinanceView.tsx`
   - *Issue*: Financial summaries returned static numbers: `monthlyRevenue: 88600`, `operatingCost: ₹162,400`, `driverPayouts: ₹48,000`, `netMargin: ₹61,700`.
   - *Fix*: Compute all ledger figures dynamically via SQL aggregations on `orders.delivery_fee`, `routes.fixed_cost`, and `invoices.subtotal`.

---

### HIGH SEVERITY

5. **DATABASE SCHEMA GAPS (HIGH)**:
   - *Files*: `scripts/migrate-neon.js`, `lib/db/schema.ts`
   - *Issue*: PostgreSQL was missing tables for `pricing_rules`, `driver_attendance`, `subscriptions`, and `payments`. Notifications lacked user-level foreign keys (`user_id`, `entity_type`, `entity_id`, `is_read`, `read_at`).
   - *Fix*: Add comprehensive migrations for all four missing tables and expand `notifications` schema to support multi-tenant user scoping and timestamps.

6. **NOTIFICATION SCOPING DEFECT (HIGH)**:
   - *Files*: `app/api/notifications/route.ts`, `components/app/AppShell.tsx`
   - *Issue*: Notification GET endpoint returned the top 20 records indiscriminately without role or user-level filtering. The PATCH handler blindly updated all records to `read = true`.
   - *Fix*: Restructure notification querying to filter by `user_id` and `target_role`. Update PATCH endpoint to accept targeted notification IDs and user scopes.

7. **MULTI-TENANT SHOP ISOLATION GAPS (HIGH)**:
   - *Files*: `app/api/orders/route.ts`, `components/app/ShopPortalView.tsx`
   - *Issue*: In multi-retailer mode, shop users could query or mutate orders belonging to other furniture stores if no explicit `shopId` query parameter was validated on the server.
   - *Fix*: Enforce server-side session checks where `SHOP_ADMIN` and `SHOP_STAFF` users are constrained strictly to `session.user.shopId`.

8. **MISSING DEDICATED ENTITY CRUD APIS (HIGH)**:
   - *Files*: `app/api/shops/route.ts`, `app/api/vehicles/route.ts`, `app/api/drivers/route.ts`, `app/api/attendance/route.ts`, `app/api/subscriptions/route.ts`, `app/api/payments/route.ts`, `app/api/users/route.ts`
   - *Issue*: None of these endpoints existed; views relied on hardcoded mock defaults in client state.
   - *Fix*: Build REST endpoints for each entity supporting GET, POST, and PATCH with Neon database persistence.

---

### MEDIUM SEVERITY

9. **TIMEZONE / GREETING DETERMINATION (MEDIUM)**:
   - *Files*: `lib/services/time.ts`, `components/app/WorkingDashboard.tsx`, `components/app/OwnerDashboard.tsx`
   - *Issue*: Previous iterations displayed 'Good morning' at midnight or relied on client browser time rather than standardized Indian Standard Time (IST, Asia/Kolkata).
   - *Fix*: Use unified `getGreeting(date, 'Asia/Kolkata')` implementing: 05:00–11:59 Good morning, 12:00–16:59 Good afternoon, 17:00–20:59 Good evening, 21:00–04:59 Good night.

10. **ETA COMPUTATION CONSISTENCY (MEDIUM)**:
    - *Files*: `lib/services/eta.ts`, `components/app/DriverMobileApp.tsx`
    - *Issue*: Estimated arrival times drifted or remained static strings without calculating cumulative transit duration and delivery status.
    - *Fix*: Synchronize ETAs dynamically based on route departure timestamps, sequential stop order, and live stop status (`DELIVERED`, `ARRIVED`, `EN_ROUTE`, `PENDING`).

11. **HARDCODED DEMO ATTENDANCE & STATUS DICTIONARIES (MEDIUM)**:
    - *Files*: `components/app/DriversManagementView.tsx`, `components/app/ShopsManagementView.tsx`
    - *Issue*: Hardcoded objects `{ drv_sanjay: 'ON_ROUTE', ... }` and `{ shp_royal: 'ACTIVE', ... }` resided directly in React component files.
    - *Fix*: Store driver attendance records in the `driver_attendance` database table and fetch dynamically. Store shop status flags in `shops` table.

12. **DUPLICATE PROTOTYPE CODE & DEAD ASSETS (MEDIUM)**:
    - *Files*: `context/FurniRouteContext.tsx`, `lib/mockData.ts`, `components/DashboardView.tsx`, `components/GtmStrategyView.tsx`, `components/StoryVideoView.tsx`
    - *Issue*: Redundant legacy views inflated bundle size and created confusion regarding canonical application routes.
    - *Fix*: Deprecate and isolate prototype code, ensuring the application runtime routes strictly to database-backed `components/app/*` views.

---

### LOW SEVERITY

13. **EMPTY & LOADING STATE UX (LOW)**:
    - *Files*: All `components/app/*` views
    - *Issue*: Several views lacked clean skeleton loaders and styled empty states for fresh database instances.
    - *Fix*: Implement consistent editorial skeleton loaders matching the warm cream/ink aesthetic.

14. **PASSWORD MIGRATION UTILITY (LOW)**:
    - *Files*: `scripts/seed-database.js`
    - *Issue*: Demo accounts required predictable credentials for evaluation across all 5 operational roles.
    - *Fix*: Explicitly document and seed all 5 demo accounts with standard bcrypt salt rounds.

---

## 3. Implementation Verification & Action Plan

1. **Database Schema & Migrations**:
   - Strip hardcoded DB credentials from `lib/db/neon.ts`, `scripts/migrate-neon.js`, `scripts/seed-database.js`.
   - Execute migration script adding `pricing_rules`, `driver_attendance`, `subscriptions`, `payments`, and updating `notifications`.
   - Execute seeder populating real tables with consistent operational records.

2. **Server-Side Auth & RBAC Security Layer**:
   - Create `lib/auth/serverAuth.ts` to parse cookies and validate sessions against Neon DB.
   - Enforce RBAC and shop scoping on all `/api/*` routes.

3. **Full REST API Suite**:
   - Create missing endpoints: `/api/shops`, `/api/vehicles`, `/api/drivers`, `/api/attendance`, `/api/subscriptions`, `/api/payments`, `/api/users`.
   - Update `/api/finance`, `/api/dashboard`, `/api/notifications`, `/api/orders`, `/api/routes` with live SQL queries.

4. **UI Refactoring to API Integration**:
   - Refactor all `components/app/*` views to fetch from `/api/*` endpoints with loading, error, and empty states.
   - Remove hardcoded mock data structures from components.

5. **Production Build & Verification**:
   - Execute `npm run build` to verify zero TypeScript errors.
   - Validate live operations end-to-end.
