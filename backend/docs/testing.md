[← Back to README](../README.md) · **English** | [العربية](ar/testing.md)

# 🧪 Tests

Run from `backend/`:

```bash
npm test                              # all tests
npm test -- shipping                  # only the files with "shipping" in their name
npm test -- -t "cart checkout"        # only the tests with these words in their name
```

Tests run with `jest --runInBand` (one file after another). Use this command to decide if the tests pass; the CI uses it too. `npx jest` runs the files in parallel (each file has its own database), but it can sometimes fail: we saw 2 failures in one run, and none in the next two. If that happens, run `npm test`.

### Test database (in memory)

Tests use **[mongodb-memory-server](https://github.com/typegoose/mongodb-memory-server)**: a real MongoDB that runs **in memory** on your computer. No Atlas, no internet, no IP whitelist.

- Each test file starts its own empty database (`testingDataBase`) and deletes it when the file finishes (`tests/setup/db.js`).
- The tests can never touch a real database: they stop if the address is not `127.0.0.1`.
- The **first run** downloads the MongoDB binary once (about 1–2 minutes). After that it is cached, and all tests take a few seconds.
- `.env.testing` is **optional**. It only gives `JWT_SECRET` (`MONGO_URI` is not used). Without it, the tests use `"test-secret"`.

> MongoDB driver 7 loads the `os` module with a dynamic `import()`, and Jest blocks that, so the server refuses the connection ("Missing required sub-document 'driver'"). `db.js` fixes it by giving the driver `os` directly: `mongoose.connect(uri, { runtimeAdapters: { os } })`.

### What do the tests cover?

| File (in `tests/`) | Tests |
|---|---|
| `integration/orders.test.js` | 39 |
| `integration/items.test.js` | 22 |
| `integration/variants.test.js` | 18 |
| `integration/shipping.test.js` | 14 |
| `integration/productStats.test.js` | 13 |
| `integration/upload.test.js` | 8 |
| `integration/storeSettings.test.js` | 32 |
| `integration/auth.test.js` | 3 |
| `integration/health.test.js` | 2 |
| `integration/sitemap.test.js` | 2 |
| `integration/cart.test.js` | 1 |
| `unit/trustProxy.test.js` | 4 |
| **Total** | **158** |

- **`items.test.js`**: Get products, add and edit by an admin, reject missing or invalid tokens, reject disabled admins, reject invalid data (negative price, `javascript:` links), invalid or missing IDs
  - **Description:** saved trimmed with its line breaks, optional, up to 500 characters; a longer one, an object, an array or a number → `400`; an edit without it keeps the old one, an empty one clears it

**`orders.test.js`**

- Direct purchase: success updates stock and total; rejects invalid ID, invalid quantity, quantity bigger than stock, missing product
- **Stock conflict:** two requests at the same time for stock that is enough for only one → one `201`, one `400`, and only `1` order saved
- **WhatsApp confirm:** purchase returns a code and a `wa.me` link; `503` with no store number; `GET /:id/confirmation` is `404` while the bot is off; a moderator confirms only once (`409` the second time); wrong phone → `PHONE_MISMATCH`; role `admin` → `403`
- **Tracking:** `/track` cleans a messy code and phone, refuses objects (injection) and a wrong phone; `/track-many` answers `found` / `notFound` / `invalid` in order, never shows other orders of the same phone, refuses an empty or too long list (more than 20); the old `/api/guest/sessions` is `404`
- **Cancel:** `/cancel` cancels a `Pending` order once and returns the stock (a second click → `409`, the stock is not returned twice); refuses a wrong phone (`404`), injection (`400`) and an `Accepted` order (`409`); a cancelled order can't be confirmed (`CANCELLED`)
- **Admin status:** admin cancel returns the stock once (`cancelledBy: "admin"`); opening it again takes the stock again, or is refused with `NOT_ENOUGH_STOCK`; other status changes don't touch the stock (`Delivered` → `Accepted` is allowed); moves that are not allowed (for example `Pending` → `Delivered`, `Delivered` → `Cancelled`, `Cancelled` → `Cancelled`) → `409` `INVALID_TRANSITION` and nothing changes; the customer can't cancel an order the admin cancelled
- **Max 3 waiting orders per phone:** the 4th direct or cart purchase → `429` `TOO_MANY_PENDING_ORDERS`, no stock taken and the cart is kept; another phone can still buy; confirmed, expired and cancelled orders don't count
- **Expired:** an expired `Pending` order becomes `Cancelled` (`cancelledBy: "system"`) and its stock comes back only once; fresh, confirmed and accepted orders are not touched; an order the customer already cancelled is not returned twice
- **Saving fails:** if `Order.create` fails, direct and cart purchase answer `500` and the stock comes back (the cart is kept); a normal cart purchase → `201`, the stock goes down, and the cart is empty
- **Same cart checked out twice at the same time:** one `201` and one `404`, and the stock is taken once; five checkouts at once still make one order; not enough stock → `400`, nothing is taken and the cart is kept

- **`auth.test.js`**: Admin routes return `401` with no token, a fake token, or a valid token for an admin that does not exist

- **`health.test.js`**: `GET /health` returns `200`, with the helmet security headers (and no `X-Powered-By`)
- **`sitemap.test.js`**: `GET /sitemap.xml` is XML on the frontend address (`FRONTEND_URL`), with the home page, `/policies` and every product page (with `lastmod`); no admin or "My orders" pages

- **`cart.test.js`**: Adding the same item twice adds up the quantity in **one** cart row (2 + 3 = 5), and adding to the cart does not take stock

- **`storeSettings.test.js`**: `super_admin` saves a messy number and it is saved clean (`+970599111222`), only one settings document; `GET` gives `null` with no number; a bad, empty, object or unknown country number → `400` `INVALID_PHONE` and the old number stays; `admin` and `moderator` → `403`, no token → `401`; `GET /public` works with no token and returns **only** `storeName`, `currency`, `whatsappNumber`, `contactHours` and `shippingFeePerPackage`; **store name:** "Bravoo Home" until one is saved; saved alone and cleaned (`"  بيت   برافو  "` → `"بيت برافو"`) while the number and fee are kept; a bad name (empty, 1 or 51 characters, line break, tab, not text) → `400` `INVALID_STORE_NAME` and nothing changes; 50 characters is allowed; `admin` and `moderator` → `403`; the WhatsApp confirm message has the saved name; **currency:** the shekel (`ILS`) until one is saved; `JOD`, `USD`, `EUR` and `ILS` are saved and the other settings are kept; anything else (`usd`, `GBP`, `₪`, a number, an object…) → `400` `INVALID_CURRENCY` and nothing changes; `admin` and `moderator` → `403`; a new order (direct or cart) saves the store currency, and changing it later keeps the old orders' currency (tracking shows it too); the dashboard `revenueByCurrency` has one total per currency, with old orders as `ILS`; **contact hours:** `null` until saved; both times are saved and everyone sees them; `null` removes them; one time alone, bad times (`9:00`, `24:00`, `09:60`), `from` not before `to`, or not an object → `400` `INVALID_CONTACT_HOURS` and nothing changes; `admin` and `moderator` → `403`; **delivery area:** all of Hebron's towns until saved; governorates and cities saved in list order; `null` goes back to the default; an empty area, a city of another governorate or unknown values → `400` `INVALID_DELIVERY_AREA`; `admin`/`moderator` → `403`. **Orders:** a place in the area saves `governorate` and the city (`region`); a place outside it (48 Areas are off by default) → `400` `NOT_IN_DELIVERY_AREA`, no order, no stock taken, for direct and cart orders; an old page sending only a Hebron `region` still works; a city of another governorate → `400` `INVALID_REGION`

- **`variants.test.js`**: products with options (color, size…)
  - **Model:** the product price is the lowest variant price and its stock is the sum; broken rules and an option name with a dot are a `ValidationError`
  - **Admin:** add and edit with variants; bad options or variants → `400`; an edit without them keeps them, an edit keeps the `_id` that is sent, and `[]` + `[]` removes them
  - **Cart:** a product with variants needs a `variantId`, and a product without variants refuses one; each variant is its own row, limited by its own stock
  - **Orders:** the variant's price and stock are used; the last unit is sold once, even with two buyers at the same time; a variant that was removed meanwhile → `400` and the cart is kept; cancel gives the stock back to the variant, and reopening takes it again

- **`shipping.test.js`**: packages and the shipping fee
  - **Counting:** all lines of the same product are added together, then rounded up per product; a missing or bad `unitsPerPackage` counts as 1; totals are rounded to 2 decimals
  - **Product field:** `unitsPerPackage` is `1` when not sent; `0`, too big, decimals, text and objects are refused; an edit without it keeps the old value
  - **Store fee:** saved alone or with the WhatsApp number; `0` means free shipping; a bad fee is refused and nothing changes
  - **Orders:** direct and cart purchases save the right packages and totals; no fee saved yet → free shipping; the dashboard revenue counts products only, not shipping

- **`productStats.test.js`**: the private counters `soldCount` and `views`
  - **Private:** they are never in the product list, the cart, the purchase answer, or the admin add / edit answers
  - **`soldCount`:** goes up with each purchase; a refused purchase adds nothing; cancel and expiry take the units off, reopening adds them back; cancelling an order made before the counter existed doesn't lower it
  - **`views`:** once per `guestId` per day, even with five requests at the same time; the day starts at midnight in Palestine (summer and winter time); bad `guestId` or product ID → `400`, missing product → `404`
  - **Admin stats:** orders ÷ views per product; one order counts once; cancelled and old orders don't count; only `super_admin` can see it

- **`upload.test.js`**: `admin`, `moderator` and `super_admin` get a signature that is right for `folder + timestamp + secret` (checked with sha1), with the folder `products`, and the secret is **not** in the answer; no token or a fake token → `401`; each missing `CLOUDINARY_*` value → `500` and the log names it. The tests use fake Cloudinary values

- **`unit/trustProxy.test.js`**: `TRUST_PROXY` reads `0`–`10`, and a missing or wrong value gives `1`; with `2` (Cloudflare + Render) `req.ip` is the real client IP and a fake `X-Forwarded-For` can't change it; with `1` it is the Cloudflare IP

All **158 tests** pass (12 files).

### Automatic tests (GitHub Actions)

`.github/workflows/backend-tests.yml` runs `npm test` on every push or pull request to `main` that changes `backend/`. It needs no secrets.

The frontend has its own tests: run `npm test` in `frontend/`.
