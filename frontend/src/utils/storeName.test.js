import { test } from "node:test";
import assert from "node:assert/strict";
import { cleanStoreName, STORE_NAME } from "./storeName.js";

test("cleans the spaces of a good name", () => {
  assert.equal(cleanStoreName("  بيت   برافو  "), "بيت برافو");
  assert.equal(cleanStoreName("ab"), "ab");
  assert.equal(cleanStoreName("a".repeat(50)), "a".repeat(50));
  assert.equal(STORE_NAME.DEFAULT, "Bravoo Home");
});

test("refuses too short, too long, many lines, and not text", () => {
  for (const bad of ["", "   ", "x", "a".repeat(51), "Line 1\nLine 2", "Tab\there", 12, null, undefined, {}]) {
    assert.equal(cleanStoreName(bad), null, String(bad));
  }
});
