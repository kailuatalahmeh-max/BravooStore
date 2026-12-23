import { test } from "node:test";
import assert from "node:assert/strict";
import { checkContactHours, formatContactHours } from "./contactHours.js";

test("two good times, from before to", () => {
  assert.equal(checkContactHours("09:00", "18:00"), null);
  assert.equal(checkContactHours("00:00", "23:59"), null);
});

test("one time alone is refused", () => {
  assert.equal(checkContactHours("09:00", ""), "missing");
  assert.equal(checkContactHours("", "18:00"), "missing");
  assert.equal(checkContactHours("", ""), "missing");
  assert.equal(checkContactHours(undefined, null), "missing");
});

test("bad times, and from not before to", () => {
  assert.equal(checkContactHours("9:00", "18:00"), "badTime");
  assert.equal(checkContactHours("09:00", "24:00"), "badTime");
  assert.equal(checkContactHours("18:00", "09:00"), "order");
  assert.equal(checkContactHours("10:00", "10:00"), "order");
});

test("format", () => {
  assert.equal(formatContactHours({ from: "09:00", to: "18:00" }), "09:00 – 18:00");
  assert.equal(formatContactHours(null), null);
  assert.equal(formatContactHours({ from: "09:00" }), null);
});
