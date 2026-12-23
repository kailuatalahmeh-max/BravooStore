import { CURRENCIES, DEFAULT_CURRENCY } from "./constants.js";

// The store's currency (Store settings → Currency). Only the sign changes;
// prices are not converted. usePublicSettingsStore calls setCurrency()
// when the settings load, and App re-renders the pages.
let symbol = CURRENCIES.find((c) => c.value === DEFAULT_CURRENCY).symbol;

// setCurrency("USD") → prices show "$". An unknown code is ignored.
export function setCurrency(code) {
  const found = CURRENCIES.find((c) => c.value === code);
  if (found) symbol = found.symbol;
}

// formatPrice(1099)          ← "1,099.00 ₪" (the store currency now)
// formatPrice(9.5, "USD")    ← "9.50 $"   (a saved order's own currency)
// أرقام إنجليزية (0-9) في اللغتين، مثل باقي الموقع
export function formatPrice(value, currency) {
  const number = Number(value) || 0;
  const formatted = number.toLocaleString("en-US", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
  const own = currency && CURRENCIES.find((c) => c.value === currency);
  return `${formatted} ${own ? own.symbol : symbol}`;
}

// The currency an order was made in. Orders made before orders saved
// a currency were in shekels.
export function orderCurrency(order) {
  return order?.currency || DEFAULT_CURRENCY;
}

// Adds totals that may be in different currencies, one sum per currency:
// [{ currency: "ILS", total: 100 }, { currency: "USD", total: 5 }]
// → "100.00 ₪ + 5.00 $". Nothing → "0.00" with the store currency.
export function formatTotals(totals) {
  const sums = new Map();
  for (const { currency, total } of totals || []) {
    const code = currency || DEFAULT_CURRENCY;
    sums.set(code, (sums.get(code) || 0) + (Number(total) || 0));
  }
  if (sums.size === 0) return formatPrice(0);
  return [...sums].map(([code, total]) => formatPrice(total, code)).join(" + ");
}
