const app = require("../../myApp");
const request = require("supertest");

const { connectTestDB, disconnectTestDB } = require("../setup/db");
const StoreSettings = require("../../src/models/StoreSettings");
const Order = require("../../src/models/Order");
const Cart = require("../../src/models/Cart");
const { createTestAdmin } = require("../helpers/createTestAdmin");
const { addTestItem } = require("../helpers/addTestItem");
const { createTestOrder } = require("../fixtures/orderData");
const { DEFAULT_DELIVERY_AREA } = require("../../src/utils/governorates");

const URL = "/api/store-settings";

beforeAll(connectTestDB);
afterAll(disconnectTestDB);

beforeEach(async () => {
  await StoreSettings.deleteMany({});
});

describe("Store settings (WhatsApp number)", () => {
  it("super_admin saves a messy number, and it is saved clean", async () => {
    const { token } = await createTestAdmin("super_admin");

    const put = await request(app)
      .put(URL)
      .set("Authorization", `Bearer ${token}`)
      .send({ whatsappNumber: "+970 0599-111-222" });

    expect(put.status).toBe(200);
    expect(put.body.data.whatsappNumber).toBe("+970599111222");
    expect(put.body.data.updatedBy).toBe("Test Admin User");

    const get = await request(app)
      .get(URL)
      .set("Authorization", `Bearer ${token}`);
    expect(get.status).toBe(200);
    expect(get.body.data.whatsappNumber).toBe("+970599111222");

    // only one settings document
    expect(await StoreSettings.countDocuments()).toBe(1);
  });

  it("GET returns null when no number is saved yet", async () => {
    const { token } = await createTestAdmin("super_admin");

    const res = await request(app)
      .get(URL)
      .set("Authorization", `Bearer ${token}`);

    expect(res.status).toBe(200);
    expect(res.body.data.whatsappNumber).toBeNull();
  });

  it("refuses a bad, empty or object number, and keeps the old one", async () => {
    const { token } = await createTestAdmin("super_admin");
    await StoreSettings.create({ key: "main", whatsappNumber: "+970599111222" });

    for (const whatsappNumber of ["123", "", { $ne: null }, "+1599111222"]) {
      const res = await request(app)
        .put(URL)
        .set("Authorization", `Bearer ${token}`)
        .send({ whatsappNumber });
      expect(res.status).toBe(400);
      expect(res.body.code).toBe("INVALID_PHONE");
    }

    const saved = await StoreSettings.findOne({ key: "main" }).lean();
    expect(saved.whatsappNumber).toBe("+970599111222");
  });

  it("GET /public gives everyone only the store name, the currency, the WhatsApp number, the contact hours, the delivery area and the shipping fee", async () => {
    const empty = await request(app).get(`${URL}/public`);
    expect(empty.status).toBe(200);
    expect(empty.body.data).toEqual({
      storeName: "Bravoo Home",
      currency: "ILS",
      whatsappNumber: null,
      contactHours: null,
      deliveryArea: DEFAULT_DELIVERY_AREA,
      shippingFeePerPackage: 0,
    });

    const { admin } = await createTestAdmin("super_admin");
    await StoreSettings.create({
      key: "main",
      whatsappNumber: "+970599111222",
      updatedBy: admin._id,
    });

    const res = await request(app).get(`${URL}/public`); // no token
    expect(res.status).toBe(200);
    // nothing else (no updatedBy, no dates)
    expect(res.body.data).toEqual({
      storeName: "Bravoo Home",
      currency: "ILS",
      whatsappNumber: "+970599111222",
      contactHours: null,
      deliveryArea: DEFAULT_DELIVERY_AREA,
      shippingFeePerPackage: 0,
    });
  });

  it("only super_admin can see or change it", async () => {
    for (const role of ["admin", "moderator"]) {
      const { token } = await createTestAdmin(role);

      const get = await request(app)
        .get(URL)
        .set("Authorization", `Bearer ${token}`);
      expect(get.status).toBe(403);

      const put = await request(app)
        .put(URL)
        .set("Authorization", `Bearer ${token}`)
        .send({ whatsappNumber: "+970599111222" });
      expect(put.status).toBe(403);
    }

    const noToken = await request(app)
      .put(URL)
      .send({ whatsappNumber: "+970599111222" });
    expect(noToken.status).toBe(401);

    expect(await StoreSettings.countDocuments()).toBe(0);
  });
});

