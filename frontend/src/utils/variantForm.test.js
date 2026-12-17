import { test } from "node:test";
import assert from "node:assert/strict";
import {
  splitValues,
  combinations,
  variantTable,
  variantFormFromItem,
  validateVariantForm,
  variantsPayload,
  emptyVariantForm,
} from "./variantForm.js";
import { validateItem } from "../validation/itemValidation.js";

const form = (overrides = {}) => ({
  enabled: true,
  options: [
    { name: "اللون", values: "رمادي، بيج" },
    { name: "المقاس", values: "صغير, كبير" },
  ],
  rows: {},
  ...overrides,
});

// Fill every row of the table with a price and stock
const filled = (f, price = "100", quantity = "2") => {
  const rows = {};
  for (const row of variantTable(f)) {
    rows[row.key] = { price, quantity, images: [], included: true };
  }
  return { ...f, rows };
};

test("splitValues: English and Arabic commas, trims, no repeats", () => {
  assert.deepEqual(splitValues(" رمادي، بيج ,رمادي,, "), ["رمادي", "بيج"]);
  assert.deepEqual(splitValues(""), []);
});

test("combinations: every value of every option", () => {
  const combos = combinations([
    { name: "a", values: ["1", "2"] },
    { name: "b", values: ["x", "y", "z"] },
  ]);
  assert.equal(combos.length, 6);
  assert.deepEqual(combos[0], { a: "1", b: "x" });
});

test("the table has one row per combination, with labels", () => {
  const table = variantTable(form());
  assert.deepEqual(
    table.map((r) => r.label),
    ["رمادي / صغير", "رمادي / كبير", "بيج / صغير", "بيج / كبير"],
  );
  assert.equal(table[0].included, true);
});

test("a row keeps its price when another value is added", () => {
  const f = filled(form(), "500");
  const more = {
    ...f,
    options: [f.options[0], { name: "المقاس", values: "صغير, كبير, وسط" }],
  };
  const table = variantTable(more);
  assert.equal(table.length, 6);
  assert.equal(table.find((r) => r.label === "رمادي / صغير").price, "500");
  assert.equal(table.find((r) => r.label === "رمادي / وسط").price, "");
});

test("validateVariantForm finds the first problem", () => {
  assert.equal(validateVariantForm(emptyVariantForm()), null); // off
  assert.equal(validateVariantForm(form()), "rowPrice"); // no prices yet
  assert.equal(validateVariantForm(filled(form())), null);
  assert.equal(
    validateVariantForm(filled(form(), "100", "1.5")),
    "rowQuantity",
  );
  assert.equal(
    validateVariantForm(form({ options: [{ name: "", values: "" }] })),
    "noOptions",
  );
  assert.equal(
    validateVariantForm(form({ options: [{ name: "a.b", values: "x" }] })),
    "optionNameChars",
  );
  assert.equal(
    validateVariantForm(form({ options: [{ name: "اللون", values: "" }] })),
    "valuesRequired",
  );
  assert.equal(
    validateVariantForm(
      form({
        options: [
          { name: "اللون", values: "x" },
          { name: "اللون", values: "y" },
        ],
      }),
    ),
    "duplicateOption",
  );

  // every row unticked
  const f = filled(form());
  for (const key of Object.keys(f.rows)) f.rows[key].included = false;
  assert.equal(validateVariantForm(f), "noVariants");
});

test("an unticked row is not sent, and its price is not checked", () => {
  const f = filled(form(), "300", "4");
  const beigeSmall = variantTable(f).find((r) => r.label === "بيج / صغير");
  f.rows[beigeSmall.key] = { price: "", quantity: "", images: [], included: false };

  assert.equal(validateVariantForm(f), null);
  const { options, variants } = variantsPayload(f);
  assert.deepEqual(options, [
    { name: "اللون", values: ["رمادي", "بيج"] },
    { name: "المقاس", values: ["صغير", "كبير"] },
  ]);
  assert.equal(variants.length, 3);
  assert.deepEqual(variants[0], {
    attributes: { اللون: "رمادي", المقاس: "صغير" },
    price: 300,
    quantity: 4,
    images: [],
  });
});

test("variant photos: empty fields skipped, links cleaned, checked", () => {
  const f = filled(form(), "300", "4");
  const [first] = variantTable(f);
  const withImages = (images) => ({
    ...f,
    rows: { ...f.rows, [first.key]: { ...f.rows[first.key], images } },
  });

  // an empty field and a link with spaces → one clean link
  const ok = withImages([
    { imageURL: " https://img.example.com/grey 1.jpg " },
    { imageURL: "" },
  ]);
  assert.equal(validateVariantForm(ok), null);
  assert.deepEqual(variantsPayload(ok).variants[0].images, [
    { imageURL: "https://img.example.com/grey1.jpg" },
  ]);

  assert.equal(
    validateVariantForm(withImages([{ imageURL: "javascript:alert(1)" }])),
    "rowImageUrl",
  );
  assert.equal(
    validateVariantForm(
      withImages(
        ["a", "b", "c", "d"].map((n) => ({ imageURL: `https://x.com/${n}.jpg` })),
      ),
    ),
    "rowTooManyImages",
  );

  // an unticked row with a bad link is not checked (it is not sent)
  const unticked = withImages([{ imageURL: "bad" }]);
  unticked.rows[first.key].included = false;
  assert.equal(validateVariantForm(unticked), null);
});

test("off sends [] and [] (used to remove variants on edit)", () => {
  assert.deepEqual(variantsPayload(emptyVariantForm()), {
    options: [],
    variants: [],
  });
});

test("an item from the API → the form → the same variants, with their _id", () => {
  const item = {
    options: [{ name: "اللون", values: ["رمادي", "بيج", "أخضر"] }],
    variants: [
      {
        _id: "v1",
        attributes: { اللون: "رمادي" },
        price: 500,
        quantity: 3,
        images: [{ imageURL: "https://x.com/grey.jpg" }],
      },
      { _id: "v2", attributes: { اللون: "بيج" }, price: 450, quantity: 0, images: [] },
    ],
  };
  const f = variantFormFromItem(item);
  assert.equal(f.enabled, true);
  assert.equal(f.options[0].values, "رمادي، بيج، أخضر");

  // "أخضر" is an option value with no variant: shown unticked
  const table = variantTable(f);
  assert.equal(table.find((r) => r.label === "أخضر").included, false);

  assert.equal(validateVariantForm(f), null);
  const { variants } = variantsPayload(f);
  assert.deepEqual(
    variants.map((v) => [v._id, v.price, v.quantity]),
    [
      ["v1", 500, 3],
      ["v2", 450, 0],
    ],
  );
  // the saved photo comes back in the payload
  assert.deepEqual(variants[0].images, [{ imageURL: "https://x.com/grey.jpg" }]);
  assert.equal(variantFormFromItem({ variants: [] }).enabled, false);
});

test("validateItem skips price and quantity when the product has variants", () => {
  const values = {
    itemName: "كنبة",
    itemDescription: "",
    itemPrice: "",
    itemQuantity: "",
    unitsPerPackage: "1",
    images: [{ imageURL: "https://example.com/a.jpg" }],
  };
  assert.deepEqual(Object.keys(validateItem(values)), [
    "itemPrice",
    "itemQuantity",
  ]);
  assert.deepEqual(validateItem(values, { withVariants: true }), {});
});
