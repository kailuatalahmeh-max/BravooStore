const app = require("../../myApp");
const request = require("supertest");
const { DEFAULT_DELIVERY_AREA } = require("../../src/utils/governorates");
const crypto = require("crypto");

const { connectTestDB, disconnectTestDB } = require("../setup/db");
const { createTestAdmin } = require("../helpers/createTestAdmin");
const { createTestOrder } = require("../fixtures/orderData");
const { countPackages, orderTotals } = require("../../src/utils/shipping");

const Item = require("../../src/models/Item");
const Cart = require("../../src/models/Cart");
const Order = require("../../src/models/Order");
const StoreSettings = require("../../src/models/StoreSettings");

beforeAll(connectTestDB);
afterAll(disconnectTestDB);

const STORE_WHATSAPP = "+970599000000";

const setFee = (shippingFeePerPackage) =>
  StoreSettings.findOneAndUpdate(
    { key: "main" },
    { $set: { whatsappNumber: STORE_WHATSAPP, shippingFeePerPackage } },
    { upsert: true },
  );

beforeEach(async () => {
  await Item.deleteMany({});
  await Cart.deleteMany({});
  await Order.deleteMany({});
  await StoreSettings.deleteMany({});
  await setFee(20);
});

const IMAGE = { imageURL: "https://images.example.com/chair.jpg" };

// Chairs: 2 per package, 40 each, in two colors
const addChairs = () =>
  Item.create({
    itemName: "كرسي",
    images: [IMAGE],
    unitsPerPackage: 2,
    options: [{ name: "اللون", values: ["رمادي", "بيج"] }],
    variants: [
      { attributes: { اللون: "رمادي" }, price: 40, quantity: 10 },
      { attributes: { اللون: "بيج" }, price: 40, quantity: 10 },
    ],
  });

// A sofa: 1 per package (the default)
const addSofa = () =>
  Item.create({
    itemName: "كنبة",
    images: [IMAGE],
    itemPrice: 500,
    itemQuantity: 5,
  });

const purchaseDetails = createTestOrder().purchaseDetails;
const buyNow = (itemId, quantity, variantId) =>
  request(app)
    .post("/api/orders")
    .send({ purchaseDetails, itemId: String(itemId), quantity, variantId });

describe("Shipping: counting packages", () => {
  it("adds all lines of the same product, then rounds up per product", () => {
    const lines = [
      { itemId: "chair", quantity: 1, unitsPerPackage: 2 }, // grey
      { itemId: "chair", quantity: 2, unitsPerPackage: 2 }, // beige
      { itemId: "sofa", quantity: 2, unitsPerPackage: 1 },
      { itemId: "lamp", quantity: 1, unitsPerPackage: 4 },
    ];
    // chairs: 3 / 2 → 2, sofas: 2, lamps: 1 / 4 → 1
    expect(countPackages(lines)).toBe(5);
  });

  it("a product with no or a bad unitsPerPackage counts 1 per package", () => {
    expect(countPackages([{ itemId: "a", quantity: 3 }])).toBe(3);
    expect(
      countPackages([{ itemId: "a", quantity: 3, unitsPerPackage: 0 }]),
    ).toBe(3);
    expect(countPackages([])).toBe(0);
  });

  it("works out the totals, rounded to 2 decimals", () => {
    const lines = [
      { itemId: "a", itemPrice: 0.1, quantity: 1, unitsPerPackage: 1 },
      { itemId: "b", itemPrice: 0.2, quantity: 1, unitsPerPackage: 1 },
    ];
    expect(orderTotals(lines, 2.5)).toEqual({
      itemsTotal: 0.3,
      packages: 2,
      shippingFee: 5,
      totalPrice: 5.3,
    });
    // no fee, or a bad one → free shipping
    expect(orderTotals(lines).shippingFee).toBe(0);
    expect(orderTotals(lines, NaN).shippingFee).toBe(0);
  });
});

