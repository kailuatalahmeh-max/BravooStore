import { test } from "node:test";
import assert from "node:assert/strict";
import {
  GOVERNORATES,
  citiesOf,
  DEFAULT_DELIVERY_AREA,
  deliveryCities,
  cleanDeliveryArea,
  checkDeliveryArea,
  sameDeliveryArea,
  formatPlace,
} from "./governorates.js";

test("11 West Bank governorates and 48 Areas, each with cities, no city twice", () => {
  assert.equal(GOVERNORATES.length, 12);
  assert.equal(GOVERNORATES.at(-1).value, "areas-48");
  const all = GOVERNORATES.flatMap((g) => g.cities);
  assert.ok(GOVERNORATES.every((g) => g.cities.length > 0));
  assert.equal(new Set(all).size, all.length);
});

test("the default area is all of Hebron's towns (48 Areas off)", () => {
  assert.deepEqual(DEFAULT_DELIVERY_AREA, [{ governorate: "hebron", cities: citiesOf("hebron") }]);
  assert.equal(citiesOf("hebron").length, 21);
  assert.deepEqual(deliveryCities(DEFAULT_DELIVERY_AREA, "areas-48"), []);
});

test("cleanDeliveryArea keeps list order, drops empty governorates and unknown cities", () => {
  const area = [
    { governorate: "areas-48", cities: ["nazareth", "haifa"] },
    { governorate: "nablus", cities: [] },
    { governorate: "bethlehem", cities: ["beit-sahour", "dura", "beit-jala"] },
  ];
  assert.deepEqual(cleanDeliveryArea(area), [
    { governorate: "bethlehem", cities: ["beit-jala", "beit-sahour"] },
    { governorate: "areas-48", cities: ["haifa", "nazareth"] },
  ]);
});

test("checkDeliveryArea needs at least one city; sameDeliveryArea ignores order", () => {
  assert.equal(checkDeliveryArea([]), "empty");
  assert.equal(checkDeliveryArea([{ governorate: "hebron", cities: [] }]), "empty");
  assert.equal(checkDeliveryArea(DEFAULT_DELIVERY_AREA), null);
  assert.ok(
    sameDeliveryArea(
      [{ governorate: "hebron", cities: ["yatta", "dura"] }],
      [{ governorate: "hebron", cities: ["dura", "yatta"] }],
    ),
  );
  assert.ok(!sameDeliveryArea(DEFAULT_DELIVERY_AREA, [{ governorate: "hebron", cities: ["dura"] }]));
});

test("formatPlace shows governorate – city; old orders (no governorate) show the city", () => {
  const names = { "governorates.hebron": "الخليل", "cities.dura": "دورا" };
  const t = (key, fallback) => names[key] ?? fallback;
  assert.equal(formatPlace("hebron", "dura", t), "الخليل – دورا");
  assert.equal(formatPlace(undefined, "dura", t), "دورا");
});
