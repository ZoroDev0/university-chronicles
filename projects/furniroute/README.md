# FurniRoute — Smarter Furniture Deliveries

Shared delivery pool platform for local furniture retailers. One route, multiple orders.

## Architecture
- **Marketing Site (`/`)**: MuseLogist editorial style landing page.
- **Role-Based OS (`/app`)**: Operations dispatch, route sequencing, fleet telemetry, retailer shop portal, driver run-sheets, and finance ledgers.
- **Login (`/login`)**: Role-based authentication gateway with instant role switching.
- **Public Tracking (`/track/[trackingCode]`)**: Live milestone and Proof of Delivery verification.
- **Database**: Neon PostgreSQL connection configured with Drizzle & Zod validation.

## Local Development
```bash
npm run dev
```

## Production Build
```bash
npm run build
npm start
```
