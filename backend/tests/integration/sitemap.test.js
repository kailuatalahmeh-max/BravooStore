const app = require("../../myApp");
const request = require("supertest");

const { connectTestDB, disconnectTestDB } = require("../setup/db");
const Item = require("../../src/models/Item");
const { addTestItem } = require("../helpers/addTestItem");

const oldFrontendUrl = process.env.FRONTEND_URL;

beforeAll(connectTestDB);
afterAll(async () => {
  if (oldFrontendUrl === undefined) delete process.env.FRONTEND_URL;
  else process.env.FRONTEND_URL = oldFrontendUrl;
  await disconnectTestDB();
});

beforeEach(async () => {
  await Item.deleteMany({});
  process.env.FRONTEND_URL = "https://shop.example.com/";
});

describe("GET /sitemap.xml", () => {
  it("lists the home page, the policies and every product page, on the frontend's address", async () => {
    const { testItem } = await addTestItem();

    const res = await request(app).get("/sitemap.xml");
    expect(res.status).toBe(200);
    expect(res.headers["content-type"]).toMatch(/application\/xml/);
    expect(res.text).toMatch(/^<\?xml version="1.0" encoding="UTF-8"\?>/);
    expect(res.text).toContain('<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">');
    expect(res.text).toContain("<loc>https://shop.example.com/</loc>");
    expect(res.text).toContain("<loc>https://shop.example.com/policies</loc>");
    expect(res.text).toContain(`<loc>https://shop.example.com/itemDetails/${testItem._id}</loc>`);
    expect(res.text).toMatch(/<lastmod>\d{4}-\d{2}-\d{2}T[\d:.]+Z<\/lastmod>/);
  });

  it("has no admin or private pages", async () => {
    const res = await request(app).get("/sitemap.xml");
    expect(res.status).toBe(200);
    expect(res.text).not.toMatch(/admin|my-orders/);
    expect((res.text.match(/<url>/g) || []).length).toBe(2); // no products: home + policies
  });
});
