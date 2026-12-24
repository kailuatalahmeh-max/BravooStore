# 🛋️ Bravoo Home

[![Backend tests](https://github.com/kailuatalahmeh-max/BravooStore/actions/workflows/backend-tests.yml/badge.svg)](https://github.com/kailuatalahmeh-max/BravooStore/actions/workflows/backend-tests.yml)
[![Frontend CI](https://github.com/kailuatalahmeh-max/BravooStore/actions/workflows/frontend-ci.yml/badge.svg)](https://github.com/kailuatalahmeh-max/BravooStore/actions/workflows/frontend-ci.yml)

**English** | [العربية](README.ar.md)

An online store for furniture and home furnishings: sofas, chairs, dining sets, beds, storage, lighting and decor. Customers order without an account and pay on delivery; each order is confirmed on WhatsApp with a one-time code.

This repository holds the whole project:

| Folder | What it is | Built with |
| ------ | ---------- | ---------- |
| [`backend/`](backend/README.md) | The API: products, cart, orders, admins, store settings | Node.js, Express, MongoDB (Mongoose) |
| [`frontend/`](frontend/README.md) | The website: store pages and the admin dashboard | React 19, Vite, Zustand |

Each folder has its own README with the full details.

---

## ✨ Features

- **Store:** product list and product pages (up to 6 images, a description, stock badges), with Arabic (right-to-left) and English. While products load, the home page shows skeleton cards; if loading fails, a Retry button.
- **Options and variants:** a product can have up to 3 options (e.g. color × size). Each variant has its own price, stock and photos; customers pick it on the product page, and the home page shows "From ₪…" when the prices differ.
- **Shipping:** a fee per package, set by the super admin. Each product says how many pieces fit in one package; the cart and checkout show the packages, the shipping and the total.
- **Delivery area:** the super admin ticks the governorates (11 in the West Bank, plus "48 Areas", off by default), then their cities. At checkout, customers pick a governorate, then a city, only from that area, and each order saves both. Until an area is saved: all of Hebron's towns.
- **Cart without login:** the cart is linked to a guest ID saved in the browser.
- **Orders:** buy one product or the whole cart, then confirm on WhatsApp with a code. Customers can track or cancel their orders with the code and their phone number.
- **Store policies:** a `/policies` page (contact, ordering and payment, delivery, cancellation, returns, refunds, privacy) in Arabic and English. The store name, contact hours, WhatsApp number, currency and shipping fee are filled in from Store settings. Linked from the home page, checkout and "My orders".
- **Safe stock:** stock never goes below zero, even when several people buy at the same time, and the same cart can't be ordered twice.
- **Admin dashboard:** products (images uploaded to Cloudinary or added by link), orders, admin accounts with roles (`admin`, `moderator`, `super_admin`), analytics, and store settings (store name, currency, WhatsApp number, contact hours, delivery area, shipping fee).
- **Store name and currency:** the super admin sets the store name (home page title, browser tab, WhatsApp message) and the currency: ₪ shekel by default, or JD, $ or €. Only the sign changes, prices are not converted. Each order keeps the currency it was made in, and totals of many orders show each currency on its own (e.g. `500.00 ₪ + 20.00 $`).
- **Product stats (private):** views (once per visitor per day), orders, units sold and the conversion rate (orders ÷ views) for each product. Only the super admin sees them.
- **Security:** rate limits, input validation, security headers, and role checks on every admin route.
- **SEO:** a title and description for every page (home, each product, policies), canonical links, product data for Google (JSON-LD: name, photos, price, currency, stock), `robots.txt` (no `/admin` or `/my-orders`) and a sitemap of every product (`/sitemap.xml`, made by the backend).

---

## 📁 Structure

```text
Bravoo-Store/
├── backend/          # API (Express + MongoDB), tests, scripts, docs
├── frontend/         # Website (React + Vite), docs, screenshots
└── structure.txt     # Full file tree
```

---

## 🚀 Run it locally

You need **Node.js 24** and **MongoDB** (local, or a free MongoDB Atlas database).

### 1. Backend

```bash
cd backend
npm install
cp .env.example .env     # then fill in MONGO_URI and JWT_SECRET
npm run dev              # http://localhost:5000
```

For local work, keep `FRONTEND_URL=http://localhost:5173` in `backend/.env`. It's the only address the API accepts requests from (CORS).

### 2. Frontend

In a second terminal:

```bash
cd frontend
npm install
cp .env.example .env.development   # VITE_API_URL=http://localhost:5000
npm run dev                        # http://localhost:5173
```

### 3. First-time setup

Run these once, from `backend/`:

```bash
# 1. Create the first admin (set ADMIN_EMAIL and ADMIN_PASSWORD in backend/.env first)
node scripts/admin/addAdmin.js

# 2. Save the store's WhatsApp number (orders don't work without it)
node scripts/seed/storeSettingsSeed.js +970599123456

# 3. Add the 32 Bravoo Home products (check first with --dry-run)
node scripts/seed/seedHomeShop.js --dry-run
node scripts/seed/seedHomeShop.js
```

Then log in at `http://localhost:5173/admin/logIn`. Remove `ADMIN_PASSWORD` from `.env` after step 1 works.

Shipping is free until you set the **fee per package** in the admin page **⚙️ Store settings**.

> `seedHomeShop.js --replace` deletes **all** products before adding the new ones (it saves a backup in `backend/backups/` first). See [scripts](backend/docs/scripts.md).

---

## 🧪 Tests

| Folder | Command | What it checks |
| ------ | ------- | -------------- |
| `backend/` | `npm test` | API tests with Jest and Supertest, on an in-memory MongoDB (your database is never touched) |
| `frontend/` | `npm test` | Form validation, variants and shipping tests (Node's built-in test runner) |
| `frontend/` | `npm run lint` | Code style (ESLint) |

---

## 🌐 Hosting

| Part | Service | Setting for this repository |
| ---- | ------- | --------------------------- |
| Frontend | Vercel | **Root Directory:** `frontend` |
| Backend | Render | **Root Directory:** `backend` |
| Database | MongoDB Atlas | |

Both parts now live in one repository, so each host must be told which folder to build. Set the same environment variables as in the `.env.example` files on each host.

> GitHub Actions runs the checks on every push and pull request to `main` (workflows in [`.github/workflows/`](.github/workflows)): **Backend tests** when `backend/` changes, and **Frontend CI** (lint, tests, build) when `frontend/` changes.

---

## 📖 Documentation

| Topic | Link |
| ----- | ---- |
| API endpoints, roles | [backend/docs/api.md](backend/docs/api.md) |
| Orders, WhatsApp confirm, stock | [backend/docs/orders.md](backend/docs/orders.md) |
| Data models | [backend/docs/models.md](backend/docs/models.md) |
| Security | [backend/docs/security.md](backend/docs/security.md) |
| Scripts (admin, products, maintenance) | [backend/docs/scripts.md](backend/docs/scripts.md) |
| Backend tests | [backend/docs/testing.md](backend/docs/testing.md) |
| How the website works | [frontend/docs/flows.md](frontend/docs/flows.md) |
| Languages and prices | [frontend/docs/i18n.md](frontend/docs/i18n.md) |
