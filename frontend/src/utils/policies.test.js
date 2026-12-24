import { test } from "node:test";
import assert from "node:assert/strict";
import { policyItemText, policyParts } from "./policies.js";

const values = {
  storeName: "Bravoo Home",
  from: "09:00",
  to: "18:00",
  whatsapp: "+970599000000",
  currency: "شيكل (₪)",
  shippingFee: "20.00 ₪",
  shippingFeeNumber: 20,
};

test("a line that needs a missing value is hidden", () => {
  const hours = { text: "من {{from}} إلى {{to}}", needs: ["from", "to"] };
  assert.equal(policyItemText(hours, values), hours.text);
  assert.equal(policyItemText(hours, { ...values, from: null, to: null }), null);
  assert.equal(policyItemText({ text: "{{whatsapp}}", needs: ["whatsapp"] }, { ...values, whatsapp: null }), null);
  assert.equal(policyItemText("نص عادي", {}), "نص عادي");
});

test("the shipping line says free when the fee is 0", () => {
  const fee = { text: "رسوم: {{shippingFee}}", free: "مجاني" };
  assert.equal(policyItemText(fee, values), "رسوم: {{shippingFee}}");
  assert.equal(policyItemText(fee, { ...values, shippingFeeNumber: 0 }), "مجاني");
});

test("policyParts fills the values; times and the phone are left-to-right", () => {
  assert.deepEqual(policyParts("من {{from}} إلى {{to}}.", values), [
    { text: "من " },
    { value: "09:00", ltr: true },
    { text: " إلى " },
    { value: "18:00", ltr: true },
    { text: "." },
  ]);
  assert.deepEqual(policyParts("سياسات متجر {{storeName}}", values), [
    { text: "سياسات متجر " },
    { value: "Bravoo Home", ltr: false },
  ]);
  // unknown or empty values stay as text
  assert.deepEqual(policyParts("{{unknown}}", values), [{ text: "{{unknown}}" }]);
});

test("a fee not loaded yet (null) is not free", () => {
  const item = { text: "Fee: {{shippingFee}}", free: "Free" };
  assert.equal(policyItemText(item, { shippingFeeNumber: null }), "Fee: {{shippingFee}}");
  assert.equal(policyItemText(item, { shippingFeeNumber: undefined }), "Fee: {{shippingFee}}");
  assert.equal(policyItemText(item, { shippingFeeNumber: 0 }), "Free");
});
