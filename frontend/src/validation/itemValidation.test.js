// تشغيل: npm test  (يستخدم node:test المدمج في Node، بدون مكتبات إضافية)
import { test } from "node:test";
import assert from "node:assert/strict";
import { validateItem, hasErrors } from "./itemValidation.js";

const validItem = {
  itemName: "كنبة مخمل",
  itemPrice: "749",
  itemQuantity: "4",
  unitsPerPackage: "1",
  images: [{ imageURL: "https://example.com/sofa.jpg" }],
};

test("an item with no itemDescription field at all (old products) is valid", () => {
  assert.equal("itemDescription" in validItem, false);
  assert.equal(hasErrors(validateItem(validItem)), false);
});

test("an empty or spaces-only description is allowed", () => {
  assert.deepEqual(validateItem({ ...validItem, itemDescription: "" }), {});
  assert.deepEqual(validateItem({ ...validItem, itemDescription: "   " }), {});
});

test("a description of exactly 500 characters is allowed", () => {
  const errors = validateItem({ ...validItem, itemDescription: "أ".repeat(500) });
  assert.deepEqual(errors, {});
});

test("a description over 500 characters is refused", () => {
  const errors = validateItem({ ...validItem, itemDescription: "أ".repeat(501) });
  assert.deepEqual(errors, { itemDescription: "descriptionTooLong" });
  assert.equal(hasErrors(errors), true);
});

test("spaces around the description do not count toward the limit", () => {
  const errors = validateItem({
    ...validItem,
    itemDescription: `   ${"a".repeat(500)}   `,
  });
  assert.deepEqual(errors, {});
});

test("line breaks inside the description are allowed", () => {
  const errors = validateItem({
    ...validItem,
    itemDescription: "خشب زان\nالمقاس: 200×90 سم",
  });
  assert.deepEqual(errors, {});
});

test("pieces per package: a whole number from 1 to 100", () => {
  for (const unitsPerPackage of ["1", "4", "100", 6]) {
    assert.deepEqual(validateItem({ ...validItem, unitsPerPackage }), {});
  }
  const errorOf = (unitsPerPackage) =>
    validateItem({ ...validItem, unitsPerPackage }).unitsPerPackage;
  assert.equal(errorOf(""), "required");
  assert.equal(errorOf(undefined), "required");
  assert.equal(errorOf("0"), "invalidNumber");
  assert.equal(errorOf("-2"), "invalidNumber");
  assert.equal(errorOf("1.5"), "invalidNumber");
  assert.equal(errorOf("abc"), "invalidNumber");
  assert.equal(errorOf("101"), "tooLarge");
});

test("pieces per package is checked with variants too", () => {
  const errors = validateItem(
    { ...validItem, unitsPerPackage: "0" },
    { withVariants: true },
  );
  assert.deepEqual(errors, { unitsPerPackage: "invalidNumber" });
});
