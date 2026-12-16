const app = require("../../myApp");
const request = require("supertest");
const crypto = require("crypto");

const { connectTestDB, disconnectTestDB } = require("../setup/db");
const { createTestAdmin } = require("../helpers/createTestAdmin");
const { createTestOrder } = require("../fixtures/orderData");

const Item = require("../../src/models/Item");
const Cart = require("../../src/models/Cart");
const Order = require("../../src/models/Order");
const StoreSettings = require("../../src/models/StoreSettings");

beforeAll(connectTestDB);
afterAll(disconnectTestDB);

beforeEach(async () => {
  await Item.deleteMany({});
  await Cart.deleteMany({});
  await Order.deleteMany({});
  // Buying needs the store's WhatsApp number (requireStoreWhatsApp)
  await StoreSettings.findOneAndUpdate(
    { key: "main" },
    { $set: { whatsappNumber: "+970599000000" } },
    { upsert: true },
  );
});

const IMAGE = { imageURL: "https://images.example.com/sofa.jpg" };
const OPTIONS = [{ name: "اللون", values: ["رمادي", "بيج"] }];

// A sofa in two colors: grey 500 × 3, beige 450 × 2
const sofaBody = (overrides = {}) => ({
  itemName: "كنبة ثلاثية",
  images: [IMAGE],
  options: OPTIONS,
  variants: [
    { attributes: { اللون: "رمادي" }, price: 500, quantity: 3 },
    { attributes: { اللون: "بيج" }, price: 450, quantity: 2 },
  ],
  ...overrides,
});

const addSofa = async () => {
  const sofa = await Item.create(sofaBody());
  const [grey, beige] = sofa.variants.map((v) => v._id.toString());
  return { sofa, grey, beige };
};

const stockOf = async (itemId) => {
  const item = await Item.findById(itemId).lean();
  return {
    total: item.itemQuantity,
    variants: item.variants.map((v) => v.quantity),
  };
};

const adminRequest = async () => {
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
    token,
  };
};

const purchaseDetails = createTestOrder().purchaseDetails;
const buyNow = (itemId, variantId, quantity = 1) =>
  request(app)
    .post("/api/orders")
    .send({ purchaseDetails, itemId: itemId.toString(), variantId, quantity });

describe("Variants: the Item model", () => {
  it("price is the lowest variant price, stock is the sum", async () => {
    const { sofa } = await addSofa();
    expect(sofa.itemPrice).toBe(450);
    expect(sofa.itemQuantity).toBe(5);
  });

  it("rule problems are a ValidationError (so the API answers 400, not 500)", async () => {
    const error = await Item.create(sofaBody({ variants: [] })).catch((e) => e);
    expect(error.name).toBe("ValidationError");
    expect(error.errors.variants.message).toMatch("متغيّرًا واحدًا على الأقل");
  });

  it("an option name with a dot is refused", async () => {
    const error = await Item.create(
      sofaBody({
        options: [{ name: "Size (cm.)", values: ["80"] }],
        variants: [{ attributes: {}, price: 1 }],
      }),
    ).catch((e) => e);
    expect(error.name).toBe("ValidationError");
  });
});

