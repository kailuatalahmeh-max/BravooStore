[← Back to README](../README.md) · **English** | [العربية](ar/api.md)

# 📚 API Endpoints

All routes are under `/api`, and all responses from `/api` have `Cache-Control: no-store`.

## Route files

| File                  | Mounted at       | Content                                  |
| --------------------- | ---------------- | ---------------------------------------- |
| `authRoutes.js`       | `/api/auth`      | Admin login                              |
| `adminRoutes.js`      | `/api/admins`    | Admin account management                 |
| `dashboardRoutes.js`  | `/api/dashboard` | Analytics                                |
| `storeSettingsRoutes.js` | `/api/store-settings` | Store name, currency, WhatsApp number and shipping fee (`super_admin`) |
| `uploadRoutes.js`     | `/api/upload`    | Cloudinary upload signature (admins)     |
| `itemRoutes.js`       | `/api/items`     | Products                                 |
| `cartRoutes.js`       | `/api/carts`     | Cart                                     |
| `orderRoutes.js`      | `/api/orders`    | Orders                                   |

Cart checkout (`POST /api/carts/:guestId/checkout`) is in `cartRoutes.js`, but it uses `orderController`.

Outside `/api`: `GET /health` (status check) and **`GET /sitemap.xml`** (public, for search engines). The sitemap lists the home page, `/policies` and every product page (`/itemDetails/:id`, with `lastmod`), on the frontend address (`FRONTEND_URL`). The admin pages and "My orders" are not in it. It is cached for one hour (`Cache-Control: public, max-age=3600`). The frontend's `vercel.json` sends `https://bravoo-store.vercel.app/sitemap.xml` here, so search engines see it on the site's own address.

## 🛍️ Items

