import { test } from "node:test";
import assert from "node:assert/strict";
import { clipText, productJsonLd } from "./seo.js";

test("clipText makes one short line, cut at a word", () => {
  assert.equal(clipText("  كنبة\n\nمريحة   جداً "), "كنبة مريحة جداً");
  assert.equal(clipText(""), "");
  assert.equal(clipText(undefined), "");
  const long = "word ".repeat(60);
  const clipped = clipText(long, 50);
  assert.ok(clipped.length <= 50);
  assert.ok(clipped.endsWith("word…"));
});

const url = "https://shop.example.com/itemDetails/a1";

test("a simple product: one Offer with price, currency and stock", () => {
  const data = productJsonLd(
    { _id: "a1", itemName: "كنبة", itemPrice: 500, itemQuantity: 3, itemDescription: "كنبة\nمريحة" },
    { url, currency: "ILS", images: ["https://img.example.com/1.jpg"] },
  );
  assert.deepEqual(data, {
    "@context": "https://schema.org",
    "@type": "Product",
    name: "كنبة",
    sku: "a1",
    url,
    description: "كنبة مريحة",
    image: ["https://img.example.com/1.jpg"],
    offers: {
      "@type": "Offer",
      price: 500,
      priceCurrency: "ILS",
      availability: "https://schema.org/InStock",
      url,
    },
  });
});

test("variants with different prices: an AggregateOffer from low to high", () => {
  const data = productJsonLd(
    { _id: "a2", itemName: "كرسي", itemPrice: 40, itemQuantity: 0, variants: [{ price: 40 }, { price: 55 }] },
    { url, currency: "USD" },
  );
  assert.deepEqual(data.offers, {
    "@type": "AggregateOffer",
    lowPrice: 40,
    highPrice: 55,
    offerCount: 2,
    priceCurrency: "USD",
    availability: "https://schema.org/OutOfStock",
  });
  assert.equal(data.image, undefined);
  assert.equal(data.description, undefined);
});