describe("Store settings: the store name", () => {
  const put = (token, body) =>
    request(app).put(URL).set("Authorization", `Bearer ${token}`).send(body);

  it("is Bravoo Home until one is saved", async () => {
    const { token } = await createTestAdmin("super_admin");

    const get = await request(app)
      .get(URL)
      .set("Authorization", `Bearer ${token}`);
    expect(get.body.data.storeName).toBe("Bravoo Home");
  });

  it("super_admin saves the name alone (cleaned), and the number and fee are kept", async () => {
    const { token } = await createTestAdmin("super_admin");
    await StoreSettings.create({
      key: "main",
      whatsappNumber: "+970599111222",
      shippingFeePerPackage: 20,
    });

    const res = await put(token, { storeName: "  بيت   برافو  " });
    expect(res.status).toBe(200);
    expect(res.body.data).toMatchObject({
      storeName: "بيت برافو",
      whatsappNumber: "+970599111222",
      shippingFeePerPackage: 20,
    });

    const pub = await request(app).get(`${URL}/public`);
    expect(pub.body.data.storeName).toBe("بيت برافو");
  });

  it("refuses a bad name and changes nothing (not even a good fee sent with it)", async () => {
    const { token } = await createTestAdmin("super_admin");
    await StoreSettings.create({ key: "main", storeName: "Old Name" });

    const bad = ["", "  ", "x", "a".repeat(51), "Line 1\nLine 2", "Tab\there", 123, null, { $ne: "" }, ["Name"]];
    for (const storeName of bad) {
      const res = await put(token, { storeName, shippingFeePerPackage: 5 });
      expect(res.status).toBe(400);
      expect(res.body.code).toBe("INVALID_STORE_NAME");
    }

    const saved = await StoreSettings.findOne({ key: "main" }).lean();
    expect(saved.storeName).toBe("Old Name");
    expect(saved.shippingFeePerPackage).toBe(0);
  });

  it("50 characters is allowed", async () => {
    const { token } = await createTestAdmin("super_admin");
    const res = await put(token, { storeName: "a".repeat(50) });
    expect(res.status).toBe(200);
    expect(res.body.data.storeName).toHaveLength(50);
  });

  it("admin and moderator can't change it", async () => {
    for (const role of ["admin", "moderator"]) {
      const { token } = await createTestAdmin(role);
      const res = await put(token, { storeName: "New Name" });
      expect(res.status).toBe(403);
    }
    expect(await StoreSettings.countDocuments()).toBe(0);
  });

  it("the WhatsApp confirm message has the saved name", async () => {
    const { token } = await createTestAdmin("super_admin");
    await put(token, { whatsappNumber: "+970599000000", storeName: "بيت برافو" });
    const { testItem } = await addTestItem();

    const res = await request(app)
      .post("/api/orders")
      .send(createTestOrder(testItem._id));

    expect(res.status).toBe(201);
    expect(decodeURIComponent(res.body.data.whatsappUrl)).toContain(
      "تأكيد طلب من بيت برافو",
    );
  });
});

