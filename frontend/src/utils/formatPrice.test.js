import { test } from "node:test";
import assert from "node:assert/strict";
import { formatPrice, setCurrency, orderCurrency, formatTotals } from "./formatPrice.js";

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

test("a saved order keeps its own currency, whatever the store uses now", () => {
  setCurrency("USD");
  assert.equal(formatPrice(10, "ILS"), "10.00 ₪");
  assert.equal(formatPrice(10, "EUR"), "10.00 €");
  assert.equal(formatPrice(10, "GBP"), "10.00 $"); // unknown → the store's
  assert.equal(orderCurrency({ currency: "JOD" }), "JOD");
  assert.equal(orderCurrency({}), "ILS"); // orders made before: shekels
  setCurrency("ILS");
});

test("formatTotals adds the totals of each currency on its own", () => {
  assert.equal(
    formatTotals([
      { currency: "ILS", total: 100 },
      { currency: "USD", total: 5 },
      { currency: "ILS", total: 20.5 },
      { total: 1 }, // no currency → ILS
    ]),
    "121.50 ₪ + 5.00 $",
  );
  assert.equal(formatTotals([]), "0.00 ₪");
  assert.equal(formatTotals([{ currency: "EUR", total: 3 }]), "3.00 €");
});
