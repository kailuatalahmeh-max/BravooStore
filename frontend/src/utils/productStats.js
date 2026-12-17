/*
  The admin's product stats (GET /api/dashboard/product-stats).
  No imports: node --test loads this file directly.
*/

// Conversion rate = orders that contain the product ÷ its views.
// No views → "—" (nothing to divide by). Otherwise a percent with at most
// one decimal: 0.5 → "50%", 1 / 3 → "33.3%", 0 → "0%".
// It can go over 100% (e.g. orders from a cart filled on another day).
export function conversionText(orderCount, views) {
  if (!views) return "—";
  const percent = Math.round((orderCount / views) * 1000) / 10;
  return `${percent}%`;
}