describe("Store settings: contact hours", () => {
  const put = (token, body) =>
    request(app).put(URL).set("Authorization", `Bearer ${token}`).send(body);

  it("are null until they are saved", async () => {
    const { token } = await createTestAdmin("super_admin");

    const get = await request(app)
      .get(URL)
      .set("Authorization", `Bearer ${token}`);
    expect(get.body.data.contactHours).toBeNull();

    const pub = await request(app).get(`${URL}/public`);
    expect(pub.body.data.contactHours).toBeNull();
  });

  it("super_admin saves both times; the other settings are kept; everyone sees them", async () => {
    const { token } = await createTestAdmin("super_admin");
    await StoreSettings.create({ key: "main", whatsappNumber: "+970599111222", currency: "JOD" });

    const res = await put(token, { contactHours: { from: "09:00", to: "18:30" } });
    expect(res.status).toBe(200);
    expect(res.body.data).toMatchObject({
      contactHours: { from: "09:00", to: "18:30" },
      whatsappNumber: "+970599111222",
      currency: "JOD",
    });

    const pub = await request(app).get(`${URL}/public`);
    expect(pub.body.data.contactHours).toEqual({ from: "09:00", to: "18:30" });
  });

  it("null removes them", async () => {
    const { token } = await createTestAdmin("super_admin");
    await StoreSettings.create({ key: "main", contactHours: { from: "08:00", to: "16:00" } });

    const res = await put(token, { contactHours: null });
    expect(res.status).toBe(200);
    expect(res.body.data.contactHours).toBeNull();
    expect((await StoreSettings.findOne({ key: "main" }).lean()).contactHours).toBeNull();
  });

  it("refuses one time alone, bad times, and from not before to; nothing changes", async () => {
    const { token } = await createTestAdmin("super_admin");
    await StoreSettings.create({ key: "main", contactHours: { from: "08:00", to: "16:00" } });

    const bad = [
      { from: "09:00" }, // only one time
      { to: "18:00" },
      { from: "09:00", to: "" },
      { from: "", to: "" },
      {},
      { from: "9:00", to: "18:00" }, // not HH:MM
      { from: "09:00", to: "24:00" },
      { from: "09:60", to: "18:00" },
      { from: "09:00 ", to: "18:00" },
      { from: 9, to: 18 },
      { from: "18:00", to: "09:00" }, // from after to
      { from: "10:00", to: "10:00" },
      { from: { $ne: "" }, to: "18:00" },
      "09:00-18:00",
      ["09:00", "18:00"],
      0,
    ];
    for (const contactHours of bad) {
      const res = await put(token, { contactHours, storeName: "Changed Name" });
      expect(res.status).toBe(400);
      expect(res.body.code).toBe("INVALID_CONTACT_HOURS");
    }

    const saved = await StoreSettings.findOne({ key: "main" }).lean();
    expect(saved.contactHours).toEqual({ from: "08:00", to: "16:00" });
    expect(saved.storeName).toBeUndefined();
  });

  it("admin and moderator can't change them", async () => {
    for (const role of ["admin", "moderator"]) {
      const { token } = await createTestAdmin(role);
      const res = await put(token, { contactHours: { from: "09:00", to: "18:00" } });
      expect(res.status).toBe(403);
    }
    expect(await StoreSettings.countDocuments()).toBe(0);
  });
});