describe("Shipping: the item's unitsPerPackage", () => {
  const admin = async () => {
    const { token } = await createTestAdmin("admin");
    return {
      post: (body) =>
        request(app)
          .post("/api/items")
          .set("Authorization", `Bearer ${token}`)
          .send(body),
      put: (id, body) =>
        request(app)
          .put(`/api/items/${id}`)
          .set("Authorization", `Bearer ${token}`)
          .send(body),
    };
  };
  const itemBody = (extra = {}) => ({
    itemName: "طاولة",
    itemPrice: 200,
    itemQuantity: 4,
    images: [IMAGE],
    ...extra,
  });

  it("is 1 when not sent, and the admin can set it", async () => {
    const { post } = await admin();

    const plain = await post(itemBody());
    expect(plain.status).toBe(201);
    expect(plain.body.data.unitsPerPackage).toBe(1);

    const boxed = await post(itemBody({ unitsPerPackage: 4 }));
    expect(boxed.status).toBe(201);
    expect(boxed.body.data.unitsPerPackage).toBe(4);
  });

  it("refuses 0, too big, decimals, text and objects", async () => {
    const { post } = await admin();
    for (const unitsPerPackage of [0, -1, 101, 1.5, "2", true, {}]) {
      const res = await post(itemBody({ unitsPerPackage }));
      expect(res.status).toBe(400);
    }
    expect(await Item.countDocuments()).toBe(0);
  });

  it("edit: not sent keeps the old value, sent changes it", async () => {
    const { post, put } = await admin();
    const { body } = await post(itemBody({ unitsPerPackage: 3 }));
    const id = body.data._id;

    const kept = await put(id, itemBody({ itemName: "طاولة كبيرة" }));
    expect(kept.status).toBe(200);
    expect(kept.body.data.unitsPerPackage).toBe(3);

    const changed = await put(id, itemBody({ unitsPerPackage: 6 }));
    expect(changed.status).toBe(200);
    expect(changed.body.data.unitsPerPackage).toBe(6);

    const bad = await put(id, itemBody({ unitsPerPackage: 0 }));
    expect(bad.status).toBe(400);
    expect((await Item.findById(id).lean()).unitsPerPackage).toBe(6);
  });
});

describe("Shipping: the store's fee per package", () => {
  const URL = "/api/store-settings";

  it("super_admin saves the fee alone, and the WhatsApp number is kept", async () => {
    const { token } = await createTestAdmin("super_admin");

    const res = await request(app)
      .put(URL)
      .set("Authorization", `Bearer ${token}`)
      .send({ shippingFeePerPackage: "12.5" });

    expect(res.status).toBe(200);
    expect(res.body.data.shippingFeePerPackage).toBe(12.5);
    expect(res.body.data.whatsappNumber).toBe(STORE_WHATSAPP);

    const pub = await request(app).get(`${URL}/public`);
    expect(pub.body.data).toEqual({
      storeName: "Bravoo Home",
      currency: "ILS",
      whatsappNumber: STORE_WHATSAPP,
      contactHours: null,
      deliveryArea: DEFAULT_DELIVERY_AREA,
      shippingFeePerPackage: 12.5,
    });
  });

  it("saves the number and the fee together; 0 means free shipping", async () => {
    const { token } = await createTestAdmin("super_admin");

    const res = await request(app)
      .put(URL)
      .set("Authorization", `Bearer ${token}`)
      .send({ whatsappNumber: "+970599111222", shippingFeePerPackage: 0 });

    expect(res.status).toBe(200);
    expect(res.body.data).toMatchObject({
      whatsappNumber: "+970599111222",
      shippingFeePerPackage: 0,
    });
  });

  it("refuses a bad fee and changes nothing (not even a good number sent with it)", async () => {
    const { token } = await createTestAdmin("super_admin");

    for (const shippingFeePerPackage of [-1, "abc", "", true, {}, 1_000_001]) {
      const res = await request(app)
        .put(URL)
        .set("Authorization", `Bearer ${token}`)
        .send({ whatsappNumber: "+970599111222", shippingFeePerPackage });
      expect(res.status).toBe(400);
      expect(res.body.code).toBe("INVALID_SHIPPING_FEE");
    }

    const saved = await StoreSettings.findOne({ key: "main" }).lean();
    expect(saved.whatsappNumber).toBe(STORE_WHATSAPP);
    expect(saved.shippingFeePerPackage).toBe(20);
  });
});

