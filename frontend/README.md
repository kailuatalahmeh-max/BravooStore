# 🛒 E-Commerce Store — Frontend

[![CI](https://github.com/kailuatalahmeh-max/BravooStore/actions/workflows/frontend-ci.yml/badge.svg)](https://github.com/kailuatalahmeh-max/BravooStore/actions/workflows/frontend-ci.yml)

**English** | [العربية](README.ar.md)

The frontend for the online store, built with **React** and **Vite**. It talks to the [backend API](../backend/README.md).

Main features:

- Product list and product details pages. Products with variants show a picker (e.g. color, size) and "From ₪…" on the home page.
- Home page loading: grey skeleton cards on the first load, a "taking longer than usual" line after 5 seconds, and an error box with a **Retry** button if the products can't load (never "no results").
- Shopping cart without login (uses a `guestId` saved in the browser).
- Direct purchase and cart purchase, with order confirmation on WhatsApp. The cart and checkout show the packages and the shipping fee.
- "My orders" page: the orders saved on this device, always with fresh data (by confirmation code + phone, no login).
- Store policies page (`/policies`): the text is in `pages/policies/policiesContent.js` (Arabic and English); the store name, contact hours, WhatsApp number, currency and fee come from Store settings. Linked from the home page, checkout and "My orders".
- SEO: each page sets its title, description, canonical link and, on product pages, product data for Google (`hooks/useSeo.js`, `utils/seo.js`). "My orders", the 404 page and missing products are `noindex`. `public/robots.txt` hides `/admin` and `/my-orders`; `vercel.json` sends `/sitemap.xml` to the backend.
- Admin dashboard: products (with options, variants, variant photos and pieces per package), orders, admin accounts, analytics (with views, orders, units sold and conversion rate per product), and store settings (store name, currency, WhatsApp number, contact hours, delivery area, shipping fee). At checkout, customers pick a governorate, then a city, only from the delivery area. The saved store name shows in the home page title and the browser tab, and the currency sign next to every price (`formatPrice`). Each order shows its own currency, and totals of many orders ("My orders", the dashboard revenue) show each currency on its own (`formatTotals`).
- Product images: upload from the device to **Cloudinary** (📤), or paste a link. Each image shows under its link.
- Pages protected by role (`admin`, `moderator`, `super_admin`).
- Two languages: **Arabic** (default, right-to-left) and **English** (left-to-right), with a switch button on every page.

---

## 📸 Screenshots

![Home page](docs/images/home.png)

| Product page | Cart |
| :---: | :---: |
| <img src="docs/images/product.png" alt="Product page" width="100%"> | <img src="docs/images/cart.png" alt="Cart" width="100%"> |
| **Checkout (order summary)** | **WhatsApp confirm** |
| <img src="docs/images/checkout.png" alt="Checkout with order summary" width="100%"> | <img src="docs/images/whatsapp-confirm.png" alt="WhatsApp confirm code" width="100%"> |
| **My orders** | **Add product (Cloudinary upload)** |
| <img src="docs/images/my-orders.png" alt="My orders" width="100%"> | <img src="docs/images/add-product-upload.png" alt="Add product with image upload" width="100%"> |

**Admin: products**

![Admin products dashboard](docs/images/admin-products.png)

**Admin: orders management**

![Admin orders management](docs/images/admin-orders.png)

---

## 🧰 Tech Stack

| Technology           | Used for                                  |
| -------------------- | ----------------------------------------- |
| **React 19**         | UI                                        |
| **Vite**             | Dev server and build                      |
| **React Router**     | Pages and routing                         |
| **Zustand**          | State management (stores)                 |
| **Axios**            | HTTP requests to the API                  |
| **jwt-decode**       | Reading the role from the admin token     |
| **uuid**             | Creating the guest ID for the cart        |
| **react-hot-toast**  | Notifications                             |
| **i18next** + **react-i18next** | Translations (Arabic / English) |
| **CSS Modules**      | Styling for each component                |

---

## 📁 Project Structure

```text
frontend/
├── .env.example              # Example env variables (copy it to .env.development)
├── docs/                     # Detailed docs (English), docs/ar/ (Arabic), docs/images/ (screenshots)
├── public/                   # Static files (favicon, maintenance page, placeholder-image.svg, og-image.jpg for link previews, robots.txt for search engines)
├── src/
│   ├── App.jsx               # All page routes
│   ├── main.jsx              # Entry point
│   ├── components/           # Reusable parts (cart, portal, item list, track order, back button, confirm dialog, language switcher, WhatsApp confirm, image upload button, image preview, item skeletons...)
│   ├── context/              # React context (ItemContext.jsx)
│   ├── hooks/                # Custom hooks (useItemImages.js: the image fields in the add and edit forms; useShippingFee.js: the store's shipping fee; useStoreName.js: the store name; useRecordItemView.js: counts a product page view; useSeo.js: the page title, description, canonical link and product data for search engines)
│   ├── i18n/                 # Translations: index.js (setup), ar.json, en.json
│   ├── pages/                # One folder per page (adminDashboard: the admin products page and menu)
│   ├── routes/
│   │   └── ProtectedRoute.jsx  # Blocks pages if the role is not allowed
│   ├── store/                # Zustand stores
│   ├── utils/                # Helpers (axiosAdmin, constants, formatPrice, savedOrders, URL helpers, uploadImage, variants, variantForm, shipping, productStats, storeName, contactHours, itemsView, governorates, policies, seo)
│   └── validation/           # itemValidation.js: product form checks (name, price, quantity, images, pieces per package)
└── vercel.json               # Sends /sitemap.xml to the backend, and all other paths to index.html (for React Router)
```

### Context and stores

| File               | Content                                                      |
| ------------------ | ------------------------------------------------------------ |
| `context/ItemContext.jsx` | React context: gets the product list, with `itemsLoading`, `itemsError` and `loadItems()` (used by the Retry button) |
| **`store/`** (Zustand) |                                                          |
| `useCartStore.js`  | Cart: create `guestId`, add, remove, change quantity         |
| `useOrderStore.js` | Purchases, tracking one order (`trackOrder`), the saved orders (`fetchSavedOrders`, remove, clear all), cancel (`cancelOrder`) |
| `useAuthStore.js`  | Admin login state (token, role, admin ID)                    |
| `useAdminStore.js` | Admin actions: products, orders (and manual confirm), admins, analytics (`getAnalyticsData`, `getProductStats`), store settings (`getStoreSettings`, `saveStoreName`, `saveCurrency`, `saveStoreWhatsApp`, `saveContactHours`, `saveDeliveryArea`, `saveShippingFee`) |
| `usePublicSettingsStore.js` | The public store settings (`GET /api/store-settings/public`), loaded once per visit: the store name, the currency, the shipping fee, the WhatsApp number, the contact hours and the delivery area |
| `useConfirmStore.js` | `confirmDialog()`: the site's confirm popup (instead of `window.confirm`) |
| `useUploadStore.js` | `getSignature()`: gets a Cloudinary upload signature from the backend (admin token) |

---

## ⚙️ Setup and Run

Run all commands inside the `frontend/` folder.

### 1. Install packages

```bash
cd frontend
npm install
```

### 2. Environment variables

Copy the example file (for local work) inside `frontend/`:

```bash
cp .env.example .env.development
```

`.env.example` is in git and has no secrets. `VITE_` values are visible in the browser, so never put a secret there. For production, set the same variable in Vercel → **Environment Variables**. The file:

```env
VITE_API_URL=http://localhost:5000
```

`VITE_API_URL` is the backend address, **without** `/api` at the end. For production (Vercel), set the same variable in the project settings.

### 3. Start

```bash
npm run dev
```

The app runs at `http://localhost:5173` (Vite default).

### Other commands

| Command           | What it does                         |
| ----------------- | ------------------------------------ |
| `npm run build`   | Build for production (`dist/`)       |
| `npm run preview` | Preview the production build         |
| `npm run lint`    | Check the code with ESLint           |
| `npm test`        | Run the tests (validation, variants, shipping, contact hours, home loading states, delivery area, policies, SEO) |

> The backend must be running too. See the [backend README](../backend/README.md).
>
> ⚠️ The backend allows only one CORS origin: its `FRONTEND_URL`. For local work, set `FRONTEND_URL=http://localhost:5173` in `backend/.env`, or the browser will block the requests.
>
> ⚠️ Buying does not work until the store's WhatsApp number is saved once: in the admin page **⚙️ Store settings** (`super_admin`), or `node scripts/seed/storeSettingsSeed.js +970599123456` (from `backend/`). Without it the API returns `503`.

### Test on a phone (same Wi-Fi)

1. Find your PC's IP (`ipconfig`), for example `192.168.1.16`.
2. Set `VITE_API_URL=http://192.168.1.16:5000` in `frontend/.env.development` and `FRONTEND_URL=http://192.168.1.16:5173` in `backend/.env`.
3. **Restart both servers** (a running server does not read `.env` again). Start the frontend with `npm run dev -- --host`.
4. Open `http://192.168.1.16:5173` on the phone. Use the IP on the PC too, not `localhost`, or CORS will block it.

> On `http` (not `https`) the phone blocks the clipboard, so the **Copy** button of the confirm code shows an error. It works on Vercel.

---

## 🗺️ Pages

| Path                         | Page                     | Who can open it                    |
| ---------------------------- | ------------------------ | ---------------------------------- |
| `/`                          | Home (product list)      | Everyone                           |
| `/itemDetails/:id`           | Product details          | Everyone                           |
| `/my-orders`                 | My orders                | Everyone                           |
| `/policies`                  | Store policies           | Everyone                           |
| `/admin/logIn`               | Admin login              | Everyone                           |
| `/admin/control-items`       | Products dashboard       | `admin`, `moderator`, `super_admin` |
| `/admin/control-items/add`   | Add a product            | `admin`, `moderator`, `super_admin` |
| `/admin/orders-management`   | Orders management        | `moderator`, `super_admin`         |
| `/admin/management`          | Admin management         | `super_admin`                      |
| `/admin/admins-management`   | Admin accounts           | `super_admin`                      |
| `/admin/analytics`           | Analytics (and product stats) | `super_admin`                 |
| `/admin/store-settings`      | Store settings (store name, currency, WhatsApp number, contact hours, delivery area, shipping fee) | `super_admin` |
| `*`                          | Not found (404)          | Everyone                           |

---

## 🔌 API Calls Used

| Area      | Endpoints                                                                                     |
| --------- | --------------------------------------------------------------------------------------------- |
| Auth      | `POST /api/auth/login`                                                                        |
| Admins    | `GET /api/admins`, `POST /api/admins`, `PATCH /api/admins/:id/disable`, `PATCH /api/admins/:id/enable` |
| Dashboard | `GET /api/dashboard/analytics`, `GET /api/dashboard/product-stats`                            |
| Store settings | `GET /api/store-settings`, `PUT /api/store-settings`, `GET /api/store-settings/public`   |
| Orders (admin) | `GET /api/orders`, `PATCH /api/orders/:orderId`, `POST /api/orders/confirm`              |
| Track     | `POST /api/orders/track`, `POST /api/orders/track-many`, `POST /api/orders/cancel`            |
| Items     | `GET /api/items`, `POST /api/items`, `PUT /api/items/:id`, `DELETE /api/items/:id`, `POST /api/items/:id/views` |
| Cart      | `/api/carts/:guestId/...` (see backend README)                                                |
| Purchase  | `POST /api/orders`, `POST /api/carts/:guestId/checkout`                                       |
| Health    | `GET /health`                                                                                 |

Full details are in the [backend README](../backend/docs/api.md#-api-endpoints).

---

## 📖 Documentation

| Topic | What is inside |
| ----- | -------------- |
| [🔄 How it works](docs/flows.md) | Admin login, guest cart, WhatsApp confirm, track an order, "My orders", cancel, store settings page, product images (upload) |
| [🌐 Languages and prices](docs/i18n.md) | Arabic / English (i18n) and the price format |

---

## 🌐 Hosting

The frontend is hosted on **Vercel**. `vercel.json` sends every path to `index.html`, so React Router works when you refresh a page.