describe("Store settings: the currency", () => {
  // orders from other tests would hit the 3 waiting orders per phone limit
  beforeEach(() => Order.deleteMany({}));

  const put = (token, body) =>
    request(app).put(URL).set("Authorization", `Bearer ${token}`).send(body);

  it("is the shekel (ILS) until one is saved", async () => {
    const { token } = await createTestAdmin("super_admin");

    const get = await request(app)
      .get(URL)
      .set("Authorization", `Bearer ${token}`);
    expect(get.body.data.currency).toBe("ILS");

    const pub = await request(app).get(`${URL}/public`);
    expect(pub.body.data.currency).toBe("ILS");
  });

  it("super_admin saves a currency from the list; the other settings are kept", async () => {
    const { token } = await createTestAdmin("super_admin");
    await StoreSettings.create({
      key: "main",
      storeName: "My Store",
      whatsappNumber: "+970599111222",
      shippingFeePerPackage: 20,
    });

    for (const currency of ["JOD", "USD", "EUR", "ILS"]) {
      const res = await put(token, { currency });
      expect(res.status).toBe(200);
      expect(res.body.data).toMatchObject({
        currency,
        storeName: "My Store",
        whatsappNumber: "+970599111222",
        shippingFeePerPackage: 20,
      });
    }

    await put(token, { currency: "USD" });
    const pub = await request(app).get(`${URL}/public`);
    expect(pub.body.data.currency).toBe("USD");
  });

  it("refuses a currency not in the list, and changes nothing", async () => {
    const { token } = await createTestAdmin("super_admin");
    await StoreSettings.create({ key: "main", currency: "JOD" });

    const bad = ["", "usd", "GBP", "₪", 1, null, { $ne: "" }, ["USD"]];
    for (const currency of bad) {
      const res = await put(token, { currency, storeName: "New Name" });
      expect(res.status).toBe(400);
      expect(res.body.code).toBe("INVALID_CURRENCY");
    }

    const saved = await StoreSettings.findOne({ key: "main" }).lean();
    expect(saved.currency).toBe("JOD");
    expect(saved.storeName).toBeUndefined();
  });

  it("a new order saves the store currency; changing it later keeps the old orders", async () => {
    const { token } = await createTestAdmin("super_admin");
    await put(token, { whatsappNumber: "+970599000000" }); // no currency saved → ILS
    const { testItem } = await addTestItem();
    const buy = () =>
      request(app).post("/api/orders").send(createTestOrder(testItem._id));

    const first = await buy();
    expect(first.status).toBe(201);

    await put(token, { currency: "USD" });
    const second = await buy();
    expect(second.status).toBe(201);

    // the cart checkout saves it too
    const guestId = require("crypto").randomUUID();
    await Cart.create({ guestId, items: [{ itemId: testItem._id, quantity: 1 }] });
    const fromCart = await request(app)
      .post(`/api/carts/${guestId}/checkout`)
      .send({ purchaseDetails: createTestOrder().purchaseDetails });
    expect(fromCart.status).toBe(201);

    await put(token, { currency: "EUR" });

    const saved = async (res) => (await Order.findById(res.body.data.orderId).lean()).currency;
    expect(await saved(first)).toBe("ILS");
    expect(await saved(second)).toBe("USD");
    expect(await saved(fromCart)).toBe("USD");

    // the customer sees the order's own currency when tracking it
    const order = await Order.findById(second.body.data.orderId).lean();
    const track = await request(app)
      .post("/api/orders/track")
      .send({ code: order.confirmation.code, phoneNumber: order.phoneNumber });
    expect(track.status).toBe(200);
    expect(track.body.data.currency).toBe("USD");
  });

  it("the dashboard revenue has one total per currency (old orders count as ILS)", async () => {
    const { token } = await createTestAdmin("super_admin");
    await put(token, { whatsappNumber: "+970599000000", currency: "USD" });
    const { testItem } = await addTestItem(); // price 50
    expect((await request(app).post("/api/orders").send(createTestOrder(testItem._id))).status).toBe(201);
    // an order saved before orders had a currency
    await Order.collection.insertOne({
      customerName: "قديم",
      phoneNumber: "+970599123456",
      region: "hebron",
      items: [{ itemName: "x", itemPrice: 50, quantity: 1, itemId: testItem._id }],
      itemsTotal: 50,
      totalPrice: 50,
      status: "Delivered",
      createdAt: new Date(),
    });

    const res = await request(app)
      .get("/api/dashboard/analytics")
      .set("Authorization", `Bearer ${token}`);
    expect(res.status).toBe(200);
    expect(res.body.data.revenueByCurrency).toEqual(
      expect.arrayContaining([
        { currency: "USD", total: expect.any(Number) },
        { currency: "ILS", total: 50 },
      ]),
    );
    expect(res.body.data.revenueByCurrency).toHaveLength(2);
  });

  it("admin and moderator can't change it", async () => {
    for (const role of ["admin", "moderator"]) {
      const { token } = await createTestAdmin(role);
      const res = await put(token, { currency: "USD" });
      expect(res.status).toBe(403);
    }
    expect(await StoreSettings.countDocuments()).toBe(0);
  });
});

