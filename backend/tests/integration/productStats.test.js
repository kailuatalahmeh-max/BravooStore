const app = require("../../myApp");
const request = require("supertest");
const crypto = require("crypto");

const { connectTestDB, disconnectTestDB } = require("../setup/db");
const { createTestAdmin } = require("../helpers/createTestAdmin");
const { expireOldOrders } = require("../../src/services/expireOrders.service");
const { storeDay } = require("../../src/utils/storeDay");

const Item = require("../../src/models/Item");
const ItemView = require("../../src/models/ItemView");
const Cart = require("../../src/models/Cart");
const Order = require("../../src/models/Order");
const StoreSettings = require("../../src/models/StoreSettings");

beforeAll(async () => {
  await connectTestDB();
  await ItemView.init(); // the unique index must exist before the tests
});
afterAll(disconnectTestDB);

beforeEach(async () => {
  await Promise.all([
    Item.deleteMany({}),
    ItemView.deleteMany({}),
    Cart.deleteMany({}),
    Order.deleteMany({}),
  ]);
  await StoreSettings.findOneAndUpdate(
    { key: "main" },
    { $set: { whatsappNumber: "+970599000000" } },
    { upsert: true },
  );
});

const IMAGE = { imageURL: "https://images.example.com/x.jpg" };

const addSofa = () =>
  Item.create({ itemName: "كنبة", images: [IMAGE], itemPrice: 500, itemQuantity: 10 });

const addChairs = () =>
  Item.create({
    itemName: "كرسي",
    images: [IMAGE],
    options: [{ name: "اللون", values: ["رمادي", "بيج"] }],
    variants: [
      { attributes: { اللون: "رمادي" }, price: 40, quantity: 10 },
      { attributes: { اللون: "بيج" }, price: 40, quantity: 10 },
    ],
  });

// The counters are private (select: false): read them on purpose
const countersOf = async (id) => {
  const item = await Item.findById(id).select("+soldCount +views").lean();
  return { soldCount: item.soldCount, views: item.views, stock: item.itemQuantity };
};

// A different phone for each order (max 3 waiting orders per phone)
let phoneN = 0;
const buyer = () => ({
  fullName: "زبون تجربة",
  countryCode: "+970",
  phoneNumber: `05991${String(++phoneN).padStart(5, "0")}`,
  region: "hebron",
});

const buyNow = async (itemId, quantity, variantId) => {
  const purchaseDetails = buyer();
  const res = await request(app)
    .post("/api/orders")
    .send({ purchaseDetails, itemId: String(itemId), quantity, variantId });
  return { res, phone: `+970${purchaseDetails.phoneNumber.slice(1)}` };
};

const view = (itemId, guestId) =>
  request(app).post(`/api/items/${itemId}/views`).send({ guestId });

describe("Private counters: never in the public answers", () => {
  const hasNoCounters = (obj) => {
    expect(obj).not.toHaveProperty("soldCount");
    expect(obj).not.toHaveProperty("views");
  };

  it("not in the item list, the cart, or the purchase answer", async () => {
    const sofa = await addSofa();
    await Item.updateOne({ _id: sofa._id }, { $set: { soldCount: 7, views: 9 } });

    const list = await request(app).get("/api/items");
    hasNoCounters(list.body.itemsData[0]);

    const guestId = crypto.randomUUID();
    const cart = await request(app)
      .post(`/api/carts/${guestId}/items`)
      .send({ itemId: String(sofa._id), quantity: 1 });
    hasNoCounters(cart.body.data.items[0].itemId);

    const { res } = await buyNow(sofa._id, 1);
    expect(res.status).toBe(201);
    hasNoCounters(res.body.data.updatedItem);

    // the view answer doesn't tell the number either
    const seen = await view(sofa._id, guestId);
    expect(seen.body.data).toEqual({ counted: true });
  });

  it("not in the admin add / edit answers either", async () => {
    const { token } = await createTestAdmin("admin");
    const body = { itemName: "طاولة", itemPrice: 100, itemQuantity: 2, images: [IMAGE] };

    const added = await request(app)
      .post("/api/items")
      .set("Authorization", `Bearer ${token}`)
      .send(body);
    expect(added.status).toBe(201);
    hasNoCounters(added.body.data);

    const edited = await request(app)
      .put(`/api/items/${added.body.data._id}`)
      .set("Authorization", `Bearer ${token}`)
      .send({ ...body, soldCount: 999, views: 999 }); // ignored
    expect(edited.status).toBe(200);
    hasNoCounters(edited.body.data);
    expect(await countersOf(added.body.data._id)).toMatchObject({ soldCount: 0, views: 0 });
  });
});

