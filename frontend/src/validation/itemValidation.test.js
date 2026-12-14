// تشغيل: npm test  (يستخدم node:test المدمج في Node، بدون مكتبات إضافية)
import { test } from "node:test";
import assert from "node:assert/strict";
import { validateItem, hasErrors } from "./itemValidation.js";

const validItem = {
  itemName: "كنبة مخمل",
  itemPrice: "749",
  itemQuantity: "4",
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
