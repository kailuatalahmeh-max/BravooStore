import { test } from "node:test";
import assert from "node:assert/strict";
import { formatPrice, setCurrency } from "./formatPrice.js";

test("the shekel is the default", () => {
  assert.equal(formatPrice(1099), "1,099.00 ₪");
  assert.equal(formatPrice(9.5), "9.50 ₪");
  assert.equal(formatPrice("x"), "0.00 ₪");
});

test("setCurrency changes only the sign; an unknown code is ignored", () => {
  setCurrency("USD");
  assert.equal(formatPrice(1099), "1,099.00 $");
  setCurrency("GBP");
  assert.equal(formatPrice(5), "5.00 $");
  setCurrency("JOD");
  assert.equal(formatPrice(5), "5.00 JD");
  setCurrency("EUR");
  assert.equal(formatPrice(5), "5.00 €");
  setCurrency("ILS");
  assert.equal(formatPrice(5), "5.00 ₪");
});