describe("soldCount: moves with the stock", () => {
  it("direct and cart purchases add the units (variants count for the product)", async () => {
    const sofa = await addSofa();
    const chairs = await addChairs();
    const [grey, beige] = chairs.variants.map((v) => v._id);

    expect((await buyNow(sofa._id, 2)).res.status).toBe(201);

    const guestId = crypto.randomUUID();
    await Cart.create({
      guestId,
      items: [
        { itemId: chairs._id, variantId: grey, quantity: 1 },
        { itemId: chairs._id, variantId: beige, quantity: 3 },
        { itemId: sofa._id, quantity: 1 },
      ],
    });
    const res = await request(app)
      .post(`/api/carts/${guestId}/checkout`)
      .send({ purchaseDetails: buyer() });
    expect(res.status).toBe(201);

    expect(await countersOf(sofa._id)).toMatchObject({ soldCount: 3, stock: 7 });
    expect(await countersOf(chairs._id)).toMatchObject({ soldCount: 4, stock: 16 });
    const order = await Order.findById(res.body.data.orderId).lean();
    expect(order.salesCounted).toBe(true);
  });

  it("a refused purchase (not enough stock) adds nothing", async () => {
    const sofa = await addSofa();
    expect((await buyNow(sofa._id, 11)).res.status).toBe(400);
    expect(await countersOf(sofa._id)).toMatchObject({ soldCount: 0, stock: 10 });
  });

  it("customer cancel, admin cancel and expiry take the units off; reopening adds them back", async () => {
    const sofa = await addSofa();
    const { token } = await createTestAdmin("moderator");
    const setStatus = (orderId, status) =>
      request(app)
        .patch(`/api/orders/${orderId}`)
        .set("Authorization", `Bearer ${token}`)
        .send({ status });

    const a = await buyNow(sofa._id, 1);
    const b = await buyNow(sofa._id, 2);
    const c = await buyNow(sofa._id, 3);
    expect(await countersOf(sofa._id)).toMatchObject({ soldCount: 6 });

    // customer cancels A
    const cancel = await request(app)
      .post("/api/orders/cancel")
      .send({ code: a.res.body.data.confirmCode, phoneNumber: a.phone });
    expect(cancel.status).toBe(200);
    expect(await countersOf(sofa._id)).toMatchObject({ soldCount: 5 });

    // admin cancels B, then opens it again
    expect((await setStatus(b.res.body.data.orderId, "Cancelled")).status).toBe(200);
    expect(await countersOf(sofa._id)).toMatchObject({ soldCount: 3 });
    expect((await setStatus(b.res.body.data.orderId, "Pending")).status).toBe(200);
    expect(await countersOf(sofa._id)).toMatchObject({ soldCount: 5 });

    // C is not confirmed in time
    await Order.findByIdAndUpdate(c.res.body.data.orderId, {
      "confirmation.expiresAt": new Date(Date.now() - 60_000),
    });
    expect(await expireOldOrders()).toBe(1);
    expect(await countersOf(sofa._id)).toMatchObject({ soldCount: 2, stock: 8 });
  });

  it("an order made before soldCount existed: cancelling it doesn't lower it; reopening counts it", async () => {
    const sofa = await addSofa();
    expect((await buyNow(sofa._id, 2)).res.status).toBe(201); // soldCount 2, stock 8

    // An old order: the stock was taken then, but it was never in soldCount
    await Item.updateOne({ _id: sofa._id }, { $inc: { itemQuantity: -3 } }); // stock 5
    const { insertedId } = await Order.collection.insertOne({
      customerName: "قديم",
      phoneNumber: "+970599999999",
      region: "hebron",
      items: [{ itemId: sofa._id, itemName: "كنبة", itemPrice: 500, quantity: 3, unitsPerPackage: 1 }],
      itemsTotal: 1500,
      packages: 3,
      shippingFee: 0,
      totalPrice: 1500,
      status: "Accepted",
      createdAt: new Date(),
    });

    const { token } = await createTestAdmin("moderator");
    const setStatus = (status) =>
      request(app)
        .patch(`/api/orders/${insertedId}`)
        .set("Authorization", `Bearer ${token}`)
        .send({ status });

    expect((await setStatus("Cancelled")).status).toBe(200);
    // the stock comes back, but soldCount keeps only the new sale
    expect(await countersOf(sofa._id)).toMatchObject({ soldCount: 2, stock: 8 });

    // opened again: it is a sale now, so it is counted...
    expect((await setStatus("Accepted")).status).toBe(200);
    expect(await countersOf(sofa._id)).toMatchObject({ soldCount: 5, stock: 5 });
    expect((await Order.findById(insertedId).lean()).salesCounted).toBe(true);

    // ...and cancelling it again takes it off
    expect((await setStatus("Cancelled")).status).toBe(200);
    expect(await countersOf(sofa._id)).toMatchObject({ soldCount: 2, stock: 8 });
  });
});

