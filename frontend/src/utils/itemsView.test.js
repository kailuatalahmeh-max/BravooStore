import { test } from "node:test";
import assert from "node:assert/strict";
import { itemsView } from "./itemsView.js";

test("first load shows the skeleton", () => {
  assert.equal(itemsView({ loading: true, error: null, count: 0 }), "skeleton");
});

test("a failed first load shows the error, never 'no results'", () => {
  assert.equal(itemsView({ loading: false, error: "Network Error", count: 0 }), "error");
});

test("Retry after an error shows the skeleton again", () => {
  assert.equal(itemsView({ loading: true, error: null, count: 0 }), "skeleton");
});

test("products stay visible while they refresh, and after a failed refresh", () => {
  assert.equal(itemsView({ loading: true, error: null, count: 5 }), "list");
  assert.equal(itemsView({ loading: false, error: "Network Error", count: 5 }), "list");
});

test("a loaded empty store shows the list (the 'no results' text)", () => {
  assert.equal(itemsView({ loading: false, error: null, count: 0 }), "list");
});
