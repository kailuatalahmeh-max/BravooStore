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

// formatPrice(1099)   ← "1,099.00 ₪"
// formatPrice(9.5)    ← "9.50 ₪"
// أرقام إنجليزية (0-9) في اللغتين، مثل باقي الموقع
export function formatPrice(value) {
  const number = Number(value) || 0;
  const formatted = number.toLocaleString("en-US", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
  return `${formatted} ${symbol}`;
}