describe("Store settings: the delivery area", () => {
  const put = (token, body) =>
    request(app).put(URL).set("Authorization", `Bearer ${token}`).send(body);

  it("is all of Hebron's towns until one is saved", async () => {
    const { token } = await createTestAdmin("super_admin");
    const hebronTowns = DEFAULT_DELIVERY_AREA[0].cities;
    expect(hebronTowns).toHaveLength(21);

    const get = await request(app)
      .get(URL)
      .set("Authorization", `Bearer ${token}`);
    expect(get.body.data.deliveryArea).toEqual([{ governorate: "hebron", cities: hebronTowns }]);

    const pub = await request(app).get(`${URL}/public`);
    expect(pub.body.data.deliveryArea).toEqual([{ governorate: "hebron", cities: hebronTowns }]);
  });

  it("super_admin saves governorates and cities (kept in list order); the other settings are kept", async () => {
    const { token } = await createTestAdmin("super_admin");
    await StoreSettings.create({ key: "main", whatsappNumber: "+970599111222", currency: "JOD" });

    const res = await put(token, {
      deliveryArea: [
        { governorate: "areas-48", cities: ["nazareth", "haifa"] },
        { governorate: "bethlehem", cities: ["beit-sahour", "beit-jala"] },
      ],
    });
    expect(res.status).toBe(200);
    const saved = [
      { governorate: "bethlehem", cities: ["beit-jala", "beit-sahour"] },
      { governorate: "areas-48", cities: ["haifa", "nazareth"] },
    ];
    expect(res.body.data).toMatchObject({
      deliveryArea: saved,
      whatsappNumber: "+970599111222",
      currency: "JOD",
    });

    const pub = await request(app).get(`${URL}/public`);
    expect(pub.body.data.deliveryArea).toEqual(saved);
  });

  it("null goes back to the default (all of Hebron's towns)", async () => {
    const { token } = await createTestAdmin("super_admin");
    await StoreSettings.create({ key: "main", deliveryArea: [{ governorate: "nablus", cities: ["huwara"] }] });

    const res = await put(token, { deliveryArea: null });
    expect(res.status).toBe(200);
    expect(res.body.data.deliveryArea).toEqual(DEFAULT_DELIVERY_AREA);
    expect((await StoreSettings.findOne({ key: "main" }).lean()).deliveryArea).toBeUndefined();
  });

  it("refuses an empty area, cities of another governorate, or unknown values; nothing changes", async () => {
    const { token } = await createTestAdmin("super_admin");
    const before = [{ governorate: "hebron", cities: ["dura", "yatta"] }];
    await StoreSettings.create({ key: "main", deliveryArea: before });

    const bad = [
      [], // no city at all
      [{ governorate: "hebron", cities: [] }],
      [{ governorate: "hebron" }],
      [{ cities: ["dura"] }],
      [{ governorate: "nablus", cities: ["dura"] }], // Dura is in Hebron
      [{ governorate: "hebron", cities: ["dura", "haifa"] }],
      [{ governorate: "gaza", cities: ["gaza"] }], // not in the list
      [{ governorate: "hebron", cities: ["dura"] }, { governorate: "hebron", cities: ["yatta"] }], // twice
      [{ governorate: "hebron", cities: ["dura", "dura"] }],
      [{ governorate: "hebron", cities: "dura" }],
      [{ governorate: "hebron", cities: [{ $ne: "" }] }],
      [null],
      ["hebron"],
      { governorate: "hebron", cities: ["dura"] }, // not a list
      "hebron",
      0,
    ];
    for (const deliveryArea of bad) {
      const res = await put(token, { deliveryArea, storeName: "Changed Name" });
      expect(res.status).toBe(400);
      expect(res.body.code).toBe("INVALID_DELIVERY_AREA");
    }

    const saved = await StoreSettings.findOne({ key: "main" }).lean();
    expect(saved.deliveryArea).toEqual(before);
    expect(saved.storeName).toBeUndefined();
  });

  it("admin and moderator can't change it", async () => {
    for (const role of ["admin", "moderator"]) {
      const { token } = await createTestAdmin(role);
      const res = await put(token, { deliveryArea: [{ governorate: "hebron", cities: ["dura"] }] });
      expect(res.status).toBe(403);
    }
    expect(await StoreSettings.countDocuments()).toBe(0);
  });
});

