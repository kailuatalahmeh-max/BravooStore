// تشغيل: npm test
import { test } from "node:test";
import assert from "node:assert/strict";
import { conversionText } from "./productStats.js";

test("no views → a dash, even with orders", () => {
  assert.equal(conversionText(0, 0), "—");
  assert.equal(conversionText(3, 0), "—");
  assert.equal(conversionText(1, undefined), "—");
});

test("orders ÷ views as a percent, one decimal at most", () => {
  assert.equal(conversionText(2, 4), "50%");
  assert.equal(conversionText(1, 3), "33.3%");
  assert.equal(conversionText(0, 10), "0%");
  assert.equal(conversionText(1, 1), "100%");
  assert.equal(conversionText(2, 1), "200%");
});
