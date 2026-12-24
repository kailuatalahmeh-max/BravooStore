// Helpers for the store policies page. No imports: the tests load this file.

// Values shown left-to-right inside Arabic text (times, phone number)
const LTR_VALUES = ["from", "to", "whatsapp"];

// The text of one policy item for these values, or null when the line is
// hidden (a value it needs is missing). An item is a string or
// { text, needs, free } (see pages/policies/policiesContent.js).
export function policyItemText(item, values) {
  if (typeof item === "string") return item;
  if (item.needs?.some((key) => !values[key])) return null;
  // null = the fee is not loaded yet: not free
  const fee = values.shippingFeeNumber;
  if (item.free && fee != null && Number(fee) === 0) return item.free;
  return item.text;
}

// "Hours: from {{from}}" → [{ text: "Hours: from " }, { value: "09:00", ltr: true }]
// An unknown {{name}} stays as it is.
export function policyParts(text, values) {
  return text
    .split(/(\{\{\w+\}\})/)
    .filter(Boolean)
    .map((part) => {
      const key = part.match(/^\{\{(\w+)\}\}$/)?.[1];
      if (!key || values[key] == null || values[key] === "") return { text: part };
      return { value: String(values[key]), ltr: LTR_VALUES.includes(key) };
    });
}