describe("Variants: admin add and edit (API)", () => {
  it("adds a product with variants, no itemPrice/itemQuantity needed", async () => {
    const admin = await adminRequest();
    const res = await admin.post(sofaBody());

    expect(res.status).toBe(201);
    expect(res.body.data.itemPrice).toBe(450);
    expect(res.body.data.itemQuantity).toBe(5);
    expect(res.body.data.variants[0].attributes).toEqual({ اللون: "رمادي" });
  });

  it("refuses bad options/variants with 400 and a clear message", async () => {
    const admin = await adminRequest();
    const cases = [
      [{ variants: [] }, "متغيّرًا واحدًا على الأقل"], // options without variants
      [{ options: undefined }, "معاً"], // variants without options
      [
        {
          variants: [{ attributes: { اللون: "أحمر" }, price: 1, quantity: 1 }],
        },
        "قيمة غير صالحة",
      ],
      [
        {
          variants: [
            { attributes: { اللون: "رمادي" }, price: 1 },
            { attributes: { اللون: "رمادي" }, price: 2 },
          ],
        },
        "مكرر",
      ],
      [{ options: [{ name: "a.b", values: ["x"] }] }, "نقطة"],
      [{ options: [{ name: "اللون", values: ["رمادي", "رمادي"] }] }, "مكررة"],
      [
        { variants: [{ attributes: { المقاس: "كبير" }, price: 1 }] },
        "غير موجود",
      ],
      [{ variants: [{ attributes: { اللون: "رمادي" }, price: -1 }] }, "سعر"],
      [
        {
          variants: [{ attributes: { اللون: "رمادي" }, price: 1, quantity: 1.5 }],
        },
        "كمية",
      ],
    ];

    for (const [overrides, message] of cases) {
      const res = await admin.post(sofaBody(overrides));
      expect({ overrides, status: res.status }).toEqual({ overrides, status: 400 });
      expect(res.body.message).toMatch(message);
    }
    expect(await Item.countDocuments()).toBe(0);
  });

  it("edit without options/variants keeps them; the price stays from the variants", async () => {
    const { sofa } = await addSofa();
    const admin = await adminRequest();

    const res = await admin.put(sofa._id, {
      itemName: "كنبة جديدة",
      images: [IMAGE],
      itemPrice: 1,
      itemQuantity: 99,
    });

    expect(res.status).toBe(200);
    expect(res.body.data.itemName).toBe("كنبة جديدة");
    expect(res.body.data.variants).toHaveLength(2);
    expect(res.body.data.itemPrice).toBe(450);
    expect(res.body.data.itemQuantity).toBe(5);
  });

  it("edit with variants keeps the _id that is sent, and works out the totals again", async () => {
    const { sofa, grey } = await addSofa();
    const admin = await adminRequest();

    const res = await admin.put(sofa._id, {
      itemName: sofa.itemName,
      images: [IMAGE],
      options: OPTIONS,
      variants: [
        { _id: grey, attributes: { اللون: "رمادي" }, price: 400, quantity: 7 },
      ],
    });

    expect(res.status).toBe(200);
    expect(res.body.data.variants).toHaveLength(1);
    expect(res.body.data.variants[0]._id).toBe(grey);
    expect(res.body.data.itemPrice).toBe(400);
    expect(res.body.data.itemQuantity).toBe(7);
  });

  it("edit with [] and [] removes the variants (then itemPrice is needed again)", async () => {
    const { sofa } = await addSofa();
    const admin = await adminRequest();
    const body = {
      itemName: sofa.itemName,
      images: [IMAGE],
      options: [],
      variants: [],
    };

    expect((await admin.put(sofa._id, body)).status).toBe(400);

    const res = await admin.put(sofa._id, {
      ...body,
      itemPrice: 300,
      itemQuantity: 4,
    });
    expect(res.status).toBe(200);
    expect(res.body.data.variants).toHaveLength(0);
    expect(res.body.data.itemPrice).toBe(300);
    expect(res.body.data.itemQuantity).toBe(4);
  });

  it("edit checks the rules too: variants on a product with no options → 400", async () => {
    const item = await Item.create({
      itemName: "طاولة",
      itemPrice: 100,
      itemQuantity: 5,
      images: [IMAGE],
    });
    const admin = await adminRequest();

    const res = await admin.put(item._id, {
      itemName: "طاولة",
      images: [IMAGE],
      options: [],
      variants: [{ attributes: {}, price: 5 }],
    });

    expect(res.status).toBe(400);
    expect((await Item.findById(item._id).lean()).variants).toHaveLength(0);
  });
});

describe("Variants: the cart", () => {
  const addToCart = (guestId, body) =>
    request(app).post(`/api/carts/${guestId}/items`).send(body);

  it("a product with variants needs a variantId; a product without refuses one", async () => {
    const { sofa, grey } = await addSofa();
    const table = await Item.create({
      itemName: "طاولة",
      itemPrice: 100,
      itemQuantity: 5,
      images: [IMAGE],
    });
    const guestId = crypto.randomUUID();

    const missing = await addToCart(guestId, {
      itemId: sofa._id.toString(),
      quantity: 1,
    });
    expect(missing.status).toBe(400);
    expect(missing.body.code).toBe("VARIANT_REQUIRED");

    const bad = await addToCart(guestId, {
      itemId: sofa._id.toString(),
      variantId: { $ne: null },
      quantity: 1,
    });
    expect(bad.status).toBe(400);
    expect(bad.body.code).toBe("INVALID_VARIANT_ID");

    const extra = await addToCart(guestId, {
      itemId: table._id.toString(),
      variantId: grey,
      quantity: 1,
    });
    expect(extra.status).toBe(400);
    expect(extra.body.code).toBe("NO_VARIANTS");
  });

  it("each variant is its own row, limited by that variant's stock", async () => {
    const { sofa, grey, beige } = await addSofa();
    const guestId = crypto.randomUUID();
    const itemId = sofa._id.toString();

    expect((await addToCart(guestId, { itemId, variantId: grey, quantity: 2 })).status).toBe(200);
    const res = await addToCart(guestId, { itemId, variantId: beige, quantity: 1 });
    expect(res.status).toBe(200);
    expect(res.body.data.items).toHaveLength(2);

    // beige has 2: 1 in the cart + 2 more = 3 → refused (the total 5 is not the limit)
    const tooMany = await addToCart(guestId, { itemId, variantId: beige, quantity: 2 });
    expect(tooMany.status).toBe(400);
    expect(tooMany.body.message).toMatch("2");

    // increase also stops at the variant's stock
    const cart = await Cart.findOne({ guestId }).lean();
    const beigeRow = cart.items.find((i) => String(i.variantId) === beige);
    const increase = () =>
      request(app).patch(`/api/carts/${guestId}/items/${beigeRow._id}/increase`);
    expect((await increase()).status).toBe(200);
    expect((await increase()).status).toBe(400);
  });
});