describe("Shipping: orders", () => {
  it("direct purchase: 3 chairs (2 per package) = 2 packages", async () => {
    const chairs = await addChairs();

    const res = await buyNow(chairs._id, 3, chairs.variants[0]._id.toString());
    expect(res.status).toBe(201);

    const order = await Order.findById(res.body.data.orderId).lean();
    expect(order).toMatchObject({
      itemsTotal: 120,
      packages: 2,
      shippingFee: 40,
      totalPrice: 160,
    });
    expect(order.items[0].unitsPerPackage).toBe(2);
  });

  it("cart: the variants of one product share packages; each product is rounded up", async () => {
    const chairs = await addChairs();
    const sofa = await addSofa();
    const [grey, beige] = chairs.variants.map((v) => v._id);
    const guestId = crypto.randomUUID();
    await Cart.create({
      guestId,
      items: [
        { itemId: chairs._id, variantId: grey, quantity: 1 },
        { itemId: chairs._id, variantId: beige, quantity: 1 },
        { itemId: sofa._id, quantity: 2 },
      ],
    });

    const res = await request(app)
      .post(`/api/carts/${guestId}/checkout`)
      .send({ purchaseDetails });
    expect(res.status).toBe(201);

    // chairs: 1 + 1 = 2 → 1 package; sofas: 2 → 2 packages
    const order = await Order.findById(res.body.data.orderId).lean();
    expect(order).toMatchObject({
      itemsTotal: 40 + 40 + 2 * 500,
      packages: 3,
      shippingFee: 60,
      totalPrice: 1080 + 60,
    });
    expect(order.items.map((i) => i.unitsPerPackage)).toEqual([2, 2, 1]);
  });

  it("no fee saved yet → shipping is free", async () => {
    await StoreSettings.updateOne(
      { key: "main" },
      { $unset: { shippingFeePerPackage: "" } },
    );
    const sofa = await addSofa();

    const res = await buyNow(sofa._id, 1);
    expect(res.status).toBe(201);
    const order = await Order.findById(res.body.data.orderId).lean();
    expect(order).toMatchObject({
      itemsTotal: 500,
      packages: 1,
      shippingFee: 0,
      totalPrice: 500,
    });
  });

  it("a product saved before unitsPerPackage existed counts 1 per package", async () => {
    const sofa = await addSofa();
    // Like an old document: the field is not in the database at all
    await Item.collection.updateOne(
      { _id: sofa._id },
      { $unset: { unitsPerPackage: "" } },
    );
    const guestId = crypto.randomUUID();
    await Cart.create({ guestId, items: [{ itemId: sofa._id, quantity: 2 }] });

    const res = await request(app)
      .post(`/api/carts/${guestId}/checkout`)
      .send({ purchaseDetails });
    expect(res.status).toBe(201);

    const order = await Order.findById(res.body.data.orderId).lean();
    expect(order.packages).toBe(2);
    expect(order.shippingFee).toBe(40);
    expect(order.items[0].unitsPerPackage).toBe(1);
  });

  it("the dashboard revenue counts products only, not shipping", async () => {
    const sofa = await addSofa();
    expect((await buyNow(sofa._id, 1)).status).toBe(201);
    // An order saved before shipping was added: only totalPrice
    await Order.collection.insertOne({
      customerName: "قديم",
      phoneNumber: "+970599123456",
      region: "hebron",
      items: [{ itemName: "x", itemPrice: 100, quantity: 1, itemId: sofa._id }],
      totalPrice: 100,
      status: "Delivered",
      createdAt: new Date(),
    });

    const { token } = await createTestAdmin("super_admin");
    const res = await request(app)
      .get("/api/dashboard/analytics")
      .set("Authorization", `Bearer ${token}`);

    expect(res.status).toBe(200);
    // 500 (not 500 + 20 shipping) + 100 from the old order
    expect(res.body.data.totalRevenue).toBe(600);
    // both are in shekels: the new order saved ILS, the old one has none
    expect(res.body.data.revenueByCurrency).toEqual([{ currency: "ILS", total: 600 }]);
  });
});
