const app = require("../../myApp");
const jwt = require("jsonwebtoken");
const request = require("supertest");

const { connectTestDB, disconnectTestDB } = require("../setup/db");
const { createTestAdmin } = require("../helpers/createTestAdmin");
const { disableAdmin } = require("../helpers/disableAdmin");

const Admin = require("../../src/models/Admin");
const Item = require("../../src/models/Item");

const {
  validItemData,
  validEditedItemData,
  invalidItemDataNegativePrice,
  invalidItemDataJavaScriptImageURL,
} = require("../fixtures/itemData");

beforeAll(connectTestDB);
afterAll(disconnectTestDB);

beforeEach(async () => {
  await Admin.deleteMany({});
  await Item.deleteMany({});
});

const invalidToken = jwt.sign(
  { role: "admin", id: "someinvalidid" },
  "invalidsecret",
  { expiresIn: "1h" },
);

describe("Testing item endpoints", () => {
  it("getItemsData should return 200 and an array of items", async () => {
    const res = await request(app).get("/api/items");
    expect(res.statusCode).toBe(200);
    expect(Array.isArray(res.body.itemsData)).toBe(true);
  });

  it("enabled admin can add items", async () => {
    const { token } = await createTestAdmin("super_admin");
    const res = await request(app)
      .post("/api/items")
      .set("Authorization", `Bearer ${token}`)
      .send(validItemData);
    expect(res.statusCode).toBe(201);
    expect(res.body.success).toBe(true);
    expect(await Item.countDocuments()).toBe(1);
    expect(res.body.data._id).toBeDefined();
  });

  it("enabled admin can edit items", async () => {
    const { token } = await createTestAdmin("super_admin");

    const createItem = await Item.create(validItemData);

    const res = await request(app)
      .put(`/api/items/${createItem._id}`)
      .set("Authorization", `Bearer ${token}`)
      .send(validEditedItemData);

    expect(res.statusCode).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.itemName).toBe(validEditedItemData.itemName);
  });
});

describe("Sending a request via a disabled admin account", () => {
  it("disabled admin cannot add items", async () => {
    const { admin, token } = await createTestAdmin("super_admin");

    await disableAdmin(admin._id);

    const res = await request(app)
      .post("/api/items")
      .set("Authorization", `Bearer ${token}`)
      .send(validItemData);
    expect(res.statusCode).toBe(401);
    expect(res.body.success).toBe(false);
    expect(await Item.countDocuments()).toBe(0);
  });
});

describe("Rejecting requests with missing or invalid tokens", () => {
  it("should return 401 for addItem without token", async () => {
    const res = await request(app).post("/api/items").send(validItemData);
    expect(res.statusCode).toBe(401);
    expect(res.body.success).toBe(false);
    expect(await Item.countDocuments()).toBe(0);
  });

  it("should return 401 for addItem with invalid token", async () => {
    const res = await request(app)
      .post("/api/items")
      .set("Authorization", `Bearer ${invalidToken}`)
      .send(validItemData);
    expect(res.statusCode).toBe(401);
    expect(res.body.success).toBe(false);
    expect(await Item.countDocuments()).toBe(0);
  });
});

describe("Rejecting invalid item data", () => {
  it("should reject a negative item price", async () => {
    const { token } = await createTestAdmin("super_admin");

    const res = await request(app)
      .post("/api/items")
      .set("Authorization", `Bearer ${token}`)
      .send(invalidItemDataNegativePrice);

    expect(res.statusCode).toBe(400);
    expect(res.body.success).toBe(false);
    expect(await Item.countDocuments()).toBe(0);
  });

  it("should reject JavaScript URLs in item images", async () => {
    const { token } = await createTestAdmin("super_admin");

    const res = await request(app)
      .post("/api/items")
      .set("Authorization", `Bearer ${token}`)
      .send(invalidItemDataJavaScriptImageURL);

    expect(res.statusCode).toBe(400);
    expect(res.body.success).toBe(false);
    expect(await Item.countDocuments()).toBe(0);
  });
});