describe("views: once per guestId per day", () => {
  it("the same guest counts once a day; another guest counts too", async () => {
    const sofa = await addSofa();
    const guest = crypto.randomUUID();

    expect((await view(sofa._id, guest)).body.data.counted).toBe(true);
    expect((await view(sofa._id, guest)).body.data.counted).toBe(false);
    expect((await view(sofa._id, crypto.randomUUID())).body.data.counted).toBe(true);

    expect(await countersOf(sofa._id)).toMatchObject({ views: 2 });
  });

  it("five requests at the same time from one guest count once", async () => {
    const sofa = await addSofa();
    const guest = crypto.randomUUID();

    const answers = await Promise.all(Array.from({ length: 5 }, () => view(sofa._id, guest)));
    expect(answers.every((r) => r.status === 200)).toBe(true);
    expect(answers.filter((r) => r.body.data.counted)).toHaveLength(1);
    expect(await countersOf(sofa._id)).toMatchObject({ views: 1 });
  });

  it("a view from another day doesn't block today's", async () => {
    const sofa = await addSofa();
    const guest = crypto.randomUUID();
    await ItemView.create({ itemId: sofa._id, guestId: guest, day: "2020-01-01" });

    expect((await view(sofa._id, guest)).body.data.counted).toBe(true);
    const row = await ItemView.findOne({ itemId: sofa._id, guestId: guest, day: storeDay() });
    expect(row).not.toBeNull();
  });

  it("the store's day starts at midnight in Palestine (winter and summer time)", () => {
    expect(storeDay(new Date("2026-12-17T21:59:00Z"))).toBe("2026-12-17");
    expect(storeDay(new Date("2026-12-17T22:01:00Z"))).toBe("2026-12-18"); // UTC+2
    expect(storeDay(new Date("2026-07-01T20:59:00Z"))).toBe("2026-07-01");
    expect(storeDay(new Date("2026-07-01T21:01:00Z"))).toBe("2026-07-02"); // UTC+3
  });

  it("refuses a bad guestId or product id (400) and a missing product (404)", async () => {
    const sofa = await addSofa();
    for (const guestId of [undefined, "", "abc", 123, { $ne: null }, "guest_123"]) {
      expect((await view(sofa._id, guestId)).status).toBe(400);
    }
    expect((await view("not-an-id", crypto.randomUUID())).status).toBe(400);

    const missing = "507f1f77bcf86cd799439011";
    expect((await view(missing, crypto.randomUUID())).status).toBe(404);

    expect(await countersOf(sofa._id)).toMatchObject({ views: 0 });
    expect(await ItemView.countDocuments()).toBe(0);
  });
});

