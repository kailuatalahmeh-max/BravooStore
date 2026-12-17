// تشغيل: npm test
import { test } from "node:test";
import assert from "node:assert/strict";
import { countPackages, orderTotals, roundMoney } from "./shipping.js";

test("packages: all lines of one product are added, then rounded up", () => {
  const lines = [
    { itemId: "chair", quantity: 1, unitsPerPackage: 2 }, // grey
    { itemId: "chair", quantity: 2, unitsPerPackage: 2 }, // beige
    { itemId: "sofa", quantity: 2, unitsPerPackage: 1 },
    { itemId: "lamp", quantity: 1, unitsPerPackage: 4 },
  ];
  // chairs: 3 / 2 → 2, sofas: 2, lamps: 1 / 4 → 1
  assert.equal(countPackages(lines), 5);
});

test("packages: two variants of one product share a package", () => {
  const lines = [
    { itemId: "chair", quantity: 1, unitsPerPackage: 2 },
    { itemId: "chair", quantity: 1, unitsPerPackage: 2 },
  ];
  assert.equal(countPackages(lines), 1);
});

test("packages: no or a bad unitsPerPackage counts 1 per package", () => {
  assert.equal(countPackages([{ itemId: "a", quantity: 3 }]), 3);
  assert.equal(countPackages([{ itemId: "a", quantity: 3, unitsPerPackage: 0 }]), 3);
  assert.equal(countPackages([{ itemId: "a", quantity: 3, unitsPerPackage: 1.5 }]), 3);
  assert.equal(countPackages([]), 0);
});

test("totals: products + packages × fee, rounded to 2 decimals", () => {
  const lines = [
    { itemId: "a", price: 0.1, quantity: 1, unitsPerPackage: 1 },
    { itemId: "b", price: 0.2, quantity: 1, unitsPerPackage: 1 },
  ];
  assert.deepEqual(orderTotals(lines, 2.5), {
    itemsTotal: 0.3,
    packages: 2,
    shippingFee: 5,
    totalPrice: 5.3,
  });
  assert.equal(orderTotals(lines, 0).shippingFee, 0);
});

test("totals: fee not known yet → no shipping line, total is the products", () => {
  const lines = [{ itemId: "a", price: 100, quantity: 2, unitsPerPackage: 1 }];
  assert.deepEqual(orderTotals(lines, null), {
    itemsTotal: 200,
    packages: 2,
    shippingFee: null,
    totalPrice: 200,
  });
});

test("roundMoney keeps 2 decimals", () => {
  assert.equal(roundMoney(0.1 + 0.2), 0.3);
  assert.equal(roundMoney(12.345), 12.35);
});