describe("Testing item operations with invalid or non-existent IDs", () => {
  it("should reject editing an item with an invalid ID", async () => {
    const { token } = await createTestAdmin("admin");

    const res = await request(app)
      .put("/api/items/invalidID")
      .set("Authorization", `Bearer ${token}`)
      .send(validEditedItemData);

    expect(res.body.success).toBe(false);
    expect(res.statusCode).toBe(400);
  });

  it("should reject editing a non-existent item", async () => {
    const { token } = await createTestAdmin("admin");

    const res = await request(app)
      .put("/api/items/6a780926966bdf371b4d67bf")
      .set("Authorization", `Bearer ${token}`)
      .send(validEditedItemData);

    expect(res.body.success).toBe(false);
    expect(res.statusCode).toBe(404);
  });

  it("should reject deleting an item with an invalid ID", async () => {
    const { token } = await createTestAdmin("admin");

    const res = await request(app)
      .delete("/api/items/invalidID")
      .set("Authorization", `Bearer ${token}`);

    expect(res.body.success).toBe(false);
    expect(res.statusCode).toBe(400);
  });

  it("should reject deleting a non-existent item", async () => {
    const { token } = await createTestAdmin("admin");

    const res = await request(app)
      .delete("/api/items/6a7c71a6fb399bd981b090cb")
      .set("Authorization", `Bearer ${token}`);

    expect(res.body.success).toBe(false);
    expect(res.statusCode).toBe(404);
  });
});

describe("Item description", () => {
  const withDescription = (itemDescription) => ({
    ...validItemData,
    itemDescription,
  });
  const addItem = async (body) => {
    const { token } = await createTestAdmin("super_admin");
    return request(app)
      .post("/api/items")
      .set("Authorization", `Bearer ${token}`)
      .send(body);
  };
  const editItem = async (id, body) => {
    const { token } = await createTestAdmin("super_admin");
    return request(app)
      .put(`/api/items/${id}`)
      .set("Authorization", `Bearer ${token}`)
      .send(body);
  };

  it("is saved trimmed, with its line breaks, when adding an item", async () => {
    const res = await addItem(withDescription("  خشب زان\nالمقاس: 200×90 سم  "));

    expect(res.statusCode).toBe(201);
    expect(res.body.data.itemDescription).toBe("خشب زان\nالمقاس: 200×90 سم");
    const saved = await Item.findById(res.body.data._id).lean();
    expect(saved.itemDescription).toBe("خشب زان\nالمقاس: 200×90 سم");
  });

  it("is optional: an item added without one gets an empty description", async () => {
    const res = await addItem(validItemData);

    expect(res.statusCode).toBe(201);
    expect(res.body.data.itemDescription).toBe("");
  });

  it("can be exactly 500 characters", async () => {
    const res = await addItem(withDescription("أ".repeat(500)));

    expect(res.statusCode).toBe(201);
    expect(res.body.data.itemDescription).toHaveLength(500);
  });

  it("over 500 characters is refused (400) and nothing is saved", async () => {
    const res = await addItem(withDescription("أ".repeat(501)));

    expect(res.statusCode).toBe(400);
    expect(res.body.success).toBe(false);
    expect(res.body.message).toContain("500");
    expect(await Item.countDocuments()).toBe(0);
  });

  it("refuses objects, arrays and numbers (400)", async () => {
    for (const bad of [{ $gt: "" }, ["a", "b"], 123, true]) {
      const res = await addItem(withDescription(bad));
      expect(res.statusCode).toBe(400);
      expect(res.body.success).toBe(false);
    }
    expect(await Item.countDocuments()).toBe(0);
  });

  it("an edit without a description keeps the old one", async () => {
    const item = await Item.create(withDescription("وصف قديم"));

    const res = await editItem(item._id, validEditedItemData);

    expect(res.statusCode).toBe(200);
    expect(res.body.data.itemName).toBe(validEditedItemData.itemName);
    expect(res.body.data.itemDescription).toBe("وصف قديم");
  });

  it("an edit with a new description changes it", async () => {
    const item = await Item.create(withDescription("وصف قديم"));

    const res = await editItem(item._id, {
      ...validEditedItemData,
      itemDescription: "وصف جديد",
    });

    expect(res.statusCode).toBe(200);
    expect(res.body.data.itemDescription).toBe("وصف جديد");
  });

  it("an edit with an empty description clears it", async () => {
    const item = await Item.create(withDescription("وصف قديم"));

    const res = await editItem(item._id, {
      ...validEditedItemData,
      itemDescription: "   ",
    });

    expect(res.statusCode).toBe(200);
    expect(res.body.data.itemDescription).toBe("");
  });

  it("an edit with a too long description is refused and keeps the old one", async () => {
    const item = await Item.create(withDescription("وصف قديم"));

    const res = await editItem(item._id, {
      ...validEditedItemData,
      itemDescription: "x".repeat(501),
    });

    expect(res.statusCode).toBe(400);
    const saved = await Item.findById(item._id).lean();
    expect(saved.itemDescription).toBe("وصف قديم");
    expect(saved.itemName).toBe(validItemData.itemName);
  });

  it("GET /api/items returns the description", async () => {
    await Item.create(withDescription("كنبة مريحة"));

    const res = await request(app).get("/api/items");

    expect(res.statusCode).toBe(200);
    expect(res.body.itemsData[0].itemDescription).toBe("كنبة مريحة");
  });
});
