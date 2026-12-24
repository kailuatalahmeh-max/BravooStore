[← Back to README](../README.md) · **English** | [العربية](ar/flows.md)

# 🔄 How It Works

## 🔐 How Admin Login Works

1. The admin sends email and password to `POST /api/auth/login`.
2. The backend returns a JWT token.
3. The token is saved in `localStorage` (key: `token`), and the role is read from it with `jwt-decode`.
4. `ProtectedRoute` checks the role. If the role is not allowed, it goes back to `/`.
5. `utils/axiosAdmin.js` adds `Authorization: Bearer <token>` to every admin request.
6. When the app starts, an expired token is removed automatically.

> The frontend role check is only for the UI. The real protection is in the backend.

---

## 🛒 How the Guest Cart Works

1. On first visit, the app creates a `guestId` (UUID v4) and saves it in `localStorage`.
2. All cart requests send this `guestId` in the URL (`/api/carts/:guestId/...`).
3. No login is needed.

---

## 💬 How WhatsApp Order Confirmation Works

1. After a successful purchase (direct or cart), the checkout form changes to a confirm screen (`components/whatsAppConfirm/`).
2. It shows the 6-character code, a **Copy** button, and the time limit (24 hours, shown with date and time).
3. **Confirm on WhatsApp** opens the `whatsappUrl` from the backend: a chat with the store, with the code already typed.
4. A note says the store will confirm the order, and the status can be seen later. Buttons: **Go to My Orders** and **Done**.
5. Clicking outside this screen does not close it, so the code is not lost by mistake.

> The screen does **not** ask the server for the confirm status. That route (`GET /api/orders/:id/confirmation`) is closed until the WhatsApp bot is built.

**My orders** shows a badge on each order: waiting (with the code), confirmed, or expired. An order not confirmed in **24 hours** is cancelled by the server (status **Cancelled** + badge **expired**), and its stock comes back.

**Admin orders page** (`/admin/orders-management`): each order shows its confirm state and code. While it is waiting, a **Confirm order** button opens a popup ("only confirm if you got code X from number Y"), then calls `POST /api/orders/confirm`.

> Automatic confirmation (a WhatsApp bot) is not built yet. For now a moderator confirms by hand.

---

## 🔎 Track an Order by Code (home page)

The **🎁 My Orders** button on the home page opens `components/trackOrder/TrackOrder.jsx`:

> 📋 If this device has saved orders, a green button **📋 View orders saved on this device** shows at the top, with the number of saved orders. It opens the "My orders" page. Under it: "Or track another order with its code:". With no saved orders, only the form shows.
1. The customer enters the **confirmation code** (from the WhatsApp screen after buying) and their **phone number** with the country code.
   - The code is made uppercase and spaces are removed (`k7p 2xm` → `K7P2XM`). It must be 6 characters with no `0 O 1 I L`, or a yellow hint shows and the button stays disabled.
