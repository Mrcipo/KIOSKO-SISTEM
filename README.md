🌐 **English** · [Español](README.es.md)

# Kiosko System

[![CI](https://github.com/Mrcipo/KIOSKO-SISTEM/actions/workflows/ci.yml/badge.svg)](https://github.com/Mrcipo/KIOSKO-SISTEM/actions/workflows/ci.yml)
![Node.js](https://img.shields.io/badge/Node.js-22-339933?logo=node.js&logoColor=white)
![Express](https://img.shields.io/badge/Express-4-000000?logo=express&logoColor=white)
![SQLite](https://img.shields.io/badge/SQLite-better--sqlite3-003B57?logo=sqlite&logoColor=white)
![React](https://img.shields.io/badge/React-18-61DAFB?logo=react&logoColor=black)
![Vite](https://img.shields.io/badge/Vite-5-646CFF?logo=vite&logoColor=white)
![Status](https://img.shields.io/badge/status-beta-orange)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](LICENSE)

Point of sale, online store and inventory management for kiosks and small shops, in one web app.

Many kiosks still run sales, stock and orders on a mix of notebooks, spreadsheets and WhatsApp
messages. Kiosko System puts counter sales, an online catalogue, orders, stock and basic business
metrics on a single platform backed by the same inventory.

> **Status: beta / pilot.** Built to be tested in a real shop with technical support, not as a
> multi-tenant SaaS. Password recovery, cloud file storage, real SMTP, electronic invoicing and online
> payments are out of scope for now.

## Features

| Area | What it includes |
|------|------------------|
| **POS** | Search by name or code, barcode-scanner field, category filters, fixed cart, manual discount, subtotal / VAT / total, printable receipt, keyboard shortcuts (`/` search · `F2` code · `F9` charge · `Esc` clear). |
| **Online store** | Mobile-first catalogue with stock status, filters, cart drawer, checkout and the customer's order history. |
| **Products & categories** | Create/edit, price, stock and minimum stock, image upload (local disk), active/inactive with reactivation, category management with product counts. |
| **Inventory** | Stock in/out/exact adjustments with a preview of the resulting stock, low-stock view, movement history; cancelling an order restores its stock. |
| **Orders (admin)** | Filters by status, date and payment method, search, pagination, status timeline with valid transitions only, CSV export. |
| **Users** | Admin and customer roles, activate/deactivate (an admin cannot deactivate themselves). |
| **Dashboard** | Sales KPIs, sales chart, top products, orders by status, category sales, low-stock alerts. |
| **Security** | Mandatory `JWT_SECRET`, bcrypt password hashing, admin-only routes, rate limiting on auth endpoints, configurable CORS, strong-password validation, parameterised queries. |
| **Operations** | SQLite backup (`npm run backup`), structured logging, business name and VAT rate configurable via environment. |

## Architecture

```mermaid
flowchart LR
    subgraph Frontend [React + Vite]
        POS[Counter POS]
        ADM[Admin panel<br/>products · stock · orders · users · dashboard]
        STORE[Public store<br/>catalogue · cart · checkout]
    end
    POS & ADM & STORE -->|Axios + JWT| API[Express API<br/>/api/auth · products · orders · stock · metrics]
    API --> DB[(SQLite<br/>better-sqlite3)]
    API --> UP[/uploads/ images/]
    DB -.->|npm run backup| BK[/backups/]
```

- **Frontend** (`frontend/`): React 18, React Router, Tailwind CSS, Axios, Recharts. Admin screens in
  `src/pages`, the store in `src/store`, shared state in `src/context`, UI kit in `src/components/ui`.
- **Backend** (`backend/`): Express, better-sqlite3, JWT, bcryptjs, multer. Routes in `src/routes`,
  schema and seed data in `src/database/init.js`.

## Getting started

Requirements: Node.js 20+ (CI uses 22).

```bash
cp .env.example backend/.env    # set JWT_SECRET
cd backend && npm install && npm run dev      # API on http://localhost:3001
cd frontend && npm install && npm run dev     # app on http://localhost:5173
```

On first start the database is created with sample categories and products and an admin account.
The default admin is `admin@kiosko.com` / `admin123`, meant for demos only: set `ADMIN_EMAIL` and
`ADMIN_PASSWORD` before the first start for a real pilot.

Main environment variables (see `.env.example`): `JWT_SECRET` (required), `ADMIN_EMAIL`,
`ADMIN_PASSWORD`, `CORS_ORIGINS`, `BUSINESS_NAME`, `BUSINESS_TAX_ID`, `IVA_RATE`. The `SMTP_*` variables
are reserved for a future email integration.

## Tests

```bash
cd backend && npm test      # 9 integration tests (node:test) against a temporary SQLite database
cd frontend && npm test     # 12 tests (Vitest + React Testing Library)
```

The backend suite covers registration and login, admin permissions, product creation and stock
adjustments, orders that decrement and restore stock, metrics and rate limiting. The frontend suite
covers the auth and cart contexts, catalogue, checkout, POS, product and user admin and route guards.
CI runs both suites plus the production frontend build on every push.

## Roadmap

Password recovery, S3 storage for images, real SMTP, multi-tenant support, finer-grained roles,
electronic invoicing, online payments, monitoring and automated backup/restore. Details in the
[Spanish README](README.es.md#próximos-pasos-para-saas).

## License

Released under the [MIT License](LICENSE).