| Method   | Endpoint              | Role     | Description        |
| -------- | --------------------- | -------- | ------------------ |
| `GET`    | `/api/items`          | Public   | Get all products   |
| `POST`   | `/api/items`          | `admin+` | Add a new product  |
| `PUT`    | `/api/items/:id`      | `admin+` | Edit a product     |
| `DELETE` | `/api/items/:id`      | `admin+` | Delete a product   |
| `POST`   | `/api/items/:id/views` | Public  | Count a product page view (Body: `{ "guestId" }`). See [Views](#product-views-private) |

> `admin+` means `admin`, `moderator`, or `super_admin`. In the same way, `moderator+` means `moderator` or `super_admin`.

### Add / edit rules (`POST` and `PUT`)

| Field          | Rule                                                        |
| -------------- | ----------------------------------------------------------- |
| `itemName`     | Required, max **100** characters                            |
| `itemPrice`    | Number from `0` to **1,000,000**                            |
| `itemQuantity` | Whole number from `0` to **100,000**                        |
| `images`       | **1 to 6** images; each `imageURL` must be `http`/`https` and max **500** characters |
| `unitsPerPackage` | Optional. Whole number from `1` to **100**: how many units fit in one shipping package. Not sent → `1` when adding, the old value when editing |

The limits are in `ITEM_LIMITS` in `src/utils/constants.js`.

### Product views (private)

The product page calls `POST /api/items/:id/views` with the browser's `guestId` when it opens.

- A view counts **once per `guestId` per day**. The day starts at midnight in Palestine (`Asia/Hebron`). Later calls that day answer `{ "counted": false }`; the first one `{ "counted": true }`. The answer never shows the number of views.
- Each counted view is a row in `ItemView` (unique on product + guest + day, so two calls at the same time count once). MongoDB deletes the rows after 3 days.
- A bad `guestId` (not a UUID v4) or product id → `400`; a missing product → `404`.
- Rate limit: 60 per 15 minutes per IP, so one person can't push a product's views up with made-up `guestId`s.

`views` and `soldCount` are **private**: the item list, the cart, the purchase answer and the admin add/edit answers never include them. Only `super_admin` sees them, in [product stats](#-analytics).

### Variants (optional, e.g. color × size)

Send `options` and `variants` together:

```json
{
  "options": [{ "name": "اللون", "values": ["رمادي", "بيج"] }],
  "variants": [
    { "attributes": { "اللون": "رمادي" }, "price": 500, "quantity": 3 },
    { "attributes": { "اللون": "بيج" }, "price": 450, "quantity": 2 }
  ]
}
```

- **Limits:** up to **3** options, **20** values each, and **100** variants.
- **Variant fields:** a variant has a value for every option, and two variants can't have the same values. Each variant has a `price`, a `quantity` of `0`–**100,000**, and up to **3** `images`.
- **Option names:** an option name can't contain `.` or start with `$`.
- **Price and stock:** with variants, `itemPrice` and `itemQuantity` are not needed. The server sets `itemPrice` to the lowest variant price and `itemQuantity` to the sum of the variants' stock.
- **Editing:**
  - Leave `options`/`variants` out → the old ones stay.
  - Send `[]` and `[]` → the variants are removed, and `itemPrice` and `itemQuantity` are needed again.
  - Send a variant's `_id` → it keeps the same id, so carts that hold it still work.
- **Buying:** a product with variants is sold by variant only. `POST /api/carts/:guestId/items` and `POST /api/orders` need a `variantId`. Without one, the answer is `400` with `code: "VARIANT_REQUIRED"`.
- **Orders:** each order line keeps the `variantId`, the variant's price, and a `variantLabel` (e.g. `"رمادي"`). Stock is taken from the variant and the total together, and a cancelled order gives it back to the variant.

---

## 🔑 Auth

| Method | Endpoint          | Role   | Description                          |
| ------ | ----------------- | ------ | ------------------------------------ |
| `POST` | `/api/auth/login` | Public | Admin login, returns a JWT token     |

---

## 🔐 Admins

| Method  | Endpoint                       | Role          | Description                                             |
| ------- | ------------------------------ | ------------- | ------------------------------------------------------- |
| `POST`  | `/api/admins`                  | `super_admin` | Create a new admin account                              |
| `GET`   | `/api/admins`                  | `super_admin` | Get all admins without passwords (`404` if none)        |
| `PATCH` | `/api/admins/:adminId/disable` | `super_admin` | Disable an admin account                                |
| `PATCH` | `/api/admins/:adminId/enable`  | `super_admin` | Enable an admin account                                 |

### Rules for disabling accounts

- An admin cannot disable their own account (`400`).
- You cannot disable the last active `super_admin` (`400`), so the system always has a super admin.
- An account that does not exist returns `404`.

---

## 🛒 Cart

The cart uses a `guestId` of type **UUID v4**. It is stored in the user's browser, so the store knows the cart without login.

The `guestId` is sent in the URL and is validated before the request runs. Product IDs (`:id`) are validated too when needed.

| Method   | Endpoint                                   | Description                    |
| -------- | ------------------------------------------ | ------------------------------ |
| `GET`    | `/api/carts/:guestId`                      | Get cart content               |
| `POST`   | `/api/carts/:guestId/items`                | Add a product to the cart      |
| `PATCH`  | `/api/carts/:guestId/items/:id/increase`   | Increase product quantity      |
| `PATCH`  | `/api/carts/:guestId/items/:id/decrease`   | Decrease product quantity      |
| `DELETE` | `/api/carts/:guestId/items/:id`            | Remove one product             |
| `DELETE` | `/api/carts/:guestId/items`                | Empty the cart                 |

---

## 📦 Orders

| Method  | Endpoint                                | Role         | Description                                       |
| ------- | --------------------------------------- | ------------ | ------------------------------------------------- |
| `POST`  | `/api/orders`                           | Public       | Buy one product directly, without the cart        |
| `POST`  | `/api/carts/:guestId/checkout`          | Public       | Buy everything in the cart                        |
| `GET`   | `/api/orders`                           | `moderator+` | Get all orders (dashboard)                        |
| `PATCH` | `/api/orders/:orderId`                  | `moderator+` | Change order status (Body: `{ "status" }`)        |
| `POST`  | `/api/orders/track`                     | Public       | Find one order by confirm code + phone (Body: `{ "code", "phoneNumber" }`) |
| `POST`  | `/api/orders/track-many`                | Public       | Fresh data for up to 20 orders at once (Body: `{ "orders": [{ "code", "phoneNumber" }] }`) |
| `POST`  | `/api/orders/cancel`                    | Public       | The customer cancels a `Pending` order with code + phone (Body: `{ "code", "phoneNumber" }`). The stock comes back |
| `POST`  | `/api/orders/confirm`                   | `moderator+` | Confirm an order by hand (Body: `{ "code", "senderPhone" }`) |
| `GET`   | `/api/orders/:id/confirmation`          | `bot`        | WhatsApp confirm status. 🚧 **Only exists when `WHATSAPP_BOT_ENABLED=true`** (otherwise `404`) |

### Shipping

Each order pays a fee for every package: `shippingFee = packages × shippingFeePerPackage` (from [Store Settings](#-store-settings); `0` or not set = free shipping).

Packages are counted **per product**: the quantities of all its lines (all its variants together) are added, then divided by the product's `unitsPerPackage`, rounded up. Then the products are added.

| Cart | Packages |
| ---- | -------- |
| 3 chairs (2 per package) | 2 |
| 1 grey + 1 beige chair (2 per package) | 1 (same product) |
| 2 sofas (1 per package) + 1 chair | 3 |

Every new order saves `itemsTotal` (the products), `packages`, `shippingFee`, and `totalPrice` (= `itemsTotal + shippingFee`), and the store `currency` at that moment (`ILS`, `USD`…), and each line saves its `unitsPerPackage`. The code is in `src/utils/shipping.js` (the frontend has the same rules in `src/utils/shipping.js`, only to show the cart).

### Purchase body

Direct purchase (`POST /api/orders`):

```json
{
  "itemId": "6a780926966bdf371b4d67bf",
  "quantity": 2,
  "purchaseDetails": {
    "fullName": "Customer Name",
    "countryCode": "+970",
    "phoneNumber": "599123456",
    "governorate": "hebron",
    "city": "dura"
  }
}
```

Cart checkout (`POST /api/carts/:guestId/checkout`) sends only `purchaseDetails`. After success, the cart is emptied.

`purchaseDetails` rules:

- `fullName`, `governorate` and `city` are required. Hidden Unicode characters are removed.
- `phoneNumber`: spaces, `-`, `( )`, `.` and **one leading `0`** are removed, then it must be exactly **9 digits** (`0599 123-456` → `599123456`). Cleaning is in `src/utils/phone.js`.
- `countryCode`: `+970` or `+972`.
- `governorate` and `city`: a governorate from `src/utils/governorates.js` (11 West Bank governorates and `areas-48`) and one of **its** cities, e.g. `hebron` + `dura`. A city of another governorate or an unknown value → `400` `INVALID_REGION`.
- The place must be in the store's **delivery area** (Store settings), or → `400` `NOT_IN_DELIVERY_AREA` and no order is made.
- An old page that sends only `region` (one of Hebron's towns, e.g. `"yatta"`) still works: it means the `hebron` governorate.
- The order saves `governorate`, and the city in `region` (as before).
- `quantity` (direct purchase): a whole number bigger than `0`.

### Order statuses

```text
Pending
Accepted
Delivered
Cancelled
```

The admin can move an order only like this (`PATCH /api/orders/:orderId`). Anything else → `409` `INVALID_TRANSITION`, and nothing changes:

| From        | Can go to                 |
| ----------- | ------------------------- |
| `Pending`   | `Accepted`, `Cancelled`   |
| `Accepted`  | `Delivered`, `Cancelled`  |
| `Delivered` | `Accepted` (to fix a wrong click) |
| `Cancelled` | `Pending`, `Accepted` (the stock is taken again) |

### Direct purchase responses

| Case                                                          | Code  |
| ------------------------------------------------------------- | ----- |
| Success (has `data.orderId` and `data.updatedItem`)           | `201` |
| Invalid data (ID or quantity)                                 | `400` |
| Quantity is bigger than stock                                 | `400` |
| Product not found or deleted                                  | `404` |
| This phone already has 3 orders waiting for WhatsApp confirm (`TOO_MANY_PENDING_ORDERS`, cart checkout too) | `429` |
| The store has no WhatsApp number                              | `503` |

---

# 🔑 Roles

The system has **3 role levels**. Each admin endpoint is protected by the needed role.

| Role          | Permissions                                                                       |
| ------------- | --------------------------------------------------------------------------------- |
| `admin`       | Add, edit, and delete products                                                    |
| `moderator`   | Everything `admin` can do, plus order management                                  |
| `super_admin` | Everything, plus admin account management (create, enable, disable) and analytics |

### Admin authentication

Authentication uses a **JWT Bearer Token**:

```http
Authorization: Bearer <token>
```

- The token is valid for **48 hours**. It contains the admin `id` and `role`.
- A disabled account cannot log in (`403`).
- A disabled account (`isActive: false`) also gets `401` on every admin request, even if its token is still valid.
- Each successful admin request updates the admin's `lastActivityAt`.
- No token, or a wrong role → `401` / `403`.

---

# 🏪 Store Settings

Only `super_admin` can see or change them (except `/public`). Used by the frontend page `/admin/store-settings`.

| Method | Endpoint              | Role          | Description                                      |
| ------ | --------------------- | ------------- | ------------------------------------------------ |
| `GET`  | `/api/store-settings` | `super_admin` | The store name, the currency, the WhatsApp number, the contact hours, the delivery area, the shipping fee, when and by whom they were changed |
| `GET`  | `/api/store-settings/public` | Public | **Only** `{ "storeName", "currency", "whatsappNumber", "contactHours", "deliveryArea", "shippingFeePerPackage" }` (the name is `"Bravoo Home"` and the currency `"ILS"` when not saved, the number and the hours `null`, the area all of Hebron's towns, the fee `0`). The checkout uses `deliveryArea` for its governorate and city lists. Used by the home page title, the browser tab, the price sign, "Contact support" in "My orders" and the cart total |
| `PUT`  | `/api/store-settings` | `super_admin` | Save the store name, the currency, the WhatsApp number, the contact hours, the delivery area and/or the shipping fee (Body: `{ "storeName", "currency", "whatsappNumber", "contactHours", "deliveryArea", "shippingFeePerPackage" }`, each optional) |

`GET` answer (`whatsappNumber` is `null` when no number is saved):

```json
{
  "success": true,
  "data": {
    "storeName": "Bravoo Home",
    "currency": "ILS",
    "whatsappNumber": "+970599123456",
    "contactHours": { "from": "09:00", "to": "18:00" },
    "deliveryArea": [
      { "governorate": "hebron", "cities": ["hebron", "dura", "yatta"] },
      { "governorate": "areas-48", "cities": ["haifa"] }
    ],
    "shippingFeePerPackage": 20,
    "updatedAt": "2026-11-26T12:00:00.000Z",
    "updatedBy": "Super Admin"
  }
}
```

- `PUT` cleans the number with `normalizePhone` (`"+970 0599-123-456"` → `"+970599123456"`). A bad number → `400` `INVALID_PHONE`, and the old number stays.
- `shippingFeePerPackage`: a number from `0` to **1,000,000** (kept with 2 decimals). A bad fee → `400` `INVALID_SHIPPING_FEE`, and nothing is saved. A field not sent keeps its old value; an empty body → `400` `INVALID_PHONE`.
- `contactHours`: `null` by default (not set). To set them, send **both** times: `{ "from": "09:00", "to": "18:00" }` (24 hours, `HH:MM`), with `from` before `to`. One time alone, a bad time, `from` not before `to`, or anything else → `400` `INVALID_CONTACT_HOURS`, and nothing is saved. `null` removes them. Customers see them under "Contact support" in "My orders".
- `deliveryArea`: where the store delivers, a list of `{ "governorate", "cities" }`. Each governorate from the list and only once, each with one or more of **its own** cities, at least one city in all. Saved in the list order. Until one is saved: all of Hebron's towns (21); `areas-48` is off until the owner adds it. `null` goes back to the default. Anything else → `400` `INVALID_DELIVERY_AREA`, and nothing is saved.
- `currency`: one of `ILS` (₪, the default), `JOD` (JD), `USD` ($), `EUR` (€) (`CURRENCIES` in `src/utils/constants.js`, like `REGIONS`). Anything else → `400` `INVALID_CURRENCY`, and nothing is saved. It only changes the sign shown next to prices: **no price is converted**. Each new order saves the store currency in its own `currency` field, so orders already made keep their sign.
- `storeName`: text of **2 to 50** characters on one line; extra spaces are removed (`"  Bravoo   Home "` → `"Bravoo Home"`). Line breaks, tabs, too short or too long, or not text → `400` `INVALID_STORE_NAME`, and nothing is saved. Until one is saved, the name is `"Bravoo Home"`. It shows on the home page title, the browser tab and the WhatsApp confirm message (`تأكيد طلب من {storeName}`). The link preview (`index.html`) keeps the fixed name, because preview apps don't run JavaScript.
- It saves `updatedBy` (the admin who changed it). There is always **one** settings document (`key: "main"`, upsert).
- The number can be **changed but not removed**: with no number, all purchases stop (`503`).
- `/public` shows nothing else (no dates, no admin name). The number is not secret: customers already see it in the WhatsApp link after buying.
- Rate limit: 100 for `GET`, 300 for `GET /public`, 20 for `PUT`.
- The script [`storeSettingsSeed.js`](scripts.md#-store-whatsapp-number-storesettingsseedjs) still works (for the first setup, before any `super_admin` logs in).

---

# 📤 Image Upload (Cloudinary)

| Method | Endpoint                | Role                                   | Description |
| ------ | ----------------------- | -------------------------------------- | ----------- |
| `GET`  | `/api/upload/signature` | `admin`, `moderator`, `super_admin` | A short-lived signature to upload one image straight to Cloudinary |

Answer:

```json
{
  "success": true,
  "timestamp": 1764590000,
  "signature": "<sha1 hex>",
  "folder": "products",
  "apiKey": "<CLOUDINARY_API_KEY>",
  "cloudName": "<CLOUDINARY_CLOUD_NAME>"
}
```

How an upload works:

1. The admin picks a photo in the add / edit product form (📤 button).
2. The frontend asks this route for a signature (with the admin token).
3. The frontend sends the photo **straight to Cloudinary** (`https://api.cloudinary.com/v1_1/<cloudName>/image/upload`) with `file`, `api_key`, `timestamp`, `signature` and `folder`.
4. Cloudinary returns `secure_url`. The frontend puts it in the image field, and the product is saved with it as `imageURL`, like any other link.

- The signature is made with `cloudinary.utils.api_sign_request({ timestamp, folder }, CLOUDINARY_API_SECRET)`. **The secret is never sent** to the browser.
- Cloudinary accepts a signature for about 1 hour. The folder is fixed (`products`): the browser can't choose another one.
- Missing `CLOUDINARY_*` value → `500` "خطأ في إعدادات الخادم" (the server log names the missing value). No token → `401`.
- Rate limit: 60.
- The file does not go through this server. The frontend checks the type (JPG, PNG, WEBP) and the size (5MB max) before uploading.

---

# 📊 Analytics

Only `super_admin` can see analytics.

| Method | Endpoint                   | Role          | Description            |
| ------ | -------------------------- | ------------- | ---------------------- |
| `GET`  | `/api/dashboard/analytics` | `super_admin` | Stats for last 7 days  |
| `GET`  | `/api/dashboard/product-stats` | `super_admin` | Views, orders, units sold and conversion rate for each product |

The response (`data`) includes:

| Field            | Meaning                                                   | Period       |
| ---------------- | --------------------------------------------------------- | ------------ |
| `totalRevenue`   | 💰 Sum of `itemsTotal` (products only, no shipping; older orders: `totalPrice`) | Last 7 days  |
| `revenueByCurrency` | 💰 The same revenue, one total per currency: `[{ "currency": "ILS", "total": 500 }, …]` (orders without `currency` count as `ILS`). The dashboard shows this, because `totalRevenue` adds all currencies together | Last 7 days  |
| `totalOrders`    | Number of orders                                          | Last 7 days  |
| `ordersByStatus` | 📦 Orders per status (`Pending`, `Accepted`...)            | Last 7 days  |
| `topProduct`     | 🏆 Best-selling product (by quantity)                      | Last 7 days  |
| `topRegions`     | 📍 Top 5 regions by number of orders                       | Last 7 days  |
| `totalItems`     | Number of products                                        | All time     |
| `activeCarts`    | Number of carts in the database                           | All time     |
| `lowStockItems`  | ⚠️ Products with quantity **5 or less**                    | Now          |

### Product stats (`/api/dashboard/product-stats`)

One row per product, most orders first (then most views):

| Field            | Meaning |
| ---------------- | ------- |
| `views`          | Product page views, once per visitor per day |
| `orderCount`     | Orders that contain the product. One order counts **once**, even with many units or two variants. Cancelled and expired orders don't count |
| `soldCount`      | Units sold. Goes up when the stock is taken and down when it comes back (cancel, expiry), in the same atomic step |
| `conversionRate` | `orderCount ÷ views`, or `null` when `views` is `0` (the page shows "—") |

All of them start at `0` on the day this was added: old orders are **not** counted (only orders with `salesCounted: true`), so orders and views start on the same day. The rate can go over 100% (e.g. a cart filled on one day and ordered on another).