2. `trackOrder()` in `useOrderStore.js` sends both to `POST /api/orders/track`.
3. If found, the same popup shows the order: code, order status, WhatsApp confirm badge, date, items, and total. The order is also **saved on this device** (so it shows in "My orders"). Buttons: **✖ Cancel order** (only for a **Pending** order, see [Cancel an order](#-cancel-an-order)), **See all my orders** and **Track another order**.
4. If not found, a toast shows the server's message.

> The phone is needed too: someone who only knows a phone number cannot see orders this way.

---

## 📦 How "My orders" Works (saved on this device)

There is **no login and no token**. The browser keeps a small list of the customer's orders in `localStorage` (key: `savedOrders`, file `utils/savedOrders.js`):

```json
[{ "code": "K7P2XM", "phoneNumber": "+970599123456", "savedAt": "2026-11-26T12:00:00.000Z" }]
```

1. **Saved automatically** after every purchase (`CompleteOrder.jsx`), and when an order is found in TrackOrder (useful on a new device: the code is in the customer's WhatsApp chat).
2. Only `code + phoneNumber` is saved, **not** the order data. The newest is first, the same code is never saved twice, and the list keeps at most **50**.
3. Every time "My orders" opens (or is refreshed), `fetchSavedOrders()` asks `POST /api/orders/track-many` for **fresh data**. More than 20 saved orders → several requests of 20.
4. Each order shows its date, status, WhatsApp confirm badge, items and price. The status filter and the total work on these orders.
5. An order the server can't find shows **"Order not found"** with its code (for example, if it was deleted).
6. 🗑️ on each order and **Clear all** remove orders **from this device only** (the order is **not** cancelled). Both ask first with the confirm dialog.
7. No saved orders → a message explains how to add one (buy, or 🎁 My Orders + code).
8. Orders made **before** this feature are not saved on the device. Enter the code + phone once in 🎁 My Orders to add them.
9. **Contact support** at the bottom uses the store WhatsApp number from **⚙️ Store settings** (`GET /api/store-settings/public`): a 💬 WhatsApp chat link and a 📞 call link. With no saved number, this part is hidden (a fake number never shows). If the contact hours are set, they show under the links (🕘 `09:00 – 18:00`).

> A product with no images shows `public/placeholder-image.svg` (`PLACEHOLDER_IMAGE` in `utils/constants.js`). It is inside the project, so it does not depend on another website.

> The old `guestToken` in `localStorage` is removed once when the app loads (guest sessions were removed from the backend).

### ✖ Cancel an order

- Each **Pending** order has a red **Cancel order** button, in "My orders" **and** in the TrackOrder popup. Accepted, Delivered and Cancelled orders don't have it.
- Both use the same `cancelOrder()`. It returns `{ order }` on success, `{ failed: true }` on an error, or `null` if the customer chose "No, keep it".
- In TrackOrder, the popup shows **Cancelled** at once. On an error it asks `/track` again, to show the new status.
- A click opens the confirm dialog ("Cancel order" / "No, keep it").
- `cancelOrder()` in `useOrderStore.js` sends the saved `code + phoneNumber` to `POST /api/orders/cancel`. The server returns the stock.
- On success the card shows **Cancelled** at once, and the order **stays** in the list.
- If the store accepted the order a moment before (`409`), the server's message shows, and the list loads again with the new status.
- Cancelled orders are **not** counted in the total price.

---

## ⚙️ Store Settings Page (`/admin/store-settings`)

`pages/storeSettings/StoreSettings.jsx`, for **`super_admin` only**: the route is protected, the menu link **⚙️ Store settings** shows only for `super_admin`, and the API refuses other roles.

The cards are in 3 groups, two cards side by side (one column under 900px): **Store** (name, currency), **Customer contact** (WhatsApp number, contact hours), **Shipping and delivery** (fee per package, and the delivery area, as wide as the row). Each card is its own file (`StoreNameCard`, `CurrencyCard`, `WhatsAppCard`, `ContactHoursCard`, `ShippingFeeCard`, `DeliveryAreaCard`).

**WhatsApp number** (`WhatsAppCard.jsx`):

1. It shows the current store WhatsApp number, when and by whom it was changed. With no number, a yellow warning says all purchases are stopped.
2. The form has a country code and a number. The number is cleaned like on the server (spaces, `-`, one leading `0`), and it must be 9 digits, or a hint shows and **Save number** stays disabled.
3. Before saving, it shows how the number will be saved (`+970599123456`). The same number as now can't be saved again.
4. **Save number** asks first with the confirm dialog, then `saveStoreWhatsApp()` sends `PUT /api/store-settings`.

> Customers send their confirmation codes to this number, so make sure WhatsApp works on it.

**Store name** (the first card, `StoreNameCard.jsx`):

1. It shows the current name ("Bravoo Home" until one is saved).
2. The new name is cleaned like on the server (extra spaces removed) and must be 2 to 50 characters on one line (`utils/storeName.js`), or a hint shows and **Save name** stays disabled. The same name as now can't be saved again.
3. **Save name** asks first with the confirm dialog, then `saveStoreName()` sends `PUT /api/store-settings`.
4. The home page title ("Welcome to {name}") and the browser tab change right away (`usePublicSettingsStore`). Customers see the name on their next visit, and in the WhatsApp confirm message.

> The link preview (WhatsApp, Facebook…) keeps the fixed name in `index.html`, because preview apps don't run JavaScript.

**Currency** (the second card, `CurrencyCard.jsx`):

1. It shows the current currency (₪ shekel until one is saved).
2. A list like the regions list: ₪ shekel, JD Jordanian dinar, $ US dollar, € euro (`CURRENCIES` in `utils/constants.js`). **Save currency** stays disabled while the current one is chosen.
3. A warning says prices are **not converted**: only the sign changes, so change the product prices and the shipping fee yourself. Orders already made keep their own currency: each order saves it, and the order pages show it (`formatPrice(price, orderCurrency(order))`). Totals of many orders ("My orders", the dashboard revenue) add each currency on its own, like `500.00 ₪ + 20.00 $` (`formatTotals`).
4. **Save currency** asks first with the confirm dialog, then `saveCurrency()` sends `PUT /api/store-settings`. `formatPrice()` uses the new sign right away (`setCurrency()` in `utils/formatPrice.js`), and `App` renders the pages again.

**Contact hours** (`ContactHoursCard.jsx`):

1. It shows the current hours, or "Not set" (the default, `null`).
2. Two time fields: **From** and **To**. Both are needed: with only one, or with From not before To, a hint shows and **Save hours** stays disabled (`utils/contactHours.js`, same rules as the server).
3. **Save hours** asks first with the confirm dialog, then `saveContactHours()` sends `PUT /api/store-settings`. When hours are set, **Remove hours** sends `null` (with a confirm too).
4. Customers see them under "Contact support" in "My orders".

**Delivery area** (`DeliveryAreaCard.jsx`):

1. It shows the current area: each governorate with "all N cities" or its city names. Until one is saved: all of Hebron's towns.
2. One row per governorate (the 11 West Bank governorates and **48 Areas**, which is off until ticked): a checkbox (ticks or unticks all its cities; half-ticked when only some are), a count like `2/18`, and **Cities ▾** to tick single cities.
3. With no city at all, a hint shows and **Save area** stays disabled. **Cancel changes** brings back the current area.
4. **Save area** asks first with the confirm dialog (how many cities, in which governorates), then `saveDeliveryArea()` sends `PUT /api/store-settings`. The checkout lists change right away.
5. At checkout (`CompleteOrder.jsx`) the customer picks a **governorate**, then a **city**, only from this area (`deliveryArea` from `GET /api/store-settings/public`). The city list is disabled until a governorate is chosen, and changing the governorate clears the city. With only one governorate in the area, it is already chosen. The order saves both; admin orders show "📍 governorate – city" (`formatPlace` in `utils/governorates.js`).

---

## 📄 Store Policies Page (`/policies`)

`pages/policies/Policies.jsx`, for everyone.

1. The text is in `pages/policies/policiesContent.js`: the store owner's Arabic text and its English translation, in sections. The page shows the site language.
2. `{{...}}` values come from the public store settings (`GET /api/store-settings/public`): `{{storeName}}`, `{{from}}` / `{{to}}` (contact hours), `{{whatsapp}}`, `{{currency}}` (e.g. "شيكل (₪)") and `{{shippingFee}}`. Times and the phone number read left-to-right.
3. Some lines change by themselves (`utils/policies.js`): with no contact hours or no WhatsApp number, that line is hidden; with a fee of `0`, the fee line says delivery is free.
4. Links: the bottom of the home page, under the checkout submit button ("By sending the order, you agree to the store policies", opens in a new tab so the form stays filled), and the bottom of "My orders" (also when there are no orders).
5. To change the text (days, delivery time, limits, the "last updated" date), edit `policiesContent.js` in both languages.

---

## 🔍 SEO (search engines)

1. **Each page** calls `useSeo()` (`hooks/useSeo.js`): the tab title, `<meta name="description">`, a canonical link and, when needed, `noindex` or product data. When the page closes, the defaults come back (the store name, and the description in `index.html`).
   - Home: "{{name}} | Home furniture and furnishings" and a store description (`seo.*` in i18n).
   - Product: "product name | store name"; the description is the product's (one line, up to 160 characters, `clipText`), or a short default. Product data (JSON-LD, `productJsonLd` in `utils/seo.js`): name, photos, description, price (an `AggregateOffer` from low to high when variants have different prices), currency and stock.
   - Policies: the policies title and its own description.
   - "My orders", the 404 page and a product that doesn't exist (after loading): `noindex`.
   - Other pages (admin): the store name.
2. **`public/robots.txt`**: open to search engines, except `/admin` and `/my-orders`; it points to the sitemap.
3. **Sitemap**: `vercel.json` sends `/sitemap.xml` to the backend (`GET /sitemap.xml`), which lists the home page, the policies and every product.
4. **`index.html`**: `lang="ar" dir="rtl"`, the default title and description, and the link preview tags. WhatsApp and Facebook don't run JavaScript, so a shared link always shows these (the store preview), also for product pages.
5. After deploying: submit `https://bravoo-store.vercel.app/sitemap.xml` in Google Search Console.

---

## 🖼️ Product Images (add / edit product)

The add page (`pages/addItemData/AddItemData.jsx`) and the edit window (`components/editItemData/EditItemData.jsx`) work the same way: both use the hook `hooks/useItemImages.js` (add a field, up to 6; remove a field; change a link, cleaned with `cleanUrl`). Each image is a row: `[ link field ] [📤] [✕]`, with the image **under** it.

**📤 Upload from the device** (`components/imageUploadButton/ImageUploadButton.jsx`):

1. The admin picks a photo. Only JPG, PNG and WEBP, up to 5MB (`ALLOWED_TYPES`, `MAX_SIZE` in `utils/constants.js`), or a message shows and nothing is uploaded.
2. `uploadImage()` (`utils/uploadImage.js`) asks the backend for a signature with `getSignature()` (`store/useUploadStore.js`, `GET /api/upload/signature`, admin token).
3. It sends the photo **straight to Cloudinary** with that signature. The Cloudinary secret is only on the server.
4. The Cloudinary link (`secure_url`) fills the field by itself. The button shows a spinner while uploading.
5. **Save / Add** sends the product with the links, as before. Pasting a link by hand still works.

Errors show as a message: wrong type, too big, the server's own message (for example an expired login), or "Upload failed".

**The image under the link** (`components/imagePreview/ImagePreview.jsx`):

- Empty field, or not an `http(s)` link yet → nothing shows.
- A link → the whole image (not cut), 180px high (150px on a phone). Click it to open it full size in a new tab.
- The image does not load → a red line "The image did not load. Check the link". Fixing the link tries again.

**Form checks** (`validation/itemValidation.js`): name 2–100 characters; price and quantity are numbers `0` or more (price up to 2 decimals, quantity a whole number), like the backend; 1–6 images, each starting with `http://` or `https://`. While something is wrong, the save button stays disabled. The price and quantity boxes (add page and edit window), and the quantity box on the product page, use `0-9` digits even in Arabic (`lang="en"`).

> Backend side: [Image Upload (Cloudinary)](../../backend/docs/api.md#-image-upload-cloudinary).