describe("Variants: orders and stock", () => {
  it("direct purchase: the variant's price, its stock and the total go down, the order says which one", async () => {
    const { sofa, grey } = await addSofa();

    const res = await buyNow(sofa._id, grey, 2);

    expect(res.status).toBe(201);
    expect(await stockOf(sofa._id)).toEqual({ total: 3, variants: [1, 2] });

    const order = await Order.findById(res.body.data.orderId).lean();
    expect(order.totalPrice).toBe(1000);
    expect(order.items[0].itemPrice).toBe(500);
    expect(order.items[0].variantId.toString()).toBe(grey);
    expect(order.items[0].variantLabel).toBe("رمادي");
  });

  it("direct purchase without a variant, or more than the variant has: 400, nothing taken", async () => {
    const { sofa, beige } = await addSofa();

    const noVariant = await buyNow(sofa._id, undefined, 1);
    expect(noVariant.status).toBe(400);
    expect(noVariant.body.code).toBe("VARIANT_REQUIRED");

    // beige has 2 (the product total is 5)
    const tooMany = await buyNow(sofa._id, beige, 3);
    expect(tooMany.status).toBe(400);

    expect(await stockOf(sofa._id)).toEqual({ total: 5, variants: [3, 2] });
    expect(await Order.countDocuments()).toBe(0);
  });

  it("the last unit of a variant is sold once, even with two buyers at the same time", async () => {
    const { sofa, beige } = await addSofa(); // beige: 2

    const results = await Promise.all([
      buyNow(sofa._id, beige, 2),
      buyNow(sofa._id, beige, 2),
    ]);

    expect(results.map((r) => r.status).sort()).toEqual([201, 400]);
    expect(await stockOf(sofa._id)).toEqual({ total: 3, variants: [3, 0] });
  });

  it("cart checkout: each variant's price and stock, and the cart is emptied", async () => {
    const { sofa, grey, beige } = await addSofa();
    const guestId = crypto.randomUUID();
    await Cart.create({
      guestId,
      items: [
        { itemId: sofa._id, variantId: grey, quantity: 1 },
        { itemId: sofa._id, variantId: beige, quantity: 2 },
      ],
    });

    const res = await request(app)
      .post(`/api/carts/${guestId}/checkout`)
      .send({ purchaseDetails });

    expect(res.status).toBe(201);
    const order = await Order.findById(res.body.data.orderId).lean();
    expect(order.totalPrice).toBe(500 + 2 * 450);
    expect(order.items.map((i) => i.variantLabel)).toEqual(["رمادي", "بيج"]);
    expect(await stockOf(sofa._id)).toEqual({ total: 2, variants: [2, 0] });
    expect((await Cart.findOne({ guestId }).lean()).items).toHaveLength(0);
  });

  it("cart checkout with a variant that was removed meanwhile: 400 and the cart is kept", async () => {
    const { sofa, grey, beige } = await addSofa();
    const guestId = crypto.randomUUID();
    await Cart.create({
      guestId,
      items: [{ itemId: sofa._id, variantId: beige, quantity: 1 }],
    });

    // The admin removes beige
    const admin = await adminRequest();
    const edit = await admin.put(sofa._id, {
      itemName: sofa.itemName,
      images: [IMAGE],
      options: [{ name: "اللون", values: ["رمادي"] }],
      variants: [
        { _id: grey, attributes: { اللون: "رمادي" }, price: 500, quantity: 3 },
      ],
    });
    expect(edit.status).toBe(200);

    const res = await request(app)
      .post(`/api/carts/${guestId}/checkout`)
      .send({ purchaseDetails });

    expect(res.status).toBe(400);
    expect(res.body.code).toBe("VARIANT_NOT_FOUND");
    expect((await Cart.findOne({ guestId }).lean()).items).toHaveLength(1);
    expect(await Order.countDocuments()).toBe(0);
  });

  it("cancel gives the stock back to the variant; opening the order again takes it again", async () => {
    const { sofa, grey } = await addSofa();
    const bought = await buyNow(sofa._id, grey, 2);
    expect(await stockOf(sofa._id)).toEqual({ total: 3, variants: [1, 2] });

    const { token } = await createTestAdmin("moderator");
    const setStatus = (status) =>
      request(app)
        .patch(`/api/orders/${bought.body.data.orderId}`)
        .set("Authorization", `Bearer ${token}`)
        .send({ status });

    expect((await setStatus("Cancelled")).status).toBe(200);
    expect(await stockOf(sofa._id)).toEqual({ total: 5, variants: [3, 2] });

    expect((await setStatus("Pending")).status).toBe(200);
    expect(await stockOf(sofa._id)).toEqual({ total: 3, variants: [1, 2] });
  });

  it("saving the product later keeps the same totals (stock that was sold does not come back)", async () => {
    const { sofa, grey } = await addSofa();
    await buyNow(sofa._id, grey, 2);

    const fresh = await Item.findById(sofa._id);
    fresh.itemName = "اسم آخر";
    await fresh.save();

    expect(await stockOf(sofa._id)).toEqual({ total: 3, variants: [1, 2] });
  });
});
