# FurniRoute: smarter furniture deliveries

<!-- uc-header:start -->

<p align="center">
  <img src="https://img.shields.io/badge/College%20project-15131a?style=flat-square" alt="College project">
  <img src="https://img.shields.io/badge/Status-Ready%20to%20host-b7791f?style=flat-square" alt="Status: Ready to host">
  <img src="https://img.shields.io/badge/Next.js-30363d?style=flat-square" alt="Next.js">
  <img src="https://img.shields.io/badge/Neon%20PostgreSQL-30363d?style=flat-square" alt="Neon PostgreSQL">
  <img src="https://img.shields.io/badge/Zod-30363d?style=flat-square" alt="Zod">
</p>

<p align="center"><a href="../README.md">All projects</a> · Hosting: Vercel, needs a database URL</p>

<!-- uc-header:end -->


Local furniture shops each send a half-empty truck for every delivery. FurniRoute pools their orders: one truck, one route, several shops' orders. It is a delivery operating system for retailers, dispatchers, drivers and the business owner, planned around the Sion–Panvel highway in Mumbai (Turbhe, Vashi, Nerul, Belapur, Kharghar, Panvel).

## What is inside

| Part | Address | What it does |
|---|---|---|
| Marketing site | `/` | Editorial landing page that explains the pooling idea |
| Operations app | `/app` | Order pool, route planning and sequencing, fleet, drivers, shops, invoices, payments, subscriptions, analytics and notifications |
| Login | `/login` | Sign-in with a role for each user (owner, operations, shop, driver) |
| Public tracking | `/track/[trackingCode]` | Lets a customer follow the delivery milestones and the proof of delivery |
| API | `/api/*` | Orders, routes, deliveries, drivers, vehicles, shops, finance and more, checked against the user's role on the server |

## Built with

| Layer | Tools |
|---|---|
| Front end | Next.js 15 (App Router), React 19, Tailwind CSS, GSAP, lucide icons |
| Back end | Next.js route handlers, Zod for input checks, bcrypt for passwords |
| Database | Neon serverless PostgreSQL |

## Run it

You need Node.js 20.6 or newer and a free [Neon](https://neon.tech) PostgreSQL database.

```bash
cd projects/furniroute
npm install
cp .env.example .env.local      # then put your own DATABASE_URL and a new AUTH_SECRET in it
node --env-file=.env.local scripts/migrate-neon.js    # creates the tables
node --env-file=.env.local scripts/seed-database.js   # adds demo data and accounts
npm run dev
```

Open http://localhost:3000. The demo accounts for each role are listed in `scripts/seed-database.js`.

For a production build:

```bash
npm run build
npm start
```

## Hosting

It fits Vercel. Set `DATABASE_URL` and `AUTH_SECRET` in the project's environment settings. Never commit `.env.local`.

## Audit

[AUDIT_REPORT.md](AUDIT_REPORT.md) lists the problems found in an earlier version, such as API routes without role checks, browser storage used as a database and fixed finance numbers, and how each one was fixed.

<!-- uc-footer:start -->

---

<p align="center"><a href="../README.md">← All projects</a> · <a href="../../README.md">University Chronicles</a> · Made by <a href="https://github.com/ZoroDev0">Zoro</a></p>

<!-- uc-footer:end -->
