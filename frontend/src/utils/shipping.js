/*
  Shipping, the same rules as the backend (backend/src/utils/shipping.js):
  the customer pays a fee for each package.

  Packages are counted per product: the quantities of all its lines
  (all its variants together) are added, then divided by how many units
  fit in one package (unitsPerPackage), rounded up. The products'
  packages are then added.

  The server works the order out again, so this is only for showing it.
  No imports: node --test loads this file directly.
*/

// Money with 2 decimals at most (0.1 + 0.2 → 0.3)
export const roundMoney = (value) => Math.round(value * 100) / 100;

// Products saved before unitsPerPackage was added have no value: 1 per package
const unitsOf = (line) => {
  const units = Number(line.unitsPerPackage);
  return Number.isInteger(units) && units >= 1 ? units : 1;
};

// lines: [{ itemId, quantity, unitsPerPackage }]
export function countPackages(lines) {
  const byItem = new Map();
  for (const line of lines) {
    const key = String(line.itemId);
    const entry = byItem.get(key) || { quantity: 0, units: unitsOf(line) };
    entry.quantity += Number(line.quantity) || 0;
    byItem.set(key, entry);
  }

  let packages = 0;
  for (const { quantity, units } of byItem.values()) {
    packages += Math.ceil(quantity / units);
  }
  return packages;
}

// lines: [{ itemId, price, quantity, unitsPerPackage }]
// fee: the store's fee per package, or null when it is not known (yet):
// then shippingFee is null and the total is the products only
export function orderTotals(lines, fee) {
  const itemsTotal = roundMoney(
    lines.reduce((sum, line) => sum + line.quantity * line.price, 0),
  );
  const packages = countPackages(lines);
  const knownFee = typeof fee === "number" && Number.isFinite(fee);
  const shippingFee = knownFee ? roundMoney(packages * Math.max(fee, 0)) : null;

  return {
    itemsTotal,
    packages,
    shippingFee,
    totalPrice: roundMoney(itemsTotal + (shippingFee ?? 0)),
  };
}
