[← Back to README](../README.md) · **English** | [العربية](ar/models.md)

# 🗄️ Models

## 🛍️ Item

Each product can have **up to 6 images** (more → `ValidationError` `400`). Images are stored as an array of objects, not as one image link. A link can be any `https` image, or a Cloudinary link from the upload button.

| Field          | Type             | Notes                                                       |
| -------------- | ---------------- | ----------------------------------------------------------- |
| `images`       | `[{ imageURL }]` | Image array, empty by default; each image needs `imageURL`  |
| `itemName`     | `String`         | Required                                                    |
| `itemPrice`    | `Number`         | Required, cannot be less than `0`                           |
| `itemQuantity` | `Number`         | Default `0`, cannot be less than `0`                        |
| `unitsPerPackage` | `Number`      | Default `1`. Whole number from `1` to `100`: how many units fit in one shipping package. Older products don't have it: counted as `1` |
| `soldCount`    | `Number`         | **Private** (`select: false`, not in JSON answers). Units sold since it was added; moves with the stock |
| `views`        | `Number`         | **Private** (`select: false`, not in JSON answers). Page views, once per `guestId` per day |

### Example

```json
{
  "images": [
    {
      "imageURL": "https://example.com/img1.jpg"
    },
    {
      "imageURL": "https://example.com/img2.jpg"
    }
  ],
  "itemName": "Product name",
  "itemPrice": 50,
  "itemQuantity": 10
}
```

---

## 👤 Admin

| Field            | Type      | Notes                                                              |
| ---------------- | --------- | ------------------------------------------------------------------ |
| `fullName`       | `String`  | Required                                                           |
| `firstName`      | `String`  | Set automatically from the first word of `fullName` on save        |
| `email`          | `String`  | Required, unique, saved in lowercase                               |
| `password`       | `String`  | Required, hashed, not returned in queries by default (`select: false`) |
| `role`           | `String`  | `admin` / `moderator` / `super_admin`, default `admin`             |
| `isActive`       | `Boolean` | Default `true`; a disabled account cannot do any action            |
| `lastActivityAt` | `Date`    | Last activity of the account, default `null`                       |

---

## 🛒 Cart

| Field     | Type                     | Notes                         |
| --------- | ------------------------ | ----------------------------- |
| `guestId` | `String`                 | Required and unique           |
| `items`   | `[{ itemId, quantity }]` | `quantity` is at least `1`    |

The cart is deleted automatically **7 days** after its last update (TTL index on `updatedAt`).

---

## 📦 Order

| Field          | Type     | Notes                                                            |
| -------------- | -------- | ---------------------------------------------------------------- |
| `customerName` | `String` | Required                                                         |
| `phoneNumber`  | `String` | Required. Saved as country code + number, e.g. `+970599123456`   |
| `governorate`  | `String` | The customer's governorate (`src/utils/governorates.js`). Orders made before delivery areas have none (their region is a Hebron town) |
| `region`       | `String` | Required. The customer's city, one of the governorate's cities |
| `items`        | `Array`  | At least one. Each item has `itemId`, `itemName`, `itemPrice`, `quantity` (at least `1`), and `unitsPerPackage` |
| `itemsTotal`   | `Number` | Required. The products, without shipping                         |
| `packages`     | `Number` | Required, at least `1` (see [Shipping](api.md#shipping))         |
| `shippingFee`  | `Number` | Required. `packages × the store's fee per package`               |
| `totalPrice`   | `Number` | Required. `itemsTotal + shippingFee`                             |
| `currency`     | `String` | The store currency when the order was made (`ILS`, `JOD`, `USD`, `EUR`). Orders made before have none: they were in `ILS` |
| `status`       | `String` | `Pending` (default) / `Accepted` / `Delivered` / `Cancelled`     |
| `confirmation` | `Object` | WhatsApp confirmation (see below). Old orders do not have it     |
| `cancelledAt`  | `Date`   | When the order was cancelled (optional)                          |
| `cancelledBy`  | `String` | `customer`, `admin`, or `system` (confirmation expired): who cancelled it (optional) |
| `salesCounted` | `Boolean` | `true` when its units are in the products' `soldCount` (every order since soldCount was added, or an old one opened again). Cancelling lowers `soldCount` only when `true` |

`confirmation` fields:

| Field         | Type     | Notes                                                                       |
| ------------- | -------- | --------------------------------------------------------------------------- |
| `code`        | `String` | 6 characters from `A–Z` and `2–9`, without `0 O 1 I L` (easy to read). Unique |
| `status`      | `String` | `pending` (default) / `confirmed` / `expired`                               |
| `expiresAt`   | `Date`   | **24 hours** after the order (`CONFIRM_TTL_MINUTES` in the service)         |
| `confirmedAt` | `Date`   | When it was confirmed                                                       |
| `method`      | `String` | Who confirmed: `whatsapp_bot` or `manual` in the schema list. The admin endpoint saves `admin` |

Indexes: (`phoneNumber`, `createdAt`) to get a user's orders faster, `confirmation.code` (unique), and (`confirmation.status`, `confirmation.expiresAt`).

---

## 👁️ ItemView

One row per product, guest and day: proof that this guest's view was already counted today (see [Product views](api.md#product-views-private)).

| Field       | Type       | Notes |
| ----------- | ---------- | ----- |
| `itemId`    | `ObjectId` | Required |
| `guestId`   | `String`   | Required. The browser's guest ID (UUID v4) |
| `day`       | `String`   | Required. The store's date, e.g. `2026-12-17` (`Asia/Hebron`) |
| `createdAt` | `Date`     | MongoDB deletes the row **3 days** after this (TTL index) |

Indexes: (`itemId`, `guestId`, `day`) unique, and `createdAt` (TTL).

---

## ⚙️ StoreSettings

One document for the whole store (`key: "main"`).

| Field            | Type       | Notes                                                                     |
| ---------------- | ---------- | ------------------------------------------------------------------------- |
| `key`            | `String`   | Always `"main"`. Unique and cannot change                                 |
| `deliveryArea`   | `Array`    | Where the store delivers: `[{ governorate, cities }]`, each city from its governorate. Not saved = all of Hebron's towns |
| `contactHours`   | `Object`   | `{ from, to }`, both `"HH:MM"` (24 hours), or `null` (default: not set) |
| `currency`       | `String`   | `ILS` (default), `JOD`, `USD` or `EUR`. Only the sign next to prices |
| `storeName`      | `String`   | 2 to 50 characters, one line. Not saved → `"Bravoo Home"` |
| `whatsappNumber` | `String`   | The store's WhatsApp number. Cleaned with `normalizePhone`, e.g. `+970599123456` |
| `shippingFeePerPackage` | `Number` | Default `0` (free shipping), from `0` to `1,000,000`. Each order pays it for every package |
| `updatedBy`      | `ObjectId` | The admin who changed it (optional)                                       |

> ⚠️ If there is no `whatsappNumber`, **all purchases are blocked** with `503` ("الشراء غير متاح حالياً"). Set it in the admin page **⚙️ Store settings** (`super_admin`, see [Store Settings](api.md#-store-settings)), or with [`storeSettingsSeed.js`](scripts.md#-store-whatsapp-number-storesettingsseedjs).
