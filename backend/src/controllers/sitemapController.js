const Item = require("../models/Item");

// The public site (the frontend on Vercel, FRONTEND_URL, also used for CORS).
// Read on each request, so the tests can change it.
const siteUrl = () =>
  (process.env.FRONTEND_URL || "https://bravoo-store.vercel.app").replace(/\/+$/, "");

// The fixed public pages (the admin pages and "My orders" are not for search)
const PAGES = ["/", "/policies"];

const escapeXml = (value) =>
  String(value).replace(/[<>&'"]/g, (c) => ({ "<": "&lt;", ">": "&gt;", "&": "&amp;", "'": "&apos;", '"': "&quot;" })[c]);

const urlTag = (path, lastmod) =>
  `  <url>\n    <loc>${escapeXml(siteUrl() + path)}</loc>${
    lastmod ? `\n    <lastmod>${new Date(lastmod).toISOString()}</lastmod>` : ""
  }\n  </url>`;

// GET /sitemap.xml (everyone): the home page, the policies and every product
// page, for search engines. Vercel sends <site>/sitemap.xml here.
exports.getSitemap = async (req, res, next) => {
  try {
    const items = await Item.find().select("_id updatedAt").sort({ updatedAt: -1 }).lean();

    const xml = [
      '<?xml version="1.0" encoding="UTF-8"?>',
      '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
      ...PAGES.map((path) => urlTag(path)),
      ...items.map((item) => urlTag(`/itemDetails/${item._id}`, item.updatedAt)),
      "</urlset>",
    ].join("\n");

    res.set("Content-Type", "application/xml; charset=utf-8");
    res.set("Cache-Control", "public, max-age=3600"); // one hour
    res.status(200).send(xml);
  } catch (error) {
    next(error);
  }
};
