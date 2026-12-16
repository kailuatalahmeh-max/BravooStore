import { test } from "node:test";
import assert from "node:assert/strict";
import {
  hasVariants,
  findVariant,
  initialSelection,
  selectValue,
  valueState,
  variantLabel,
  priceRange,
  cartRowInfo,
} from "./variants.js";

// grey: small (sold out) and large; beige: large only
const sofa = {
  _id: "i1",
  itemName: "كنبة",
  itemPrice: 450,
  itemQuantity: 5,
  options: [
    { name: "اللون", values: ["رمادي", "بيج"] },
    { name: "المقاس", values: ["صغير", "كبير"] },
  ],
  variants: [
    { _id: "v1", attributes: { اللون: "رمادي", المقاس: "صغير" }, price: 500, quantity: 0 },
    { _id: "v2", attributes: { اللون: "رمادي", المقاس: "كبير" }, price: 600, quantity: 3 },
    { _id: "v3", attributes: { اللون: "بيج", المقاس: "كبير" }, price: 450, quantity: 2 },
  ],
};
const table = { _id: "i2", itemPrice: 100, itemQuantity: 4, options: [], variants: [] };

test("hasVariants and priceRange", () => {
  assert.equal(hasVariants(sofa), true);
  assert.equal(hasVariants(table), false);
  assert.equal(hasVariants({}), false);
  assert.deepEqual(priceRange(sofa), { min: 450, max: 600 });
  assert.deepEqual(priceRange(table), { min: 100, max: 100 });
  // all variants the same price: min === max, so the card shows no "From"
  const samePrice = {
    itemPrice: 300,
    variants: [{ price: 300 }, { price: 300 }],
  };
  assert.deepEqual(priceRange(samePrice), { min: 300, max: 300 });
});

test("initialSelection picks the first variant in stock", () => {
  assert.deepEqual(initialSelection(sofa), { اللون: "رمادي", المقاس: "كبير" });
  assert.equal(initialSelection(table), null);
});

test("findVariant needs a value for every option", () => {
  assert.equal(findVariant(sofa, { اللون: "بيج", المقاس: "كبير" })._id, "v3");
  assert.equal(findVariant(sofa, { اللون: "بيج" }), null);
  assert.equal(findVariant(sofa, { اللون: "بيج", المقاس: "صغير" }), null);
});

test("selectValue keeps an existing combination, or moves to one that exists", () => {
  const greyLarge = { اللون: "رمادي", المقاس: "كبير" };
  // grey small exists (sold out): taken as is
  assert.deepEqual(selectValue(sofa, greyLarge, "المقاس", "صغير"), {
    اللون: "رمادي",
    المقاس: "صغير",
  });
  // beige small doesn't exist: from grey small, beige → beige large
  assert.deepEqual(
    selectValue(sofa, { اللون: "رمادي", المقاس: "صغير" }, "اللون", "بيج"),
    { اللون: "بيج", المقاس: "كبير" },
  );
  // an unknown value changes nothing
  assert.deepEqual(selectValue(sofa, greyLarge, "اللون", "أحمر"), greyLarge);
});

test("valueState: available, soldOut, other", () => {
  const greyLarge = { اللون: "رمادي", المقاس: "كبير" };
  assert.equal(valueState(sofa, greyLarge, "اللون", "بيج"), "available");
  assert.equal(valueState(sofa, greyLarge, "المقاس", "صغير"), "soldOut");
  const beigeLarge = { اللون: "بيج", المقاس: "كبير" };
  assert.equal(valueState(sofa, beigeLarge, "المقاس", "صغير"), "other");
});

test("variantLabel follows the order of the options", () => {
  assert.equal(variantLabel(sofa, sofa.variants[2]), "بيج / كبير");
});

test("cartRowInfo: the variant's price and stock, or missing", () => {
  assert.deepEqual(cartRowInfo({ itemId: sofa, variantId: "v3", quantity: 1 }), {
    price: 450,
    stock: 2,
    label: "بيج / كبير",
    missing: false,
  });
  assert.equal(cartRowInfo({ itemId: table, quantity: 1 }).price, 100);
  // removed variant, or a product that got variants after it was added
  assert.equal(cartRowInfo({ itemId: sofa, variantId: "gone" }).missing, true);
  assert.equal(cartRowInfo({ itemId: sofa }).missing, true);
  assert.equal(cartRowInfo({ itemId: null }).missing, true);
});
