/*
  Contact hours (Store settings): two times "HH:MM" (24 hours), or none.
  Same rules as the backend (TIME_REGEX and readContactHours).
  No imports: node --test loads this file directly.
*/
export const TIME_REGEX = /^([01]\d|2[0-3]):[0-5]\d$/;

// The problem with the two times, or null when they can be saved:
// "missing" (only one time), "badTime", "order" (from is not before to).
// Both empty is "missing" too: to remove the hours, use the Remove button.
export function checkContactHours(from, to) {
  const a = String(from ?? "").trim();
  const b = String(to ?? "").trim();
  if (!a || !b) return "missing";
  if (!TIME_REGEX.test(a) || !TIME_REGEX.test(b)) return "badTime";
  if (a >= b) return "order";
  return null;
}

// { from: "09:00", to: "18:00" } → "09:00 – 18:00"; nothing → null
export function formatContactHours(hours) {
  if (!hours?.from || !hours?.to) return null;
  return `${hours.from} – ${hours.to}`;
}