describe("Orders: the delivery area", () => {
  const put = (token, body) =>
    request(app).put(URL).set("Authorization", `Bearer ${token}`).send(body);
  const details = (place) => ({
    fullName: "أحمد محمد",
    countryCode: "+970",
    phoneNumber: "0599123456",
    ...place,
  });
  const buy = (itemId, place) =>
    request(app)
      .post("/api/orders")
      .send({ itemId, quantity: 1, purchaseDetails: details(place) });

  beforeEach(() => Order.deleteMany({}));

  it("an order in the area saves the governorate and the city", async () => {
    const { token } = await createTestAdmin("super_admin");
    await put(token, { whatsappNumber: "+970599000000" });
    const { testItem } = await addTestItem();

    const res = await buy(testItem._id, { governorate: "hebron", city: "dura" });
    expect(res.status).toBe(201);
    const order = await Order.findById(res.body.data.orderId).lean();
    expect(order.governorate).toBe("hebron");
    expect(order.region).toBe("dura"); // the region is the city, as before
  });

  it("refuses a place outside the area (48 Areas are off by default); no order, no stock taken", async () => {
    const { token } = await createTestAdmin("super_admin");
    await put(token, { whatsappNumber: "+970599000000" });
    const { testItem } = await addTestItem();

    for (const place of [
      { governorate: "areas-48", city: "haifa" },
      { governorate: "bethlehem", city: "beit-jala" },
    ]) {
      const res = await buy(testItem._id, place);
      expect(res.status).toBe(400);
      expect(res.body.code).toBe("NOT_IN_DELIVERY_AREA");
    }
    expect(await Order.countDocuments()).toBe(0);
    const Item = require("../../src/models/Item");
    expect((await Item.findById(testItem._id).lean()).itemQuantity).toBe(testItem.itemQuantity);

    // the owner turns on Haifa: now it works (and Hebron is no longer in the area)
    await put(token, { deliveryArea: [{ governorate: "areas-48", cities: ["haifa"] }] });
    expect((await buy(testItem._id, { governorate: "areas-48", city: "haifa" })).status).toBe(201);
    expect((await buy(testItem._id, { governorate: "hebron", city: "dura" })).body.code).toBe(
      "NOT_IN_DELIVERY_AREA",
    );
  });

  it("the cart checkout checks the area and saves the governorate too", async () => {
    const { token } = await createTestAdmin("super_admin");
    await put(token, {
      whatsappNumber: "+970599000000",
      deliveryArea: [{ governorate: "ramallah", cities: ["al-bireh"] }],
    });
    const { testItem } = await addTestItem();
    const checkout = async (place) => {
      const guestId = require("crypto").randomUUID();
      await Cart.create({ guestId, items: [{ itemId: testItem._id, quantity: 1 }] });
      return request(app)
        .post(`/api/carts/${guestId}/checkout`)
        .send({ purchaseDetails: details(place) });
    };

    const outside = await checkout({ governorate: "ramallah", city: "birzeit" });
    expect(outside.status).toBe(400);
    expect(outside.body.code).toBe("NOT_IN_DELIVERY_AREA");

    const inside = await checkout({ governorate: "ramallah", city: "al-bireh" });
    expect(inside.status).toBe(201);
    const order = await Order.findById(inside.body.data.orderId).lean();
    expect(order).toMatchObject({ governorate: "ramallah", region: "al-bireh" });
  });

  it("an old page that sends only a region (a Hebron town) still works", async () => {
    const { token } = await createTestAdmin("super_admin");
    await put(token, { whatsappNumber: "+970599000000" });
    const { testItem } = await addTestItem();

    const res = await buy(testItem._id, { region: "yatta" });
    expect(res.status).toBe(201);
    const order = await Order.findById(res.body.data.orderId).lean();
    expect(order).toMatchObject({ governorate: "hebron", region: "yatta" });
  });

  it("refuses a city of another governorate, an unknown place, or a city without its governorate", async () => {
    const { token } = await createTestAdmin("super_admin");
    await put(token, { whatsappNumber: "+970599000000" });
    const { testItem } = await addTestItem();

    for (const place of [
      { governorate: "nablus", city: "dura" },
      { governorate: "hebron", city: "tel-aviv" },
      { governorate: "gaza", city: "gaza" },
      { region: "haifa" }, // an old page: only Hebron towns
    ]) {
      const res = await buy(testItem._id, place);
      expect(res.status).toBe(400);
      expect(res.body.code).toBe("INVALID_REGION");
    }
    const noGovernorate = await buy(testItem._id, { city: "dura" });
    expect(noGovernorate.status).toBe(400);
    expect(await Order.countDocuments()).toBe(0);
  });
});