describe("Admin product stats: GET /api/dashboard/product-stats", () => {
  const URL = "/api/dashboard/product-stats";

  it("orders ÷ views per product; one order counts once; cancelled and old orders don't count", async () => {
    const chairs = await addChairs();
    const sofa = await addSofa();
    const table = await Item.create({ itemName: "طاولة", images: [IMAGE], itemPrice: 100, itemQuantity: 5 });
    const [grey, beige] = chairs.variants.map((v) => v._id);

    // chairs: 4 guests saw them
    for (let i = 0; i < 4; i++) await view(chairs._id, crypto.randomUUID());

    // order 1: two variants of the chair (2 + 1 units) → ONE order for chairs
    const guestId = crypto.randomUUID();
    await Cart.create({
      guestId,
      items: [
        { itemId: chairs._id, variantId: grey, quantity: 2 },
        { itemId: chairs._id, variantId: beige, quantity: 1 },
      ],
    });
    expect(
      (await request(app).post(`/api/carts/${guestId}/checkout`).send({ purchaseDetails: buyer() })).status,
    ).toBe(201);
    // order 2: one chair
    expect((await buyNow(chairs._id, 1, String(grey))).res.status).toBe(201);
    // order 3: cancelled → not counted
    const cancelled = await buyNow(chairs._id, 1, String(beige));
    await request(app)
      .post("/api/orders/cancel")
      .send({ code: cancelled.res.body.data.confirmCode, phoneNumber: cancelled.phone });
    // an order from before the counters → not counted
    await Order.collection.insertOne({
      customerName: "قديم",
      phoneNumber: "+970599999999",
      region: "hebron",
      items: [{ itemId: chairs._id, itemName: "كرسي", itemPrice: 40, quantity: 1 }],
      totalPrice: 40,
      status: "Delivered",
      createdAt: new Date(),
    });

    // sofa: bought once, never viewed (e.g. the view call was blocked)
    expect((await buyNow(sofa._id, 1)).res.status).toBe(201);

    const { token } = await createTestAdmin("super_admin");
    const res = await request(app).get(URL).set("Authorization", `Bearer ${token}`);
    expect(res.status).toBe(200);

    const byName = Object.fromEntries(res.body.data.map((p) => [p.itemName, p]));
    expect(byName["كرسي"]).toMatchObject({
      views: 4,
      orderCount: 2,
      soldCount: 4, // 2 + 1 + 1 (the cancelled one taken off)
      conversionRate: 0.5,
    });
    expect(byName["كنبة"]).toMatchObject({ views: 0, orderCount: 1, soldCount: 1, conversionRate: null });
    expect(byName["طاولة"]).toMatchObject({ views: 0, orderCount: 0, soldCount: 0, conversionRate: null });

    // most orders first
    expect(res.body.data.map((p) => p.itemName)).toEqual(["كرسي", "كنبة", "طاولة"]);
    expect(String(byName["طاولة"].itemId)).toBe(String(table._id));
  });

  it("only super_admin can see it", async () => {
    for (const role of ["admin", "moderator"]) {
      const { token } = await createTestAdmin(role);
      const res = await request(app).get(URL).set("Authorization", `Bearer ${token}`);
      expect(res.status).toBe(403);
    }
    expect((await request(app).get(URL)).status).toBe(401);
  });
});
